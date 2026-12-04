'use strict';
'require view';
'require rpc';

/*
 * Pocket 2 首页：就是一张桌面。
 * 壁纸、时钟、四个快捷方式，别的都不放。
 * 壁纸用一层 fixed 的 div 画，滚动和重绘都不会丢。
 */

var callStatus = rpc.declare({ object: 'luci.pocket2', method: 'status' });
var callSetTheme = rpc.declare({ object: 'luci.pocket2', method: 'settheme', params: [ 't' ] });

var WEEK = [ '周日', '周一', '周二', '周三', '周四', '周五', '周六' ];
var SVG = 'http://www.w3.org/2000/svg';

var DOCK = [
	{ icon: 'wifi', label: '无线', path: [ 'admin', 'network', 'wireless' ] },
	{ icon: 'globe', label: '网络', path: [ 'admin', 'network', 'network' ] },
	{ icon: 'pulse', label: '状态', path: [ 'admin', 'status', 'overview' ] },
	{ icon: 'sliders', label: '系统', path: [ 'admin', 'system', 'system' ] }
];

var PATHS = {
	wifi: '<path d="M2.6 9.1a14 14 0 0 1 18.8 0"/><path d="M6.1 12.7a9 9 0 0 1 11.8 0"/><path d="M9.5 16.2a4.6 4.6 0 0 1 5 0"/><circle cx="12" cy="19.6" r="1.05" fill="currentColor" stroke="none"/>',
	globe: '<circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8"/><path d="M12 3.6c2.3 2.4 3.5 5.2 3.5 8.4s-1.2 6-3.5 8.4c-2.3-2.4-3.5-5.2-3.5-8.4S9.7 6 12 3.6z"/>',
	pulse: '<path d="M3 12.4h3.6L9 6.2l3.6 11.6 2.4-5.4H21"/>',
	sliders: '<path d="M4 7.2h8.2M16.4 7.2H20M4 12h3.4M11.6 12H20M4 16.8h7.2M15.4 16.8H20"/><circle cx="14.3" cy="7.2" r="2"/><circle cx="9.5" cy="12" r="2"/><circle cx="13.3" cy="16.8" r="2"/>',
	grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'
};

function icon(name, size) {
	var s = document.createElementNS(SVG, 'svg');
	s.setAttribute('viewBox', '0 0 24 24');
	s.setAttribute('width', size || 24);
	s.setAttribute('height', size || 24);
	s.setAttribute('fill', 'none');
	s.setAttribute('stroke', 'currentColor');
	s.setAttribute('stroke-width', '1.7');
	s.setAttribute('stroke-linecap', 'round');
	s.setAttribute('stroke-linejoin', 'round');
	s.setAttribute('aria-hidden', 'true');
	s.innerHTML = PATHS[name] || '';
	return s;
}

var WMO = {
	0: [ '\u2600', '\u6674' ], 1: [ '\ud83c\udf24', '\u6674\u95f4\u591a\u4e91' ], 2: [ '\u26c5', '\u591a\u4e91' ], 3: [ '\u2601', '\u9634' ],
	45: [ '\ud83c\udf2b', '\u96fe' ], 48: [ '\ud83c\udf2b', '\u96fe\u51c7' ],
	51: [ '\ud83c\udf26', '\u6bdb\u6bdb\u96e8' ], 53: [ '\ud83c\udf26', '\u6bdb\u6bdb\u96e8' ], 55: [ '\ud83c\udf27', '\u6bdb\u6bdb\u96e8' ],
	56: [ '\ud83c\udf27', '\u51bb\u96e8' ], 57: [ '\ud83c\udf27', '\u51bb\u96e8' ],
	61: [ '\ud83c\udf27', '\u5c0f\u96e8' ], 63: [ '\ud83c\udf27', '\u4e2d\u96e8' ], 65: [ '\ud83c\udf27', '\u5927\u96e8' ],
	66: [ '\ud83c\udf27', '\u51bb\u96e8' ], 67: [ '\ud83c\udf27', '\u51bb\u96e8' ],
	71: [ '\ud83c\udf28', '\u5c0f\u96ea' ], 73: [ '\ud83c\udf28', '\u4e2d\u96ea' ], 75: [ '\u2744', '\u5927\u96ea' ], 77: [ '\u2744', '\u96ea\u7c92' ],
	80: [ '\ud83c\udf26', '\u9635\u96e8' ], 81: [ '\ud83c\udf26', '\u9635\u96e8' ], 82: [ '\u26c8', '\u5f3a\u9635\u96e8' ],
	85: [ '\ud83c\udf28', '\u9635\u96ea' ], 86: [ '\ud83c\udf28', '\u9635\u96ea' ],
	95: [ '\u26c8', '\u96f7\u9635\u96e8' ], 96: [ '\u26c8', '\u96f7\u9635\u96e8' ], 99: [ '\u26c8', '\u96f7\u9635\u96e8' ]
};

function fillWeather(box, wx) {
	if (!wx || typeof wx.t !== 'number') return;
	var w = WMO[wx.code] || [ '\u2601', '' ];
	box.textContent = '';
	box.appendChild(E('span', { 'class': 'w-ic' }, [ w[0] ]));
	box.appendChild(E('span', { 'class': 'w-t' }, [ wx.t + '\u00b0' ]));
	if (w[1]) box.appendChild(E('span', { 'class': 'w-d' }, [ w[1] ]));
	box.title = (w[1] ? w[1] + ' ' : '') + wx.t + '\u00b0C';
	box.hidden = false;
}

function clockText() {
	var d = new Date();
	return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
}

function dateText() {
	var d = new Date();
	return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEK[d.getDay()];
}

function duration(sec) {
	sec = Math.max(0, Math.floor(sec || 0));
	var d = Math.floor(sec / 86400);
	var h = Math.floor((sec % 86400) / 3600);
	var m = Math.floor((sec % 3600) / 60);
	if (d > 0) return d + ' 天 ' + h + ' 小时';
	if (h > 0) return h + ' 小时 ' + m + ' 分';
	return m + ' 分钟';
}

return view.extend({
	load: function () {
		return callStatus().catch(function () { return null; });
	},

	render: function (data) {
		/* 主题还不是 Pocket2（从官方界面的「回到桌面」进来，或者根路径
		   被 menu order 带过来）。这里不渲染白板，直接把主题切回去再刷新 ——
		   等于这个入口本身就能完成"切回来"。切不动才退回官方概览。 */
		if (!document.body.classList.contains('p2-body')) {
			callSetTheme('pocket2').then(function (r) {
				if (r && r.ok) { window.location.reload(); return; }
				window.location.replace(
					window.location.pathname.replace(/\/admin\/(services\/)?pocket2.*$/, '/admin/argon-home'));
			}, function () {
				window.location.replace(
					window.location.pathname.replace(/\/admin\/(services\/)?pocket2.*$/, '/admin/argon-home'));
			});
			return E([]);
		}

		var d = data || {};
		var sys = d.system || {};

		/* 时钟：先写一次，之后每分钟对一次，不做任何动画 */
		var clock = E('div', { 'class': 'p2-clock', 'id': 'p2-clock' }, [ clockText() ]);

		/* 天气跟在时钟右边，取不到就整个隐藏 */
		var weather = E('div', { 'class': 'p2-weather', 'id': 'p2-weather' }, []);
		weather.hidden = true;
		fillWeather(weather, d.weather);

		var clockRow = E('div', { 'class': 'p2-clock-row' }, [ clock, weather ]);
		window.setTimeout(function () {
			var timer = window.setInterval(function () {
				var n = document.getElementById('p2-clock');
				if (!n) { window.clearInterval(timer); return; }
				n.textContent = clockText();
			}, 60000);
		}, 1000);

		var menu = E('button', {
			'type': 'button',
			'class': 'p2-desk-menu',
			'id': 'p2-menu',
			'aria-label': '全部功能'
		}, [ icon('grid', 20) ]);

		/* 服务端万一把首页判成了内页，这里兜一层：桌面就是桌面 */
		document.body.classList.add('p2-desk-on');


		return E('div', { 'class': 'p2-desk' }, [
			(function () {
				const w = E('div', { 'class': 'p2-wall', 'aria-hidden': 'true' });
				const cfg = window.P2CFG;
				if (cfg && cfg.wall && cfg.wall !== 'wallpaper.jpg') {
					const base = window.P2BASE || '/luci-static/pocket2';
					w.style.backgroundImage = 'url("' + base + '/wall/' + cfg.wall + '")';
				}
				return w;
			})(),
			menu,
			clockRow,
			E('div', { 'class': 'p2-date' }, [ dateText() ]),
			E('div', { 'class': 'p2-sub' }, [
				data ? ((d.hostname || 'LuCI') + ' · 已运行 ' + duration(d.uptime)) : '读不到状态数据'
			]),
			E('div', { 'class': 'p2-desk-foot' }, [
				(sys.distro || 'OpenWrt') + (sys.revision ? ' ' + sys.revision : '')
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
