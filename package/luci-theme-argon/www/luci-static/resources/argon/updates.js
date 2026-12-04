'use strict';
'require baseclass';
'require rpc';
'require ui';
'require poll';

var callGet = rpc.declare({ object: 'luci.argon_update', method: 'get', expect: { '': {} }, raise: true });
var callCheck = rpc.declare({ object: 'luci.argon_update', method: 'check', expect: { '': {} }, raise: true });
var callStatus = rpc.declare({ object: 'luci.argon_update', method: 'status', expect: { '': {} }, raise: true });
var callStart = rpc.declare({ object: 'luci.argon_update', method: 'start', params: ['tag', 'package'], expect: { '': {} }, raise: true });
var releases = 'https://github.com/jerrykuku/luci-theme-argon/releases';

function version(value) {
	if (typeof value !== 'string' || value.length > 80)
		return null;
	var m = value.match(/^v?([0-9]+(?:\.[0-9]+){1,3})(?:(?:~|_)(alpha|beta|rc)([0-9]+)|-(alpha|beta|rc)\.([0-9]+))?(?:-r?([0-9]+))?$/);
	if (!m)
		return null;
	var parts = m[1].split('.').map(Number);
	while (parts.length < 4)
		parts.push(0);
	parts.push(m[2] || m[4] ? { alpha: 0, beta: 1, rc: 2 }[m[2] || m[4]] : 3);
	parts.push(Number(m[3] || m[5] || 0), Number(m[6] || 1));
	return parts.every(function(n) { return Number.isSafeInteger(n); }) ? parts : null;
}

function compare(a, b) {
	for (var i = 0; i < a.length; i++) {
		if (a[i] !== b[i])
			return a[i] < b[i] ? -1 : 1;
	}
	return 0;
}

function release(state) {
	if (!state || typeof state.tag !== 'string' || !/^v?[0-9]+(?:\.[0-9]+){1,3}$/.test(state.tag))
		return null;
	var manager = state.package_manager;
	var file = state[manager === 'opkg' ? 'ipk' : 'apk'];
	var match = typeof file === 'string' && (manager === 'opkg' ?
		file.match(/^luci-theme-argon_([0-9][0-9.~a-z-]*)_all\.ipk$/) : manager === 'apk' ?
			file.match(/^luci-theme-argon-([0-9][0-9._a-z-]*)\.apk$/) : null);
	var parsed = match && version(match[1]);
	var tag = version(state.tag);
	if (!parsed || !tag || parsed[4] !== 3 || parsed.slice(0, 4).join('.') !== tag.slice(0, 4).join('.'))
		match = null;
	return { tag: state.tag, file: match ? file : null, version: match ? match[1] : state.tag,
		parsed: match ? parsed : null };
}

return baseclass.extend({
	load: function() {
		return callGet().catch(function() { return null; });
	},

	render: function(state, map) {
		var loadedVersion = state && state.current_version;
		var observedInstallation = !!(state && state.upgrade && state.upgrade.active);
		var lastPhase = state && state.upgrade && state.upgrade.phase;
		var busy = false;
		var monitoring = false;
		var confirming = false;
		var starting = false;
		var attached = false;
		var current = E('dd');
		var latest = E('dd');
		var statusIcon = E('span', { 'class': 'argon-update-status-icon', 'aria-hidden': 'true', 'hidden': true }, '✓');
		var statusText = E('span');
		var status = E('p', { 'class': 'argon-update-status', 'role': 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, [statusIcon, statusText]);
		var checked = E('p', { 'class': 'argon-update-checked' });
		var notes = E('pre', { 'class': 'argon-update-notes' });
		var details = E('details', { 'class': 'argon-update-details', 'hidden': true }, [
			E('summary', {}, _('更新说明')), notes
		]);
		var releaseLink = E('a', { 'class': 'cbi-button cbi-button-neutral', 'href': releases + '/latest', 'target': '_blank', 'rel': 'noopener noreferrer' }, _('查看发布页'));
		var downloadLink = E('a', { 'class': 'cbi-button cbi-button-neutral', 'hidden': true, 'target': '_blank', 'rel': 'noopener noreferrer' }, _('下载安装包'));
		var button = E('button', { 'type': 'button', 'class': 'cbi-button cbi-button-action', 'click': check }, _('检查更新'));
		var installButton = E('button', { 'type': 'button', 'class': 'cbi-button cbi-button-action', 'hidden': true, 'click': confirmInstall }, _('立即更新'));
		var reloadButton = E('button', { 'type': 'button', 'class': 'cbi-button cbi-button-neutral', 'hidden': true,
			'click': function() { window.location.reload(); } }, _('重新载入'));
		var installHint = E('p', { 'class': 'argon-update-checked', 'hidden': true },
			_('无法自动安装，请下载安装包手动更新。'));
		var installLog = E('pre', { 'class': 'argon-update-notes' });
		var logDetails = E('details', { 'class': 'argon-update-details', 'hidden': true }, [
			E('summary', {}, _('安装日志')), installLog
		]);
		var content = E('div', { 'class': 'argon-update-content' }, [
			status,
			E('dl', { 'class': 'argon-update-versions' }, [
				E('div', {}, [E('dt', {}, _('当前版本')), current]),
				E('div', {}, [E('dt', {}, _('最新稳定版')), latest])
			]),
			E('div', { 'class': 'argon-update-actions' }, [button, installButton, reloadButton, releaseLink, downloadLink]),
			installHint, checked, logDetails, details
		]);

		function needsReload() {
			return !!(state && state.upgrade && state.upgrade.phase === 'complete' &&
				(observedInstallation || loadedVersion && state.current_version !== loadedVersion));
		}

		function showStatus(message, kind) {
			statusText.textContent = message;
			status.setAttribute('data-state', kind || 'idle');
			statusIcon.hidden = kind !== 'current' && kind !== 'complete';
		}

		function checkError(retryAt) {
			var message = _('无法检查更新，请确认路由器网络连接后重试。');
			if (Number.isSafeInteger(retryAt) && retryAt > Date.now() / 1000)
				message += ' ' + _('请在 %s 后重试。').format(new Date(retryAt * 1000).toLocaleTimeString());
			return message;
		}

		function mayInstall() {
			var remote = release(state);
			var local = version(state && state.current_version);
			return !!(remote && remote.file && remote.parsed && local && compare(local, remote.parsed) < 0 &&
				state.can_upgrade && map && !map.readonly && !needsReload());
		}

		function refresh() {
			var remote = release(state);
			var local = version(state && state.current_version);
			var job = state && state.upgrade || {};
			if (job.active)
				observedInstallation = true;
			var active = !!job.active || monitoring;
			var order = remote && remote.parsed && local ? compare(local, remote.parsed) : null;
			var available = order !== null && order < 0;
			var reloadNeeded = needsReload();
			if (job.phase === 'complete' && lastPhase !== 'complete') {
				details.open = false;
				logDetails.open = false;
			}
			lastPhase = job.phase;
			current.textContent = state && state.current_version || _('未知版本');
			latest.textContent = remote ? remote.version : _('尚未检查');
			button.disabled = busy || active || confirming;
			button.className = 'cbi-button ' + (remote ? 'cbi-button-neutral' : 'cbi-button-action');
			installButton.hidden = !mayInstall();
			installButton.disabled = busy || active || confirming;
			installHint.hidden = !(available && !state.can_upgrade && map && !map.readonly && !active && !reloadNeeded);
			reloadButton.hidden = !reloadNeeded || active;
			button.textContent = busy ? _('正在检查更新…') : _('检查更新');
			content.setAttribute('aria-busy', String(busy));
			releaseLink.href = remote ? releases + '/tag/' + encodeURIComponent(remote.tag) : releases + '/latest';
			downloadLink.hidden = !(remote && remote.file) || active || reloadNeeded || order !== null && order >= 0;
			if (!downloadLink.hidden)
				downloadLink.href = releases + '/download/' + encodeURIComponent(remote.tag) + '/' + encodeURIComponent(remote.file);
			checked.hidden = !(remote && Number.isSafeInteger(state.checked_at) && state.checked_at > 0);
			if (!checked.hidden)
				checked.textContent = _('上次检查：%s').format(new Date(state.checked_at * 1000).toLocaleString());
			details.hidden = !remote;
			notes.textContent = remote && typeof state.notes === 'string' && state.notes.trim() ?
				state.notes.slice(0, 32768) + (state.notes.length > 32768 ? '\n…' : '') : _('该版本未发布更新说明。');
			logDetails.hidden = typeof job.log !== 'string' || !job.log.trim();
			installLog.textContent = typeof job.log === 'string' ? job.log.slice(-8192) : '';
			if (active || job.phase === 'failed' || reloadNeeded)
				showStatus(jobMessage(job), active ? 'working' : reloadNeeded ? 'complete' : 'error');
			else if (busy)
				showStatus(_('正在检查更新…'), 'working');
			else if (!state || state.result !== 0)
				showStatus(checkError(state && state.retry_at), 'error');
			else if (!remote)
				showStatus(_('尚未检查'));
			else if (!local || !remote.parsed)
				showStatus(_('无法比较版本，请查看发布页了解详情。'));
			else
				showStatus(order < 0 ? _('有可用更新。') : order === 0 ?
					_('主题已是最新版本。') : _('已安装版本比最新稳定版更新。'),
					order === 0 ? 'current' : available ? 'available' : 'idle');
		}

		function jobMessage(job) {
			var phases = {
				starting: _('正在准备更新…'),
				downloading: _('正在下载更新…'),
				verifying: _('正在校验安装包…'),
				installing: _('正在安装更新，请稍候…'),
				complete: _('更新已安装，重新载入页面即可生效。')
			};
			var errors = {
				network: _('下载失败，请检查路由器到 GitHub 的连接后重试。'),
				checksum: _('安装包校验失败，请重新检查更新。'),
				space: _('空间不足，无法安装更新。'),
				version: _('已安装版本已变化，请重新检查更新。'),
				metadata: _('发布信息已变化或过期，请重新检查更新。'),
				interrupted: _('更新已中断，请先确认已安装版本再重试。'),
				install: _('安装失败，详情见安装日志。')
			};
			return job.phase === 'failed' ? errors[job.error] || errors.install :
				phases[job.phase] || _('正在准备更新…');
		}

		function stopMonitoring() {
			monitoring = false;
			poll.remove(watch);
		}

		function watch() {
			if (!content.isConnected) {
				if (attached)
					stopMonitoring();
				return Promise.resolve();
			}
			attached = true;
			return callStatus().then(function(result) {
				if (result.result !== 0 || !result.upgrade)
					throw new Error('status unavailable');
				state = Object.assign({}, state, { current_version: result.current_version, upgrade: result.upgrade });
				if (result.upgrade.active) {
					refresh();
					return;
				}
				if (starting)
					return;
				stopMonitoring();
				return callGet().then(function(result) {
					if (result.result === 0)
						state = result;
				}).catch(function() {}).then(function() {
					if (state.upgrade && state.upgrade.active)
						monitor();
					refresh();
				});
			}).catch(function() {
				showStatus(_('无法读取更新进度，正在重连…'), 'error');
			});
		}

		function monitor() {
			if (!monitoring) {
				monitoring = true;
				poll.add(watch, 2);
			}
		}

		function install() {
			var remote = release(state);
			if (busy || monitoring || !mayInstall())
				return Promise.resolve();
			starting = true;
			monitor();
			refresh();
			return callStart(remote.tag, remote.file).then(function(result) {
				starting = false;
				if (result.result !== 0) {
					stopMonitoring();
					refresh();
					showStatus(result.result === 3 ? _('发布信息已变化或过期，请重新检查更新。') :
						result.result === 5 ? _('已安装版本已变化，请重新检查更新。') :
						_('无法启动更新，请重新检查更新。'), 'error');
					if (result.result === 3 || result.result === 5) {
						state.can_upgrade = false;
						installButton.hidden = true;
					}
					if (result.result === 4) {
						monitor();
						return watch();
					}
					return;
				}
				state.upgrade = result.upgrade;
				monitor();
				refresh();
			}).catch(function() {
				starting = false;
				// A lost reply does not mean the worker failed to start. Poll before
				// allowing another installation request.
				showStatus(_('无法读取更新进度，正在重连…'), 'error');
			});
		}

		function confirmInstall() {
			var remote = release(state);
			if (busy || monitoring || confirming || !mayInstall())
				return;
			confirming = true;
			refresh();
			ui.showModal(_('将 Argon 更新到 %s？').format(remote.version), [
				E('p', {}, _('将通过系统包管理器更新主题，Argon 的设置会保留。')),
				E('div', { 'class': 'right' }, [
					E('button', { 'type': 'button', 'class': 'btn', 'click': function() {
						confirming = false;
						ui.hideModal();
						refresh();
					} }, _('取消')),
					' ',
					E('button', { 'type': 'button', 'class': 'cbi-button cbi-button-action', 'click': function() {
						confirming = false;
						ui.hideModal();
						return install();
					} }, _('立即更新'))
				])
			]);
		}

		function check() {
			if (busy || monitoring || confirming)
				return Promise.resolve();
			busy = true;
			refresh();
			return callCheck().then(function(result) {
				if (result.result !== 0 || !release(result)) {
					if (state)
						state.can_upgrade = false;
					var error = new Error('update check failed');
					error.retry_at = result.retry_at;
					throw error;
				}
				state = result;
				busy = false;
				refresh();
				var remote = release(state);
				var local = version(state.current_version);
				details.open = !!(remote && remote.parsed && local && compare(local, remote.parsed) < 0 && !needsReload());
				if (state.upgrade && state.upgrade.active)
					monitor();
			}).catch(function(error) {
				busy = false;
				refresh();
				showStatus(checkError(error.retry_at), 'error');
			});
		}
		if (state && state.upgrade && state.upgrade.active)
			monitor();
		refresh();
		return E('div', { 'class': 'cbi-section', 'id': 'argon-update' }, [
			E('h3', {}, _('主题更新')), content
		]);
	}
});
