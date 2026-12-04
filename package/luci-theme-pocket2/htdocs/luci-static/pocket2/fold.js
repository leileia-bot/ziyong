/*
 * Pocket 2 —— 内页折叠。
 *
 * 系统页一张卡里有二十多项，滑很久。这里做两层收起：
 *   1. 卡片标题可以点，整块收起，标题右侧有个小箭头
 *   2. 一张卡超过 8 项时，后面的先藏起来，底下给「展开其余 N 项」
 *
 * 状态按页面路径存 localStorage，刷新和来回切页都记得住。
 * 桌面页不参与（那页是另一套布局）。
 */
(function () {
	'use strict';

	var doc = document;
	var FOLD_KEY = 'p2.fold';
	var FOLD_LIMIT = 8;

	function $(sel, root) { return (root || doc).querySelector(sel); }

	function el(tag, cls, text) {
		var n = doc.createElement(tag);
		if (cls) n.className = cls;
		if (text != null) n.textContent = text;
		return n;
	}

	function foldStore() {
		try { return JSON.parse(localStorage.getItem(FOLD_KEY)) || {}; } catch (e) { return {}; }
	}

	function foldMark(key, field, val) {
		var all = foldStore();
		var s = all[key] || {};
		s[field] = val;
		all[key] = s;
		try { localStorage.setItem(FOLD_KEY, JSON.stringify(all)); } catch (e) { /* 隐私模式就算了 */ }
	}

	function initFold() {
		var main = $('.p2-main');
		if (!main || doc.body.classList.contains('p2-desk-on')) return;

		var key = location.pathname;
		var st = foldStore()[key] || {};
		var secs = main.querySelectorAll('.cbi-section');

		Array.prototype.forEach.call(secs, function (sec, si) {
			if (sec.getAttribute('data-p2f')) return;
			sec.setAttribute('data-p2f', '1');

			var head = sec.querySelector(':scope > h3, :scope > legend');
			if (head) {
				sec.classList.add('is-foldable');
				if (st['s' + si] === 0) sec.classList.add('is-collapsed');
				head.addEventListener('click', function () {
					var opening = sec.classList.contains('is-collapsed');
					sec.classList.toggle('is-collapsed', !opening);
					foldMark(key, 's' + si, opening ? 1 : 0);
				});
			}

			var rows = Array.prototype.filter.call(sec.querySelectorAll('.cbi-value'), function (r) {
				return !r.closest('table');
			});
			if (rows.length <= FOLD_LIMIT) return;

			var open = st['r' + si] === 1;

			function paint() {
				for (var i = FOLD_LIMIT; i < rows.length; i++)
					rows[i].classList.toggle('p2-row-off', !open);
			}

			var btn = el('button', 'p2-more', '');
			btn.type = 'button';

			function label() {
				btn.textContent = open ? '收起' : '展开其余 ' + (rows.length - FOLD_LIMIT) + ' 项';
			}

			btn.addEventListener('click', function () {
				open = !open;
				paint();
				label();
				foldMark(key, 'r' + si, open ? 1 : 0);
			});

			paint();
			label();
			sec.appendChild(btn);
		});
	}

	function watch() {
		initFold();
		if (watch.on) return;
		watch.on = 1;
		var main = $('.p2-main');
		if (!main) return;
		var t = null;
		new MutationObserver(function () {
			clearTimeout(t);
			t = setTimeout(initFold, 180);
		}).observe(main, { childList: true, subtree: true });
	}

	if (doc.readyState === 'loading')
		doc.addEventListener('DOMContentLoaded', watch);
	else
		watch();
})();
