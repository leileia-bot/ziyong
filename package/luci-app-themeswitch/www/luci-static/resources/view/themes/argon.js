'use strict';
'require view';
'require rpc';
'require ui';

var callSet = rpc.declare({
	object: 'luci.themeswitch',
	method: 'set',
	params: [ 'media' ],
	expect: { '': {} }
});

return view.extend({
	load: function() {
		return callSet('/luci-static/argon').catch(function() { return null; });
	},

	render: function(res) {
		if (res && res.ok) {
			window.location.replace(L.url('admin', 'argon-home'));
			return E('p', { 'class': 'spinning' }, '正在切换到 Argon…');
		}

		ui.addNotification(null, E('p', {}, '切换失败：' + ((res && res.msg) || '后端无响应')), 'error');
		return E('p', {}, '切换失败，请重试。');
	}
});
