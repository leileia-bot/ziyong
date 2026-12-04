'use strict';
'require baseclass';
'require fs';
'require rpc';
'require ui';

var callGet = rpc.declare({ object: 'luci.argon_branding', method: 'get', expect: { '': {} }, raise: true });
var callSet = rpc.declare({ object: 'luci.argon_branding', method: 'set', params: ['target', 'token'], expect: { '': {} }, raise: true });
var callReset = rpc.declare({ object: 'luci.argon_branding', method: 'reset', params: ['target'], expect: { '': {} }, raise: true });

return baseclass.extend({
	load: function() {
		return callGet().catch(function() { return null; });
	},

	render: function(map, state) {
		var busy = false;
		var buttons = [];
		var previews = {};
		var defaults = {
			favicon: L.resource('../argon/icon/favicon-32x32.png'),
			logo: L.resource('../argon/img/argon.svg')
		};
		var labels = { favicon: _('浏览器图标'), logo: _('登录页 Logo') };
		var available = state && state.result === 0;

		function assetUrl(kind) {
			return state && /^image-[0-9a-f]{64}\.png$/.test(state[kind] || '') ?
				L.resource('../argon/branding/' + state[kind]) : defaults[kind];
		}

		function refresh() {
			Object.keys(previews).forEach(function(kind) {
				previews[kind].src = assetUrl(kind);
			});
			buttons.forEach(function(button) {
				button.node.disabled = !!(map.readonly || busy || !available ||
					(button.reset && !state[button.target]));
			});
		}

		function update(target, upload) {
			if (map.readonly || busy || !available)
				return Promise.resolve();
			busy = true;
			refresh();
			var file;
			return Promise.resolve().then(function() {
				if (!upload)
					return callReset(target);
				var token = Array.from(crypto.getRandomValues(new Uint32Array(4)), function(n) {
					return ('00000000' + n.toString(16)).slice(-8);
				}).join('');
				file = '/tmp/argon_branding_' + token + '.png';
				return ui.uploadFile(file).then(function() {
					return callSet(target, token);
				});
			}).then(function(result) {
				if (result.result === 2)
					throw new Error(_('PNG 图片无效或尺寸不符。'));
				if (result.result === 3)
					throw new Error(_('另一项更新正在进行，请稍后再试。'));
				if (result.result !== 0)
					throw new Error(_('无法保存自定义图标。'));
				state = result;
			}).catch(function(error) {
				ui.addNotification(null, E('p', {}, error.message), 'error');
			}).finally(function() {
				return (file ? L.resolveDefault(fs.remove(file)) : Promise.resolve()).finally(function() {
					busy = false;
					refresh();
				});
			});
		}

		function action(target, upload, label) {
			var node = E('button', {
				'type': 'button',
				'class': 'btn cbi-button ' + (upload ? 'cbi-button-action' : 'cbi-button-reset'),
				'click': function() { return update(target, upload); }
			}, label);
			buttons.push({ node: node, target: target, reset: !upload });
			return node;
		}

		var cards = Object.keys(labels).map(function(kind) {
			var preview = E('img', {
				'src': assetUrl(kind), 'alt': labels[kind], 'width': 64, 'height': 64,
				'error': function() { if (this.getAttribute('src') !== defaults[kind]) this.src = defaults[kind]; }
			});
			previews[kind] = preview;
			return E('div', { 'class': 'argon-branding-card' }, [
				E('h4', {}, labels[kind]),
				E('div', { 'class': 'argon-branding-row' }, [
					preview,
					E('div', { 'class': 'argon-branding-actions' }, [
						action(kind, true, _('上传 PNG…')),
						action(kind, false, _('恢复默认'))
					])
				])
			]);
		});
		var content = E('div', { 'class': 'argon-branding-content' }, [
			E('p', {}, _('PNG 图片，每边 16–1024 像素，最大 1 MiB。浏览器图标须为正方形。')),
			E('div', { 'class': 'argon-branding-cards' }, cards),
			action('both', true, _('同时上传两者…')),
			E('p', {}, _('更改立即生效，请重新载入已打开的页面以更新图标。'))
		]);
		if (!available)
			content.appendChild(E('p', { 'class': 'error' }, _('无法加载自定义图标，请重新载入本页或重装主题。')));
		refresh();
		return E('div', { 'class': 'cbi-section', 'id': 'argon-branding' }, [
			E('h3', {}, _('自定义图标')), content
		]);
	}
});
