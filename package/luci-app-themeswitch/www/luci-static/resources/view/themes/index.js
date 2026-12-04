'use strict';
'require view';
'require ui';

var THEMES = [
	{ id: 'argon',   name: 'Argon',   desc: '雪山夜色 · 深色玻璃 · 两栏登录页' },
	{ id: 'pocket2', name: 'Pocket2', desc: '深空黑紫 · 手机 App 式桌面 · 宫格' }
];

return view.extend({
	render: function() {
		var self = this;

		function card(t) {
			return E('div', { 'class': 'cbi-section' }, [
				E('h3', {}, t.name),
				E('p', {}, t.desc),
				E('button', {
					'type': 'button',
					'class': 'cbi-button cbi-button-action',
					'click': function() {
						window.location.href = L.url('admin', 'themes', t.id);
					}
				}, '切换到 ' + t.name)
			]);
		}

		return E('div', {}, [
			E('h2', {}, '主题'),
			E('p', { 'class': 'cbi-section-descr' },
				'两套主题共存，同一时刻只有一套生效。切换后会自动回到首页。'),
			E('div', {}, THEMES.map(card)),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', {}, '外观设置'),
				E('button', {
					'type': 'button',
					'class': 'cbi-button',
					'click': function() {
						window.location.href = L.url('admin', 'themes', 'argon-config');
					}
				}, 'Argon 设置')
			])
		]);
	}
});
