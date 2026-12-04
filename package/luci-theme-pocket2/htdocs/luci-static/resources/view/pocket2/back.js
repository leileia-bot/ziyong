'use strict';
'require view';
'require rpc';
'require ui';

/*
 * 官方主题里的"切回 Pocket2"入口。
 * 这里没有 Pocket2 的样式，只放一行字，真正的活是改成 uci 的
 * mediaurlbase 再跳回桌面 —— 前端没权限写 uci，交给 rpcd。
 */

var callSetTheme = rpc.declare({
	object: 'luci.pocket2',
	method: 'settheme',
	params: [ 't' ]
});

return view.extend({
	render: function () {
		/* 已经在 Pocket2 里了（比如直接敲根地址），没必要再走一趟后端 */
		if (document.body.classList.contains('p2-body')) {
			window.location.replace(L.url('admin', 'services', 'pocket2', 'home'));
			return E([]);
		}

		var box = E('div', { 'class': 'cbi-section' }, [
			E('p', {}, [ '正在切回 Pocket2 …' ])
		]);

		callSetTheme('pocket2').then(function (r) {
			if (r && r.ok) {
				window.location.replace(L.url('admin', 'services', 'pocket2', 'home'));
				return;
			}
			box.appendChild(E('p', { 'class': 'alert-message warning' },
				[ '切不回来：' + ((r && r.msg) || '后端没给原因') ]));
		}, function (e) {
			box.appendChild(E('p', { 'class': 'alert-message warning' },
				[ '切不回来：' + (e && e.message ? e.message : e) ]));
		});

		return box;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
