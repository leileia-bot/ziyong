/*
 * Argon Aurora — 登录页分栏重构
 *
 * 设计原则：模板层完全不动（sysauth.ut 保持上游原版，避免 ucode 渲染失败被
 * LuCI 回退到内置登录页），全部视觉改造在浏览器端完成。
 * 任何一步出错都直接放弃改造，用户看到的仍是原生可用的登录表单。
 */
(function () {
	'use strict';

	var ICON_USER = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4Zm0 2c-4 0-7.2 2.2-7.2 5v1.2h14.4V19c0-2.8-3.2-5-7.2-5Z"/></svg>';
	var ICON_LOCK = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M17 9V7a5 5 0 0 0-10 0v2H5.6A1.6 1.6 0 0 0 4 10.6v8.8A1.6 1.6 0 0 0 5.6 21h12.8a1.6 1.6 0 0 0 1.6-1.6v-8.8A1.6 1.6 0 0 0 18.4 9H17Zm-8 0V7a3 3 0 0 1 6 0v2H9Zm3 3.4a1.7 1.7 0 0 1 .9 3.1V18h-1.8v-2.5a1.7 1.7 0 0 1 .9-3.1Z"/></svg>';
	var ICON_KEY = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 3 6v6c0 5 3.8 9.4 9 10 5.2-.6 9-5 9-10V6l-9-4Zm0 5.5a2.2 2.2 0 0 1 2.2 2.2c0 .9-.5 1.6-1.2 2v3.1h-2v-3.1c-.7-.4-1.2-1.1-1.2-2A2.2 2.2 0 0 1 12 7.5Z"/></svg>';
	var ICON_EYE = '<svg viewBox="0 0 24 24" class="eye-open"><path fill="currentColor" d="M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7Zm0 11.2A4.2 4.2 0 1 1 12 7.8a4.2 4.2 0 0 1 0 8.4Zm0-1.8a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z"/></svg>' +
		'<svg viewBox="0 0 24 24" class="eye-off"><path fill="currentColor" d="m3.3 2 18.7 18.7-1.3 1.3-3.1-3.1A11.5 11.5 0 0 1 12 20c-5 0-9-4.5-10-7a13 13 0 0 1 4.2-4.9L2 3.3 3.3 2Zm5.1 7.2A4.2 4.2 0 0 0 12 16.2c.8 0 1.6-.2 2.2-.6l-1.5-1.5a2.4 2.4 0 0 1-3.2-3.2L8.4 9.2Zm3.6-4.2c5 0 9 4.5 10 7a13.4 13.4 0 0 1-2.9 3.7l-2.4-2.4A4.2 4.2 0 0 0 11 8.4L8.8 6.2A11 11 0 0 1 12 5Z"/></svg>';
	var ICON_ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 12h15m0 0-6-6m6 6-6 6"/></svg>';

	var HERO_HTML =
		'<aside class="argon-login-hero">' +
			'<div class="argon-login-hero-veil"></div>' +
			'<header class="argon-login-brand">' +
				'<svg class="mark" viewBox="0 0 24 24" aria-hidden="true">' +
					'<path fill="currentColor" d="M12 1.6 22.4 12 12 22.4 1.6 12z"/>' +
					'<path fill="#fff" d="M12 6.2 17.8 12 12 17.8 6.2 12z" opacity=".9"/>' +
				'</svg>' +
				'<span class="name">OpenWrt <em>LuCI</em></span>' +
				'<span class="avatar" aria-hidden="true">' + ICON_USER + '</span>' +
			'</header>' +
			'<div class="argon-login-slogan">' +
				'<h1>连接生活的<br>每一种可能</h1>' +
				'<p>让网络管理，简单从容</p>' +
				'<span class="rule"></span>' +
			'</div>' +
			'<div class="argon-login-device">' +
				'<span class="line"></span>' +
				'<span class="text"></span>' +
				'<span class="line"></span>' +
			'</div>' +
		'</aside>';

	var CARD_HEAD_HTML =
		'<div class="argon-login-card">' +
			'<div class="argon-login-badge">' +
				'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" d="M9.5 3v4M6.2 7h11.6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm2.8 6.2h.01M12 13.2h.01M15.2 13.2h.01"/></svg>' +
				'<span>路由器管理中心</span>' +
			'</div>' +
			'<h2>欢迎回来</h2>' +
			'<p class="argon-login-tip">请登录路由器管理后台，开启智能网络之旅</p>' +
		'</div>';

	var CARD_TAIL_HTML =
		'<div class="argon-login-features">' +
			'<div class="argon-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" d="M17.2 8.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Zm-10.4 6a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Zm10.4 6a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8ZM9 12l5.8-3.2M9 12l5.8 3.2"/></svg><span>稳定高效</span></div>' +
			'<div class="argon-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" d="M12 3 5 6v5.5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6l-7-3Zm-2.6 8.7 1.9 1.9 3.6-3.6"/></svg><span>安全可靠</span></div>' +
			'<div class="argon-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8.4-3c0 .5 0 1-.1 1.4l2 1.6-1.9 3.3-2.4-.9c-.7.6-1.5 1.1-2.4 1.4L15.3 22h-3.9l-.3-2.2c-.9-.3-1.7-.8-2.4-1.4l-2.4.9-1.9-3.3 2-1.6a9 9 0 0 1 0-2.8l-2-1.6 1.9-3.3 2.4.9c.7-.6 1.5-1.1 2.4-1.4L11.4 2h3.9l.3 2.2c.9.3 1.7.8 2.4 1.4l2.4-.9 1.9 3.3-2 1.6c.1.4.1.9.1 1.4Z"/></svg><span>智能管理</span></div>' +
		'</div>' +
		'<div class="argon-login-powered">Powered by OpenWrt</div>';

	function el(tag, cls) {
		var n = document.createElement(tag);
		if (cls) n.className = cls;
		return n;
	}

	function fieldsOf(form) {
		var list = [], groups = form.querySelectorAll('.input-container .input-group');
		for (var i = 0; i < groups.length; i++) {
			var input = groups[i].querySelector('input');
			if (input && list.indexOf(input) < 0) list.push(input);
			groups[i].parentNode && groups[i].parentNode.removeChild(groups[i]);
		}
		if (!list.length) {
			var loose = form.querySelectorAll('.input-container input');
			for (var j = 0; j < loose.length; j++) list.push(loose[j]);
		}
		return list;
	}

	function buildFields(form) {
		var inputs = fieldsOf(form);
		var wrap = el('div', 'argon-login-fields');

		inputs.forEach(function (input) {
			var kind = /user/i.test(input.id + ' ' + input.className) ? 'user'
			         : /pass/i.test(input.id + ' ' + input.className) ? 'pass' : 'other';
			var text = kind === 'user' ? '管理账号' : kind === 'pass' ? '管理密码'
			         : (input.getAttribute('placeholder') || input.name || '附加验证');

			var block = el('div', 'argon-field-block');
			var label = el('label', 'argon-field-label');
			if (input.id) label.setAttribute('for', input.id);
			label.textContent = text;

			var field = el('div', 'argon-field');
			var icon = el('span', 'argon-field-icon');
			icon.innerHTML = kind === 'user' ? ICON_USER : kind === 'pass' ? ICON_LOCK : ICON_KEY;

			var box = el('span', 'argon-input');
			input.placeholder = kind === 'user' ? '请输入管理账号'
			                  : kind === 'pass' ? '请输入管理密码' : text;
			box.appendChild(input);

			if (kind === 'pass') {
				var eye = el('button', 'argon-eye');
				eye.type = 'button';
				eye.setAttribute('aria-label', '显示密码');
				eye.setAttribute('aria-pressed', 'false');
				eye.innerHTML = ICON_EYE;
				eye.addEventListener('click', function () {
					var show = input.type === 'password';
					input.type = show ? 'text' : 'password';
					eye.setAttribute('aria-pressed', show ? 'true' : 'false');
					eye.classList.toggle('is-visible', show);
					input.focus();
				});
				box.appendChild(eye);
			}

			field.appendChild(icon);
			field.appendChild(box);
			block.appendChild(label);
			block.appendChild(field);
			wrap.appendChild(block);
		});

		return wrap;
	}

	function buildOptions(form, inputs) {
		var row = el('div', 'argon-login-row');
		var remember = el('label', 'argon-remember');
		var check = document.createElement('input');
		check.type = 'checkbox';
		check.id = 'argon-login-remember';
		var box = el('span', 'box');
		var txt = document.createElement('span');
		txt.textContent = '记住我';
		remember.appendChild(check);
		remember.appendChild(box);
		remember.appendChild(txt);

		var forgot = el('button', 'argon-forgot');
		forgot.type = 'button';
		forgot.textContent = '忘记密码?';

		row.appendChild(remember);
		row.appendChild(forgot);

		var tip = el('p', 'argon-forgot-tip');
		tip.hidden = true;
		tip.innerHTML = '忘记密码需要 SSH 登录设备后执行 <code>passwd</code> 重新设置，或长按 RESET 键恢复出厂。';

		forgot.addEventListener('click', function () { tip.hidden = !tip.hidden; });

		// 记住我：只缓存账号名，不缓存密码
		var KEY = 'argon.login.user';
		var userInput = inputs.filter(function (i) { return /user/i.test(i.id + ' ' + i.className); })[0];
		try {
			var saved = window.localStorage.getItem(KEY);
			if (saved && userInput) {
				if (!userInput.value) userInput.value = saved;
				check.checked = true;
			}
		} catch (e) {}

		form.addEventListener('submit', function () {
			try {
				if (check.checked && userInput && userInput.value)
					window.localStorage.setItem(KEY, userInput.value);
				else
					window.localStorage.removeItem(KEY);
			} catch (e) {}
		});

		var frag = document.createDocumentFragment();
		frag.appendChild(row);
		frag.appendChild(tip);
		return frag;
	}

	function buildSubmit(form) {
		var submit = form.querySelector('input[type=submit], button[type=submit]');
		var btn = document.createElement('button');
		btn.type = 'submit';
		btn.className = 'argon-login-submit';
		btn.innerHTML = '<span>登录管理中心</span>' + ICON_ARROW;
		if (submit && submit.parentNode)
			submit.parentNode.replaceChild(btn, submit);
		else
			form.appendChild(btn);
		return btn;
	}

	function enhance() {
		if (document.querySelector('.argon-login'))
			return;

		var page = document.querySelector('.login-page');
		if (!page) return;

		var form = page.querySelector('form.form-login');
		if (!form) return;

		// ---- 表单内部重构（保留所有 input 的 id / name / value / 提交行为）----
		var inputs = [];
		var fieldWrap = buildFields(form);
		inputs = [].slice.call(fieldWrap.querySelectorAll('input'));

		var container = form.querySelector('.input-container');
		if (container && container.parentNode)
			container.parentNode.removeChild(container);
		form.insertBefore(fieldWrap, form.firstChild);

		var options = buildOptions(form, inputs);
		var btn = buildSubmit(form);
		var holder = btn.parentNode;
		if (holder && holder !== form) {
			form.appendChild(btn);
			holder.parentNode && holder.parentNode.removeChild(holder);
		}
		form.insertBefore(options, btn);

		// ---- 页面骨架 ----
		var root = el('div', 'argon-login');
		root.innerHTML = HERO_HTML;

		var nameEl = root.querySelector('.argon-login-device .text');
		var brandEl = page.querySelector('.brand-text');
		var label = (brandEl && brandEl.textContent || '').trim() || location.hostname;
		if (nameEl) nameEl.textContent = label;

		var panel = el('main', 'argon-login-panel');
		panel.innerHTML = CARD_HEAD_HTML;
		var card = panel.querySelector('.argon-login-card');
		card.appendChild(form);                       // 表单整体搬进白卡
		card.insertAdjacentHTML('beforeend', CARD_TAIL_HTML);
		root.appendChild(panel);

		page.parentNode.insertBefore(root, page.nextSibling);
		page.style.display = 'none';
		document.body.classList.add('argon-login-ready');

		// 自动聚焦：有账号填密码，无账号填账号
		var u = form.querySelector('.cbi-input-user');
		var p = form.querySelector('.cbi-input-password');
		try {
			if (u && u.value && p) p.focus();
			else if (u) u.focus();
		} catch (e) {}
	}

	function start() {
		try {
			enhance();
		} catch (e) {
			// 失败就保持原生登录页，至少能登录
			if (window.console && console.warn)
				console.warn('[argon-login] 分栏布局跳过：', e);
		}
	}

	if (document.readyState === 'loading')
		document.addEventListener('DOMContentLoaded', start);
	else
		start();
})();
