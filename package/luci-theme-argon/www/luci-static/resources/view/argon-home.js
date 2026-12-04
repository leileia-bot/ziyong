'require view';
'require rpc';

/* -------------------------------------------------------------------------
 * Argon Aurora — 首页看板（admin/argon-home）
 * 视觉按设计稿 1:1 复刻：雪山 hero + 5 指标卡 + 流量趋势 / 端口状态 / 在线设备
 * 数据来自 rpcd 的 luci.argon dashboard，全部是本机真实值
 * ---------------------------------------------------------------------- */

var callDashboard = rpc.declare({
	object: 'luci.argon',
	method: 'dashboard',
	expect: {}
});

// 主题静态资源根（与模板里的 media 一致）
var IMG_BASE = '/luci-static/argon/img/';

var SVG_NS = 'http://www.w3.org/2000/svg';

function S(name, attrs, children) {
	var el = document.createElementNS(SVG_NS, name);
	for (var k in attrs) {
		if (attrs[k] != null)
			el.setAttribute(k, attrs[k]);
	}
	(children || []).forEach(function (c) { if (c) el.appendChild(c); });
	return el;
}

function pad2(n) { return (n < 10 ? '0' : '') + n; }

function fmtUptime(sec) {
	sec = Math.max(0, parseInt(sec) || 0);
	var d = Math.floor(sec / 86400),
	    h = Math.floor(sec % 86400 / 3600),
	    m = Math.floor(sec % 3600 / 60);
	return { d: d, h: h, m: m };
}

function fmtMbps(bytesPerSec) {
	var v = (bytesPerSec || 0) * 8 / 1e6;
	return v >= 100 ? v.toFixed(0) : (v >= 10 ? v.toFixed(1) : v.toFixed(2));
}

function fmtMB(kb) {
	var mb = (parseInt(kb) || 0) / 1024;
	return mb >= 1024 ? (mb / 1024).toFixed(1) + 'GB' : Math.round(mb) + 'MB';
}

function fmtLease(exp) {
	var left = (parseInt(exp) || 0) - Math.floor(Date.now() / 1000);
	if (left <= 0) return '已过期';
	var d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600);
	if (d > 0) return d + ' 天 ' + pad2(h) + ':' + pad2(Math.floor(left % 3600 / 60));
	return Math.floor(left / 3600) + ' 小时 ' + pad2(Math.floor(left % 3600 / 60)) + ' 分';
}

function guessType(host) {
	var h = (host || '').toLowerCase();
	if (/iphone|ipad|ios|redmi|mi\s?\d|honor|oppo|vivo|pixel|galaxy|手机/.test(h)) return '手机';
	if (/macbook|mac-|imac/.test(h)) return '笔记本';
	if (/laptop|notebook|thinkpad|book/.test(h)) return '笔记本';
	if (/pc|desktop|win|电脑/.test(h)) return '电脑';
	if (/nas|synology|qnap|存储/.test(h)) return '存储';
	if (/tv|television|appletv|电视/.test(h)) return '电视';
	if (/switch|交换机/.test(h)) return '交换机';
	if (/router|gateway|openwrt|网关/.test(h)) return '网关';
	if (/cam|ipc|摄像/.test(h)) return '摄像';
	if (/print|打印/.test(h)) return '打印机';
	return '终端';
}

function deviceIcon(type) {
	var d = {
		'网关': 'M3 5h18v5H3zM3 14h18v5H3zM6 7.5h.01M6 16.5h.01',
		'电脑': 'M3 5h18v11H3zM8 19h8M12 16v3',
		'笔记本': 'M4 6h16v9H4zM2 18h20',
		'手机': 'M8 3h8v18H8zM11 18h2',
		'电视': 'M3 5h18v11H3zM8 20h8',
		'存储': 'M4 4h16v5H4zM4 11h16v5H4zM4 18h16v2H4z',
		'交换机': 'M3 8h18v8H3zM7 12h2M11 12h2M15 12h2',
		'摄像': 'M4 7h11v10H4zM15 11l5-3v8l-5-3',
		'打印机': 'M6 9V3h12v6M4 9h16v8h-4v4H8v-4H4z',
		'终端': 'M3 5h18v14H3zM7 10l2 2-2 2M12 14h4'
	}[type] || 'M3 5h18v14H3zM7 10l2 2-2 2M12 14h4';

	return S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
		stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round',
		'stroke-linejoin': 'round' }, [ S('path', { d: d }) ]);
}

/* ---------------------------------------------------------------- 曲线 */

function smoothPath(pts) {
	if (!pts.length) return '';
	if (pts.length === 1) return 'M' + pts[0][0] + ',' + pts[0][1];
	var d = 'M' + pts[0][0] + ',' + pts[0][1];
	for (var i = 1; i < pts.length - 1; i++) {
		var xc = (pts[i][0] + pts[i + 1][0]) / 2,
		    yc = (pts[i][1] + pts[i + 1][1]) / 2;
		d += ' Q' + pts[i][0] + ',' + pts[i][1] + ' ' + xc + ',' + yc;
	}
	var last = pts[pts.length - 1], prev = pts[pts.length - 2];
	d += ' Q' + prev[0] + ',' + prev[1] + ' ' + last[0] + ',' + last[1];
	return d;
}

function niceStep(v) {
	if (v <= 0) return 1;
	var exp = Math.pow(10, Math.floor(Math.log10(v))),
	    f = v / exp;
	var nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
	return nice * exp;
}

function niceMax(v) {
	var step = niceStep(v / 4);
	return step * 4;
}

function buildChart(rxPoints, txPoints, labels) {
	var W = 700, H = 260, L = 44, R = 12, T = 14, B = 34;
	var iw = W - L - R, ih = H - T - B;
	var maxV = 1;
	rxPoints.concat(txPoints).forEach(function (p) { if (p[1] > maxV) maxV = p[1]; });
	maxV = niceMax(maxV * 1.15);

	function px(i, n) { return L + (n <= 1 ? iw / 2 : iw * i / (n - 1)); }
	function py(v) { return T + ih - ih * Math.min(v, maxV) / maxV; }

	var kids = [];

	var defs = S('defs', {}, [
		S('linearGradient', { id: 'ahFillRx', x1: '0', y1: '0', x2: '0', y2: '1' }, [
			S('stop', { offset: '0', 'stop-color': '#2f7cf6', 'stop-opacity': '.26' }),
			S('stop', { offset: '1', 'stop-color': '#2f7cf6', 'stop-opacity': '0' })
		]),
		S('linearGradient', { id: 'ahFillTx', x1: '0', y1: '0', x2: '0', y2: '1' }, [
			S('stop', { offset: '0', 'stop-color': '#22b8a6', 'stop-opacity': '.18' }),
			S('stop', { offset: '1', 'stop-color': '#22b8a6', 'stop-opacity': '0' })
		])
	]);
	kids.push(defs);

	for (var g = 0; g <= 4; g++) {
		var y = T + ih * g / 4;
		kids.push(S('line', { x1: L, y1: y, x2: W - R, y2: y,
			stroke: g === 4 ? '#dfe6f1' : '#eef2f8', 'stroke-width': 1 }));
		var label = maxV * (4 - g) / 4;
		kids.push(S('text', { x: L - 10, y: y + 4, 'text-anchor': 'end',
			'font-size': 11, fill: '#93a1b5' },
			[ document.createTextNode(String(Math.round(label * 10) / 10)) ]));
	}

	var n = Math.max(rxPoints.length, txPoints.length);
	var rxPath = [], txPath = [];
	for (var i = 0; i < rxPoints.length; i++)
		rxPath.push([px(i, n), py(rxPoints[i][1])]);
	for (var j = 0; j < txPoints.length; j++)
		txPath.push([px(j, n), py(txPoints[j][1])]);

	if (rxPath.length) {
		var areaRx = smoothPath(rxPath) + ' L' + rxPath[rxPath.length - 1][0] + ',' + (T + ih) +
			' L' + rxPath[0][0] + ',' + (T + ih) + ' Z';
		kids.push(S('path', { d: areaRx, fill: 'url(#ahFillRx)', stroke: 'none' }));
		kids.push(S('path', { d: smoothPath(rxPath), fill: 'none', stroke: '#2f7cf6',
			'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
	}
	if (txPath.length) {
		var areaTx = smoothPath(txPath) + ' L' + txPath[txPath.length - 1][0] + ',' + (T + ih) +
			' L' + txPath[0][0] + ',' + (T + ih) + ' Z';
		kids.push(S('path', { d: areaTx, fill: 'url(#ahFillTx)', stroke: 'none' }));
		kids.push(S('path', { d: smoothPath(txPath), fill: 'none', stroke: '#22b8a6',
			'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
	}
	if (rxPath.length) {
		var lastRx = rxPath[rxPath.length - 1];
		kids.push(S('circle', { cx: lastRx[0], cy: lastRx[1], r: 3.4, fill: '#fff',
			stroke: '#2f7cf6', 'stroke-width': 2 }));
	}

	(labels || []).forEach(function (text, k, arr) {
		var x = L + (arr.length <= 1 ? iw / 2 : iw * k / (arr.length - 1));
		kids.push(S('text', { x: x, y: H - 10, 'text-anchor': k === 0 ? 'start' :
			(k === arr.length - 1 ? 'end' : 'middle'), 'font-size': 11, fill: '#93a1b5' },
			[ document.createTextNode(text) ]));
	});

	return S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'ah-chart-svg',
		preserveAspectRatio: 'none' }, kids);
}

function buildSpark(values, color) {
	var W = 84, H = 30, pad = 3;
	var max = 1;
	values.forEach(function (v) { if (v > max) max = v; });
	var pts = values.map(function (v, i) {
		return [ pad + (W - 2 * pad) * (values.length <= 1 ? 0.5 : i / (values.length - 1)),
			H - pad - (H - 2 * pad) * (v / max) ];
	});
	return S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'ah-spark' }, [
		S('path', { d: smoothPath(pts), fill: 'none', stroke: color, 'stroke-width': 1.8,
			'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
	]);
}

/* ---------------------------------------------------------------- 数据整理 */

function parseSamples(str) {
	if (!str) return [];
	return str.split(',').map(function (row) {
		var p = row.split(':');
		return { t: parseInt(p[0]) || 0, rx: parseInt(p[1]) || 0, tx: parseInt(p[2]) || 0 };
	}).filter(function (s) { return s.t > 0; }).sort(function (a, b) { return a.t - b.t; });
}

function toRates(samples) {
	var out = [];
	for (var i = 1; i < samples.length; i++) {
		var dt = samples[i].t - samples[i - 1].t;
		if (dt <= 0) continue;
		out.push({
			t: samples[i].t,
			rxBps: Math.max(0, (samples[i].rx - samples[i - 1].rx) / dt),
			txBps: Math.max(0, (samples[i].tx - samples[i - 1].tx) / dt)
		});
	}
	return out;
}

function bucket(rows, spanSec, buckets, key) {
	var now = Math.floor(Date.now() / 1000);
	var start = now - spanSec;
	var size = spanSec / buckets;
	var out = [];
	for (var i = 0; i < buckets; i++) out.push({ sum: 0, n: 0, t: start + size * (i + 0.5) });
	rows.forEach(function (r) {
		if (r.t < start) return;
		var idx = Math.min(buckets - 1, Math.floor((r.t - start) / size));
		out[idx].sum += r[key];
		out[idx].n++;
	});
	return out.map(function (b) {
		return { t: b.t, v: (b.n ? b.sum / b.n : 0) * 8 / 1e6 };
	});
}

function seriesForRates(rates, range) {
	var now = Math.floor(Date.now() / 1000);
	if (range === '7d') {
		return { rx: bucket(rates, 7 * 86400, 7, 'rxBps'), tx: bucket(rates, 7 * 86400, 7, 'txBps'),
			labels: buildDayLabels(7) };
	}
	if (range === '30d') {
		return { rx: bucket(rates, 30 * 86400, 15, 'rxBps'), tx: bucket(rates, 30 * 86400, 15, 'txBps'),
			labels: buildDayLabels(15) };
	}
	var rows = rates.filter(function (r) { return r.t > now - 86400; });
	// 最多 120 个点，保持曲线顺滑
	var step = Math.max(1, Math.ceil(rows.length / 120));
	var rx = [], tx = [];
	for (var i = 0; i < rows.length; i += step) {
		var accR = 0, accT = 0, n = 0;
		for (var j = i; j < Math.min(i + step, rows.length); j++) {
			accR += rows[j].rxBps; accT += rows[j].txBps; n++;
		}
		rx.push({ t: rows[i].t, v: accR / n * 8 / 1e6 });
		tx.push({ t: rows[i].t, v: accT / n * 8 / 1e6 });
	}
	return { rx: rx, tx: tx, labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'] };
}

function buildDayLabels(n) {
	var out = [];
	var now = new Date();
	for (var i = n - 1; i >= 0; i--) {
		var d = new Date(now.getTime() - i * 86400000);
		out.push((d.getMonth() + 1) + '/' + d.getDate());
	}
	return out;
}

/* ---------------------------------------------------------------- 视图 */

return view.extend({
	range: '24h',

	load: function () {
		/* 当前不是 Argon 主题时（比如 Pocket2），这套看板会塌版，
		   直接交给 Pocket2 自己的桌面 */
		var media = (typeof L !== 'undefined' && L.env && L.env.media) || '';
		if (media.indexOf('/luci-static/argon') < 0) {
			window.location.replace(L.url('admin', 'themes', 'pocket2'));
			return Promise.resolve({});
		}

		return callDashboard().then(function (d) {
			return d;
		}, function (err) {
			return { __rpc_error: (err && (err.message || err)) || 'rpc-failed' };
		});
	},

	render: function (data) {
		var self = this;
		this.data = data || {};

		var noData = !data || !data.uptime || !!data.__rpc_error;

		var up = fmtUptime(this.data.uptime);
		var cpus = this.data.cpus || 1;
		var load = parseFloat((this.data.loadavg || '0').split(' ')[0]) || 0;
		var cpuPct = Math.max(0, Math.min(100, Math.round(load / cpus * 100)));
		var temp = parseInt(this.data.temp) || 0;
		var tempWifi = parseInt(this.data.temp_wifi) || 0;
		var tempWifi2 = parseInt(this.data.temp_wifi2) || 0;
		var tempWifi5 = parseInt(this.data.temp_wifi5) || 0;
		var memAvail = parseInt(this.data.mem_avail) || 0;
		var memBuf = parseInt(this.data.mem_buffered) || 0;
		var memCache = parseInt(this.data.mem_cached) || 0;
		var swapTotal = parseInt(this.data.swap_total) || 0;
		var swapUsed = parseInt(this.data.swap_used) || 0;
		var tempLevel = temp > 0 ? (temp < 55 ? '散热正常' : temp < 72 ? '温度偏高' : '温度过高') : '未找到温度传感器';
		var wifiParts = [];
		if (tempWifi2 > 0) wifiParts.push('2.4G ' + tempWifi2 + '°');
		if (tempWifi5 > 0) wifiParts.push('5G ' + tempWifi5 + '°');
		if (!wifiParts.length && tempWifi > 0) wifiParts.push('WiFi ' + tempWifi + '°');
		var memPct = parseInt(this.data.mem_pct) || 0;

		var rxMbps = fmtMbps(this.data.wan_rx_rate);
		var txMbps = fmtMbps(this.data.wan_tx_rate);

		var samples = parseSamples(this.data.traffic);
		this.rates = toRates(samples);
		var sparkRx = this.rates.slice(-14).map(function (r) { return r.rxBps; });
		var sparkTx = this.rates.slice(-14).map(function (r) { return r.txBps; });
		if (sparkRx.length < 2) { sparkRx = [0, 0]; sparkTx = [0, 0]; }

		var ports = this.data.ports || [];
		var upPorts = ports.filter(function (p) { return p.link; });
		var lanPorts = ports.filter(function (p) { return p.role !== 'wan'; });
		var lanUp = lanPorts.filter(function (p) { return p.link; });
		var devices = (this.data.devices || []).filter(function (d) {
			return d.ip && d.ip !== '0.0.0.0';
		});
		var wlMacs = (this.data.wireless || '').toLowerCase().split(/\s+/).filter(function (x) { return !!x; });

		var heroChildren = [
			E('img', { class: 'ah-hero-bg', src: IMG_BASE + 'home-hero.webp', alt: '',
				onerror: function (ev) { ev.currentTarget.style.display = 'none'; } }),
			E('div', { class: 'ah-hero-veil' })
		];

		/* ---- hero 主信息 ---- */
		var heroMain = E('div', { class: 'ah-hero-main' }, [
			E('div', { class: 'ah-hero-brand' }, [
				E('h1', {}, [ 'OpenWrt' ]),
				E('p', { class: 'ah-hero-slogan' }, [ '高性能 · 稳定 · 自由' ])
			]),
			E('div', { class: 'ah-hero-uptime' }, [
				E('span', { class: 'ah-hero-uptime-icon' }, [
					S('svg', { viewBox: '0 0 24 24', width: 34, height: 34, fill: 'none',
						stroke: 'currentColor', 'stroke-width': 1.4 }, [
						S('circle', { cx: 12, cy: 12, r: 9 }),
						S('path', { d: 'M3 12h18M12 3c2.6 2.6 4 5.7 4 9s-1.4 6.4-4 9c-2.6-2.6-4-5.7-4-9s1.4-6.4 4-9z' })
					])
				]),
				E('div', {}, [
					E('span', { class: 'ah-hero-uptime-label' }, [ '路由器在线时长' ]),
					E('div', { class: 'ah-hero-uptime-value' }, [
						E('b', {}, [ String(up.d) ]), E('i', {}, [ '天' ]),
						E('b', {}, [ String(up.h) ]), E('i', {}, [ '小时' ]),
						E('b', {}, [ String(up.m) ]), E('i', {}, [ '分' ])
					])
				])
			])
		]);

		var chips = [
			[ '系统', 'admin/status/overview' ],
			[ '网络', 'admin/network/network' ],
			[ '无线', 'admin/network/wireless' ],
			[ '防火墙', 'admin/network/firewall' ],
			[ '终端', 'admin/network/dhcp' ]
		].map(function (c) {
			return E('a', { class: 'ah-chip', href: L.url(c[1]) }, [
				E('span', { class: 'ah-chip-dot' }), c[0]
			]);
		});
		chips.push(E('a', { class: 'ah-chip ah-chip-more', href: L.url('admin/status/overview') }, [ '···' ]));

		heroChildren.push(heroMain);
		heroChildren.push(E('div', { class: 'ah-hero-chips' }, chips));

		/* ---- hero 下方：平台信息 ---- */
		var metaItems = [
			[ '型号', (this.data.model || '').trim() ],
			[ '架构', (this.data.arch || '').trim() ],
			[ '平台', (this.data.target || '').trim() ],
			[ '内核', (this.data.kernel || '').trim() ]
		].filter(function (x) { return !!x[1]; });
		var metaNodes = [];
		metaItems.forEach(function (x, i) {
			if (i) metaNodes.push(E('span', { class: 'ah-meta-sep' }, [ '·' ]));
			metaNodes.push(E('span', { class: 'ah-meta-item' }, [ E('i', {}, [ x[0] ]), x[1] ]));
		});
		if (metaNodes.length)
			heroChildren.push(E('div', { class: 'ah-hero-meta' }, metaNodes));
		heroChildren.push(E('div', { class: 'ah-hero-motto' }, [ '连接世界 · 掌控未来' ]));
		heroChildren.push(E('div', { class: 'ah-hero-status' }, [
			E('span', { class: 'ah-hero-status-icon' }, [
				S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
					stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, [
					S('path', { d: 'm5 12.5 4.5 4.5L19 7.5' })
				])
			]),
			E('div', {}, [
				E('b', {}, [ '运行正常' ]),
				E('span', {}, [ (this.data.dist || 'OpenWrt').trim() ]),
				E('span', {}, [ this.data.revision || '' ])
			])
		]));

		var hero = E('section', { class: 'ah-hero' }, heroChildren);

		/* ---- 指标卡 ---- */
		function metricCard(opts) {
			return E('div', { class: 'ah-metric' }, [
				E('div', { class: 'ah-metric-head' }, [
					E('span', { class: 'ah-metric-icon' }, [ opts.icon && opts.icon.cloneNode ? opts.icon.cloneNode(true) : opts.icon ]),
					E('span', { class: 'ah-metric-title' }, [ opts.title ])
				]),
				E('div', { class: 'ah-metric-body' }, [
					E('div', { class: 'ah-metric-value' }, opts.value),
					opts.spark ? opts.spark : null
				]),
				opts.bar != null ? E('div', { class: 'ah-bar' }, [
					E('span', { style: 'width:' + Math.min(100, opts.bar) + '%' })
				]) : null,
				opts.split ? E('div', { class: 'ah-metric-split' }, opts.split) : null,
				E('div', { class: 'ah-metric-foot' }, (opts.foot || []).map(function (f) {
					return (typeof f === 'string') ? E('span', {}, [ f ]) : f;
				}))
			]);
		}

		var cpuIcon = S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
			stroke: 'currentColor', 'stroke-width': 1.5 }, [
			S('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2 }),
			S('path', { d: 'M10 3v3M14 3v3M10 18v3M14 18v3M3 10h3M3 14h3M18 10h3M18 14h3' })
		]);
		var tempIcon = S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
			stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, [
			S('path', { d: 'M10 13.5V5.6a2.2 2.2 0 1 1 4.4 0v7.9a4.3 4.3 0 1 1-4.4 0Z' }),
			S('path', { d: 'M12.2 9.5v4.6' })
		]);
		var memIcon = S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
			stroke: 'currentColor', 'stroke-width': 1.5 }, [
			S('rect', { x: 3, y: 7, width: 18, height: 10, rx: 2 }),
			S('path', { d: 'M7 17v3M12 17v3M17 17v3M7 10h10' })
		]);
		var wanIcon = S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
			stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, [
			S('path', { d: 'M8 4v9m0 0-3-3m3 3 3-3M16 20v-9m0 0-3 3m3-3 3 3' })
		]);
		var lanIcon = S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
			stroke: 'currentColor', 'stroke-width': 1.5 }, [
			S('rect', { x: 3, y: 8, width: 18, height: 9, rx: 2 }),
			S('path', { d: 'M7 20h10M8 12h.01M12 12h.01M16 12h.01' })
		]);
		var devIcon = S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
			stroke: 'currentColor', 'stroke-width': 1.5 }, [
			S('rect', { x: 3, y: 5, width: 18, height: 11, rx: 1.6 }),
			S('path', { d: 'M8 20h8M12 16v4' })
		]);

		function chipOf(p) {
			return E('span', { class: 'ah-port-chip' + (p.link ? ' is-up' : '') },
				[ p.role === 'wan' ? 'WAN' : p.name.toUpperCase() ]);
		}
		var portChips = ports.slice(0, 6).map(chipOf);
		var lanChips = lanPorts.slice(0, 6).map(chipOf);

		/* ---- 时间 / 日期 / 天气（通栏）---- */
		var clockCard = E('section', { class: 'ah-clock' }, [
			E('div', { class: 'ah-clock-left' }, [
				E('div', { class: 'ah-clock-hhmm' }, [ '--:--' ]),
				E('div', { class: 'ah-clock-date' }, [ '' ])
			]),
			E('div', { class: 'ah-clock-right' }, [
				E('span', { class: 'ah-wx-icon' }, [ '🌡️' ]),
				E('span', { class: 'ah-wx-temp' }, [ '--' ]),
				E('span', { class: 'ah-wx-desc' }, [ '天气加载中' ]),
				E('button', { class: 'ah-wx-city', type: 'button', title: '点击修改城市' },
					[ loadCity() ]),
				E('a', { class: 'ah-wx-city ah-bg-entry', href: L.url('admin/themes/argon-config'),
					title: '更换雪山背景图' }, [ '🖼 换背景' ])
			])
		]);

		function paintClock() {
			var d = new Date();
			var hh = (d.getHours() < 10 ? '0' : '') + d.getHours();
			var mi = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
			var hm = clockCard.querySelector('.ah-clock-hhmm');
			var dt = clockCard.querySelector('.ah-clock-date');
			if (hm) hm.textContent = hh + ':' + mi;
			if (dt) dt.textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 · 星期' + '日一二三四五六'.charAt(d.getDay());
		}
		paintClock();
		if (self._clockTimer) clearInterval(self._clockTimer);
		self._clockTimer = setInterval(paintClock, 10000);

		function weatherMeta(code) {
			if (code === 0) return [ '晴', '☀️' ];
			if (code === 1 || code === 2) return [ '多云', '⛅' ];
			if (code === 3) return [ '阴', '☁️' ];
			if (code === 45 || code === 48) return [ '雾', '🌫️' ];
			if (code >= 51 && code <= 57) return [ '毛毛雨', '🌦️' ];
			if (code >= 61 && code <= 67) return [ '小雨', '🌧️' ];
			if (code >= 71 && code <= 77) return [ '雪', '🌨️' ];
			if (code >= 80 && code <= 82) return [ '阵雨', '🌦️' ];
			if (code === 85 || code === 86) return [ '阵雪', '🌨️' ];
			if (code >= 95) return [ '雷雨', '⛈️' ];
			return [ '', '🌡️' ];
		}

		function loadWeather() {
			var cityBtn = clockCard.querySelector('.ah-wx-city');
			var wxIcon = clockCard.querySelector('.ah-wx-icon');
			var wxTemp = clockCard.querySelector('.ah-wx-temp');
			var wxDesc = clockCard.querySelector('.ah-wx-desc');
			var city = loadCity();

			cityBtn.addEventListener('click', function () {
				var name = window.prompt('输入城市名称（中文或拼音）', city);
				if (!name) return;
				name = name.trim();
				if (!name || name === city) return;
				try { window.localStorage.setItem('argon.weather.city', name); } catch (e) {}
				try { window.localStorage.removeItem('argon.weather.geo.' + name); } catch (e) {}
				location.reload();
			});

			if (!window.fetch) { wxDesc.textContent = '浏览器不支持'; return; }

			var geoKey = 'argon.weather.geo.' + city;
			var geo = null;
			try { geo = JSON.parse(window.localStorage.getItem(geoKey) || 'null'); } catch (e) {}

			var geoPromise = geo && geo.lat
				? Promise.resolve(geo)
				: window.fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=zh&format=json&name=' +
					encodeURIComponent(city))
					.then(function (r) { return r.json(); })
					.then(function (j) {
						var hit = (j.results || [])[0];
						if (!hit) throw new Error('city-not-found');
						var g = { lat: hit.latitude, lon: hit.longitude, name: hit.name };
						try { window.localStorage.setItem(geoKey, JSON.stringify(g)); } catch (e) {}
						return g;
					});

			geoPromise
				.then(function (g) {
					return window.fetch('https://api.open-meteo.com/v1/forecast?latitude=' + g.lat +
						'&longitude=' + g.lon + '&current=temperature_2m,weather_code&timezone=auto')
						.then(function (r) { return r.json(); });
				})
				.then(function (j) {
					var cur = j.current || {};
					var meta = weatherMeta(cur.weather_code);
					if (cur.temperature_2m != null)
						wxTemp.textContent = Math.round(cur.temperature_2m) + '°';
					wxIcon.textContent = meta[1];
					wxDesc.textContent = meta[0] || '实时天气';
				})
				.catch(function () {
					wxDesc.textContent = '天气不可用';
				});
		}

		function loadCity() {
			try { return window.localStorage.getItem('argon.weather.city') || '白城'; } catch (e) { return '白城'; }
		}

		loadWeather();

		var metrics = E('section', { class: 'ah-metrics' }, [
			metricCard({
				icon: cpuIcon, title: 'CPU 使用率',
				value: [ String(cpuPct), E('i', {}, [ '%' ]) ],
				spark: buildSpark(sparkRx, '#2f7cf6'), bar: cpuPct,
				foot: [ cpus + ' 核心 · 负载 ' + load.toFixed(2) ]
			}),
			metricCard({
				icon: memIcon, title: '内存使用率',
				value: [ String(memPct), E('i', {}, [ '%' ]) ],
				spark: buildSpark(sparkTx, '#22b8a6'), bar: memPct,
				foot: [
					fmtMB(this.data.mem_used) + ' / ' + fmtMB(this.data.mem_total),
					'可用 ' + fmtMB(memAvail) + ' · 缓存 ' + fmtMB(memCache)
				]
			}),
			metricCard({
				icon: tempIcon, title: 'CPU 温度',
				value: [ temp > 0 ? String(temp) : '--', E('i', {}, [ temp > 0 ? ' °C' : '' ]) ],
				bar: temp > 0 ? Math.min(100, temp) : 0,
				foot: [ tempLevel, wifiParts.length ? 'WiFi ' + wifiParts.join(' / ') : null ].filter(Boolean)
			}),
			metricCard({
				icon: wanIcon, title: 'WAN 流量',
				split: [
					E('div', {}, [ E('span', {}, [ '下载' ]), E('b', {}, [ rxMbps, E('i', {}, [ ' Mbps' ]) ]) ]),
					E('div', {}, [ E('span', {}, [ '上传' ]), E('b', {}, [ txMbps, E('i', {}, [ ' Mbps' ]) ]) ])
				],
				spark: buildSpark(sparkRx.map(function (v, i) { return v + (sparkTx[i] || 0); }), '#2f7cf6'),
				foot: [ this.data.wan_ip || this.data.wan || 'wan',
					parseInt(this.data.wan_up) ? null : '未连接' ].filter(Boolean)
			}),
			metricCard({
				icon: lanIcon, title: 'LAN 端口',
				value: [ String(lanUp.length), E('i', {}, [ ' / ' + lanPorts.length ]) ],
				split: lanChips,
				foot: [ '已连接 ' + lanUp.length + ' 个 LAN 口' ]
			}),
			metricCard({
				icon: devIcon, title: '在线设备',
				value: [ String(devices.length) ],
				spark: buildSpark(sparkRx, '#2f7cf6'),
				bar: devices.length ? 100 : 0,
				foot: [ 'DHCP 租约 ' + devices.length + ' 条' ]
			})
		]);

		/* ---- 流量趋势 ---- */
		var legend = E('div', { class: 'ah-chart-legend' }, [
			E('span', {}, [ E('i', { class: 'rx' }), '下载' ]),
			E('span', {}, [ E('i', { class: 'tx' }), '上传' ])
		]);

		var tabs = [ [ '24h', '24 小时' ], [ '7d', '7 天' ], [ '30d', '30 天' ] ];
		this.tabNodes = tabs.map(function (t) {
			return E('button', {
				class: 'ah-tab' + (t[0] === self.range ? ' is-active' : ''),
				'data-range': t[0],
				click: function (ev) {
					self.range = ev.currentTarget.getAttribute('data-range');
					Array.prototype.forEach.call(ev.currentTarget.parentNode.children, function (n) {
						n.classList.toggle('is-active', n === ev.currentTarget);
					});
					self.paintChart();
				}
			}, [ t[1] ]);
		});

		this.chartBox = E('div', { class: 'ah-chart-box' });

		var chartCard = E('div', { class: 'ah-card ah-card-chart' }, [
			E('div', { class: 'ah-card-head' }, [
				E('span', { class: 'ah-card-icon' }, [
					S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
						stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, [
						S('circle', { cx: 12, cy: 12, r: 9 }),
						S('path', { d: 'M12 7v5l3.5 2' })
					])
				]),
				E('h3', {}, [ '流量趋势' ]),
				E('div', { class: 'ah-tabs' }, this.tabNodes),
				legend
			]),
			this.chartBox
		]);

		/* ---- 端口状态 ---- */
		var orderedPorts = ports.slice().sort(function (a, b) {
			return (a.role === 'wan' ? -1 : 0) - (b.role === 'wan' ? -1 : 0);
		});

		var portRows = orderedPorts.map(function (p) {
			return E('tr', {}, [
				E('td', {}, [ p.role === 'wan' ? 'WAN' : p.name.toUpperCase() ]),
				E('td', {}, [ E('span', { class: 'ah-dot ' + (p.link ? 'up' : 'down') }, [
					E('i'), p.link ? '在线' : '离线' ]) ]),
				E('td', {}, [ p.link && p.speed ? p.speed + 'M' : '—' ]),
				E('td', {}, [ p.link ? '全双工' : '—' ]),
				E('td', {}, [ p.link ? '已连接' : '无链路' ])
			]);
		});

		if (!portRows.length)
			portRows.push(E('tr', {}, [ E('td', { colspan: 5, class: 'ah-empty' }, [ '未检测到端口' ]) ]));

		var portCard = E('div', { class: 'ah-card' }, [
			E('div', { class: 'ah-card-head' }, [
				E('span', { class: 'ah-card-icon' }, [
					S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
						stroke: 'currentColor', 'stroke-width': 1.6 }, [
						S('path', { d: 'M8 4v9m0 0-3-3m3 3 3-3M16 20v-9m0 0-3 3m3-3 3 3' })
					])
				]),
				E('h3', {}, [ '端口状态' ]),
				E('a', { class: 'ah-btn-ghost', href: L.url('admin/network/network') }, [ '端口统计' ])
			]),
			E('table', { class: 'ah-table' }, [
				E('thead', {}, [ E('tr', {}, [
					E('th', {}, [ '端口' ]), E('th', {}, [ '状态' ]), E('th', {}, [ '速率' ]),
					E('th', {}, [ '双工' ]), E('th', {}, [ '链路' ])
				]) ]),
				E('tbody', {}, portRows)
			])
		]);

		/* ---- 在线设备 ---- */
		var devRows = devices.map(function (d) {
			var type = guessType(d.host);
			var isWireless = wlMacs.indexOf((d.mac || '').toLowerCase()) >= 0;
			return E('tr', {}, [
				E('td', {}, [ E('span', { class: 'ah-dev-ico' }, [ deviceIcon(type) ]), d.host ]),
				E('td', {}, [ E('code', {}, [ d.ip ]) ]),
				E('td', {}, [ type ]),
				E('td', {}, [ isWireless ? 'Wi-Fi' : '有线' ]),
				E('td', {}, [ fmtLease(d.lease) ]),
				E('td', {}, [ E('a', { class: 'ah-link', href: L.url('admin/network/dhcp') }, [ '管理' ]) ])
			]);
		});

		if (!devRows.length)
			devRows.push(E('tr', {}, [ E('td', { colspan: 6, class: 'ah-empty' }, [ '暂无 DHCP 租约' ]) ]));

		var devCard = E('div', { class: 'ah-card ah-card-devices' }, [
			E('div', { class: 'ah-card-head' }, [
				E('span', { class: 'ah-card-icon' }, [
					S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
						stroke: 'currentColor', 'stroke-width': 1.6 }, [
						S('rect', { x: 3, y: 4, width: 18, height: 7, rx: 2 }),
						S('rect', { x: 3, y: 13, width: 18, height: 7, rx: 2 }),
						S('path', { d: 'M7 7.5h.01M7 16.5h.01' })
					])
				]),
				E('h3', {}, [ '在线设备' ]),
				E('a', { class: 'ah-btn-ghost', href: L.url('admin/network/dhcp') }, [ '查看全部' ])
			]),
			E('table', { class: 'ah-table' }, [
				E('thead', {}, [ E('tr', {}, [
					E('th', {}, [ '主机名' ]), E('th', {}, [ 'IP 地址' ]), E('th', {}, [ '设备类型' ]),
					E('th', {}, [ '连接方式' ]), E('th', {}, [ '租约剩余' ]), E('th', {}, [ '操作' ])
				]) ]),
				E('tbody', {}, devRows)
			]),
			E('a', { class: 'ah-tip', href: L.url('admin/themes/argon-config') }, [
				E('span', { class: 'ah-tip-icon' }, [
					S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
						stroke: 'currentColor', 'stroke-width': 1.6 }, [
						S('path', { d: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z' })
					])
				]),
				E('span', { class: 'ah-tip-text' }, [ '保持固件更新，获得更好的性能与安全性' ]),
				E('span', { class: 'ah-tip-ver' }, [ (this.data.dist || 'OpenWrt').trim() ]),
				E('span', { class: 'ah-tip-arrow' }, [ '→' ])
			])
		]);

		/* ---- 存储占用 ---- */
		var storage = (this.data.storage || []).slice(0, 6);
		var storeRows = storage.map(function (st) {
			var pct = Math.max(0, Math.min(100, parseInt(st.pct) || 0));
			var name = st.kind === 'root' ? '系统分区 /'
				: st.kind === 'tmp' ? '临时空间 ' + st.mount
				: st.mount;
			return E('div', { class: 'ah-store-row' }, [
				E('div', { class: 'ah-store-head' }, [
					E('span', { class: 'ah-store-name' }, [ name ]),
					E('span', { class: 'ah-store-val' }, [
						fmtMB(st.used) + ' / ' + fmtMB(st.size),
						E('i', {}, [ ' · ' + pct + '%' ])
					])
				]),
				E('div', { class: 'ah-bar' + (pct >= 90 ? ' is-full' : '') }, [
					E('span', { style: 'width:' + pct + '%' })
				])
			]);
		});
		if (swapTotal > 0) {
			var swapPct = Math.max(0, Math.min(100, Math.round(swapUsed * 100 / swapTotal)));
			storeRows.push(E('div', { class: 'ah-store-row' }, [
				E('div', { class: 'ah-store-head' }, [
					E('span', { class: 'ah-store-name' }, [ '交换分区 swap' ]),
					E('span', { class: 'ah-store-val' }, [
						fmtMB(swapUsed) + ' / ' + fmtMB(swapTotal),
						E('i', {}, [ ' · ' + swapPct + '%' ])
					])
				]),
				E('div', { class: 'ah-bar' }, [ E('span', { style: 'width:' + swapPct + '%' }) ])
			]));
		}

		if (!storeRows.length)
			storeRows.push(E('div', { class: 'ah-empty' }, [ '未读取到分区信息' ]));
		else {
			var freeSum = storage.reduce(function (a, st) { return a + (parseInt(st.avail) || 0); }, 0);
			storeRows.push(E('div', { class: 'ah-store-sum' }, [
				E('span', {}, [ '共 ' + storage.length + ' 个挂载点' ]),
				E('b', {}, [ '剩余 ' + fmtMB(freeSum) ])
			]));
		}

		var storeCard = E('div', { class: 'ah-card ah-card-store' }, [
			E('div', { class: 'ah-card-head' }, [
				E('span', { class: 'ah-card-icon' }, [
					S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
						stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, [
						S('rect', { x: 3, y: 6, width: 18, height: 12, rx: 2.5 }),
						S('path', { d: 'M3 12.5h18' }),
						S('path', { d: 'M6.5 15.8h.01M6.5 9.2h.01' })
					])
				]),
				E('h3', {}, [ '存储占用' ]),
				E('a', { class: 'ah-btn-ghost', href: L.url('admin/system/mounts') }, [ '挂载点' ])
			]),
			E('div', { class: 'ah-store' }, storeRows)
		]);

		/* ---- WAN 连接 ---- */
		var wanKv = [
			[ 'IP 地址', this.data.wan_ip || '—' ],
			[ '网关', this.data.wan_gw || '—' ],
			[ 'DNS', this.data.wan_dns || '—' ],
			[ '协议', (this.data.wan_proto || '—').toUpperCase() ],
			[ '在线时长', parseInt(this.data.wan_uptime) ? fmtUptime(this.data.wan_uptime).d + '天 ' +
				fmtUptime(this.data.wan_uptime).h + '小时 ' + fmtUptime(this.data.wan_uptime).m + '分' : '—' ],
			[ '接口', this.data.wan || '—' ]
		];
		var wanKvNodes = wanKv.map(function (kv) {
			return E('div', { class: 'ah-kv-item' }, [
				E('i', {}, [ kv[0] ]),
				E('b', {}, [ kv[1] ])
			]);
		});

		var wanCard = E('div', { class: 'ah-card ah-card-wan' }, [
			E('div', { class: 'ah-card-head' }, [
				E('span', { class: 'ah-card-icon' }, [ wanIcon ]),
				E('h3', {}, [ 'WAN 连接' ]),
				E('span', { class: 'ah-pill ' + (parseInt(this.data.wan_up) ? 'is-up' : 'is-down') }, [
					parseInt(this.data.wan_up) ? '已联网' : '未连接' ])
			]),
			E('div', { class: 'ah-kv' }, wanKvNodes)
		]);

		var extra = E('div', { class: 'ah-duo' }, [ storeCard, wanCard ]);

		var grid = E('div', { class: 'ah-grid' }, [
			E('div', { class: 'ah-col ah-col-main' }, [ chartCard, portCard ]),
			E('div', { class: 'ah-col ah-col-side' }, [ devCard ])
		]);

		var root = E('div', { class: 'argon-home' }, [ hero, clockCard, metrics, extra, grid ]);

		if (noData)
			root.insertBefore(E('div', { class: 'ah-diagnose' }, [
				E('b', {}, [ '数据接口没有返回内容' ]),
				E('span', {}, [ ' rpcd 的 luci.argon.dashboard 未响应（' + (this.data.__rpc_error || '空结果') +
					'）。请在设备上执行 ubus -v list luci.argon 与 /etc/init.d/rpcd restart 后刷新。' ])
			]), root.firstChild);

		this.rootNode = root;
		setTimeout(function () { self.paintChart(); }, 0);
		return root;
	},

	paintChart: function () {
		if (!this.chartBox) return;
		var s = seriesForRates(this.rates || [], this.range);
		while (this.chartBox.firstChild) this.chartBox.removeChild(this.chartBox.firstChild);

		if (s.rx.length < 2) {
			this.chartBox.appendChild(E('div', { class: 'ah-chart-empty' }, [
				E('b', {}, [ '正在采集流量数据' ]),
				E('span', {}, [ '采样间隔 1 分钟，曲线会随时间自动补全（保存在设备内存中，重启后重新采集）。' ])
			]));
			return;
		}

		var rxPts = s.rx.map(function (p, i) { return [ i, p.v ]; });
		var txPts = s.tx.map(function (p, i) { return [ i, p.v ]; });
		this.chartBox.appendChild(buildChart(rxPts, txPts, s.labels));
	},

	handleSave: null,
	handleSaveApply: null,
	handleReset: null
});
