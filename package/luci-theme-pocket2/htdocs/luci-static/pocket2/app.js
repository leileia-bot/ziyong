/*
 * Pocket 2 —— 交互脚本，不依赖任何框架。
 *
 * 只做四件事：
 *   1. 内页底部 tab（服务端不输出就不做）
 *   2. 右边缘左滑拉出「全部功能」宫格
 *   3. 宫格里的页面跳转 + 快捷设置项
 *   4. 快捷设置的小面板（改 uci）
 *
 * 刻意没有做的事：整页 transform 动画、will-change、backdrop-filter、body class 切换。
 * 上一版的怪问题都出在这几样上。
 */
(function () {
	'use strict';

	var doc = document;

	function $(sel, root) { return (root || doc).querySelector(sel); }
	function el(tag, cls, text) {
		var n = doc.createElement(tag);
		if (cls) n.className = cls;
		if (text != null) n.textContent = text;
		return n;
	}

	/* ------------------------------------------------------------ 图标 */
	var PATHS = {
		home: '<path d="M4 10.4 12 4l8 6.4V19a1.6 1.6 0 0 1-1.6 1.6h-3.9v-6.1H9.5v6.1H5.6A1.6 1.6 0 0 1 4 19z"/>',
		cloud: '<path d="M7 18.2h10.4a3.5 3.5 0 0 0 .4-6.9 5.3 5.3 0 0 0-10.1-1.3A3.8 3.8 0 0 0 7 18.2z"/>',
		globe: '<circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8"/><path d="M12 3.6c2.3 2.4 3.5 5.2 3.5 8.4s-1.2 6-3.5 8.4c-2.3-2.4-3.5-5.2-3.5-8.4S9.7 6 12 3.6z"/>',
		wifi: '<path d="M2.6 9.1a14 14 0 0 1 18.8 0"/><path d="M6.1 12.7a9 9 0 0 1 11.8 0"/><path d="M9.5 16.2a4.6 4.6 0 0 1 5 0"/><circle cx="12" cy="19.6" r="1.05" fill="currentColor" stroke="none"/>',
		pulse: '<path d="M3 12.4h3.6L9 6.2l3.6 11.6 2.4-5.4H21"/>',
		sliders: '<path d="M4 7.2h8.2M16.4 7.2H20M4 12h3.4M11.6 12H20M4 16.8h7.2M15.4 16.8H20"/><circle cx="14.3" cy="7.2" r="2"/><circle cx="9.5" cy="12" r="2"/><circle cx="13.3" cy="16.8" r="2"/>',
		chevron: '<path d="m9.5 6 6 6-6 6"/>',
		tag: '<path d="M4 4h7.6l8.4 8.4a2 2 0 0 1 0 2.8l-4.8 4.8a2 2 0 0 1-2.8 0L4 11.6z"/><circle cx="8.4" cy="8.4" r="1.4"/>',
		lan: '<rect x="2.5" y="14" width="19" height="6.5" rx="2"/><path d="M6.5 17.2h.01M10 17.2h.01"/><path d="M12 14V8"/><path d="M8.5 8h7"/>',
		server: '<rect x="3" y="3.5" width="18" height="7" rx="2"/><rect x="3" y="13.5" width="18" height="7" rx="2"/><path d="M7 7h.01M7 17h.01"/>',
		clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.2 1.9"/>',
		shield: '<path d="M12 3.6 5 6.4v5.2c0 4 2.9 7.4 7 8.8 4.1-1.4 7-4.8 7-8.8V6.4z"/><path d="m9.2 11.8 2 2 3.6-3.6"/>',
		key: '<circle cx="8.2" cy="15.8" r="3.4"/><path d="m10.9 13.1 7-7"/><path d="m16 6 2.4 2.4"/><path d="m14 8 2 2"/>',
		grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
		power: '<path d="M12 4v8"/><path d="M7.5 6.8a7.4 7.4 0 1 0 9 0"/>',
		route: '<circle cx="5.8" cy="18.2" r="2.4"/><circle cx="18.2" cy="5.8" r="2.4"/><path d="M8.2 18.2h6.2a3.8 3.8 0 0 0 0-7.6H9.6a3.8 3.8 0 0 1 0-7.6h6.2"/>',
		doc: '<path d="M6 3.5h7l5 5v12H6z"/><path d="M13 3.5v5h5"/><path d="M9 13h6M9 16.5h4"/>',
		box: '<path d="M3.6 7.6 12 3.4l8.4 4.2v8.8L12 20.6l-8.4-4.2z"/><path d="M3.6 7.6 12 11.8l8.4-4.2M12 11.8v8.8"/>',
		chart: '<path d="M4 19.5V4.5"/><path d="M4 19.5h16"/><path d="m7 15.2 3.4-4.2 3 2.6L20 7"/>',
		term: '<rect x="3" y="4.5" width="18" height="15" rx="2.4"/><path d="m7 10 2.2 2L7 14"/><path d="M12.6 14h4"/>',

		/* 下面这些按插件用途画的，宫格里一项一个 */
		plug: '<path d="M9 3.4v4.6M15 3.4v4.6"/><path d="M6.5 8h11v3.2a5.5 5.5 0 0 1-11 0z"/><path d="M12 16.7v3.9"/>',
		gauge: '<path d="M4.2 17.6a8 8 0 1 1 15.6 0"/><path d="m12 13.8 3.5-3.3"/><circle cx="12" cy="14.4" r="1.3"/>',
		chip: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3.2v3.8M14 3.2v3.8M10 17v3.8M14 17v3.8M3.2 10H7M3.2 14H7M17 10h3.8M17 14h3.8"/>',
		disk: '<rect x="3.4" y="5.6" width="17.2" height="12.8" rx="2.4"/><path d="M3.4 12.4h17.2"/><circle cx="17.2" cy="15.9" r=".95" fill="currentColor" stroke="none"/>',
		folder: '<path d="M3.5 7.2a2 2 0 0 1 2-2h3.4l2 2.4h7.6a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2z"/>',
		rocket: '<path d="M12 3.4c3.1 2 4.9 5.1 4.9 8.5L14.5 15h-5L7.1 11.9c0-3.4 1.8-6.5 4.9-8.5z"/><circle cx="12" cy="9.6" r="1.55"/><path d="M9.5 15.2v3.2M14.5 15.2v3.2"/>',
		calendar: '<rect x="3.5" y="5.4" width="17" height="15.1" rx="2.6"/><path d="M3.5 10h17M8 3.4v4M16 3.4v4"/><circle cx="12" cy="15.2" r="1.4"/>',
		user: '<circle cx="12" cy="8.2" r="3.5"/><path d="M4.9 19.9c.7-3.5 3.6-5.5 7.1-5.5s6.4 2 7.1 5.5"/>',
		bulb: '<path d="M9.3 16.3a6 6 0 1 1 5.4 0v1.3a1.7 1.7 0 0 1-1.7 1.7h-2a1.7 1.7 0 0 1-1.7-1.7z"/><path d="M10.2 21h3.6"/>',
		download: '<path d="M12 4v10.2"/><path d="m7.7 10.3 4.3 4.3 4.3-4.3"/><path d="M4.7 19.3h14.6"/>',
		archive: '<rect x="3.5" y="4.4" width="17" height="4.4" rx="1.7"/><path d="M5.2 8.8v10.1a1.8 1.8 0 0 0 1.8 1.8h10a1.8 1.8 0 0 0 1.8-1.8V8.8"/><path d="M10 12.3h4"/>',
		lock: '<rect x="4.6" y="10.1" width="14.8" height="9.9" rx="2.5"/><path d="M8.2 10.1V7.5a3.8 3.8 0 0 1 7.6 0v2.6"/>',
		link: '<path d="m9.6 14.4 4.8-4.8"/><path d="M11.4 7.3 13 5.7a3.6 3.6 0 0 1 5.1 5.1l-1.6 1.6"/><path d="M12.6 16.7 11 18.3a3.6 3.6 0 0 1-5.1-5.1l1.6-1.6"/>',
		list: '<path d="M8.4 6.6h11.1M8.4 12h11.1M8.4 17.4h11.1"/><circle cx="4.8" cy="6.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="4.8" cy="12" r="1.05" fill="currentColor" stroke="none"/><circle cx="4.8" cy="17.4" r="1.05" fill="currentColor" stroke="none"/>',
		star: '<path d="m12 3.8 2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 10l5.9-.9z"/>',
		palette: '<path d="M12 3.6a8.4 8.4 0 0 0 0 16.8c1.3 0 2-.9 2-1.9 0-1.4-1.3-1.6-1.3-2.7 0-.9.7-1.5 1.6-1.5h1.6a4.5 4.5 0 0 0 4.5-4.5c0-3.5-3.5-6.2-8.4-6.2z"/><circle cx="8.2" cy="9.4" r="1.15" fill="currentColor" stroke="none"/><circle cx="12" cy="7.6" r="1.15" fill="currentColor" stroke="none"/><circle cx="15.8" cy="9.6" r="1.15" fill="currentColor" stroke="none"/>',
		plus: '<path d="M12 5.2v13.6M5.2 12h13.6"/>',
		image: '<rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.6"/><circle cx="8.6" cy="9.8" r="1.7"/><path d="m4.2 17.4 4.7-4.4 3.2 2.8 3.1-3.2 4.6 4.6"/>',

		/* 插件专属图标：菜单里出现对应插件就自动用上 */
		nlbw: '<path d="M3.4 19.6V4.4"/><path d="M3.4 19.6h17.2"/><rect x="6.4" y="12.4" width="3" height="4.8" rx="1"/><rect x="11.4" y="8.8" width="3" height="8.4" rx="1"/><rect x="16.4" y="5.6" width="3" height="11.6" rx="1"/>',
		smartdns: '<circle cx="10.2" cy="13.6" r="6"/><path d="M4.2 13.6h12"/><path d="M10.2 7.6c1.5 1.6 2.3 3.8 2.3 6s-.8 4.4-2.3 6"/><path d="m17.8 3.2-2.8 5.4h3.2l-2.8 5.4"/>',
		doh: '<path d="M6.6 13.4h9.6a3 3 0 0 0 .3-6 4.6 4.6 0 0 0-8.7-1.1 3.2 3.2 0 0 0-1.2 7.1z"/><rect x="9" y="15" width="6" height="5.2" rx="1.6"/><path d="M10.3 15v-1.4a1.7 1.7 0 0 1 3.4 0V15"/>',
		web: '<rect x="2.8" y="4.4" width="18.4" height="15.2" rx="2.6"/><path d="M2.8 8.6h18.4"/><path d="M5.9 6.5h.01M8.5 6.5h.01"/><path d="M6.8 13.2h5.4M6.8 16.2h8.4"/>',
		printer: '<path d="M7 8.4V4.4h10v4"/><rect x="4" y="8.4" width="16" height="7" rx="2"/><path d="M7 15.4h10v4.2H7z"/><path d="M17.4 11.4h.01"/>',
		dlna: '<path d="M9.6 8.4v7.2l6-3.6z"/><path d="M4.4 5.6a11 11 0 0 0 0 12.8"/><path d="M19.6 5.6a11 11 0 0 1 0 12.8"/>',
		kms: '<rect x="3.6" y="4.4" width="16.8" height="15.2" rx="2.4"/><path d="m7.6 12.4 3 3 5.8-5.8"/>',
		zt: '<path d="M12 3.2 19.6 7.6v8.8L12 20.8 4.4 16.4V7.6z"/><circle cx="12" cy="12" r="2.2"/><path d="M12 8.2V6.4M12 15.8v1.8M9.1 10.4 7.5 9.5M14.9 13.6l1.6.9"/>',
		tail: '<circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M8.2 6h7.6M7.1 7.9 10.9 16M16.9 7.9 13.1 16"/>',
		adguard: '<path d="M12 3.6 5 6.4v5.2c0 4 2.9 7.4 7 8.8 4.1-1.4 7-4.8 7-8.8V6.4z"/><path d="M8.6 9.8h6.8M8.6 12.4h6.8M10 15h4"/>',
		mosdns: '<circle cx="7.4" cy="12" r="4.2"/><path d="M11.6 12h2.8"/><path d="M14.4 12 17 8.4h4"/><path d="M14.4 12 17 15.6h4"/>',
		passwall: '<path d="M3.6 5.6h9.2v12.8H3.6z"/><path d="M6.6 5.6v4.2M9.8 9.8v4.2M6.6 14v4.4"/><path d="M13 12h6.8"/><path d="m16.8 8.8 3.2 3.2-3.2 3.2"/>',
		clash: '<path d="M3.6 6.4h6.6l3.2 5.6h6.6"/><path d="M3.6 17.6h6.6l3.2-5.6"/><path d="m17.6 3.8 3 2.6-3 2.6"/><path d="m17.6 15 3 2.6-3 2.6"/>',
		appfilter: '<path d="M3.6 4.6h16.8l-6.6 7.6v7.2l-3.6-2.2v-5z"/>',
		timectl: '<circle cx="10.2" cy="11.2" r="6"/><path d="M10.2 7.6v3.6l2.4 1.5"/><rect x="14.4" y="14.8" width="6.2" height="5.4" rx="1.6"/><path d="M15.8 14.8v-1.4a1.7 1.7 0 0 1 3.4 0v1.4"/>',
		cpulimit: '<path d="M4 16.6a8 8 0 1 1 16 0"/><path d="m12 16.6 4.2-4.6"/><circle cx="12" cy="16.6" r="1.3"/>',
		hdidle: '<rect x="3.6" y="4.6" width="16.8" height="8" rx="2"/><path d="M7 8.6h.01"/><path d="M16.2 14.6a3.8 3.8 0 1 0 3.2 5.4 4.4 4.4 0 0 1-3.2-5.4z"/>',
		wol: '<rect x="2.8" y="4.4" width="18.4" height="12" rx="2"/><path d="M8.6 20.4h6.8M12 16.4v4"/><circle cx="12" cy="10.4" r="2.4"/><path d="M12 8v2.4"/>',
		alist: '<path d="M6.4 13.6h9.6a3 3 0 0 0 .3-6 4.6 4.6 0 0 0-8.7-1.1 3.2 3.2 0 0 0-1.2 7.1z"/><path d="M8 16.4h8M8 19h5.4"/>',
		fbr: '<path d="M3.4 7.6h5.1l1.8 2h6.2a1.7 1.7 0 0 1 1.7 1.7v6.2a1.7 1.7 0 0 1-1.7 1.7H5.1a1.7 1.7 0 0 1-1.7-1.7z"/><circle cx="15.2" cy="16" r="2.4"/><path d="m17 17.8 2.2 2.2"/>',
		openclash: '<path d="M12 3.4 5.4 6.2v5c0 3.8 2.7 7 6.6 8.4 3.9-1.4 6.6-4.6 6.6-8.4v-5z"/><path d="m13.3 7.8-3.2 4.6h3.4l-2.9 4.8"/>',
		daed: '<path d="m12 3.2 7.6 4.3L12 11.8 4.4 7.5z"/><path d="m4.4 11.9 7.6 4.3 7.6-4.3"/><path d="m4.4 16.3 7.6 4.3 7.6-4.3"/>',
		homeproxy: '<path d="M3.4 10.8 12 3.4l8.6 7.4"/><path d="M6 9.2V19a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V9.2"/><path d="M9.4 15.4h4.6"/><path d="m12.2 13 2.4 2.4-2.4 2.4"/>',
		ssr: '<path d="M6.8 6.6c2.8-1.8 5.6-1.8 8.4 0"/><path d="M6.8 17.4c2.8 1.8 5.6 1.8 8.4 0"/><path d="M9.2 3.8v16.4"/><path d="m15.2 9.6 3 2.4-3 2.4"/>',
		v2ray: '<path d="M4 5 10.6 12 4 19"/><path d="M20 5 13.4 12 20 19"/><circle cx="12" cy="12" r="1.3"/>',
		trojan: '<path d="M12 3.6 5 6.4v5.2c0 4 2.9 7.4 7 8.8 4.1-1.4 7-4.8 7-8.8V6.4z"/><circle cx="12" cy="10.8" r="2.1"/><path d="M12 12.9v3.3"/>',
		singbox: '<path d="m12 3.4 7.4 4.3v8.6L12 20.6 4.6 16.3V7.7z"/><path d="m8.4 11.9 2.7 2.7 4.6-4.9"/>',
		ss: '<rect x="3.4" y="6.2" width="10.6" height="10.6" rx="2.4"/><path d="M9.8 3.4h8.4a2.2 2.2 0 0 1 2.2 2.2V14"/>',
		redsocks: '<rect x="3.6" y="6.4" width="8.8" height="11.2" rx="2.4"/><path d="M12.4 12h5"/><path d="m15.4 9.6 2.4 2.4-2.4 2.4"/><path d="M12.4 16.4h7"/>',
		tproxy: '<path d="M4 6.4h16M4 12h16M4 17.6h16"/><path d="M9.4 12h6"/><path d="m13.4 9.8 2.4 2.2-2.4 2.2"/>',
		tun2socks: '<path d="M3.6 19V11a8.4 8.4 0 0 1 16.8 0v8"/><path d="M8.4 19v-8a3.6 3.6 0 0 1 7.2 0v8"/><path d="M12 13v3"/>',
		gost: '<path d="M3.4 8h4.2a3 3 0 0 1 3 3v2a3 3 0 0 0 3 3h6.8"/><path d="M3.4 16h3.4a3 3 0 0 0 3-3v-2a3 3 0 0 1 3-3h7.8"/>',
		hysteria: '<path d="m13.4 3.6-7.2 9.4h5l-1.6 7.4 7.2-9.6h-5z"/>',
		nftproxy: '<rect x="3.4" y="3.8" width="7" height="7" rx="1.6"/><rect x="13.6" y="3.8" width="7" height="7" rx="1.6"/><rect x="3.4" y="13.2" width="7" height="7" rx="1.6"/><path d="M13.6 16.6h6.8"/><path d="m18.2 14.4 2.4 2.2-2.4 2.2"/>',
		unbound: '<path d="m9.6 8.4 2.4-2.4a3.6 3.6 0 0 1 5.1 5.1l-2.4 2.4"/><path d="m14.4 15.6-2.4 2.4a3.6 3.6 0 0 1-5.1-5.1l2.4-2.4"/><path d="m4.4 4.4 15.2 15.2"/>',
		stubby: '<rect x="3.6" y="8.4" width="9" height="7.2" rx="3.6"/><circle cx="17.6" cy="12" r="2.6"/><path d="M16.2 9.9v4.2M19 9.9v4.2"/>',
		dnscrypt: '<circle cx="9.4" cy="13.4" r="5.4"/><path d="M9.4 8v10.8"/><rect x="14.2" y="13.6" width="6.2" height="5.6" rx="1.6"/><path d="M15.5 13.6v-1.5a1.7 1.7 0 0 1 3.4 0v1.5"/>',
		dnsmasq: '<path d="M3.6 6.4h10.8l6 5.6-6 5.6H3.6z"/><circle cx="8" cy="12" r="1.6"/>',
		pihole: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.4"/><path d="M12 3.8v2.4M12 17.8v2.4M3.8 12h2.4M17.8 12h2.4"/>',
		adhole: '<path d="M3.6 4.8h16.8l-6.6 7.6v7l-3.6-2.2v-4.8z"/><path d="m14.8 15.4 4.8 4.8M19.6 15.4l-4.8 4.8"/>',
		dnslookup: '<circle cx="10.4" cy="10.4" r="6.2"/><path d="m15 15 4.6 4.6"/><path d="M7.6 10.4h5.6M10.4 7.6v5.6"/>',
		cloudflared: '<path d="M6.6 14h9.4a3 3 0 0 0 .3-6 4.6 4.6 0 0 0-8.7-1.1 3.2 3.2 0 0 0-1 7.1z"/><path d="M12 16.4v4.2"/><path d="m9.6 18.4 2.4 2.2 2.4-2.2"/>',
		ddnsgo: '<circle cx="10.2" cy="13.4" r="5.8"/><path d="M4.4 13.4h11.6"/><path d="M16.4 4.6a5 5 0 0 1 4 3.6"/><path d="m20.6 3.8.5 4.2-4.2.5"/>',
		duckdns: '<circle cx="9.4" cy="13.6" r="5.6"/><path d="M3.8 13.6h11.2"/><path d="M16.6 8.4c1.6-.9 3.4-.4 4.2 1.1.8 1.5.2 3.4-1.3 4.1"/>',
		mptcp: '<path d="M3.4 7.4h5.2a3.4 3.4 0 0 1 3.4 3.4v2.4a3.4 3.4 0 0 0 3.4 3.4h5.2"/><path d="M3.4 16.6h5.2a3.4 3.4 0 0 0 3.4-3.4"/><path d="m16.6 4.2 3.4 3.2-3.4 3.2"/><path d="m16.6 13.2 3.4 3.2-3.4 3.2"/>',
		babel: '<path d="M12 20.6V9.4"/><path d="m8.2 6.2 3.8-3.4 3.8 3.4"/><path d="M8.6 12.4a5 5 0 0 0 0 4"/><path d="M15.4 12.4a5 5 0 0 1 0 4"/><path d="M5.4 10a9 9 0 0 0 0 8M18.6 10a9 9 0 0 1 0 8"/>',
		olsr: '<circle cx="5.6" cy="7" r="1.9"/><circle cx="18.4" cy="7" r="1.9"/><circle cx="12" cy="18" r="1.9"/><path d="M7.4 7.8 10.6 16M16.6 7.8 13.4 16M7.4 7h9.2"/>',
		batman: '<path d="M3.4 9.4c3-2.2 5.4-2.2 8.6 0 3.2-2.2 5.6-2.2 8.6 0"/><path d="M3.4 9.4c1.4 4.4 4.4 8 8.6 9.6 4.2-1.6 7.2-5.2 8.6-9.6"/><path d="M9.6 15.6v3.4M14.4 15.6v3.4"/>',
		n2n: '<circle cx="6.4" cy="12" r="3.2"/><circle cx="17.6" cy="12" r="3.2"/><path d="M9.6 12h4.8"/><path d="M2.6 6.6v10.8M21.4 6.6v10.8"/>',
		softether: '<path d="M4.6 12c0-2.6 1.8-4.4 4-4.4s4 1.8 4 4.4-1.8 4.4-4 4.4"/><path d="M15.4 12c0 2.6-1.8 4.4-4 4.4"/><path d="M19.4 7.4v9.2"/>',
		ikev2: '<rect x="3.4" y="10.4" width="9.2" height="8.4" rx="2.2"/><path d="M5.8 10.4V8a3.2 3.2 0 0 1 6.4 0v2.4"/><circle cx="8" cy="14.6" r="1.4"/><path d="M15 6.4h5.4a1.4 1.4 0 0 1 0 2.8H17"/><path d="M17 9.2v2.6"/>',
		ipsec: '<path d="M8.6 3.6 3.4 6v4.4c0 3.4 2.4 6.2 5.2 7.2 2.8-1 5.2-3.8 5.2-7.2V6z"/><path d="M13.6 12h6.8"/><path d="m17.8 9.6 2.6 2.4-2.6 2.4"/>',
		vlan: '<path d="M3.4 12h4.4"/><path d="M7.8 12 11.2 7.4h4"/><path d="M7.8 12l3.4 4.6h4"/><rect x="15.6" y="4.8" width="5" height="5.2" rx="1.2"/><rect x="15.6" y="14" width="5" height="5.2" rx="1.2"/>',
		bridge: '<path d="M2.8 15.4h18.4"/><path d="M2.8 15.4c0-4.6 4-8 9.2-8s9.2 3.4 9.2 8"/><path d="M12 15.4v-4.2M8.2 15.4v-2.8M15.8 15.4v-2.8"/>',
		bonding: '<path d="M3.4 7h4.2l3.4 5h3.4"/><path d="M3.4 17h4.2l3.4-5"/><path d="m16.6 9.4 3.4 2.6-3.4 2.6"/>',
		vxlan: '<rect x="3.4" y="4.4" width="17.2" height="6" rx="1.6"/><rect x="3.4" y="13.6" width="17.2" height="6" rx="1.6"/><path d="M7 7.4h.01M7 16.6h.01"/>',
		gre: '<path d="M3.4 8.4h5.2a2.6 2.6 0 0 1 2.6 2.6v2a2.6 2.6 0 0 0 2.6 2.6h5.2"/><path d="m16.4 13.2 2.8 2.4-2.8 2.4"/><path d="m16.4 3.6 2.8 2.4-2.8 2.4"/><path d="M3.4 4.6h4.2M3.4 19.4h4.2"/>',
		tunif: '<rect x="3.4" y="6.4" width="17.2" height="11.2" rx="2.4"/><path d="M7.4 12h4.4"/><path d="m10 9.8 2.4 2.2-2.4 2.2"/><path d="M15.4 9.6v4.8"/>',
		jellyfin: '<rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.4"/><path d="M3.4 9h2.6M3.4 15h2.6M18 9h2.6M18 15h2.6"/><path d="M10 9.4v5.2l4.2-2.6z"/>',
		emby: '<rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.4"/><path d="m9.6 8.6 5.4 3.4-5.4 3.4z"/><path d="M6.4 8.6h.01M6.4 15.4h.01"/>',
		plex: '<path d="m8.4 4.6-3.4 7.4 3.4 7.4"/><path d="m13.4 4.6 6.6 7.4-6.6 7.4"/>',
		rclone: '<path d="M6.6 12.6h9.4a2.8 2.8 0 0 0 .3-5.6 4.4 4.4 0 0 0-8.3-1 3 3 0 0 0-1.4 6.6z"/><path d="M8 15.4h7.4"/><path d="m13.2 13.4 2.2 2-2.2 2"/>',
		cloudreve: '<path d="M6.6 12.6h9.4a2.8 2.8 0 0 0 .3-5.6 4.4 4.4 0 0 0-8.3-1 3 3 0 0 0-1.4 6.6z"/><path d="M12 15.4v5"/><path d="m9.6 17.6 2.4-2.2 2.4 2.2"/>',
		kodbox: '<path d="M3.4 8.4h5.4l1.8 2h6a1.7 1.7 0 0 1 1.7 1.7v5.6a1.7 1.7 0 0 1-1.7 1.7H5.1a1.7 1.7 0 0 1-1.7-1.7z"/><path d="M16.4 8.4V6.6a2 2 0 0 1 2-2h1.6"/>',
		syncthing: '<path d="M4.4 8.6a7.4 7.4 0 0 1 12-2.4"/><path d="m14.6 3.8 2.4 2.6-2.8 2"/><path d="M19.6 15.4a7.4 7.4 0 0 1-12 2.4"/><path d="m9.4 20.2-2.4-2.6 2.8-2"/>',
		rsync: '<rect x="3.6" y="5.4" width="7" height="9" rx="1.6"/><rect x="13.4" y="9.6" width="7" height="9" rx="1.6"/><path d="m11.4 8.4 1.8-1.8 1.8 1.8"/>',
		webdav: '<path d="M6.6 12.4h9.4a2.8 2.8 0 0 0 .3-5.6 4.4 4.4 0 0 0-8.3-1 3 3 0 0 0-1.4 6.6z"/><rect x="9.4" y="14.4" width="5.2" height="4.8" rx="1.4"/><path d="M10.6 14.4v-1.2a1.4 1.4 0 0 1 2.8 0v1.2"/>',
		nfs: '<path d="M3.4 8h5.2l1.8 2h6a1.6 1.6 0 0 1 1.6 1.6V17"/><path d="M16.4 6.4a3.4 3.4 0 0 1 3.4 3.4"/><path d="M16.4 3.4a6.4 6.4 0 0 1 6.4 6.4"/>',
		netdata: '<rect x="2.8" y="4.6" width="18.4" height="14.8" rx="2.4"/><path d="M6 12.6h2.2l1.8-3.6 2.6 7 2-4.4 1.6 1h2"/>',
		stats: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v8.2h8.2"/>',
		bwmon: '<path d="M4 17.4a8 8 0 1 1 16 0"/><path d="m12 17.4 3.6-5"/><path d="M6.6 17.4h10.8"/>',
		vnstat: '<rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.2"/><path d="M7.4 15.6v-3M11 15.6v-5.4M14.6 15.6v-2.2M18.2 15.6v-6.6"/>',
		iftop: '<path d="M12 3.6v6"/><path d="m9 6.2 3-2.6 3 2.6"/><path d="M12 20.4v-6"/><path d="m9 17.8 3 2.6 3-2.6"/><path d="M4 8.4h3M4 12h3M4 15.6h3M17 8.4h3M17 12h3M17 15.6h3"/>',
		iperf: '<path d="M3.6 16.6a8.4 8.4 0 1 1 16.8 0"/><path d="m12 16.6 4.4-4.8"/><path d="M3.6 16.6h16.8"/>',
		speedtest: '<path d="M6.6 11.4h9a2.8 2.8 0 0 0 .3-5.6 4.4 4.4 0 0 0-8.3-1 3 3 0 0 0-1 6.6z"/><path d="M8.4 15.4h7.2"/><path d="m15.6 13.2 2.4 2.2-2.4 2.2"/>',
		mtr: '<path d="M4 19.4V4.6"/><circle cx="4" cy="19.4" r="1.4"/><circle cx="10" cy="13.4" r="1.4"/><circle cx="16.4" cy="7.4" r="1.4"/><path d="M5.2 18.2 8.8 14.6M11.2 12.2 15.2 8.6"/>',
		traceroute: '<path d="M3.4 17.4h4l2.6-8.4 3.4 12 3-9.6h4.2"/>',
		tcpdump: '<path d="M3.6 5h16.8l-6.6 7.4v6.8l-3.6-2.2v-4.6z"/><circle cx="16.6" cy="17.6" r="2.4"/><path d="m14.8 18.6 3.2-2.4"/>',
		nmap: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.6"/><path d="M12 12 18.4 6"/><circle cx="12" cy="12" r="1.2"/>',
		socat: '<path d="M3.4 12h5"/><rect x="8.4" y="8.4" width="7.2" height="7.2" rx="2"/><path d="M15.6 12h5"/><path d="m18.6 9.8 2.4 2.2-2.4 2.2"/><path d="m5.4 9.8-2.4 2.2 2.4 2.2"/>',
		stunnel: '<path d="M3.6 19V11a8.4 8.4 0 0 1 16.8 0v8"/><rect x="9.4" y="12.4" width="5.2" height="4.6" rx="1.4"/><path d="M10.6 12.4v-1a1.4 1.4 0 0 1 2.8 0v1"/>',
		htop: '<rect x="3.4" y="6.4" width="17.2" height="3.2" rx="1.2"/><rect x="3.4" y="11.2" width="11" height="3.2" rx="1.2"/><rect x="3.4" y="16" width="6" height="3.2" rx="1.2"/>',
		irqbal: '<path d="M3.4 12h4.2"/><path d="M7.6 12 11 7.2h6.4"/><path d="M7.6 12 11 16.8h6.4"/><circle cx="19.6" cy="7.2" r="1.4"/><circle cx="19.6" cy="16.8" r="1.4"/>',
		cpufreq: '<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="2"/><path d="M9.4 15.4a3.6 3.6 0 1 1 5.2-3.2"/><path d="m12 12 3-2.4"/>',
		thermal: '<path d="M10 15.4V5.6a2 2 0 0 1 4 0v9.8a3.6 3.6 0 1 1-4 0z"/><circle cx="12" cy="17.4" r="1.6"/><path d="M14.4 9h2.2M14.4 12h2.2"/>',
		fan: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8V4.6a3.8 3.8 0 0 1 0 5.2M14.2 12h5.2a3.8 3.8 0 0 1-5.2 0M12 14.2v5.2a3.8 3.8 0 0 1 0-5.2M9.8 12H4.6a3.8 3.8 0 0 1 5.2 0"/>',
		gpio: '<rect x="4.4" y="8.4" width="8.6" height="7.2" rx="1.6"/><path d="M13 10.4h3.4M13 13.6h3.4"/><path d="M16.4 10.4v3.2"/><path d="M19.6 8.4v7.2"/>',
		i2c: '<rect x="4.4" y="7.4" width="9.2" height="9.2" rx="2"/><path d="M7.2 7.4V4.6M10.8 7.4V4.6M7.2 16.6v2.8M10.8 16.6v2.8"/><path d="M13.6 12h5.8"/><circle cx="20.2" cy="12" r="1.2"/>',
		usb: '<circle cx="12" cy="16.4" r="2.4"/><path d="M12 14V5.4"/><path d="M10 7.6 12 5.4l2 2.2"/><path d="m12 10.4-3.2 2.4v2.2M12 9.4l3.2 2.2v2"/>',
		mmc: '<path d="M5.4 4.6h9.2l4 4v10.8H5.4z"/><path d="M8.4 4.6v3.2M10.8 4.6v3.2M13.2 4.6v3.2"/><path d="m4.4 8.6-1.8 1.8 1.8 1.8"/>',
		nut: '<rect x="3.4" y="7.4" width="14" height="7" rx="2"/><path d="M17.4 10.2h2.2v3.6h-2.2"/><path d="M6.4 10.4v1M9.4 10.4v2.6M12.4 10.4v1.6"/>',
		ups: '<rect x="3.4" y="7.4" width="14" height="7" rx="2"/><path d="M17.4 10.2h2.2v3.6h-2.2"/><path d="m9.4 9.2-1.8 2.8h3l-1.8 2.6"/>',
		button: '<rect x="4.4" y="8.4" width="15.2" height="7.2" rx="3.6"/><circle cx="12" cy="12" r="1.8"/>',
		watchdog: '<path d="M2.6 12s3.6-5.4 9.4-5.4S21.4 12 21.4 12s-3.6 5.4-9.4 5.4S2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.4"/>',
		sysupgrade: '<path d="M6.6 11.4h9a2.8 2.8 0 0 0 .3-5.6 4.4 4.4 0 0 0-8.3-1 3 3 0 0 0-1 6.6z"/><path d="M12 14.2v5.4"/><path d="m9.6 16.6 2.4-2.4 2.4 2.4"/>',
		backup: '<path d="M3.4 7.4h5.2l1.8 2h6a1.6 1.6 0 0 1 1.6 1.6V16"/><path d="M12 12.4v6.4"/><path d="m9.6 16.2 2.4 2.6 2.4-2.6"/>',
		restore: '<path d="M3.4 7.4h5.2l1.8 2h6a1.6 1.6 0 0 1 1.6 1.6V16"/><path d="M12 18.8v-6.4"/><path d="m9.6 15 2.4-2.6 2.4 2.6"/>',
		overview: '<rect x="3" y="4.6" width="18" height="14.8" rx="2.6"/><path d="M3 9.2h18"/><rect x="6.4" y="12" width="4.6" height="4.2" rx="1"/><path d="M13.8 12.6h4M13.8 15.8h2.6"/>',
		routes: '<path d="M6 20.4V12a3 3 0 0 1 3-3h8.6"/><path d="m15.2 6.2 2.8 2.8-2.8 2.8"/><circle cx="6" cy="20.4" r="1.5"/>',
		syslog: '<path d="M6 3.6h8.2l4.2 4.2v12.6H6z"/><path d="M14.2 3.6v4.2h4.2"/><circle cx="9.2" cy="12.2" r=".85" fill="currentColor" stroke="none"/><circle cx="9.2" cy="15.6" r=".85" fill="currentColor" stroke="none"/><path d="M11.4 12.2h4.4M11.4 15.6h4.4"/>',
		dmesg: '<rect x="3.2" y="4.6" width="17.6" height="14.8" rx="2.4"/><path d="m7 9.6 2.8 2.2-2.8 2.2"/><path d="M12.2 14.4h4.4"/>',
		realtime: '<path d="M3.4 4.6v14.8h17.2"/><path d="m6.4 15.6 3.2-4.4 3 2.6 4.4-5.8"/><circle cx="17" cy="8" r="1.3" fill="currentColor" stroke="none"/>',
		processes: '<path d="M4.4 7h8M4.4 12h8M4.4 17h5.6"/><circle cx="17.4" cy="8.4" r="2.6"/><path d="M17.4 4.4v1.2M17.4 11.2v1.2M20.4 8.4h1.2"/>',
		channel: '<path d="M4.4 20.6V13M9.4 20.6V9.4M14.4 20.6v-6.2M19.4 20.6V5.4"/><path d="M6.9 8.4a7 7 0 0 1 10.2 0"/>',
		adm: '<circle cx="9.2" cy="8.4" r="3.2"/><path d="M3.8 19.4a5.6 5.6 0 0 1 10-3"/><circle cx="17.4" cy="16.2" r="2.2"/><path d="m19 17.8 2.4 2.4"/>',
		pkg: '<path d="M4.4 9.6 12 5.6l7.6 4v6l-7.6 4-7.6-4z"/><path d="M12 20.4v-7.6"/><path d="m9.6 18 2.4 2.4 2.4-2.4"/>',
		cron: '<circle cx="10.6" cy="12" r="6.2"/><path d="M10.6 8v4l2.6 1.6"/><path d="M17.8 20.4a7.4 7.4 0 0 0 2-3.4"/>',
		flash: '<path d="M6.6 11.4h9a2.8 2.8 0 0 0 .3-5.6 4.4 4.4 0 0 0-8.3-1 3 3 0 0 0-1 6.6z"/><path d="M12 13.6v6"/><path d="m9.6 17.2 2.4 2.4 2.4-2.4"/>',
		mounts: '<rect x="3.6" y="4.8" width="16.8" height="6.6" rx="2"/><path d="M6.6 8.1h.01"/><rect x="8.4" y="14.4" width="7.2" height="5" rx="1.6"/><path d="M12 11.4v3"/>',
		reboot2: '<path d="M20 12a8 8 0 1 1-3.2-6.4"/><path d="M20.4 4.4v5.2h-5.2"/>',
		plug2: '<path d="M9 3.6v4M15 3.6v4"/><path d="M6.6 7.6h10.8v3.4a5.4 5.4 0 0 1-10.8 0z"/><path d="M12 16.4v4"/>',
		led2: '<path d="M9.6 18h4.8"/><path d="M10.6 20.8h2.8"/><path d="M12 3.4a5.4 5.4 0 0 0-3 9.9v4.2h6v-4.2a5.4 5.4 0 0 0-3-9.9z"/>',
		diag: '<circle cx="10.6" cy="10.6" r="6"/><path d="m15 15 4.8 4.8"/><path d="M8 10.6h5.2M10.6 8v5.2"/>',
		ppe: '<rect x="5.8" y="5.8" width="12.4" height="12.4" rx="2.6"/><path d="M9.4 12h5.2"/><path d="M12 9.4v5.2"/>',
		wireless2: '<path d="M12 20.4V10"/><path d="M8.4 20.4h7.2"/><path d="M7.6 9.8a6.2 6.2 0 0 1 8.8 0"/><path d="M4.8 7a10 10 0 0 1 14.4 0"/>',
		dhcp2: '<rect x="3.4" y="4.8" width="8" height="7" rx="1.8"/><rect x="12.6" y="12.2" width="8" height="7" rx="1.8"/><path d="M11.4 8.4h3.2a2 2 0 0 1 2 2v1.8"/>',
		firewall2: '<path d="M4 5.8h16v12.4H4z"/><path d="M4 10.2h16M4 14.6h16"/><path d="M9.4 5.8v4.4M14.6 10.2v4.4M9.4 14.6v3.6"/>',
		dns2: '<circle cx="10.4" cy="11.4" r="6.2"/><path d="M4.2 11.4h12.4"/><path d="M10.4 5.2c1.6 1.7 2.4 3.9 2.4 6.2"/><rect x="14.4" y="14.6" width="6" height="4.8" rx="1.4"/>',
		weather2: '<circle cx="15.4" cy="8.2" r="2.8"/><path d="M6 19h8.6a3 3 0 0 0 .2-6 4.4 4.4 0 0 0-8.2-1A3.2 3.2 0 0 0 6 19z"/>',
		host: '<rect x="3.4" y="6.8" width="17.2" height="10.4" rx="2.4"/><path d="M6.8 11h4.6M14 11h3.2M6.8 14.2h3.4"/>',
		ntp: '<circle cx="11.2" cy="12" r="6.2"/><path d="M11.2 8.4v3.8l2.4 1.4"/><path d="M17.8 19.6a7.6 7.6 0 0 0 1.8-3.6"/>',
		adblock: '<path d="M12 3.6 5 6.4v5.2c0 4 2.9 7.4 7 8.8 4.1-1.4 7-4.8 7-8.8V6.4z"/><path d="m8.8 8.8 6.4 6.4"/>',
		sqm: '<path d="M3.4 8.4c1.9-2 3.8-2 5.7 0s3.8 2 5.7 0 2.7-1.4 4.3-1"/><path d="M3.4 12.8c1.9-2 3.8-2 5.7 0s3.8 2 5.7 0 2.7-1.4 4.3-1"/><path d="M3.4 17.2c1.9-2 3.8-2 5.7 0s3.8 2 5.7 0 2.7-1.4 4.3-1"/>',
		ddns: '<circle cx="10" cy="13.8" r="6.2"/><path d="M3.8 13.8h12.4"/><path d="M10 7.6c1.6 1.7 2.4 3.8 2.4 6.2s-.8 4.5-2.4 6.2"/><path d="M16.4 4.2a5.2 5.2 0 0 1 4.2 3.4"/><path d="m20.6 3.4.5 4.2-4.2.5"/>',
		upnp: '<rect x="3.4" y="14.6" width="17.2" height="6" rx="2"/><path d="M7 17.6h.01M10.4 17.6h.01"/><path d="M12 11.4V4.4"/><path d="m8.6 7.8 3.4-3.4 3.4 3.4"/>',
		wg: '<rect x="2.8" y="10.2" width="18.4" height="7.8" rx="3.9"/><path d="M8.4 10.2V8.1a3.6 3.6 0 0 1 7.2 0v2.1"/><circle cx="12" cy="14.1" r="1.35"/>',
		ovpn: '<path d="M2.8 20.4v-8.2a9.2 9.2 0 0 1 18.4 0v8.2"/><path d="M8.4 20.4v-8.2a3.6 3.6 0 0 1 7.2 0v8.2"/><path d="M12 13.4v3.2"/>',
		frpc: '<path d="M3.6 4.4h3.2v15.2H3.6z"/><path d="M10.2 12h9"/><path d="m15.6 8.6 3.4 3.4-3.4 3.4"/><path d="M17.4 4.4H20v3.2M17.4 19.6H20v-3.2"/>',
		aria2: '<path d="M12 3.8v9.4"/><path d="m8.3 9.7 3.7 3.7 3.7-3.7"/><path d="M4.4 15.6v2.9a1.7 1.7 0 0 0 1.7 1.7h11.8a1.7 1.7 0 0 0 1.7-1.7v-2.9"/>',
		bt: '<path d="M8.2 20.2V5.4"/><path d="m4.7 8.9 3.5-3.5 3.5 3.5"/><path d="M15.8 3.8v14.8"/><path d="m12.3 15.1 3.5 3.5 3.5-3.5"/>',
		samba: '<path d="M3.4 7.6h5.1l1.8 2h5.1a1.7 1.7 0 0 1 1.7 1.7v7a1.7 1.7 0 0 1-1.7 1.7H5.1a1.7 1.7 0 0 1-1.7-1.7z"/><path d="M8.2 14.4h7.6"/><path d="m10.2 12.4-2 2 2 2"/><path d="m13.8 12.4 2 2-2 2"/>',
		banip: '<circle cx="12" cy="12" r="8.2"/><path d="m6.2 17.8 11.6-11.6"/><circle cx="12" cy="12" r="3.1"/>',
		mwan: '<path d="M3 12h4.6"/><path d="M7.6 12 12 6.6h8.6"/><path d="M7.6 12 12 17.4h8.6"/><path d="m17.8 4.7 3 1.9-3 1.9"/><path d="m17.8 15.5 3 1.9-3 1.9"/>',
		usteer: '<path d="M5.6 9.6a9 9 0 0 0 0 4.8"/><path d="M2.8 7.4a13 13 0 0 0 0 9.2"/><circle cx="14" cy="12" r="2.5"/><path d="M18.4 9.6a9 9 0 0 1 0 4.8"/><path d="M21.2 7.4a13 13 0 0 1 0 9.2"/>',
		docker: '<rect x="3.2" y="10.6" width="4" height="3.8"/><rect x="7.9" y="10.6" width="4" height="3.8"/><rect x="12.6" y="10.6" width="4" height="3.8"/><rect x="7.9" y="6.1" width="4" height="3.8"/><path d="M2.6 14.4h15.2a4.2 4.2 0 0 1-4.2 4.2H6.8a4.2 4.2 0 0 1-4.2-4.2z"/>',
		nextcloud: '<path d="M7.6 16.2h8.6a3.3 3.3 0 0 0 .4-6.6 5 5 0 0 0-9.4-1.2 3.5 3.5 0 0 0 .4 7.8z"/><path d="M12 20.6v-3.8"/><path d="m10 18.6 2-1.8 2 1.8"/>',
		immich: '<rect x="3.4" y="6.2" width="13" height="10.4" rx="2"/><path d="m5.4 14.2 3-3.2 2.4 2.4 1.8-1.8 2.4 2.4"/><circle cx="13.2" cy="9.4" r="1.05"/><path d="M19.2 9.4h1.4v8.4a2 2 0 0 1-2 2H7"/>',
		mqtt: '<circle cx="12" cy="12" r="1.5"/><path d="M8.4 8.4a5.2 5.2 0 0 0 0 7.2"/><path d="M15.6 8.4a5.2 5.2 0 0 1 0 7.2"/><path d="M5.6 5.6a9.2 9.2 0 0 0 0 12.8"/><path d="M18.4 5.6a9.2 9.2 0 0 1 0 12.8"/>',
		hass: '<path d="M4.2 11.4 12 4.8l7.8 6.6"/><path d="M6.6 20.4v-6.6L12 9.2l5.4 4.6v6.6"/><circle cx="12" cy="16" r="1.6"/>',
		nvr: '<rect x="3.4" y="7.2" width="11.4" height="6.4" rx="2"/><path d="m14.8 10.4 4.6-2v7l-4.6-2"/><path d="M6.6 13.6v5.6"/><path d="M4.6 19.2h4"/>',
		nas: '<rect x="4.4" y="3.8" width="15.2" height="6.2" rx="1.8"/><rect x="4.4" y="13.6" width="15.2" height="6.2" rx="1.8"/><path d="M7.4 6.9h.01M7.4 16.7h.01"/><path d="M11.4 6.9h5.2M11.4 16.7h5.2"/>',
		git: '<circle cx="7" cy="6" r="2.2"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="8.4" r="2.2"/><path d="M7 8.2v7.6"/><path d="M9.2 6.6h3.4a2.4 2.4 0 0 1 2.4 2.4v.4"/><path d="M17 10.6v1.6a3.2 3.2 0 0 1-3.2 3.2H9.2"/>',
		owrt: '<rect x="3.2" y="11.6" width="17.6" height="6.6" rx="2.2"/><path d="M6.4 15h.01M9.2 15h.01"/><path d="m7.4 11.6-1.6-4.8"/><path d="m16.6 11.6 1.6-4.8"/><circle cx="5.8" cy="5.6" r=".95"/><circle cx="18.2" cy="5.6" r=".95"/>',
		moon: '<path d="M19.4 15.2A8 8 0 0 1 9.4 5a8.2 8.2 0 1 0 10 10.2z"/><circle cx="17.6" cy="6.8" r=".95"/><path d="M20.2 10.6h.01"/>',
		timer: '<circle cx="12" cy="13.6" r="7"/><path d="M12 10.2v3.6l2.4 1.6"/><path d="M9.4 3.6h5.2"/><path d="M12 3.6v2.8"/>',
	};

	/* 图标按用途分组，面板里分组显示。三十多个平铺一片没法找。 */
	var ICON_GROUPS = [
		{ g: '状态', keys: [ 'overview', 'routes', 'realtime', 'processes', 'channel', 'syslog', 'dmesg', 'gauge', 'chart', 'pulse', 'doc', 'term', 'list', 'clock', 'calendar', 'stats' ] },
		{ g: '网络', keys: [ 'lan', 'wireless2', 'dhcp2', 'firewall2', 'diag', 'dns2', 'ppe', 'wifi', 'globe', 'plug', 'shield', 'route', 'link', 'server', 'lock', 'cloud' ] },
		{ g: '系统', keys: [ 'git', 'timer', 'moon', 'sliders', 'adm', 'pkg', 'cron', 'flash', 'mounts', 'reboot2', 'plug2', 'led2', 'host', 'ntp', 'weather2', 'chip', 'disk', 'folder', 'archive', 'box', 'rocket', 'download', 'bulb', 'user', 'key', 'power' ] },
		{ g: '代理', keys: [ 'openclash', 'clash', 'daed', 'homeproxy', 'passwall', 'ssr', 'v2ray', 'trojan', 'singbox', 'ss', 'redsocks', 'tproxy', 'tun2socks', 'gost', 'hysteria', 'nftproxy', 'wg', 'ovpn', 'frpc' ] },
		{ g: 'DNS', keys: [ 'mosdns', 'smartdns', 'doh', 'unbound', 'stubby', 'dnscrypt', 'dnsmasq', 'pihole', 'adhole', 'dnslookup', 'cloudflared', 'ddnsgo', 'duckdns', 'adblock', 'adguard' ] },
		{ g: '网络', keys: [ 'owrt', 'mqtt', 'nvr', 'mptcp', 'babel', 'olsr', 'batman', 'n2n', 'softether', 'ikev2', 'ipsec', 'vlan', 'bridge', 'bonding', 'vxlan', 'gre', 'tunif', 'mwan', 'usteer', 'zt', 'tail', 'sqm', 'banip', 'ddns', 'upnp' ] },
		{ g: '媒体文件', keys: [ 'immich', 'nextcloud', 'nas', 'jellyfin', 'emby', 'plex', 'dlna', 'rclone', 'cloudreve', 'kodbox', 'syncthing', 'rsync', 'webdav', 'nfs', 'samba', 'alist', 'fbr', 'aria2', 'bt' ] },
		{ g: '监控工具', keys: [ 'netdata', 'stats', 'bwmon', 'vnstat', 'iftop', 'iperf', 'speedtest', 'mtr', 'traceroute', 'tcpdump', 'nmap', 'socat', 'stunnel', 'htop', 'nlbw' ] },
		{ g: '硬件', keys: [ 'irqbal', 'cpufreq', 'thermal', 'fan', 'gpio', 'i2c', 'usb', 'mmc', 'nut', 'ups', 'button', 'watchdog', 'sysupgrade', 'backup', 'restore', 'kms', 'cpulimit', 'hdidle', 'wol', 'timectl', 'appfilter', 'docker', 'web', 'printer' ] },
		{ g: '其它', keys: [ 'home', 'tag', 'star', 'palette', 'image', 'grid', 'plus' ] }
	];

	function iconGroups() {
		var used = {};
		var out = [];

		ICON_GROUPS.forEach(function (grp) {
			var ks = grp.keys.filter(function (k) { return PATHS[k] && !used[k]; });
			ks.forEach(function (k) { used[k] = 1; });
			if (ks.length) out.push({ g: grp.g, keys: ks });
		});

		var rest = Object.keys(PATHS).filter(function (k) {
			return !used[k] && k !== 'chevron';
		});
		if (rest.length) out.push({ g: '其它', keys: rest });

		return out;
	}

	function icon(name, size) {
		size = size || 22;

		/* 用户自己传的图标：u:文件名，存 /luci-static/pocket2/icons/ */
		if (name && name.slice(0, 2) === 'u:') {
			var im = doc.createElement('img');
			im.className = 'p2-uic';
			im.width = size;
			im.height = size;
			im.alt = '';
			im.src = BASE + '/icons/' + name.slice(2);
			return im;
		}

		var s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
		s.setAttribute('viewBox', '0 0 24 24');
		s.setAttribute('width', size || 22);
		s.setAttribute('height', size || 22);
		s.setAttribute('fill', 'none');
		s.setAttribute('stroke', 'currentColor');
		s.setAttribute('stroke-width', '1.7');
		s.setAttribute('stroke-linecap', 'round');
		s.setAttribute('stroke-linejoin', 'round');
		s.setAttribute('aria-hidden', 'true');
		s.innerHTML = PATHS[name] || PATHS.grid;
		return s;
	}

	/* ------------------------------------------------------------ 宫格配置
	 * 后端 luci.pocket2 cfg 给出隐藏项、自定义图标、额外添加的项和当前壁纸。
	 * 拿不到就用空配置，宫格照常显示内置那套。 */
	var CFG = { wall: 'wallpaper.jpg', hide: {}, icon: {}, extra: [] };
	window.P2CFG = CFG;

	var BASE = (function () {
		var s = doc.querySelector('script[src*="/pocket2/app.js"]');
		if (s && s.src) return s.src.replace(/\/[^/]+$/, '');
		return '/luci-static/pocket2';
	})();

	window.P2BASE = BASE;

	/* wallpaper.jpg 这个文件本身会被换壁纸的接口覆盖成当前那张，
	   所以必须带版本号，不然浏览器拿缓存就看到上一张。 */
	var WALLV = 0;

	function wallUrl(f) {
		if (!f || f === 'wallpaper.jpg') return BASE + '/wallpaper.jpg' + (WALLV ? '?v=' + WALLV : '');
		return BASE + '/wall/' + f;
	}

	function applyWall(f) {
		var u = wallUrl(f);
		var ns = doc.querySelectorAll('.p2-wall');
		Array.prototype.forEach.call(ns, function (n) {
			n.style.backgroundImage = 'url("' + u + '")';
		});
	}

	/* 宫格配色只走紫蓝这一族，用明度和一点点青做区分。
	   之前八色彩虹色在实际屏幕上太散，一屏几十个块像调色板。 */
	var TINTS = [
		['#8b6cff', '#5b7bff'], ['#7c6bff', '#4f5be0'], ['#6f8bff', '#4468e0'],
		['#9a6cf0', '#6a45d8'], ['#59c6c6', '#2f8faf'], ['#a878ff', '#7a4fd8']
	];

	/* 抽屉里的东西不等着接口：内置一份，打开就有。
	 * 接口能通就用手册里的值覆盖，通不了也不会是白屏。 */
	var PAGES = [
		{ key: 'status', g: '状态', items: [
			{ ic: 'gauge', t: '概览', seg: [ 'admin', 'status', 'overview' ] },
			{ ic: 'route', t: '路由', seg: [ 'admin', 'status', 'routes' ] },
			{ ic: 'doc', t: '系统日志', seg: [ 'admin', 'status', 'logs', 'syslog' ] },
			{ ic: 'chart', t: '实时流量', seg: [ 'admin', 'status', 'realtime' ] },
			{ ic: 'term', t: '内核日志', seg: [ 'admin', 'status', 'logs', 'dmesg' ] }
		] },
		{ key: 'system', g: '系统', items: [
			{ ic: 'sliders', t: '系统', seg: [ 'admin', 'system', 'system' ] },
			{ ic: 'user', t: '管理权', seg: [ 'admin', 'system', 'admin' ] },
			{ ic: 'archive', t: '软件包', seg: [ 'admin', 'system', 'package-manager' ] },
			{ ic: 'rocket', t: '启动项', seg: [ 'admin', 'system', 'startup' ] },
			{ ic: 'calendar', t: '计划任务', seg: [ 'admin', 'system', 'crontab' ] },
			{ ic: 'download', t: '备份/升级', seg: [ 'admin', 'system', 'flash' ] },
			{ ic: 'disk', t: '挂载点', seg: [ 'admin', 'system', 'mounts' ] },
			{ ic: 'power', t: '重启', seg: [ 'admin', 'system', 'reboot' ] }
		] },
		{ key: 'network', g: '网络', items: [
			{ ic: 'lan', t: '接口', seg: [ 'admin', 'network', 'network' ] },
			{ ic: 'wifi', t: '无线', seg: [ 'admin', 'network', 'wireless' ] },
			{ ic: 'plug', t: 'DHCP/DNS', seg: [ 'admin', 'network', 'dhcp' ] },
			{ ic: 'shield', t: '防火墙', seg: [ 'admin', 'network', 'firewall' ] },
			{ ic: 'route', t: '静态路由', seg: [ 'admin', 'network', 'routes' ] },
			{ ic: 'link', t: '网络诊断', seg: [ 'admin', 'network', 'diagnostics' ] }
		] }
	];

	/* 快捷设置的骨架，值来了再填 */
	var QUICK = [
		{ id: 'hostname', label: '主机名', icon: 'tag', fields: [
			{ key: 'system.@system[0].hostname', label: '设备名称', type: 'text' } ] },
		{ id: 'wifi', label: '无线', icon: 'wifi', fields: [
			{ key: 'wireless.@wifi-device[0].disabled', label: '关闭无线', type: 'toggle' },
			{ key: 'wireless.@wifi-iface[0].ssid', label: 'SSID', type: 'text' },
			{ key: 'wireless.@wifi-iface[0].key', label: '密码', type: 'password', ph: '留空则不修改' } ] },
		{ id: 'lan', label: '局域网', icon: 'lan', fields: [
			{ key: 'network.lan.ipaddr', label: '管理地址', type: 'text' } ] },
		{ id: 'dhcp', label: 'DHCP', icon: 'server', fields: [
			{ key: 'dhcp.lan.ignore', label: '关闭 DHCP 服务', type: 'toggle' } ] },
		{ id: 'dns', label: 'DNS', icon: 'globe', fields: [
			{ key: 'network.wan.dns', label: '上游 DNS', type: 'text' },
			{ key: 'network.wan.peerdns', label: '使用运营商 DNS', type: 'toggle' } ] },
		{ id: 'ntp', label: '时间同步', icon: 'clock', fields: [
			{ key: 'system.ntp.enabled', label: '启用 NTP', type: 'toggle' },
			{ key: 'system.ntp.server', label: 'NTP 服务器', type: 'text' } ] },
		{ id: 'fw', label: '防火墙', icon: 'shield', fields: [
			{ key: 'firewall.@defaults[0].input', label: '入站策略', type: 'select', options: 'ACCEPT,REJECT,DROP' } ] },
		{ id: 'pw', label: '密码', icon: 'key', fields: [
			{ key: '@passwd', label: 'root 新密码', type: 'password', ph: '至少 6 位' } ] }
	];

	var CAT_ICON = {
		network: 'globe', wireless: 'wifi', status: 'pulse',
		system: 'sliders', services: 'server', vpn: 'shield'
	};

	var PAGE_ICON = {
		'pocket2/home': 'home',
		'status/overview': 'overview', 'status/routes': 'routes', 'status/syslog': 'syslog',
		'status/dmesg': 'dmesg', 'status/realtime': 'realtime', 'status/processes': 'processes',
		'status/channel_analysis': 'channel',
		'system/system': 'sliders', 'system/admin': 'adm', 'system/package': 'pkg',
		'system/startup': 'rocket', 'system/crontab': 'cron', 'system/flash': 'flash',
		'system/mounts': 'mounts', 'system/reboot': 'reboot2', 'system/leds': 'led2',
		'system/plugins': 'plug2', 'system/ttyd': 'term',
		'network/network': 'lan', 'network/wireless': 'wireless2',
		'network/firewall': 'firewall2', 'network/dhcp': 'dhcp2', 'network/routes': 'routes',
		'network/diagnostics': 'diag', 'network/dns': 'dns2',
		'services': 'server',

		/* 常见插件：不同版本装的路径不一样，几个都挂上，命中一个就行 */
		'services/adblock': 'adblock',
		'network/sqm': 'sqm', 'services/sqm': 'sqm',
		'network/qca-ppe-qos': 'ppe', 'status/thermal': 'thermal',
		'network/weather': 'weather2',
		'services/ddns': 'ddns',
		'services/upnp': 'upnp', 'services/miniupnpd': 'upnp',
		'vpn/wireguard': 'wg', 'services/wireguard': 'wg',
		'vpn/openvpn': 'ovpn', 'services/openvpn': 'ovpn',
		'services/frpc': 'frpc', 'services/frps': 'frpc',
		'services/aria2': 'aria2',
		'services/transmission': 'bt',
		'nas/samba': 'samba', 'services/samba': 'samba', 'services/ksmbd': 'samba',
		'services/banip': 'banip',
		'network/mwan3': 'mwan', 'services/mwan3': 'mwan',
		'network/usteer': 'usteer',
		'services/docker': 'docker', 'docker/overview': 'docker',
		'services/nlbwmon': 'nlbw', 'status/nlbwmon': 'nlbw',
		'services/smartdns': 'smartdns',
		'services/https-dns-proxy': 'doh',
		'services/uhttpd': 'web', 'services/nginx': 'web',
		'services/p910nd': 'printer',
		'services/minidlna': 'dlna', 'services/dlna': 'dlna',
		'services/vlmcsd': 'kms', 'services/kms': 'kms',
		'vpn/zerotier': 'zt', 'services/zerotier': 'zt',
		'vpn/tailscale': 'tail', 'services/tailscale': 'tail',
		'services/adguardhome': 'adguard',
		'services/mosdns': 'mosdns',
		'services/passwall': 'passwall', 'services/ssr-plus': 'passwall', 'services/homeproxy': 'passwall',
		'services/openclash': 'clash', 'services/clash': 'clash', 'services/mihomo': 'clash',
		'services/appfilter': 'appfilter',
		'services/timecontrol': 'timectl',
		'services/cpulimit': 'cpulimit',
		'services/hd-idle': 'hdidle', 'services/hdidle': 'hdidle',
		'services/wol': 'wol', 'network/wol': 'wol',
		'services/alist': 'alist', 'nas/alist': 'alist',
		'services/filebrowser': 'fbr', 'nas/filebrowser': 'fbr',
		'services/qbittorrent': 'bt',
		'services/openclash': 'openclash',
		'services/openclash-meta': 'openclash',
		'services/daed': 'daed',
		'vpn/daed': 'daed',
		'services/homeproxy': 'homeproxy',
		'vpn/homeproxy': 'homeproxy',
		'services/ssr-plus': 'ssr',
		'vpn/ssr-plus': 'ssr',
		'services/v2ray': 'v2ray',
		'services/xray': 'v2ray',
		'services/trojan': 'trojan',
		'services/trojan-plus': 'trojan',
		'services/sing-box': 'singbox',
		'vpn/sing-box': 'singbox',
		'services/shadowsocks-libev': 'ss',
		'vpn/shadowsocks': 'ss',
		'services/redsocks': 'redsocks',
		'services/tproxy': 'tproxy',
		'services/ipt2socks': 'tproxy',
		'services/tun2socks': 'tun2socks',
		'services/gost': 'gost',
		'services/hysteria': 'hysteria',
		'services/hysteria2': 'hysteria',
		'services/nftables-tproxy': 'nftproxy',
		'services/unbound': 'unbound',
		'services/stubby': 'stubby',
		'services/dnscrypt-proxy': 'dnscrypt',
		'services/dnsmasq': 'dnsmasq',
		'services/pihole': 'pihole',
		'services/adblock-fast': 'adhole',
		'services/dnslookup': 'dnslookup',
		'services/cloudflared': 'cloudflared',
		'services/ddns-go': 'ddnsgo',
		'services/ddnsgo': 'ddnsgo',
		'services/duckdns': 'duckdns',
		'network/mptcp': 'mptcp',
		'network/babeld': 'babel',
		'services/babeld': 'babel',
		'network/olsrd': 'olsr',
		'services/olsrd': 'olsr',
		'network/batman-adv': 'batman',
		'services/batman-adv': 'batman',
		'vpn/n2n': 'n2n',
		'services/n2n': 'n2n',
		'vpn/softether': 'softether',
		'services/softethervpn': 'softether',
		'vpn/ikev2': 'ikev2',
		'vpn/ipsec': 'ipsec',
		'vpn/strongswan': 'ipsec',
		'network/vlan': 'vlan',
		'network/devices': 'vlan',
		'network/bridge': 'bridge',
		'network/bonding': 'bonding',
		'network/vxlan': 'vxlan',
		'network/gre': 'gre',
		'network/tun': 'tunif',
		'nas/jellyfin': 'jellyfin',
		'services/jellyfin': 'jellyfin',
		'services/emby': 'emby',
		'services/plex': 'plex',
		'services/rclone': 'rclone',
		'services/cloudreve': 'cloudreve',
		'services/kodbox': 'kodbox',
		'services/syncthing': 'syncthing',
		'services/rsync': 'rsync',
		'services/webdav': 'webdav',
		'nas/nfs': 'nfs',
		'services/nfs': 'nfs',
		'services/netdata': 'netdata',
		'status/statistics': 'stats',
		'services/statistics': 'stats',
		'services/bwmon': 'bwmon',
		'status/vnstat': 'vnstat',
		'services/vnstat': 'vnstat',
		'status/iftop': 'iftop',
		'services/iftop': 'iftop',
		'network/iperf': 'iperf',
		'services/iperf': 'iperf',
		'status/speedtest': 'speedtest',
		'services/speedtest': 'speedtest',
		'network/mtr': 'mtr',
		'services/mtr': 'mtr',
		'network/traceroute': 'traceroute',
		'services/traceroute': 'traceroute',
		'services/tcpdump': 'tcpdump',
		'services/nmap': 'nmap',
		'services/socat': 'socat',
		'services/stunnel': 'stunnel',
		'status/htop': 'htop',
		'services/htop': 'htop',
		'services/irqbalance': 'irqbal',
		'system/cpufreq': 'cpufreq',
		'services/cpufreq': 'cpufreq',
		'system/thermal': 'thermal',
		'status/thermal': 'thermal',
		'system/fancontrol': 'fan',
		'services/fancontrol': 'fan',
		'system/gpio': 'gpio',
		'system/i2c': 'i2c',
		'system/usb_printer': 'printer',
		'system/usb': 'usb',
		'system/mmc': 'mmc',
		'services/nut': 'nut',
		'services/ups': 'ups',
		'system/button': 'button',
		'system/watchdog': 'watchdog',
		'system/sysupgrade': 'sysupgrade',
		'system/attendedsysupgrade': 'sysupgrade',
		'system/backup': 'backup',
		'system/restore': 'restore'
	};

	/* ------------------------------------------------------------ 内页 tab */
	/* 底部只留一个“桌面”，居中放在原来“无线”那一格的位置。
	   其余四个（接口/概览/系统）走右上角菜单和宫格，不再占底部。 */
	var TABS = [
		{ icon: 'home', seg: ['admin', 'services', 'pocket2', 'home'], test: function (p) { return p[1] === 'services' && p[2] === 'pocket2'; } }
	];

	function path() {
		return (window.L && L.env && L.env.dispatchpath) || [];
	}

	function renderTabs(tree) {
		var bar = $('#p2-tabs');
		if (!bar || !tree || !tree.children) return;

		var dp = path();
		var admin = tree.children.admin;
		if (!admin) return;

		TABS.forEach(function (def) {
			var node = admin;
			for (var i = 1; i < def.seg.length; i++) {
				if (!node.children || !node.children[def.seg[i]]) { node = null; break; }
				node = node.children[def.seg[i]];
			}
			if (!node) return;

			var a = el('a', 'p2-tab' + (def.test(dp) ? ' is-on' : ''));
			a.href = L.url.apply(L, def.seg);
			a.appendChild(icon(def.icon, 22));
			a.appendChild(el('span', null, _(node.title || '')));
			bar.appendChild(a);
		});

		bar.hidden = !bar.children.length;
	}

	/* 菜单树：ui.menu 是类，得 new 一个实例才有 load/getChildren */
	function loadMenu(done) {
		if (!window.L || !L.require) { done && done(false); return; }

		L.require('ui').then(function (ui) {
			var menu = (ui && ui.menu && typeof ui.menu.load === 'function') ? ui.menu : new ui.menu();

			return menu.load().then(function (tree) {
				sheetState.menu = menu;
				sheetState.tree = tree;
				renderTabs(tree);
				done && done(true);
			});
		}).catch(function () { done && done(false); });
	}

	/* ------------------------------------------------------------ 宫格数据 */
	var quick = null;
	var quickLoading = false;

	/* 这版 LuCI 没有 L.rpc，rpc 是独立模块，得 L.require 拿。
	   拿到后缓存起来，后面同步取用。 */
	var RPC = (window.L && L.rpc && L.rpc.declare) ? L.rpc : null;

	if (!RPC && window.L && L.require) {
		try {
			L.require('rpc').then(function (m) {
				if (!m || !m.declare) return;
				RPC = m;
				/* 如果宫格已经开着，数据重新拉一遍 */
				if (sheetOpen) {
					quick = null;
					loadQuick(function () { if (sheetOpen) renderSheet(); });
				}
			}).catch(function () { });
		} catch (e) { }
	}

	/* 直接打 ubus 的 /ubus 端点，不经过 RPC.declare。
	   原因：新版 rpc.js 的 declare 只吃一个对象 {object,method,params,expect}，
	   老版是四个位置参数。这个固件是新版，我们按老式传参时 object 和 method
	   全变空，请求体就不是合法 JSON-RPC，服务端回 -32700，前端只看到
	   "RPC call to . / failed"。自己发 xhr 就不存在这个版本差异。 */
	function p2rpc(object, method, params) {
		if (window.P2RPC_MOCK) return window.P2RPC_MOCK(object, method, params);

		return new Promise(function (ok, ng) {
			var env = (window.L && L.env) || {};
			var sid = env.sessionid || '';
			var path = env.ubuspath || '/ubus';

			var x = new XMLHttpRequest();
			x.open('POST', path, true);
			x.setRequestHeader('Content-Type', 'application/json');
			x.onreadystatechange = function () {
				if (x.readyState !== 4) return;

				var r = null;
				try { r = JSON.parse(x.responseText || ''); } catch (e) { }

				if (!r) {
					ng(new Error('服务端没回 JSON（HTTP ' + x.status + '）'));
					return;
				}
				if (r.error) {
					ng(new Error('RPC ' + r.error.code + '：' + (r.error.message || '')));
					return;
				}

				/* ubus 的应答是 result: [状态码, 数据]，状态码 0 才算成功。
				   之前直接把 result 当数据用，于是 r.list 永远是空，
				   一直显示的是前端兜底的那四张，换壁纸也永远静默失败。 */
				var res = r.result;
				if (!res || res[0] !== 0) {
					var code = res ? res[0] : -1;
					var why = code === 6 ? '（没有权限）'
						: code === 2 ? '（方法不存在）'
						: code === 4 ? '（参数不对）' : '';
					ng(new Error('ubus 状态 ' + code + why));
					return;
				}
				var data = res.length > 1 ? res[1] : {};

				/* 有些 rpcd 版本不解析脚本的 stdout，而是原样当字符串塞进 result[1]。
				   不 turn 回来的话，r.ok 永远是 undefined，表现就是"后端没给原因"。 */
				if (typeof data === 'string') {
					try { data = JSON.parse(data); } catch (e) { data = { raw: data }; }
				}
				ok(data);
			};
			x.onerror = function () { ng(new Error('网络错误')); };
			x.send(JSON.stringify({
				jsonrpc: '2.0', id: 1, method: 'call',
				params: [ sid, object, method, params || {} ]
			}));
		});
	}

	function rpcDeclare(obj, method, params, expect) {
		var keys = params || [];

		return function () {
			var p = {};
			for (var i = 0; i < keys.length && i < arguments.length; i++)
				p[keys[i]] = arguments[i];

			return p2rpc(obj, method, p);
		};
	}

	function loadQuick(done) {
		if (quick) { done && done(); return; }

		/* 服务端已经把快捷设置写进页面了，直接用 */
		var inj = window.__p2quick;
		if (inj && inj.entries && inj.entries.length) {
			quick = inj.entries;
			done && done();
			return;
		}

		if (quickLoading) return;
		quickLoading = true;

		var call = rpcDeclare('luci.pocket2', 'quick', [], { entries: [] });
		if (!call) {
			/* rpc 模块可能还在加载，等一下再试一次 */
			if (!loadQuick.n) loadQuick.n = 0;
			if (++loadQuick.n < 12) {
				window.setTimeout(function () { quickLoading = false; loadQuick(done); }, 250);
			} else {
				quickLoading = false; done && done();
			}
			return;
		}

		call().then(function (r) {
			quick = (r && r.entries) || [];
		}).catch(function () {
			quick = [];
		}).then(function () {
			quickLoading = false;
			done && done();
		});
	}

	/* ------------------------------------------------------------ 宫格渲染 */
	var sheetState = { entries: null, tree: null, edit: false };

	function catTint(name) {
		var n = 0;
		for (var i = 0; i < name.length; i++) n += name.charCodeAt(i);
		return n % TINTS.length;
	}

	/* 8 列一行时每格只有 80 出头，太长的名字会被截成「交换机/VLA…」。
	   这里给几个已知超长项一个短名，完整名字挂在 title 上。 */
	var SHORT = {
		'交换机/VLAN 配置': 'VLAN',
		'PPE 硬件 QoS': 'PPE QoS',
		'PPE 硬件QoS': 'PPE QoS',
		'SQM 队列管理': 'SQM 队列',
		'备份/升级': '备份升级'
	};

	function shrt(s) { return SHORT[s] || s; }

	function cell(iconName, label, tint, onClick, href, opt) {
		var editing = !!(opt && opt.edit);
		var n = el((href && !editing) ? 'a' : 'button', 'p2-cell');
		if (href && !editing) n.href = href; else n.type = 'button';

		var ic = el('span', 'ic');
		ic.style.setProperty('--c1', tint[0]);
		ic.style.setProperty('--c2', tint[1]);
		ic.appendChild(icon(iconName, 25));

		n.appendChild(ic);
		var nm = el('span', 'nm', shrt(label));
		nm.title = label;
		n.appendChild(nm);

		if (editing) {
			n.classList.add('is-edit');
			var x = el('span', 'p2-x');
			x.addEventListener('click', function (e) {
				e.preventDefault();
				e.stopPropagation();
				if (opt.del) opt.del();
			});
			n.appendChild(x);
			n.addEventListener('click', function (e) {
				e.preventDefault();
				if (opt.icon) opt.icon();
			});
			return n;
		}

		if (onClick) n.addEventListener('click', onClick);
		return n;
	}

	/* 宫格每一项在编辑态下要能删、能改图标，所以都得带上自己的路径 */
	function editOpt(path) {
		if (!sheetState.edit) return null;
		return {
			edit: 1,
			del: function () { dropItem(path); },
			icon: function () { openIconPicker(path); }
		};
	}

	/* ------------------------------------------------------------ 宫格编辑器
	 * 三个面板都是同一套浮层：选图标、加项、换壁纸。
	 * 截图里没有额外的路由，全部走 ubus 写 uci，改完立刻重渲染。 */

	var CFG_VER = 0;

	/* 上传前先在浏览器里压一遍。路由器没那么多内存，ubus 参数也塞不下原图。 */
	function pickImage(cb) {
		var inp = doc.createElement('input');
		inp.type = 'file';
		inp.accept = 'image/*';
		inp.style.display = 'none';
		doc.body.appendChild(inp);

		inp.addEventListener('change', function () {
			var f = inp.files && inp.files[0];
			if (inp.parentNode) inp.parentNode.removeChild(inp);
			if (f) cb(f);
		});

		inp.click();
	}

	function shrink(file, w, h, mime, q, cb) {
		var fr = new FileReader();

		fr.onload = function () {
			var img = new Image();

			img.onload = function () {
				var cv = doc.createElement('canvas');
				cv.width = w;
				cv.height = h;

				var g = cv.getContext('2d');
				var s = Math.max(w / img.width, h / img.height);
				var dw = img.width * s, dh = img.height * s;
				g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);

				cb(cv.toDataURL(mime, q).split(',')[1]);
			};

			img.onerror = function () { cb(null); };
			img.src = fr.result;
		};

		fr.onerror = function () { cb(null); };
		fr.readAsDataURL(file);
	}

	/* 整包一次发给 ubus，请求体一过几百 KB，rpcd 在解析阶段就挂了，
	   前端只能看到"上传失败"。切成 60KB 一段追加写，多大的图都能过。
	   16000 是 4 的倍数 —— base64 每 4 个字符一组，切在边界上才不会错位。
	   也别再往大改：单段 60KB 时 bus/jshn 那边会截断，末尾凑不满一组，
	   整段解码就废了。 */
	var UPLOAD_CHUNK = 16000;

	function doUpload(kind, b64, name, cb) {
		if (!b64) { cb(false, '读不到图片'); return; }

		var total = Math.ceil(b64.length / UPLOAD_CHUNK);
		var i = 0;

		function step() {
			if (i >= total) { cb(true); return; }

			var p = {
				kind: kind,
				name: name,
				data: b64.substr(i * UPLOAD_CHUNK, UPLOAD_CHUNK),
				part: i,
				last: (i === total - 1) ? 1 : 0
			};

			p2rpc('luci.pocket2', 'upload', p).then(function (r) {
				if (!r || !r.ok) { cb(false, (r && r.msg) || '上传失败'); return; }
				i++;
				step();
			}).catch(function (e) {
				cb(false, (e && e.message) || '上传失败');
			});
		}

		step();
	}

	function overlay(title) {
		var o = el('div', 'p2-ov');
		var c = el('div', 'p2-ov-card');
		var h = el('div', 'p2-ov-head');
		h.appendChild(el('span', 'p2-ov-t', title));

		var x = el('button', 'p2-ov-x', '关闭');
		x.type = 'button';
		h.appendChild(x);

		var b = el('div', 'p2-ov-body');
		c.appendChild(h);
		c.appendChild(b);
		o.appendChild(c);
		doc.body.appendChild(o);

		function close() {
			o.classList.remove('is-open');
			window.setTimeout(function () {
				if (o.parentNode) o.parentNode.removeChild(o);
			}, 240);
		}

		x.addEventListener('click', close);
		o.addEventListener('click', function (e) { if (e.target === o) close(); });

		requestAnimationFrame(function () {
			requestAnimationFrame(function () { o.classList.add('is-open'); });
		});

		return { close: close, body: b };
	}

	function toolbar() {
		var t = el('div', 'p2-tools');

		var ed = el('button', 'p2-tool' + (sheetState.edit ? ' is-on' : ''), sheetState.edit ? '完成' : '编辑');
		ed.type = 'button';
		ed.addEventListener('click', function () {
			sheetState.edit = !sheetState.edit;
			renderSheet(true);
		});

		var wl = el('button', 'p2-tool', '壁纸');
		wl.type = 'button';
		wl.addEventListener('click', openWallPicker);

		/* 一键切到 Argon 雪山：换掉 mediaurlbase，再整体跳 Argon 首页。
		   回来在 Argon「服务 > Pocket2 > 回到桌面」。 */
		var of = el('button', 'p2-tool', 'Argon');
		of.type = 'button';
		of.addEventListener('click', function () {
			/* ?theme= 这版 LuCI 认不动：请求回来还是 Pocket2 的壳，
			   只有 uci 的 mediaurlbase 是真开关。前端改不了 uci，
			   让 rpcd 转一手，改完再整体跳一次。 */
			if (of.getAttribute('data-busy')) return;
			of.setAttribute('data-busy', '1');
			of.textContent = '切换中';

			var base = (location.pathname.match(/^(.*?\/cgi-bin\/luci)/) || [])[1] || '/cgi-bin/luci';
			var back = function () {
				of.removeAttribute('data-busy');
				of.textContent = 'Argon';
			};

			p2rpc('luci.pocket2', 'settheme', { t: 'argon' }).then(function (r) {
				if (!r || !r.ok) { back(); alert('切换失败：' + ((r && r.msg) || '后端没回原因')); return; }
				location.href = base + '/admin/argon-home';
			}, function (e) {
				back();
				alert('切换失败：' + (e && e.message ? e.message : e));
			});
		});

		t.appendChild(ed);
		t.appendChild(wl);
		t.appendChild(of);

		if (sheetState.edit) {
			var ad = el('button', 'p2-tool is-on', '＋ 添加');
			ad.type = 'button';
			ad.addEventListener('click', openAddPicker);
			t.appendChild(ad);
		}

		return t;
	}

	function dropItem(path) {
		CFG.hide[path] = 1;
		CFG_VER++;

		var call = rpcDeclare('luci.pocket2', 'hide', [ 'p', 'v' ], {});
		if (call) call(path, 1).catch(function () { });

		renderSheet(true);
	}

	function putIcon(path, name) {
		CFG.icon[path] = name;
		CFG_VER++;

		var call = rpcDeclare('luci.pocket2', 'seticon', [ 'p', 'i' ], {});
		if (call) call(path, name).then(function (r) {
			if (r && !r.ok) toast((r.msg || '图标没存上'));
		}).catch(function () { toast('图标没存上'); });

		renderSheet(true);
	}

	function openIconPicker(path) {
		var ov = overlay('选一个图标');
		iconGroups().forEach(function (grp) {
			ov.body.appendChild(el('h4', 'p2-ov-g', grp.g));

			var grid = el('div', 'p2-icons');
			grp.keys.forEach(function (nm) {
				var b = el('button', 'p2-icb' + (CFG.icon[path] === nm ? ' is-on' : ''));
				b.type = 'button';
				b.title = nm;
				b.appendChild(icon(nm, 24));
				b.addEventListener('click', function () {
					putIcon(path, nm);
					ov.close();
				});
				grid.appendChild(b);
			});
			ov.body.appendChild(grid);
		});
		var ug = el('div', 'p2-icons');
		var ub = el('button', 'p2-icb is-up');
		ub.type = 'button';
		ub.title = '上传图片当图标';
		ub.appendChild(icon('image', 22));

		ub.addEventListener('click', function () {
			if (ub.disabled) return;
			ub.disabled = true;

			pickImage(function (f) {
				shrink(f, 128, 128, 'image/png', 1, function (b64) {
					var name = 'i' + Date.now() + '.png';
					doUpload('icon', b64, name, function (ok, msg) {
						if (!ok) { ub.disabled = false; ub.title = msg || '上传失败'; return; }
						putIcon(path, 'u:' + name);
						ov.close();
					});
				});
			});
		});

		ug.appendChild(ub);

		/* 自定义放最前面，用户传了图之后一眼能看到 */
		var h4 = el('h4', 'p2-ov-g', '自定义');
		ov.body.insertBefore(h4, ov.body.firstChild);
		ov.body.insertBefore(ug, h4.nextSibling);

		ov.body.appendChild(el('p', 'p2-ov-note', '图标只改宫格里这一项，不影响 LuCI 自己的菜单。上传的图会存成 128×128 的 PNG。'));
	}

	function openAddPicker() {
		var ov = overlay('添加一项');

		var items = [];
		var seenPath = {};
		PAGES.forEach(function (g) {
			g.items.forEach(function (it) {
				var p = it.seg.join('/');
				if (seenPath[p] || CFG.hide[p]) return;
				seenPath[p] = 1;
				items.push({ t: it.t, p: p, ic: it.ic });
			});
		});

		var list = el('div', 'p2-add');
		items.forEach(function (it) {
			var b = el('button', 'p2-addb');
			b.type = 'button';
			b.appendChild(icon(it.ic, 20));
			b.appendChild(el('span', null, it.t));
			b.addEventListener('click', function () {
				CFG.extra.push({ t: it.t, p: it.p, i: it.ic });
				CFG_VER++;

				var call = rpcDeclare('luci.pocket2', 'addextra', [ 't', 'p', 'i' ], {});
				if (call) call(it.t, it.p, it.ic).catch(function () { });

				renderSheet(true);
				ov.close();
			});
			list.appendChild(b);
		});

		ov.body.appendChild(list);
	}

	/* 内置四张。接口要是挂了，至少这几张还能换，只是重启后不记得。 */
	var WALLS_FALLBACK = [
		[ 'wallpaper.jpg', '默认 夜空' ],
		[ 'night-ridge.jpg', '星岭' ],
		[ 'cloud-moon.jpg', '云月' ],
		[ 'deep-space.jpg', '深空' ]
	];

	/* 轻提示。写操作失败得让人看见，不然"改了没生效"跟没改一样。 */
	var toastEl = null;
	function toast(msg) {
		if (!toastEl) {
			toastEl = el('div', 'p2-toast', '');
			doc.body.appendChild(toastEl);
		}
		toastEl.textContent = msg;
		toastEl.classList.add('is-on');

		window.clearTimeout(toast.t);
		toast.t = window.setTimeout(function () {
			toastEl.classList.remove('is-on');
		}, 2400);
	}

	function ovWarn(ov, msg) {
		var w = ov.body.querySelector('.p2-ov-warn');
		if (!w) {
			w = el('p', 'p2-ov-warn', '');
			ov.body.insertBefore(w, ov.body.firstChild);
		}
		w.textContent = msg;
	}

	function paintWalls(ov, list, now, err) {
		ov.body.textContent = '';

		if (err) {
			ov.body.appendChild(el('p', 'p2-ov-warn', '壁纸接口出错：' + err));
			ov.body.appendChild(el('p', 'p2-ov-note',
				'下面是内置列表，能选，但重启后会回到默认。点最底下的「后端自检」看看哪一步断了。'));
		}

		var grid = el('div', 'p2-walls');

		list.forEach(function (it) {
			var f = it[0], nm = it[1];
			var b = el('button', 'p2-wallb' + (f === now ? ' is-on' : ''));
			b.type = 'button';
			b.style.backgroundImage = 'url("' + wallUrl(f) + '")';
			b.appendChild(el('span', 'p2-wallb-n', nm));

			b.addEventListener('click', function () {
				CFG.wall = f;
				WALLV = Date.now();
				applyWall(f);

				/* 存不住就别关面板，不然红字一闪而过，用户只看到"换了没生效"。 */
				var c2 = rpcDeclare('luci.pocket2', 'setwall', [ 'f' ], { });
				if (!c2) { ov.close(); return; }

				c2(f).then(function (r) {
					if (r && r.ok) { ov.close(); return; }

					var why = (r && (r.msg || r.raw)) || JSON.stringify(r || null);
					ovWarn(ov, '没存上：' + String(why).slice(0, 120));
				}).catch(function (e) {
					ovWarn(ov, '没存上：' + ((e && e.message) || '未知错误'));
				});
			});

			grid.appendChild(b);
		});

		var up = el('button', 'p2-wallb is-up');
		up.type = 'button';
		up.appendChild(el('span', 'p2-wallb-n', '＋ 自定义'));

		up.addEventListener('click', function () {
			if (up.disabled) return;
			up.disabled = true;
			up.textContent = '选图中…';

			pickImage(function (f) {
				up.textContent = '压缩中…';

				shrink(f, 720, 1280, 'image/jpeg', .78, function (b64) {
					var name = 'u' + Date.now() + '.jpg';
					up.textContent = '上传中…';

					doUpload('wall', b64, name, function (ok, msg) {
						if (!ok) {
							up.disabled = false;
							up.textContent = msg || '上传失败';
							return;
						}

						CFG.wall = name;
						applyWall(name);

						var c2 = rpcDeclare('luci.pocket2', 'setwall', [ 'f' ], { });
						if (!c2) { ov.close(); return; }

						c2(name).then(function (r) {
							if (r && r.ok) { ov.close(); return; }
							ovWarn(ov, '存不住' + (r && r.msg ? '：' + r.msg : ''));
						}).catch(function (e) {
							ovWarn(ov, '存不住：' + ((e && e.message) || '未知错误'));
						});
					});
				});
			});
		});

		grid.appendChild(up);
		ov.body.appendChild(grid);

		ov.body.appendChild(el('p', 'p2-ov-note',
			'上传的图会压到 720×1280 存进路由器。也可以用 SSH 把 jpg 放进 /www/luci-static/pocket2/wall/。'));

		var dg = el('button', 'p2-diag-b', '后端自检');
		dg.type = 'button';
		dg.addEventListener('click', selfCheck);
		ov.body.appendChild(dg);
	}

	function openWallPicker() {
		var ov = overlay('换壁纸');
		ov.body.appendChild(el('p', 'p2-ov-note', '读图中…'));

		var call = rpcDeclare('luci.pocket2', 'walls', [], { });

		if (!call) {
			paintWalls(ov, WALLS_FALLBACK, CFG.wall, '前端还没拿到 rpc 模块');
			return;
		}

		call().then(function (r) {
			var list = (r && r.list && r.list.length) ? r.list : WALLS_FALLBACK;
			paintWalls(ov, list, (r && r.now) || CFG.wall, '');
		}).catch(function (e) {
			paintWalls(ov, WALLS_FALLBACK, CFG.wall, (e && (e.message || e)) || '未知错误');
		});
	}

	/* 逐个调后端方法，把结果摊开。
	   接口全挂的时候，光看「读不到」没法定位是权限、方法没注册、还是方法内部报错。 */
	function selfCheck() {
		var ov = overlay('后端自检');
		var out = el('pre', 'p2-diag', '');
		var lines = [];
		var ms = [ 'ping', 'cfg', 'walls', 'status' ];

		ov.body.appendChild(out);
		ov.body.appendChild(el('p', 'p2-ov-note', 'ping 通说明方法表和权限没问题；ping 不通就是 rpcd 没加载脚本。'));

		function render() {
			out.textContent = lines.filter(function (x) { return x; }).join('\n');
		}

		function step(i) {
			if (i >= ms.length) return;

			var m = ms[i];
			var c = null;
			try { c = rpcDeclare('luci.pocket2', m, [], { }); } catch (e) { }

			if (!c) {
				lines[i] = m + '  ✗ 没有 rpc 声明';
				render();
				step(i + 1);
				return;
			}

			lines[i] = m + '  …';
			render();

			c().then(function (r) {
				lines[i] = m + '  ✓ ' + JSON.stringify(r).slice(0, 110);
				render();
				step(i + 1);
			}).catch(function (e) {
				lines[i] = m + '  ✗ ' + ((e && (e.message || e)) || '未知错误').toString().slice(0, 110);
				render();
				step(i + 1);
			});
		}

		step(0);
	}

	/* 配置：隐藏项、自定义图标、额外添加、当前壁纸 */
	function loadCfg(tries) {
		tries = tries || 0;

		var call = rpcDeclare('luci.pocket2', 'cfg', [], {});
		if (!call) {
			if (tries < 24) window.setTimeout(function () { loadCfg(tries + 1); }, 250);
			return;
		}

		call().then(function (r) {
			if (!r) return;

			CFG.wall = r.wall || 'wallpaper.jpg';
			CFG.hide = {};
			(r.hide || []).forEach(function (p) { CFG.hide[p] = 1; });
			CFG.icon = r.icon || {};
			CFG.extra = r.extra || [];

			applyWall(CFG.wall);
			if (sheetOpen) renderSheet(true);
		}).catch(function () { });
	}

	var sheetSig = '';

	function renderSheet(force) {
		var body = $('#p2-sheet-body');
		if (!body) return;

		var q = ($('#p2-search') || {}).value || '';
		var kw = q.trim().toLowerCase();

		var sig = kw + '|' + ((sheetState.entries || []).length) + '|' + (sheetState.tree ? 1 : 0) + '|' + (sheetState.edit ? 1 : 0);
		if (!force && sig === sheetSig) return;
		sheetSig = sig;
		var hit = function (s) { return !kw || String(s).toLowerCase().indexOf(kw) >= 0; };

		/* 同一个内容重复渲染会把用户在滑的列表打断，先算个指纹 */
		var keep = body.scrollTop;

		body.textContent = '';

		body.appendChild(toolbar());

		var any = false;

		/* 快捷设置：接口给了就用接口的（带当前值），没给就用内置骨架 */
		var entries = (sheetState.entries && sheetState.entries.length) ? sheetState.entries : QUICK;
		var qs = entries.filter(function (e) { return hit(e.label); });
		if (qs.length && !sheetState.edit) {
			var g = el('div', 'p2-group');
			g.appendChild(el('h3', null, '快捷设置'));
			var grid = el('div', 'p2-grid');
			qs.forEach(function (e, i) {
				grid.appendChild(cell(e.icon || 'sliders', e.label, TINTS[i % TINTS.length], function () { openPop(e); }));
			});
			g.appendChild(grid);
			body.appendChild(g);
			any = true;
		}

		/* 页面：内置表直接出，不等任何异步 */
		var seen = {};
		var titleSeen = {};
		var groups = {};

		/* 真实菜单树里「标题 -> 路径」。固件改过路由的话（router-tool 之类），
		   内置表里的 seg 会 404，所以能拿到菜单就以菜单为准。 */
		var realByTitle = {};
		(function walk(node, prefix) {
			if (!node || !node.children) return;
			Object.keys(node.children).forEach(function (k) {
				var ch = node.children[k];
				if (!ch) return;
				var path = prefix ? (prefix + '/' + k) : k;
				if (ch.title && ch.action) realByTitle[ch.title] = path;
				walk(ch, path);
			});
		})(sheetState.tree && sheetState.tree.children && sheetState.tree.children.admin, 'admin');
		var realList = Object.keys(realByTitle).map(function (k) { return realByTitle[k]; });

		/* 拿内置路径去菜单里找同名页面：
		   先用最后两段（status/routes），再用最后一段（/package 能命中 package-manager） */
		/* 只认干净路径。有些第三方包会把菜单 key 写成 "routes}" 这种带错字符的，
		   以前用 indexOf 模糊匹配会把它选出来，点进去就是 /admin/status/routes} 的 404。 */
		function cleanPath(p) {
			return typeof p == 'string' && /^[a-z0-9][a-z0-9\/_.-]*$/i.test(p);
		}

		/* 菜单树里有没有这条路径（admin 开头） */
	function menuHas(seg) {
		var tree = sheetState && sheetState.tree;
		if (!tree || !tree.children) return false;
		var node = tree;
		for (var i = 0; i < seg.length; i++) {
			if (!node.children || !node.children[seg[i]]) return false;
			node = node.children[seg[i]];
		}
		return true;
	}

	function findByTail(seg) {
			var two = seg.slice(-2).join('/');
			var last = seg[seg.length - 1];
			var i, p;
			for (i = 0; i < realList.length; i++) {
				p = realList[i];
				if (!cleanPath(p)) continue;
				if (p === two || p.slice(-(two.length + 1)) === '/' + two) return p;
			}
			for (i = 0; i < realList.length; i++) {
				p = realList[i];
				if (!cleanPath(p)) continue;
				if (p.slice(-(last.length + 1)) === '/' + last) return p;
			}
			return null;
		}

		PAGES.forEach(function (grp) {
			var items = grp.items.filter(function (it) { return hit(it.t); });
			if (!items.length) return;

			var g2 = el('div', 'p2-group');
			g2.appendChild(el('h3', null, grp.g));
			var grid2 = el('div', 'p2-grid');
			var n = 0;

			items.forEach(function (it) {
				/* 名称/顺序/图标照内置表走，只把链接换成菜单里的真实路径。
				   先按标题精确对；对不上再按路径尾段对（固件常把「实时流量」改叫「实时信息」）。 */
				var path = it.seg.join('/');
				if (CFG.hide[path]) return;

				/* 内置路径只要菜单里真有这个节点，就优先用它。
				   以前一律按标题对，菜单里"无线"有两个（状态>无线、网络>无线），
				   标题一模一样，结果被状态页那一个抢走，点无线进了信号图表。 */
				var real = null;
				if (menuHas(it.seg)) {
					real = it.seg.join('/');
				} else {
					real = realByTitle[it.t];
					if (!cleanPath(real)) real = findByTail(it.seg);
				}
				var href = real ? L.url.apply(L, real.split('/')) : L.url.apply(L, it.seg);
				if (seen[href] || titleSeen[it.t]) return;
				seen[href] = 1;
				titleSeen[it.t] = 1;
				grid2.appendChild(cell(CFG.icon[path] || it.ic, it.t,
					TINTS[(catTint(grp.g) + n) % TINTS.length], null, href, editOpt(path)));
				n++;
			});

			g2.appendChild(grid2);
			body.appendChild(g2);
			groups[grp.key] = { grid: grid2, n: n };
			any = true;
		});

		/* 菜单树里还有内置表没覆盖的（服务、插件这些）。
		 * 注意：不能读 node.name —— 这版 LuCI 的节点不一定带 name，
		 * 读出来是 undefined，所有分类就会全部落进同一个组里（上一版就是这么错的）。
		 * 直接用 children 的 key，key 就是分类名 / 页面名。 */
		var tree = sheetState.tree;
		var admin = tree && tree.children && tree.children.admin;

		if (admin && admin.children) {
			Object.keys(admin.children).forEach(function (ck) {
				/* 只补标准分类。uci / 首页 这类是 LuCI 的内部节点，点了必 404 */
				if ([ 'status', 'system', 'network', 'services', 'vpn', 'modem' ].indexOf(ck) < 0) return;

				var cat = admin.children[ck];
				if (!cat || !cat.children) return;

				var pool = [];

				Object.keys(cat.children).forEach(function (pk) {
					var p = cat.children[pk];
					if (!p) return;

					/* apply_rollback / router_tool_* 这类是内部动作，没标题或带下划线前缀的都滤掉 */
					if (!p.title) return;
					/* 只有标题没有 action 的节点点进去必 404，LuCI 自己的菜单也不显示 */
					if (!p.action) return;
					/* 交换机 / VLAN：页面文件在，但依赖 swconfig 的 switch 配置。
					   这台设备是 DSA 架构（network 里没有 switch 段），dispatcher 不会
					   注册这两个路由，点了就是 404，直接不显示。 */
					if (ck === 'network' && (pk === 'switch' || pk === 'switch-vlan')) return;
					if (pk.charAt(0) === '_') return;
					/* “Pocket2 / 回到桌面”是我们自己的切换入口，别当成宫格卡片 */
					if (ck === 'services' && pk === 'pocket2') return;
					if (/^(revert|confirm|apply_|router_tool|remote_addr)/.test(pk)) return;

					var seg = [ 'admin', ck, pk ];
					var segPath = seg.join('/');
					if (CFG.hide[segPath]) return;

					var href = L.url.apply(L, seg);
					var t = _(p.title || pk);
					if (seen[href] || titleSeen[t]) return;
					if (!hit(t)) return;

					seen[href] = 1;
					titleSeen[t] = 1;
					pool.push({
						ic: PAGE_ICON[ck + '/' + pk] || CAT_ICON[ck] || 'grid',
						t: t,
						href: href,
						p: segPath
					});
				});

				if (!pool.length) return;

				var host = groups[ck];

				/* 已有同名分组就往里塞，别另起一个「状态」 */
				if (host) {
					pool.forEach(function (it, i) {
						host.grid.appendChild(cell(CFG.icon[it.p] || it.ic, it.t,
						TINTS[(host.n + i) % TINTS.length], null, it.href, editOpt(it.p)));
					});
					host.n += pool.length;
					return;
				}

				var g4 = el('div', 'p2-group');
				g4.appendChild(el('h3', null, _(cat.title || ck)));
				var grid4 = el('div', 'p2-grid');

				pool.forEach(function (it, i) {
					grid4.appendChild(cell(CFG.icon[it.p] || it.ic, it.t,
						TINTS[i % TINTS.length], null, it.href, editOpt(it.p)));
				});

				g4.appendChild(grid4);

				/* 「服务」挪到快捷设置正下方：这块是插件入口，比状态更常用 */
				if (ck === 'services') {
					/* 「服务」放最上面：只有插件入口，位置固定在工具栏下面第一格 */
					body.insertBefore(g4, body.children[1] || null);
				} else {
					body.appendChild(g4);
				}
				groups[ck] = { grid: grid4, n: pool.length };
			});
		}

		if (CFG.extra.length && !kw) {
			var gx = el('div', 'p2-group');
			gx.appendChild(el('h3', null, '我的'));
			var gx2 = el('div', 'p2-grid');
			CFG.extra.forEach(function (it, i) {
				if (CFG.hide[it.p]) return;
				gx2.appendChild(cell(CFG.icon[it.p] || it.i || 'star', it.t, TINTS[i % TINTS.length],
					null, L.url.apply(L, it.p.split('/')), editOpt(it.p)));
			});
			if (gx2.childNodes.length) {
				gx.appendChild(gx2);
				body.appendChild(gx);
				any = true;
			}
		}

		if (!any) {
			body.appendChild(el('div', 'p2-empty', kw ? '没有匹配项' : '功能列表没加载出来'));

			if (!kw) {
				var re = el('button', 'p2-retry', '重试');
				re.type = 'button';
				re.addEventListener('click', function () {
					re.textContent = '加载中…';
					re.disabled = true;
					loadQuick(function () {
						sheetState.entries = quick;
						loadMenu(function () { renderSheet(); });
					});
				});
				body.appendChild(re);
			}
		}

		body.scrollTop = keep;
	}

	/* ------------------------------------------------------------ 面板开关 */
	var sheetOpen = false;

	function openSheet() {
		var s = $('#p2-sheet');
		if (!s || sheetOpen) return;
		sheetOpen = true;

		s.hidden = false;
		s.style.transform = '';

		/* 万一 DOM 被外部清过，重建一次 */
		var sb = $('#p2-sheet-body');
		if (sb && !sb.children.length) sheetSig = '';

		renderSheet();

		requestAnimationFrame(function () {
			requestAnimationFrame(function () { s.classList.add('is-open'); });
		});

		loadQuick(function () {
			sheetState.entries = quick;
			renderSheet();
		});

		doc.documentElement.classList.add('p2-locked');
	}

	function closeSheet() {
		var s = $('#p2-sheet');
		if (!s || !sheetOpen) return;
		sheetOpen = false;

		s.classList.remove('is-open');
		doc.documentElement.classList.remove('p2-locked');

		window.setTimeout(function () {
			if (!s.classList.contains('is-open')) s.hidden = true;
		}, 320);
	}

	/* ------------------------------------------------------------ 小面板 */
	var popEntry = null;
	var popVals = {};

	function openPop(entry) {
		var pop = $('#p2-pop');
		if (!pop) return;

		popEntry = entry;
		popVals = {};

		$('#p2-pop-title').textContent = entry.label;

		var ico = $('#p2-pop-ico');
		ico.textContent = '';
		ico.appendChild(icon(entry.icon, 19));

		var body = $('#p2-pop-body');
		body.textContent = '';

		(entry.fields || []).forEach(function (f) {
			popVals[f.key] = f.type === 'password' ? '' : f.value;

			var row = el('div', 'p2-field');
			row.appendChild(el('span', null, f.label));
			var ctl = el('div', 'ctl');

			if (f.type === 'toggle') {
				var sw = el('div', 'p2-sw' + (f.value === '1' ? ' on' : ''));
				sw.setAttribute('role', 'switch');
				sw.setAttribute('tabindex', '0');
				var flip = function () {
					var on = !sw.classList.contains('on');
					sw.classList.toggle('on', on);
					sw.setAttribute('aria-checked', String(on));
					popVals[f.key] = on ? '1' : '0';
				};
				sw.addEventListener('click', flip);
				sw.addEventListener('keydown', function (e) {
					if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
				});
				ctl.appendChild(sw);
			}
			else if (f.type === 'select') {
				var sel = el('select');
				String(f.options || '').split(',').forEach(function (o) {
					if (!o) return;
					var op = el('option', null, o);
					op.value = o;
					if (o === f.value) op.selected = true;
					sel.appendChild(op);
				});
				sel.addEventListener('change', function () { popVals[f.key] = sel.value; });
				ctl.appendChild(sel);
			}
			else {
				var inp = el('input');
				inp.type = f.type === 'password' ? 'password' : 'text';
				inp.value = f.value || '';
				inp.placeholder = f.ph || '';
				inp.autocomplete = 'off';
				inp.spellcheck = false;
				inp.addEventListener('input', function () { popVals[f.key] = inp.value; });
				ctl.appendChild(inp);
			}

			row.appendChild(ctl);
			body.appendChild(row);
		});

		note('');
		var save = $('#p2-pop-save');
		if (save) save.disabled = false;
		pop.hidden = false;
	}

	function closePop() {
		var pop = $('#p2-pop');
		if (pop) pop.hidden = true;
		popEntry = null;
	}

	function note(msg) {
		var n = $('#p2-note');
		if (n) n.textContent = msg || '';
	}

	function savePop() {
		var entry = popEntry;
		if (!entry) return;

		var dirty = (entry.fields || []).filter(function (f) {
			var v = popVals[f.key];
			if (f.type === 'password') return !!(v && v.length);
			return v !== undefined && String(v) !== String(f.value);
		});

		if (!dirty.length) { note('没有改动'); return; }

		var btn = $('#p2-pop-save');
		if (btn) btn.disabled = true;
		note('保存中…');

		var call = rpcDeclare('luci.pocket2', 'apply', ['section', 'key', 'value'], { code: 0, msg: '' });
		if (!call) { note('接口不可用'); if (btn) btn.disabled = false; return; }

		var i = 0;
		var fail = '';

		function step() {
			if (i >= dirty.length) {
				if (btn) btn.disabled = false;
				if (fail) { note(fail); return; }
				note('已保存');
				quick = null;
				/* 配置真变了，整页重来一次，界面和实际状态就不会对不上 */
				window.setTimeout(function () { window.location.reload(); }, 700);
				return;
			}

			var f = dirty[i++];
			call(entry.id, f.key, popVals[f.key]).then(function (r) {
				if (!r || r.code !== 1) fail = (r && r.msg) || '保存失败';
			}).catch(function () {
				fail = '保存失败';
			}).then(step);
		}

		step();
	}

	/* ------------------------------------------------------------ 边缘左滑 */
	function setupEdge() {
		var id = null, sx = 0, sy = 0, st = 0;
		var dragging = false, target = null, width = 0;

		function reset() { id = null; dragging = false; }

		function isDesk() { return doc.body.classList.contains('p2-desk-on'); }

		/* 输入框、表格、小面板里横滑有别的含义，别抢 */
		function blocked(t) {
			try { return !!(t && t.closest && t.closest('input, textarea, select, .table, #p2-pop')); }
			catch (err) { return false; }
		}

		doc.addEventListener('pointerdown', function (e) {
			if (e.pointerType !== 'touch' || e.isPrimary === false) return;
			if (sheetOpen) return;

			var s = $('#p2-sheet');
			if (!s || blocked(e.target)) return;

			var w = doc.documentElement.clientWidth || window.innerWidth;
			/* 桌面页整块右侧 60% 都能起手；内页只在最右 110px，免得和内容打架 */
			var zone = isDesk() ? w * 0.4 : w - 110;
			if (e.clientX < zone) return;

			id = e.pointerId;
			sx = e.clientX;
			sy = e.clientY;
			st = Date.now();
			dragging = false;
			target = s;
			width = w;
		}, { passive: true, capture: true });

		doc.addEventListener('pointermove', function (e) {
			if (id === null || e.isPrimary === false) return;

			var mx = e.clientX - sx;
			var my = e.clientY - sy;
			var adx = Math.abs(mx), ady = Math.abs(my);

			if (!dragging) {
				/* 明显是竖着滑，让给页面滚动 */
				if (ady > adx * 1.6 && ady > 14) { reset(); return; }
				if (mx > -6 || adx < 6) return;

				dragging = true;
				target.hidden = false;
				target.style.transition = 'none';
				target.style.transform = 'translate3d(' + width + 'px,0,0)';
				renderSheet();
			}

			var off = Math.max(0, Math.min(width, width + mx));
			target.style.transform = 'translate3d(' + off + 'px,0,0)';
		}, { passive: true });

		function finish(e) {
			if (id === null) return;
			if (!dragging || !target) { reset(); return; }

			var mx = e.clientX - sx;
			var adx = Math.abs(mx);
			var v = adx / Math.max(1, Date.now() - st);
			var off = Math.max(0, Math.min(width, width + mx));

			target.style.transition = '';
			target.style.transform = '';

			/* 滑过 45px 就算打开；短促甩一下也给。手机上短滑才是常态 */
			if (adx >= 45 || (v > 0.25 && adx > 24)) {
				sheetOpen = true;
				target.classList.add('is-open');
				doc.documentElement.classList.add('p2-locked');
				loadQuick(function () {
					sheetState.entries = quick;
					renderSheet();
				});
			}
			else {
				target.hidden = true;
			}

			reset();
		}

		doc.addEventListener('pointerup', finish, { passive: true });
		doc.addEventListener('pointercancel', function () {
			if (dragging && target) {
				target.style.transition = '';
				target.style.transform = '';
				target.classList.remove('is-open');
				target.hidden = true;
			}
			reset();
		}, { passive: true });

		setupSheetSwipe();
	}

	/* 抽屉打开后，往右滑或往下滑都能关掉 */
	function setupSheetSwipe() {
		var s = $('#p2-sheet');
		if (!s) return;

		var id = null, sx = 0, sy = 0, dragging = false, dx = 0, dy = 0;

		s.addEventListener('pointerdown', function (e) {
			if (e.pointerType !== 'touch' || !sheetOpen) return;
			if (e.target.closest && e.target.closest('input, .p2-search')) return;
			id = e.pointerId;
			sx = e.clientX;
			sy = e.clientY;
			dragging = false;
			dx = 0; dy = 0;
		}, { passive: true });

		s.addEventListener('pointermove', function (e) {
			if (id === null) return;

			dx = e.clientX - sx;
			dy = e.clientY - sy;

			if (!dragging) {
				/* 只做横向：列表本身要能上下滚，抢竖向会打架 */
				if (Math.abs(dx) < 8) return;
				if (dx <= 0 || dx < Math.abs(dy)) { id = null; return; }
				dragging = true;
				s.style.transition = 'none';
			}

			s.style.transform = 'translate3d(' + dx + 'px,0,0)';
			s.style.opacity = String(Math.max(0.4, 1 - dx / 460));
		}, { passive: true });

		function end() {
			if (id === null) return;

			s.style.transition = '';
			s.style.transform = '';
			s.style.opacity = '';

			if (dragging && dx > 60) closeSheet();

			id = null;
			dragging = false;
			dx = 0; dy = 0;
		}

		s.addEventListener('pointerup', end, { passive: true });
		s.addEventListener('pointercancel', end, { passive: true });
	}


	/* ------------------------------------------------------------ 上滑抽屉 */
	/* 桌面整屏不滚动，上滑不会跟内容抢，抽屉正好从这里起手。
	   里面放实时状态和几个最常用的动作，省得为了看个温度点进内页。 */
	var drawer = null, drTimer = 0, drWarm = 0, drOpen = false;

	function buildDrawer() {
		if (drawer) return drawer;

		var d = el('div', 'p2-dr');
		d.id = 'p2-dr';

		var card = el('div', 'p2-dr-card');

		/* 抓手占顶部一整条，手指落在这一带都好拖，不用瞄那根 4px 的小条 */
		var grip = el('div', 'p2-dr-grip');
		grip.appendChild(el('span', null));
		card.appendChild(grip);

		var body = el('div', 'p2-dr-body');
		card.appendChild(body);

		var stats = el('div', 'p2-dr-stats');
		[ [ 'cpu', 'CPU' ], [ 'mem', '内存' ], [ 'temp', '温度' ], [ 'up', '在线' ] ].forEach(function (it) {
			var b = el('div', 'p2-dr-st');
			b.dataset.k = it[0];
			b.appendChild(el('b', null, '–'));
			b.appendChild(el('i', null, it[1]));
			stats.appendChild(b);
		});
		body.appendChild(stats);

		var sp = el('div', 'p2-dr-sp');
		[ [ 'rx', '下行' ], [ 'tx', '上行' ] ].forEach(function (it) {
			var r = el('div', 'p2-dr-spr');
			r.dataset.k = it[0];
			r.appendChild(el('span', 'p2-dr-spl', it[1]));
			var tr = el('span', 'p2-dr-spt');
			tr.appendChild(el('span', 'p2-dr-spf'));
			r.appendChild(tr);
			r.appendChild(el('span', 'p2-dr-spv', '0'));
			sp.appendChild(r);
		});
		body.appendChild(sp);

		/* CPU / 内存 的迷你曲线：纯前端攒点，最近 40 次 */
		var chart = el('div', 'p2-dr-chart');
		[ [ 'cpu', 'CPU' ], [ 'mem', '内存' ] ].forEach(function (it) {
			var w = el('div', 'p2-dr-ci');
			var h = el('div', 'p2-dr-ch');
			h.appendChild(el('span', null, it[1]));
			h.appendChild(el('b', null, '–'));
			w.appendChild(h);

			var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
			svg.setAttribute('class', 'p2-dr-spk');
			svg.setAttribute('data-k', it[0]);
			svg.setAttribute('viewBox', '0 0 100 30');
			svg.setAttribute('preserveAspectRatio', 'none');
			var ar = doc.createElementNS('http://www.w3.org/2000/svg', 'polygon');
			ar.setAttribute('points', '');
			svg.appendChild(ar);
			var pl = doc.createElementNS('http://www.w3.org/2000/svg', 'polyline');
			pl.setAttribute('points', '');
			svg.appendChild(pl);
			w.appendChild(svg);

			chart.appendChild(w);
		});
		body.appendChild(chart);

		var info = el('div', 'p2-dr-info');
		[ [ 'wan', 'WAN' ], [ 'lan', '内网' ], [ 'fw', '固件' ] ].forEach(function (it) {
			var r = el('div', 'p2-dr-ir');
			r.dataset.k = it[0];
			r.appendChild(el('i', null, it[1]));
			r.appendChild(el('span', null, '–'));
			info.appendChild(r);
		});
		body.appendChild(info);

		var acts = el('div', 'p2-dr-acts');
		[ [ 'wifi', 'wifi', '无线' ], [ 'net', 'route', '重启网络' ], [ 'cache', 'archive', '清缓存' ],
		  [ 'log', 'doc', '日志' ], [ 'term', 'term', '终端' ], [ 'reboot', 'power', '重启' ] ].forEach(function (b) {
			var btn = el('button', 'p2-dr-a' + (b[0] === 'reboot' ? ' is-danger' : ''));
			btn.dataset.k = b[0];
			btn.appendChild(icon(b[1], 22));
			btn.appendChild(el('span', null, b[2]));
			acts.appendChild(btn);
		});
		body.appendChild(acts);

		var qa = el('div', 'p2-dr-qa');
		[ [ '无线', 'admin', 'network', 'wireless' ], [ 'DHCP', 'admin', 'network', 'dhcp' ],
		  [ '防火墙', 'admin', 'network', 'firewall' ], [ '系统', 'admin', 'system', 'system' ] ].forEach(function (it) {
			var a = el('a', 'p2-dr-q');
			a.href = L.url(it[1], it[2], it[3]);
			a.appendChild(el('span', null, it[0]));
			qa.appendChild(a);
		});
		body.appendChild(qa);

		d.appendChild(card);
		doc.body.appendChild(d);

		d.addEventListener('click', function (e) {
			if (e.target === d) closeDrawer();
		});
		acts.addEventListener('click', drAction);

		/* 抓手往下拖就关，跟手机下拉面板一个手感 */
		var sy = 0, dy = 0, drag = false;
		grip.addEventListener('touchstart', function (e) {
			sy = e.touches[0].clientY;
			drag = true;
			card.style.transition = 'none';
		}, { passive: true });
		grip.addEventListener('touchmove', function (e) {
			if (!drag) return;
			dy = Math.max(0, e.touches[0].clientY - sy);
			card.style.transform = 'translateY(' + dy + 'px)';
			if (e.cancelable) e.preventDefault();
		}, { passive: false });
		grip.addEventListener('touchend', function () {
			drag = false;
			card.style.transition = '';
			card.style.transform = '';
			if (dy > 70) closeDrawer();
			dy = 0;
		}, { passive: true });

		drawer = d;
		return d;
	}

	function setDr(k, v) {
		var b = drawer && drawer.querySelector('.p2-dr-st[data-k="' + k + '"] b');
		if (b) b.textContent = v;
	}

	var drHist = { cpu: [], mem: [] };

	function paintSpark(k, v) {
		var a = drHist[k];
		a.push(v);
		if (a.length > 40) a.shift();

		var n = a.length;
		var pts = [];
		for (var i = 0; i < n; i++) {
			var px = n > 1 ? (i / (n - 1)) * 100 : 0;
			var py = 30 - Math.max(0, Math.min(100, a[i])) * 0.28;
			pts.push(px.toFixed(2) + ',' + py.toFixed(2));
		}

		var svg = drawer && drawer.querySelector('.p2-dr-spk[data-k="' + k + '"]');
		if (!svg) return;

		var line = pts.join(' ');
		svg.querySelector('polyline').setAttribute('points', line);
		svg.querySelector('polygon').setAttribute('points', '0,30 ' + line + ' 100,30');

		var head = svg.parentNode.querySelector('.p2-dr-ch b');
		if (head) head.textContent = v + '%';
	}

	function setInfo(k, v) {
		var n = drawer && drawer.querySelector('.p2-dr-ir[data-k="' + k + '"] span');
		if (n) n.textContent = v || '–';
	}

	function fmtUp(sec) {
		sec = sec || 0;
		var d = Math.floor(sec / 86400);
		var h = Math.floor((sec % 86400) / 3600);
		var m = Math.floor((sec % 3600) / 60);
		if (d) return d + '天' + h + '时';
		if (h) return h + '时' + m + '分';
		return m + '分';
	}

	function fmtRate(v) {
		v = v || 0;
		if (v >= 1048576) return (v / 1048576).toFixed(1) + ' M/s';
		if (v >= 1024) return (v / 1024).toFixed(0) + ' K/s';
		return v + ' B/s';
	}

	function paintRate(k, v) {
		var r = drawer && drawer.querySelector('.p2-dr-spr[data-k="' + k + '"]');
		if (!r) return;
		r.querySelector('.p2-dr-spv').textContent = fmtRate(v);
		var kb = (v || 0) / 1024;
		var pc = Math.max(0, Math.min(100, Math.log10(1 + kb) / Math.log10(1 + 10240) * 100));
		r.querySelector('.p2-dr-spf').style.width = pc.toFixed(1) + '%';
	}

	function refreshLive() {
		if (!drOpen) return;
		p2rpc('luci.pocket2', 'live', {}).then(function (r) {
			if (!r || r.ok === 0) return;
			setDr('cpu', r.cpu + '%');
			setDr('mem', r.mem + '%');
			setDr('temp', (r.temp || 0) + '°');
			setDr('up', fmtUp(r.up));
			paintRate('rx', r.rx);
			paintRate('tx', r.tx);
			paintSpark('cpu', r.cpu || 0);
			paintSpark('mem', r.mem || 0);
			setInfo('wan', r.wan);
			setInfo('lan', r.lan);
			setInfo('fw', r.fw);
		}).catch(function () { });
	}

	/* 收起态：底部那条小白条。手指往上搓、鼠标点一下，都把抽屉叫出来 */
	var peek = null;

	function buildPeek() {
		if (peek) return peek;

		peek = el('div', 'p2-dr-peek');
		peek.setAttribute('role', 'button');
		peek.setAttribute('tabindex', '0');
		peek.setAttribute('aria-label', '拉出状态面板');
		peek.title = '上拉或点击查看状态';

		peek.addEventListener('click', function () { openDrawer(); });
		peek.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrawer(); }
		});

		/* 手机上直接在白条上往上搓，也算起手 */
		var py = 0, ps = false;
		peek.addEventListener('touchstart', function (e) {
			if (e.touches.length !== 1) return;
			ps = true;
			py = e.touches[0].clientY;
		}, { passive: true });
		peek.addEventListener('touchmove', function (e) {
			if (!ps) return;
			if (py - e.touches[0].clientY > 16) { ps = false; openDrawer(); }
		}, { passive: true });
		peek.addEventListener('touchend', function () { ps = false; }, { passive: true });

		doc.body.appendChild(peek);
		return peek;
	}

	function openDrawer() {
		buildDrawer();
		buildPeek();
		drawer.classList.add('is-on');
		doc.body.classList.add('p2-dr-on');
		drOpen = true;

		/* 刚拉开先密采几下，不然曲线上只有一两个点，像条直线 */
		window.clearInterval(drTimer);
		window.clearInterval(drWarm);
		refreshLive();

		var n = 0;
		drWarm = window.setInterval(function () {
			if (!drOpen) return;
			refreshLive();
			if (++n >= 5) {
				window.clearInterval(drWarm);
				drWarm = 0;
				drTimer = window.setInterval(refreshLive, 3000);
			}
		}, 400);
	}

	function closeDrawer() {
		if (!drawer) return;
		drawer.classList.remove('is-on');
		doc.body.classList.remove('p2-dr-on');
		drOpen = false;
		window.clearInterval(drTimer);
		window.clearInterval(drWarm);
		drTimer = 0;
		drWarm = 0;
	}

	function drAction(e) {
		var b = e.target.closest && e.target.closest('.p2-dr-a');
		if (!b) return;
		var k = b.dataset.k;

		if (k === 'log') { location.href = L.url('admin', 'status', 'logs', 'syslog'); return; }
		if (k === 'term') { location.href = L.url('admin', 'system', 'ttyd'); return; }

		if (k === 'reboot' && !window.confirm('确定重启设备？')) return;
		if (k === 'net' && !window.confirm('重启网络会让所有连接短暂中断，继续？')) return;

		if (k === 'wifi') {
			p2rpc('luci.pocket2', 'rc', { act: 'wifi' }).then(function (r) {
				toast(r.msg || '已切换');
			}).catch(function (e) { toast('失败：' + (e.message || e)); });
			return;
		}

		p2rpc('luci.pocket2', 'rc', { act: k }).then(function (r) {
			toast(r.msg || (r.ok ? '已执行' : '失败'));
		}).catch(function (e) { toast('失败：' + (e.message || e)); });
	}

	function bindDrawer() {
		var sy = 0, sx = 0, armed = false;

		/* .p2-desk 是 home.js 渲染时才插的，boot 时还没有，
		   所以绑在 document 上，判断体上的 p2-desk-on。 */
		function isDesk() { return doc.body.classList.contains('p2-desk-on'); }

		doc.addEventListener('touchstart', function (e) {
			armed = false;
			if (!isDesk() || e.touches.length !== 1) return;
			if (e.target.closest && e.target.closest('.p2-dr, .p2-sheet, .p2-ov, .p2-pop, .p2-toast')) return;
			sy = e.touches[0].clientY;
			sx = e.touches[0].clientX;
			armed = true;
		}, { passive: true });

		doc.addEventListener('touchmove', function (e) {
			if (!armed) return;
			var t = e.touches[0];
			var dy = sy - t.clientY;
			if (dy > 12 && e.cancelable) e.preventDefault();
			if (dy > 70 && dy > Math.abs(t.clientX - sx) * 1.2) {
				armed = false;
				openDrawer();
			}
		}, { passive: false });

		doc.addEventListener('touchend', function () { armed = false; }, { passive: true });
		doc.addEventListener('touchcancel', function () { armed = false; }, { passive: true });
	}

	/* ------------------------------------------------------------ 图表透底 */
	/* 实时图那块白，可能是 SVG 自己的内联 background，也可能是图里垫的白色
	   矩形，甚至是套在外面的白容器 —— 一层层猜太慢，干脆扫一遍正文区：
	   凡是算出来接近纯白的背景就清成透明，SVG 里的白填充也一并去掉。
	   主题自己画的细线图标是 24×24，跳过不动。 */
	function clearWhite(n) {
		if (!n || n.nodeType !== 1) return;

		var cs;
		try { cs = window.getComputedStyle(n); } catch (e) { return; }
		if (!cs) return;

		var bg = (cs.backgroundColor || '').match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
		if (!bg) return;

		var ba = bg[4] === undefined ? 1 : parseFloat(bg[4]);
		if (ba > 0.2 && +bg[1] > 232 && +bg[2] > 232 && +bg[3] > 232) {
			n.style.setProperty('background', 'transparent', 'important');
			n.style.setProperty('background-color', 'transparent', 'important');
			n.style.setProperty('background-image', 'none', 'important');
		}
	}

	/* 只盯着图表本身和它外面三层容器，不再扫整页。
	   日志页动辄几千行，全量 querySelectorAll('*') + getComputedStyle
	   会把主线程占住，划起来一卡一卡的。 */
	function fixCharts() {
		var box = doc.getElementById('maincontent');
		if (!box) return;

		var list = box.querySelectorAll('svg, canvas');
		for (var i = 0; i < list.length; i++) {
			var n = list[i];
			var isSvg = n.namespaceURI === 'http://www.w3.org/2000/svg';

			if (isSvg && n.getAttribute('viewBox') === '0 0 24 24') continue;
			if (isSvg && n.closest && n.closest('svg[viewBox="0 0 24 24"]')) continue;

			if (!isSvg) {
				clearWhite(n);
				continue;
			}

			var tag = n.tagName.toLowerCase();
			if (tag !== 'text' && tag !== 'tspan') {
				var fs;
				try { fs = window.getComputedStyle(n); } catch (e) { fs = null; }
				var f = fs && (fs.fill || '').match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
				if (f && +f[1] > 249 && +f[2] > 249 && +f[3] > 249) {
					n.style.setProperty('fill', 'transparent', 'important');
				}
			}

			if (tag === 'svg') {
				n.style.setProperty('background', 'transparent', 'important');
				n.style.setProperty('background-color', 'transparent', 'important');
				n.style.setProperty('background-image', 'none', 'important');
				n.style.setProperty('border', '0', 'important');
				n.style.setProperty('filter', 'none', 'important');
			}

			/* 图外面可能还套着白托盘，往上摸三层就够 */
			var p = n.parentElement;
			for (var k = 0; k < 3 && p && p !== box; k++, p = p.parentElement) clearWhite(p);
		}
	}

	/* 软件包页顶部那三组（筛选 / 下载并安装 / 操作）被排成一行三列。
	   这里拿"下载并安装软件包"那个 URL 输入框当锚点，找到它所在的 .cbi-value，
	   再往上拿到排三列的那个父容器，只把里面的字段行改成各自占满一整行：
	   flex 容器加 wrap、grid 容器改单列。父容器的 display、里面的按钮、单选
	   一律不碰，免得又把别的排版拆坏。 */
	function stackRows() {
		var box = doc.getElementById('maincontent');
		if (!box) return;
		if (!box.querySelector('.cbi-progressbar')) return;
		if (box.getAttribute('data-p2-stacked') === '3') return;

		var q = null;
		var ins = box.querySelectorAll('input');
		for (var i = 0; i < ins.length; i++) {
			var ph = ins[i].getAttribute('placeholder') || '';
			if (/URL|url|链接/.test(ph)) { q = ins[i]; break; }
		}
		if (!q || !q.closest) return;

		var v = q.closest('.cbi-value');
		if (!v) return;

		var p = v.parentElement;
		if (!p || p === box) return;

		var d = '';
		try { d = window.getComputedStyle(p).display; } catch (e) { d = ''; }
		if (d.indexOf('flex') < 0 && d.indexOf('grid') < 0) return;

		if (d.indexOf('grid') >= 0) {
			p.style.setProperty('grid-template-columns', '1fr', 'important');
		} else {
			p.style.setProperty('flex-wrap', 'wrap', 'important');
		}

		var kids = p.children;
		for (var k = 0; k < kids.length; k++) {
			var c = kids[k];
			if (!c || c.nodeType !== 1) continue;
			if (!c.classList || !c.classList.contains('cbi-value')) continue;
			c.style.setProperty('flex', '0 0 100%', 'important');
			c.style.setProperty('width', '100%', 'important');
			c.style.setProperty('max-width', '100%', 'important');
		}

		box.setAttribute('data-p2-stacked', '3');
	}

	/* 这一页的 .cbi-dropdown 选完既不回显、也不一定把值写回去，改密码时
	   等于选不了人；换成原生 select 虽然能用，但弹层是安卓系统的白框，
	   跟这套主题对不上。这里直接自己画一个深色下拉：
	   收起露出当前值，点开在下面浮一块紫黑列表，选中同步回原组件。 */
	function rebuildDropdowns() {
		var box = doc.getElementById('maincontent');
		if (!box) return;

		/* 点空白处收起所有自绘下拉（只挂一次） */
		if (!window.__p2SelDoc) {
			window.__p2SelDoc = 1;
			doc.addEventListener('click', function () {
				var os = doc.querySelectorAll('.p2-sel.p2-open');
				for (var o = 0; o < os.length; o++) os[o].classList.remove('p2-open');
			}, false);
		}

		var dds = box.querySelectorAll('.cbi-dropdown');
		for (var i = 0; i < dds.length; i++) {
			var dd = dds[i];
			if (dd.getAttribute('data-p2-sel')) continue;

			var lis = dd.querySelectorAll('li');
			if (lis.length < 2) continue;

			/* 页脚那个「保存并应用」是 LuCI 的按钮式下拉：点壳就执行，没法先选。
			   直接拆成一个直白的按钮 —— 先按原生「保存」把表单塞进 uci，
			   再让 rpcd commit + reload_config。「保存」「重置」保持原样。 */
			if (dd.classList.contains('cbi-button')) {
				/* 官方是"按钮 + 小箭头"两段：按按钮直接执行默认动作，
				   按箭头才展开其它项。之前整条做成一个下拉，热区太小，
				   手指一滑就点到别处。这里照着拆成两段。 */
				(function (ddEl) {
					var box = doc.createElement('div');
					box.className = 'p2-split';

					var main = doc.createElement('button');
					main.type = 'button';
					main.className = 'cbi-button cbi-button-apply p2-split-main';
					main.textContent = (lis[0].textContent || '保存并应用').replace(/\s+/g, ' ').trim();

					/* 官方就是"点下拉直接触发"。两段都执行同一个动作，
					   不再展开菜单 —— 之前那个小菜单在页脚位置根本够不着。 */
					function exec(e) {
						e.preventDefault();
						e.stopPropagation();
						if (window.ui && ui.changes && typeof ui.changes.apply === 'function') {
							try { ui.changes.apply(); return; } catch (err) { }
						}
						try { ddEl.click(); } catch (err) { }
					}

					main.addEventListener('click', exec);

					box.appendChild(main);
					ddEl.parentNode.insertBefore(box, ddEl);

					ddEl.setAttribute('data-p2-sel', '1');
					ddEl.style.setProperty('position', 'absolute');
					ddEl.style.setProperty('opacity', '0');
					ddEl.style.setProperty('pointer-events', 'none');
					ddEl.style.setProperty('height', '0');
					ddEl.style.setProperty('overflow', 'hidden');
				})(dd);
				continue;
			}

			var hid = dd.querySelector('input[type=hidden], input[type=text]');
			var cur = hid ? hid.value : '';

			var wrap = doc.createElement('div');
			wrap.className = 'p2-sel';

			var shown = doc.createElement('span');
			shown.className = 'p2-sel-val';

			var list = doc.createElement('ul');
			list.className = 'p2-sel-list';

			var curText = '';

			for (var k = 0; k < lis.length; k++) {
				var txt = (lis[k].textContent || '').replace(/\s+/g, ' ').trim();
				var v = lis[k].getAttribute('data-value') || lis[k].getAttribute('value') || txt;

				var it = doc.createElement('li');
				it.setAttribute('data-v', v);
				it.textContent = txt;

				var on = (cur && v === cur) || lis[k].classList.contains('selected') ||
					lis[k].hasAttribute('selected');

				if (on) {
					it.className = 'on';
					curText = txt;
				}
				list.appendChild(it);
			}

			if (!curText) {
				var first = list.firstChild;
				if (first) {
					first.className = 'on';
					curText = first.textContent;
				}
			}

			shown.textContent = curText;
			wrap.appendChild(shown);
			wrap.appendChild(list);

			(function (ddEl, wrapEl, listEl, shownEl) {
				function apply(v, txt) {
					var items = listEl.children;
					for (var m = 0; m < items.length; m++) {
						if (items[m].getAttribute('data-v') === v) items[m].className = 'on';
						else items[m].className = '';
					}
					shownEl.textContent = txt;

					/* 页脚那个带 cbi-button 的库是"点选项就执行"的按钮菜单
					   （保存并应用 / 应用 / 保存）。以前为了保证不误触，选完故意不点，
					   结果它只记了选择、从不执行——用户看到的就是"只保存不执行"。
					   现在：点壳只展开（已 stopPropagation，不会透传），
					   点具体的项才把点击交给原选项，由 LuCI 真正执行。 */
					var isBtn = ddEl.classList.contains('cbi-button');

					var src = ddEl.querySelectorAll('li');
					for (var n = 0; n < src.length; n++) {
						var sv = src[n].getAttribute('data-value') || src[n].getAttribute('value') ||
							(src[n].textContent || '').replace(/\s+/g, ' ').trim();
						src[n].classList.remove('selected');
						src[n].removeAttribute('selected');
						if (sv === v) {
							src[n].classList.add('selected');
							src[n].setAttribute('selected', 'selected');
							if (!isBtn) {
								try { src[n].click(); } catch (e) { }
							}
						}
					}

					if (isBtn) {
						/* 动作菜单：不写值，直接把这一项点下去 */
						for (var b = 0; b < src.length; b++) {
							var bv = src[b].getAttribute('data-value') || src[b].getAttribute('value') ||
								(src[b].textContent || '').replace(/\s+/g, ' ').trim();
							if (bv === v) { try { src[b].click(); } catch (e) { } break; }
						}
						return;
					}

					var hids = ddEl.querySelectorAll('input');
					for (var q = 0; q < hids.length; q++) {
						hids[q].value = v;
						try {
							hids[q].dispatchEvent(new Event('input', { bubbles: true }));
							hids[q].dispatchEvent(new Event('change', { bubbles: true }));
						} catch (e) { }
					}

					try { ddEl.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { }
				}

				wrapEl.addEventListener('click', function (e) {
					var li = e.target && e.target.closest && e.target.closest('li');
					if (li) {
						apply(li.getAttribute('data-v'), (li.textContent || '').trim());
						wrapEl.classList.remove('p2-open');
						e.stopPropagation();
						return;
					}
					wrapEl.classList.toggle('p2-open');
					e.stopPropagation();
				});
			})(dd, wrap, list, shown);

			dd.setAttribute('data-p2-sel', '1');
			dd.style.setProperty('display', 'none', 'important');
			dd.parentNode.insertBefore(wrap, dd);
		}
	}

	/* .cbi-dropdown 是 LuCI 自绘的下拉：收起时只露选中项，点一下才铺开。
	   原生开合靠 cascade.css，我们这套没加载全，所以自己接管开合：
	   点空白开、点某一项关。选项本身的点击仍交给 LuCI，不去抢。 */
	function bindDropdowns() {
		var box = doc.getElementById('maincontent');
		if (!box) return;

		var dds = box.querySelectorAll('.cbi-dropdown');
		for (var i = 0; i < dds.length; i++) {
			var dd = dds[i];
			if (dd.getAttribute('data-p2-dd')) continue;
			dd.setAttribute('data-p2-dd', '1');

			dd.addEventListener('click', function (e) {
				var el = this;
				var li = e.target && e.target.closest && e.target.closest('li');

				if (li) {
					/* LuCI 自己那套"选中项回显"依赖 cascade.css，我们这套没加载全，
					   选完框里还停在「-- 请选择 --」。这里补一次：点中的项打上
					   selected，其余清掉，收起后露出来的就是它。 */
					var all = el.querySelectorAll('li');
					for (var k = 0; k < all.length; k++) {
						all[k].classList.remove('selected');
						all[k].removeAttribute('selected');
					}
					li.classList.add('selected');
					li.setAttribute('selected', 'selected');
					window.setTimeout(function () { el.classList.remove('p2-open'); }, 120);
					return;
				}

				el.classList.toggle('p2-open');
			});
		}
	}

	/* 原生 <select> 点开是安卓系统那个白框，跟主题对不上。
	   select 留成值容器（藏起来但仍在），外观换成同一套自绘，
	   选完写回 value 再派发 change，LuCI 侧无感。 */
	function rebuildSelects() {
		var box = doc.getElementById('maincontent');
		if (!box) return;

		var sels = box.querySelectorAll('select');
		for (var i = 0; i < sels.length; i++) {
			var s = sels[i];
			if (s.getAttribute('data-p2-s')) continue;
			if (s.multiple || s.options.length < 2) continue;

			var wrap = doc.createElement('div');
			wrap.className = 'p2-sel';

			var shown = doc.createElement('span');
			shown.className = 'p2-sel-val';

			var list = doc.createElement('ul');
			list.className = 'p2-sel-list';

			for (var k = 0; k < s.options.length; k++) {
				var o = s.options[k];
				var li = doc.createElement('li');
				li.setAttribute('data-v', o.value);
				li.textContent = o.text;
				if (k === s.selectedIndex) {
					li.className = 'on';
					shown.textContent = o.text;
				}
				list.appendChild(li);
			}

			wrap.appendChild(shown);
			wrap.appendChild(list);

			(function (selEl, wrapEl, shownEl) {
				wrapEl.addEventListener('click', function (e) {
					var li = e.target && e.target.closest && e.target.closest('li');
					if (li) {
						selEl.value = li.getAttribute('data-v');
						shownEl.textContent = (li.textContent || '').trim();

						var all = wrapEl.querySelectorAll('li');
						for (var m = 0; m < all.length; m++) {
							all[m].className = (all[m] === li) ? 'on' : '';
						}

						try {
							selEl.dispatchEvent(new Event('change', { bubbles: true }));
						} catch (err) { }

						wrapEl.classList.remove('p2-open');
					} else {
						wrapEl.classList.toggle('p2-open');
					}
					e.stopPropagation();
				});
			})(s, wrap, shown);

			s.setAttribute('data-p2-s', '1');
			s.style.setProperty('display', 'none', 'important');

			s.parentNode.insertBefore(wrap, s);
		}
	}

	/* 有些 select 带 size 属性，在安卓上会摊成列表框、把选项全列出来。
	   统一压回一行，只露当前值。 */
	function fixForms() {
		var box = doc.getElementById('maincontent');
		if (!box) return;

		var sels = box.querySelectorAll('select');
		for (var i = 0; i < sels.length; i++) {
			var se = sels[i];
			var n = parseInt(se.getAttribute('size'), 10);
			if (!n || n > 1) se.setAttribute('size', '1');
			/* 防缓存/层叠没兜住：直接把高度写进内联样式 */
			se.style.setProperty('height', '36px', 'important');
			se.style.setProperty('min-height', '36px', 'important');
			se.style.setProperty('max-height', '36px', 'important');
			se.style.setProperty('overflow', 'hidden', 'important');
		}
	}

	/* 系统、网络这类页每个 tab 里字段多，LuCI 默认只露几项，其余折成
	   「展开其余 N 项」，得一个 tab 一个 tab 去点。进页面就把它们全点开，
	   切 tab 后新出现的也一并点掉。点过的按钮打个记号，不会反复开合。 */
	function expandAll() {
		var box = doc.getElementById('maincontent');
		if (!box) return;

		var list = box.querySelectorAll('button, a, .cbi-button');
		for (var i = 0; i < list.length; i++) {
			var el = list[i];
			if (el.getAttribute('data-p2-exp')) continue;

			var t = (el.textContent || '').replace(/\s+/g, '');
			if (!/^(展开其余|展开全部|显示更多|showmore)/i.test(t)) continue;

			el.setAttribute('data-p2-exp', '1');
			try { el.click(); } catch (e) {}
		}
	}

	/* 端口状态那排：lan1~3 内容比 wan 短，flex 的 stretch 在 LuCI 这层
	   结构里拉不动（卡片各自有父节点），所以直接量一遍最高的，把 min-height
	   统一写上去。记住已经算到的高度，轮询重建后先套上再量，不会先塌后跳。 */
	var portH = 0;

	function equalPorts() {
		var cards = doc.querySelectorAll('#maincontent .ifacebox');
		if (cards.length < 2) return;

		var i, h, m = 0;
		if (portH) {
			for (i = 0; i < cards.length; i++) cards[i].style.minHeight = portH + 'px';
		}
		for (i = 0; i < cards.length; i++) {
			h = cards[i].offsetHeight;
			if (h > m) m = h;
		}
		if (m > portH) {
			portH = m;
			for (i = 0; i < cards.length; i++) cards[i].style.minHeight = m + 'px';
		}
	}

	/* 列多的表（关联站点这类）只打一个标记，两排布局全交给样式表。
	   以前这里会新建 div 把 table 搬进去，LuCI 每 3 秒轮询重建表格后
	   就得再搬一次，搬的瞬间可见跳动；现在不碰 DOM 结构。 */
	function wrapTables() {
		var box = doc.getElementById('maincontent');
		if (!box) return;

		/* 软件包页单独认一下：表格行里带安装按钮，描述列一长就把右边整列
		   挤出屏幕。给它一个页面类，样式表里好把描述列压窄、操作列钉住。 */
		if (/package-manager|\/package\b/.test(location.pathname)) {
			doc.body.classList.add('p2-pkg');
		}

		/* LED 页的两个多选（设备 / 触发模式）在窄屏上挤成一堆，单开一个类 */
		if (/\/system\/leds/.test(location.pathname)) {
			doc.body.classList.add('p2-led');
		}

		var list = box.querySelectorAll('table');
		for (var i = 0; i < list.length; i++) {
			var t = list[i];
			if (t.classList.contains('p2-tworow')) continue;
			var heads = t.querySelectorAll('tr:first-child > th');
			if (heads.length >= 4) t.classList.add('p2-tworow');
		}
	}

	function watchCharts() {
		var tries = 0;

		function run() {
			var box = doc.getElementById('maincontent');

			/* 正文容器可能比脚本晚一步出现，没等到就再排一会儿 */
			if (!box) {
				if (++tries < 60) window.setTimeout(run, 150);
				return;
			}

			fixCharts();
			wrapTables();
			stackRows();
			equalPorts();
			expandAll();
			fixForms();
			bindDropdowns();
			rebuildSelects();
			rebuildDropdowns();

			/* 日志页（内核/系统）单独认一下，样式表里好放宽底色 */
			if (box.querySelector('pre')) doc.body.classList.add('p2-log-page');

			if (window.MutationObserver && !box.getAttribute('data-p2-watched')) {
				box.setAttribute('data-p2-watched', '1');
				/* 不做 250ms 节流：轮询换表后要立刻包回滚动带，
				   晚一帧就会被看到"表先裸着、再跳成卡片"。 */
				var t = 0;
				new MutationObserver(function () {
					if (t) return;
					t = window.requestAnimationFrame(function () {
						t = 0;
						fixCharts();
						wrapTables();
						stackRows();
						equalPorts();
						expandAll();
						fixForms();
						bindDropdowns();
						rebuildSelects();
						rebuildDropdowns();
					});
				}).observe(box, { childList: true, subtree: true });
			}
		}

		run();
		window.addEventListener('resize', function () {
			portH = 0;
			equalPorts();
		});
		window.setTimeout(run, 400);
		window.setTimeout(run, 1200);
		window.setTimeout(run, 2600);
	}

	/* ------------------------------------------------------------ 返回键 */
	/* 以前这个键的 href 由服务端按菜单节点算，插件页常常算成空值或者算到
	   上一次访问的地方，点下去就像"随机跳"。这里改成前端按当前 URL 推导：
	   先把最后一段去掉；只剩"admin/一级菜单"时直接回桌面。
	   用捕获阶段接管，插件自己的脚本拦不住。 */
	function bindBack() {
		doc.addEventListener('click', function (e) {
			var a = e.target && e.target.closest && e.target.closest('#p2-back');
			if (!a) return;

			e.preventDefault();
			e.stopPropagation();

			/* 已经站在桌面上了就没有上级 */
			if (location.pathname.indexOf('/pocket2/home') > -1) {
				location.href = '/cgi-bin/luci';
				return;
			}

			var seg = location.pathname.split('/').filter(Boolean);
			var i = seg.indexOf('admin');

			if (i < 0) { location.href = '/cgi-bin/luci'; return; }

			var head = seg.slice(0, i + 1).join('/');
			var rest = seg.slice(i + 1);

			/* 一级菜单的页面没有真正的上级页，直接回桌面 */
			if (rest.length <= 2) {
				location.href = '/' + head + '/pocket2/home';
				return;
			}

			rest.pop();
			location.href = '/' + head + '/' + rest.join('/');
		}, true);
	}

	/* ------------------------------------------------------------ DOM 诊断 */
	/* 页面地址带 ?p2dom=1 时，把正文第一块的结构打印在顶部，点一下关掉。
	   用来确认某个页面的真实标签/class，改样式前先看一眼。 */
	function dumpDom() {
		/* 带过一次 ?p2dom=1 后开关写入 session，跳页也不会丢 */
		if (/[?&]p2dom=1/.test(location.search)) {
			try { sessionStorage.setItem('p2dump', '1'); } catch (e) { }
		}
		var on = false;
		try { on = sessionStorage.getItem('p2dump') === '1'; } catch (e) { }
		if (!on) return;

		function dump(root, maxd, cap) {
			var out = [];
			(function walk(n, d) {
				if (out.length >= cap || d > maxd) return;
				if (n.nodeType !== 1) return;
				var cls = (typeof n.className === 'string' && n.className) ? '.' + n.className.split(/\s+/).filter(Boolean).join('.') : '';
				if (n.id) cls = '#' + n.id + cls;
				var txt = n.children.length ? '' : ' "' + (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 14) + '"';
				out.push(new Array(d + 1).join('  ') + n.tagName.toLowerCase() + cls + txt);
				for (var i = 0; i < n.children.length; i++) walk(n.children[i], d + 1);
			})(root, 0);
			return out;
		}

		function show() {
			var lines = [];
			lines.push('=== BODY ===');
			lines = lines.concat(dump(doc.body, 3, 60));
			var mo = doc.getElementById('modal_overlay');
			lines.push('=== MODAL_OVERLAY ===');
			if (mo) lines = lines.concat(dump(mo, 9, 120));
			else lines.push('(none)');
			lines.push('=== MAIN ===');
			var mc = doc.getElementById('maincontent');
			if (mc) lines = lines.concat(dump(mc, 7, 90));

			var old = doc.getElementById('p2-dump');
			if (old) old.remove();

			var pre = doc.createElement('pre');
			pre.id = 'p2-dump';
			pre.textContent = lines.join('\n');
			pre.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;overflow:auto;z-index:99999;' +
				'background:#000;color:#5f5;font:9px/1.4 monospace;padding:6px;margin:0;white-space:pre';
			pre.addEventListener('click', function () { pre.remove(); });
			doc.body.appendChild(pre);
		}

		if (doc.getElementById('p2-dumpbtn')) return;
		var btn = doc.createElement('div');
		btn.id = 'p2-dumpbtn';
		btn.textContent = 'D';
		btn.style.cssText = 'position:fixed;right:10px;bottom:110px;width:40px;height:40px;border-radius:50%;' +
			'background:#111;color:#5f5;border:1px solid #5f5;font:bold 15px/40px monospace;text-align:center;' +
			'z-index:99998;opacity:.85';
		btn.addEventListener('click', function (e) {
			e.stopPropagation();
			show();
		});
		doc.body.appendChild(btn);
	}

	/* ------------------------------------------------------------ 空菜单节点兜底
	 * /admin/system、/admin/network、/admin/status 这几个只是菜单分组，
	 * 本身没注册页面，点进去（或者手敲、从旧书签进来）就是 LuCI 的 404。
	 * 这里直接送到它们下面第一个真实页面。 */
	function fixMidNode() {
		var MID = {
			'/admin/system': 'system',
			'/admin/network': 'network',
			'/admin/status': 'overview'
		};
		var p = location.pathname.replace(/\/+$/, '');
		for (var k in MID) {
			if (p.slice(-k.length) === k) {
				location.replace(p + '/' + MID[k] + location.search);
				return true;
			}
		}
		return false;
	}

	/* ------------------------------------------------------------ 开发模式
	 * 地址加 ?p2dev=1 打开（会记住，之后每页都在），?p2dev=0 关掉。
	 * 打开后右下角有个圆点，点开是一屏现场数据：版本、视口、body class、
	 * 主内容尺寸、每张表的真实尺寸和单元格计算样式、.cbi-section 数量、
	 * JS 报错。底部可以复制全文，直接发我。
	 * 平时完全没有这部分开销。 */
	var DEVKEY = 'p2.dev';
	var DEVERRS = [];
	var DEVMODE = false;

	(function () {
		try {
			/* 默认就开着：不用记参数，打开任何页面右上角都有 D。
			   不想要了访问一次 ?p2dev=0，会记住并关掉。 */
			if (/[?&]p2dev=0/.test(location.search)) {
				localStorage.setItem(DEVKEY, '0');
				DEVMODE = false;
			}
			else if (/[?&]p2dev=1/.test(location.search)) {
				localStorage.setItem(DEVKEY, '1');
				DEVMODE = true;
			}
			else {
				var v = localStorage.getItem(DEVKEY);
				DEVMODE = (v === '0') ? false : true;
			}
		} catch (e) { DEVMODE = true; }

		if (!DEVMODE) return;

		window.addEventListener('error', function (e) {
			DEVERRS.push('ERR ' + (e.message || e.type) + ' @ ' +
				String(e.filename || '').split('/').pop() + ':' + (e.lineno || ''));
			if (DEVERRS.length > 40) DEVERRS.shift();
		});
		window.addEventListener('unhandledrejection', function (e) {
			var r = e.reason;
			DEVERRS.push('REJ ' + ((r && (r.message || r)) || '').toString().slice(0, 120));
			if (DEVERRS.length > 40) DEVERRS.shift();
		});
	})();

	function appVer() {
		var s = doc.querySelector('script[src*="/pocket2/app.js"]');
		var m = s && s.src ? s.src.match(/[?&]v=([0-9.]+)/) : null;
		return m ? m[1] : '?';
	}

	function devReport() {
		var o = [];
		o.push('pocket2 ' + appVer() + '   ' + location.pathname + location.search);
		o.push('视口 ' + window.innerWidth + 'x' + window.innerHeight +
			'   DPR ' + (window.devicePixelRatio || 1));
		o.push('body ' + (doc.body.className || '-'));

		var mc = $('#maincontent');
		if (mc) {
			var mr = mc.getBoundingClientRect();
			o.push('#maincontent ' + Math.round(mr.width) + 'x' + Math.round(mr.height));
		}

		var secs = doc.querySelectorAll('#maincontent .cbi-section');
		o.push('.cbi-section ' + secs.length + ' 块');

		var ts = doc.querySelectorAll('#maincontent table');
		o.push('表格 ' + ts.length + ' 张');

		for (var i = 0; i < ts.length && i < 6; i++) {
			var t = ts[i];
			var tr = t.getBoundingClientRect();
			o.push(' [' + i + '] .' + (t.className || '-') + '  ' +
				Math.round(tr.width) + 'x' + Math.round(tr.height) + '  rows=' + t.rows.length);

			var c = t.querySelector('tr:nth-child(2) > td') || t.querySelector('td');
			if (c) {
				var cc = getComputedStyle(c), cr = c.getBoundingClientRect();
				o.push('     td h=' + Math.round(cr.height) + ' w=' + Math.round(cr.width) +
					' lh=' + cc.lineHeight + ' pad=' + cc.paddingTop + '/' + cc.paddingBottom +
					' fs=' + cc.fontSize + ' ws=' + cc.whiteSpace + ' va=' + cc.verticalAlign);
			}

			var th = t.querySelector('tr:first-child > th');
			if (th) {
				var tc = getComputedStyle(th), th_r = th.getBoundingClientRect();
				o.push('     th h=' + Math.round(th_r.height) + ' lh=' + tc.lineHeight +
					' pad=' + tc.paddingTop + '/' + tc.paddingBottom +
					' fs=' + tc.fontSize + ' pos=' + tc.position);
			}
		}

		/* 表单控件体检：下拉框是不是被摊成了列表框，按钮有没有掉行 */
		var sels = doc.querySelectorAll('#maincontent select');
		o.push('select ' + sels.length + ' 个');
		for (var si = 0; si < sels.length && si < 4; si++) {
			var se = sels[si], sr = se.getBoundingClientRect(), sc = getComputedStyle(se);
			o.push('  [' + si + '] size=' + (se.getAttribute('size') || '-') +
				' multiple=' + (se.multiple ? 'Y' : 'N') +
				' opt=' + se.options.length +
				' h=' + Math.round(sr.height) + ' w=' + Math.round(sr.width) +
				' cssH=' + sc.height + ' cls=' + (se.className || '-'));
		}

		var allUl = doc.querySelectorAll('#maincontent ul');
		o.push('ul 总数 ' + allUl.length);
		for (var ui = 0; ui < allUl.length && ui < 4; ui++) {
			var ue = allUl[ui], ur = ue.getBoundingClientRect(), uc = getComputedStyle(ue);
			o.push('  [' + ui + '] cls=' + (ue.className || '-') +
				' li=' + ue.children.length +
				' h=' + Math.round(ur.height) +
				' hCss=' + uc.height + ' maxH=' + uc.maxHeight + ' ov=' + uc.overflow +
				' par=' + (ue.parentElement ? (ue.parentElement.tagName + '.' + (ue.parentElement.className || '-')) : '-') +
				' inline=' + (ue.getAttribute('style') || '-'));
		}

		var lists = doc.querySelectorAll('#maincontent .cbi-value-field > ul, #maincontent .cbi-value-field > div > ul');
		o.push('字段内列表 ' + lists.length + ' 个');
		for (var li = 0; li < lists.length && li < 3; li++) {
			var lr = lists[li].getBoundingClientRect();
			o.push('  ul.' + (lists[li].className || '-') + ' h=' + Math.round(lr.height) +
				' li=' + lists[li].children.length);
		}

		var pws = doc.querySelectorAll('#maincontent .cbi-value-field button, #maincontent .cbi-value-field .cbi-button');
		o.push('字段内按钮 ' + pws.length + ' 个');
		for (var pi = 0; pi < pws.length && pi < 4; pi++) {
			var pr = pws[pi].getBoundingClientRect();
			o.push('  [' + pi + '] .' + (pws[pi].className || '-') + ' h=' + Math.round(pr.height) +
				' w=' + Math.round(pr.width) + ' y=' + Math.round(pr.top));
		}

		o.push('错误 ' + (DEVERRS.length ? DEVERRS.length + ' 条' : '无'));
		for (var k = 0; k < DEVERRS.length; k++) o.push('  ' + DEVERRS[k]);

		return o.join('\n');
	}

	function devCopy(txt) {
		var ta = doc.createElement('textarea');
		ta.value = txt;
		ta.style.cssText = 'position:fixed;left:-9999px;top:0';
		doc.body.appendChild(ta);
		ta.select();
		try { doc.execCommand('copy'); } catch (e) { }
		ta.remove();
	}

	function initDev() {
		/* 不做开发了，D 那个圆点彻底摘掉；需要看 DOM 时用 ?p2dom=2。 */
		return;
		if (!DEVMODE) return;

		/* 放右上角：底部有 tab、抽屉、小白条，圆点放下去容易被压住 */
		var dot = doc.createElement('button');
		dot.type = 'button';
		dot.textContent = 'D';
		/* 原来 40px 摆在右侧 38%，正好压在无线页的图表上。
		   收到右下角、缩到 26px、平时半透明，点一下才实。 */
		dot.style.cssText = 'position:fixed;right:8px;bottom:92px;' +
			'z-index:2147483001;width:26px;height:26px;border-radius:50%;' +
			'border:1.5px solid rgba(125,255,155,.7);background:rgba(0,0,0,.6);color:#7dff9b;' +
			'font:700 10px/1 monospace;padding:0;opacity:.45;' +
			'transition:opacity .2s';
		dot.onmouseenter = function () { dot.style.opacity = '1'; };
		dot.onmouseleave = function () { dot.style.opacity = '.45'; };
		dot.addEventListener('touchstart', function () { dot.style.opacity = '1'; }, { passive: true });
		doc.body.appendChild(dot);

		dot.addEventListener('click', openPanel);

		/* 每个页面第一次进来弹一次，之后靠右上角那个 D 再打开，
		   免得每切一次页都糊一屏。 */
		try {
			var pk = 'p2.dev.pop.' + location.pathname;
			if (!sessionStorage.getItem(pk)) {
				sessionStorage.setItem(pk, '1');
				window.setTimeout(openPanel, 900);
			}
		} catch (e) {
			window.setTimeout(openPanel, 900);
		}

		function openPanel() {
			var wrap = doc.createElement('div');
			wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483002;background:#07040f;' +
				'display:flex;flex-direction:column;padding:10px;' +
				'padding-top:calc(10px + env(safe-area-inset-top))';

			var head = doc.createElement('div');
			head.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:8px';

			function btn(txt, fn) {
				var b = doc.createElement('button');
				b.type = 'button';
				b.textContent = txt;
				b.style.cssText = 'flex:0 0 auto;padding:6px 10px;border-radius:8px;border:1px solid #7dff9b;' +
					'background:transparent;color:#7dff9b;font:600 12px/1 monospace';
				b.addEventListener('click', fn);
				return b;
			}

			var pre = doc.createElement('pre');
			pre.style.cssText = 'flex:1 1 auto;overflow:auto;margin:0;padding:8px;' +
				'background:#000;color:#7dff9b;border:1px solid #2b5;border-radius:8px;' +
				'font:11px/1.5 monospace;white-space:pre-wrap;word-break:break-all;' +
				'-webkit-user-select:text;user-select:text';
			pre.textContent = devReport();

			head.appendChild(btn('刷新', function () { pre.textContent = devReport(); }));
			head.appendChild(btn('复制', function () {
				devCopy(pre.textContent);
				head.lastChild.textContent = '已复制';
				setTimeout(function () { head.lastChild.textContent = '复制'; }, 1200);
			}));
			head.appendChild(btn('退出开发', function () {
				try { localStorage.removeItem(DEVKEY); } catch (e) { }
				location.href = location.pathname + location.search.replace(/[?&]p2dev=[01]/, '');
			}));
			head.appendChild(btn('关', function () { wrap.remove(); }));

			wrap.appendChild(head);
			wrap.appendChild(pre);
			doc.body.appendChild(wrap);
		}
	}

	/* ------------------------------------------------------------ 状态页双行表
	 * 概览页那几张宽表（已连接站点、DHCP 租约）列太多，横着塞不下。
	 * 这里把每行拆成「两排三列」，每格上面标出它原来属于哪一列，
	 * 不用横向滑也能看全。只在 /status/overview 生效。 */
	function twoRowTables() {
		if (location.pathname.indexOf('/status/overview') < 0) return;

		var ts = doc.querySelectorAll('#maincontent table.cbi-section-table');
		for (var i = 0; i < ts.length; i++) {
			var t = ts[i];
			if (!t.rows || !t.rows.length) continue;

			var head = t.rows[0];
			if (!head.cells || head.cells.length < 5) continue;
			if (!head.querySelector('th')) continue;
			if (t.classList.contains('p2-2row')) continue;

			var labels = [];
			for (var j = 0; j < head.cells.length; j++)
				labels.push((head.cells[j].textContent || '').replace(/\s+/g, ' ').trim());

			t.classList.add('p2-2row');

			for (var r = 1; r < t.rows.length; r++) {
				var cells = t.rows[r].cells;
				for (var c = 0; c < cells.length; c++) {
					if (labels[c]) cells[c].setAttribute('data-l', labels[c]);
				}
			}
		}
	}

	/* ------------------------------------------------------------ 表格诊断
	 * 地址带 ?p2dom=2：把正文里每张表的真实尺寸、每个单元格的
	 * 计算样式（行高/内边距/字号/display/vertical-align）打到屏幕上。
	 * 只有真机数据能说明"为什么挤"，不靠猜。 */
	function dumpTable() {
		if (!/[?&]p2dom=2/.test(location.search)) return;

		window.setTimeout(function () {
			var out = [];
			var ts = doc.querySelectorAll('#maincontent table');

			if (!ts.length) {
				out.push('正文里没有 table');
				return showBox(out);
			}

			for (var i = 0; i < ts.length && i < 3; i++) {
				var t = ts[i];
				var tr = t.getBoundingClientRect();
				var cs = getComputedStyle(t);

				out.push('== 表 ' + i + '  <' + t.tagName.toLowerCase() + ' class="' + (t.className || '-') + '">');
				out.push('   宽 ' + Math.round(tr.width) + '  高 ' + Math.round(tr.height) +
				         '  行数 ' + t.rows.length + '  display=' + cs.display);

				/* 往上三层，看是不是被 flex/固定高夹住了 */
				var up = t.parentNode, lv = 0;
				while (up && up.nodeType === 1 && lv < 3) {
					var ur = up.getBoundingClientRect(), uc = getComputedStyle(up);
					out.push('   ↑ <' + up.tagName.toLowerCase() + ' class="' + (up.className || '-') + '">' +
					         ' h=' + Math.round(ur.height) + ' display=' + uc.display +
					         ' overflow=' + uc.overflowY + ' maxh=' + uc.maxHeight);
					up = up.parentNode; lv++;
				}

				var cells = t.querySelectorAll('tr:first-child > th, tr:first-child > td, tr:nth-child(2) > td');
				for (var j = 0; j < cells.length && j < 10; j++) {
					var c = cells[j];
					var cr = c.getBoundingClientRect();
					var cc = getComputedStyle(c);
					out.push('   ' + (c.tagName === 'TH' ? 'th' : 'td') + ' "' +
					         (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 16) + '"' +
					         ' h=' + Math.round(cr.height) + ' w=' + Math.round(cr.width) +
					         ' lh=' + cc.lineHeight + ' pad=' + cc.paddingTop + '/' + cc.paddingBottom +
					         ' fs=' + cc.fontSize + ' ws=' + cc.whiteSpace +
					         ' va=' + cc.verticalAlign + ' pos=' + cc.position);
				}
			}

			showBox(out);
		}, 2500);
	}

	function showBox(lines) {
		var b = doc.createElement('div');
		b.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;max-height:72vh;' +
			'overflow:auto;background:#000;color:#7dff9b;border-bottom:2px solid #7dff9b;' +
			'font:11px/1.45 monospace;padding:8px;white-space:pre-wrap;word-break:break-all;' +
			'-webkit-user-select:text;user-select:text';
		b.textContent = lines.join('\n');
		b.addEventListener('click', function () { b.remove(); });
		doc.body.appendChild(b);
	}

	/* ------------------------------------------------------------ 启动 */
	/* 固件默认把 /cgi-bin/luci 落到「状态 > 概览」，这里直接送进桌面。
	   只拦「从外部进来」的落地请求：站内点击、刷新页面（referrer 同源）都不动。 */
	function gotoDesktop() {
		var p = location.pathname;

		/* 开发模式开着就一律不跳，刷新、直开某个页面都停在原地 */
		if (DEVMODE) return false;

		/* 带任何诊断参数也别动：这些页面是拿来看数据的 */
		if (/[?&]p2(dev|dom|dbg)=/.test(location.search)) return false;

		if (!/\/cgi-bin\/luci\/?$/.test(p) &&
		    !/\/cgi-bin\/luci\/admin\/?$/.test(p) &&
		    !/\/cgi-bin\/luci\/admin\/status\/overview\/?$/.test(p)) return false;

		/* 登录页也挂在本主题下，但它是 sysauth 模板，没有 sheet，别跳 */
		if (!doc.getElementById('p2-sheet')) return false;

		var ref = doc.referrer || '';
		if (ref && ref.indexOf(location.origin) === 0) return false;

		/* 刷新概览页时 referrer 是自己（同源），不会误弹；
		   只有从外部/直接敲地址进来才走这一步。 */
		/* 有 luci.js 时用 L.url；万一被换掉也还能自己拼一条 */
		var base = (location.pathname.match(/^(.*?\/cgi-bin\/luci)/) || [])[1] || '/cgi-bin/luci';
		var target = (typeof L !== 'undefined' && L.url)
			? L.url('admin', 'services', 'pocket2', 'home')
			: base + '/admin/services/pocket2/home';

		location.replace(target);
		return true;
	}

	/* ---------------------------------------------------------------- 交互诊断
	 * 地址后面加 ?p2dbg=1，点任意位置，屏幕顶上会显示：
	 *   “点中 <元素> → 最上层 <元素>”
	 * 用来分辨两种完全不同的毛病：
	 *   点中的就是按钮本身 → 是 JS 没绑上（LuCI 那边的问题）
	 *   最上层是别的层     → 被某个覆盖层挡住了（主题的问题）
	 * 平时不加载，不加参数看不到。
	 * ---------------------------------------------------------------- */
	/* 默认不显示：那条黑绿字会盖住页面顶部，日常看着碍事。
	   要排查时在地址后面加 ?p2dbg=1。 */
	window.__p2dbg = /[?&]p2dbg=1/.test(location.search);
	if (window.__p2dbg) {
		var dbg = doc.createElement('div');
		dbg.id = 'p2dbgbox';
		dbg.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;'
			+ 'padding:7px 10px 8px;background:rgba(4,2,10,.96);color:#5f5;'
			+ 'font:12px/1.55 monospace;white-space:pre-wrap;pointer-events:none;'
			+ 'border-bottom:1px solid rgba(95,255,95,.35)';
		dbg.innerHTML = '<span id="p2dbgx" style="position:fixed;right:4px;top:2px;z-index:100000;pointer-events:auto;'
			+ 'cursor:pointer;padding:3px 9px;color:#b8c8b8;font-size:17px;line-height:1">×</span>'
			+ '<span id="p2dbgt"></span>';
		if (doc.body) doc.body.appendChild(dbg);

		var dbgT = dbg.querySelector('#p2dbgt');
		var xbtn = dbg.querySelector('#p2dbgx');
		if (xbtn) xbtn.addEventListener('click', function () {
			window.__p2dbg = 0;
			dbg.remove();
		});
		var cssLink = doc.querySelector('link[href*="pocket.css"]');
		dbgT.textContent = 'CSS ' + (cssLink ? cssLink.getAttribute('href') : '没找到 pocket.css')
			+ '\n检测已开：点任意位置看点到什么。点右上角 × 关掉。';

		/* 1.5 秒后再报一次 canvas 情况：图是异步画的，太早问不到 */
		setTimeout(function () {
			var cv = doc.querySelector('canvas');
			var n = doc.querySelectorAll('canvas').length;
			dbgT.textContent += '\ncanvas ' + n + ' 个，filter='
				+ (cv ? String(getComputedStyle(cv).filter).slice(0, 34) : '-');
		}, 1500);

		/* 弹窗诊断：显示在屏幕下部，刻意做成显眼的青色条。
		   有 ?p2dbg=1 才出现，正常使用看不到。 */
		var dbg2 = doc.createElement('div');
		dbg2.style.cssText = 'position:fixed;left:10px;right:10px;bottom:84px;z-index:99999;'
			+ 'padding:7px 10px;background:rgba(0,0,0,.92);border:1px solid #22e0ff;border-radius:10px;'
			+ 'color:#22e0ff;font:12px/1.5 monospace;pointer-events:none;text-align:center';
		if (doc.body) doc.body.appendChild(dbg2);

		setInterval(function () {
			var ov = doc.getElementById('modal_overlay');
			var all = doc.querySelectorAll('.modal');
			var m = ov ? ov.querySelector('.modal') : null;

			if (!m) {
				dbg2.style.display = 'none';
				return;
			}
			dbg2.style.display = 'block';

			var r = m.getBoundingClientRect();
			dbg2.textContent = '弹窗 ' + Math.round(r.width) + 'px / 窗口 ' + window.innerWidth
				+ 'px / ' + Math.round(r.width / window.innerWidth * 100) + '%'
				+ '｜.modal ' + all.length + ' 个｜overlay ' + (ov ? '有' : '无')
				+ '｜内联宽 ' + (m.style.width || '未设');
		}, 1200);

		/* 手指落点画个圈，点没点上肉眼可见 */
		var mark = function (x, y, ok) {
			var d = doc.createElement('div');
			d.style.cssText = 'position:fixed;left:' + (x - 16) + 'px;top:' + (y - 16) + 'px;'
				+ 'width:32px;height:32px;border-radius:50%;z-index:99999;pointer-events:none;'
				+ 'border:2px solid ' + (ok ? '#3dff9e' : '#ff5d6c') + ';'
				+ 'box-shadow:0 0 0 2px rgba(0,0,0,.5);transition:opacity .6s,transform .6s';
			doc.body.appendChild(d);
			setTimeout(function () { d.style.opacity = '0'; d.style.transform = 'scale(1.6)'; }, 420);
			setTimeout(function () { d.remove(); }, 1100);
		};

		var nmOf = function (n) {
			if (!n) return 'none';
			var c = (n.className && typeof n.className === 'string')
				? '.' + n.className.trim().split(/\s+/).slice(0, 3).join('.')
				: '';
			return n.tagName + c;
		};

		doc.addEventListener('click', function (e) {
			var top = doc.elementFromPoint(e.clientX, e.clientY);
			var tgt = e.target;
			var r = tgt.getBoundingClientRect ? tgt.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
			var self = (top === tgt) || (tgt.contains && tgt.contains(top));
			var inInd = !!(tgt.closest && tgt.closest('#indicators'));

			dbgT.textContent = '点中 ' + nmOf(tgt)
				+ '\n最上层 ' + nmOf(top)
				+ '\n命中自己 ' + (self ? '✓ 没被挡' : '✗ 被挡住了')
				+ '  位置 ' + Math.round(r.left) + ',' + Math.round(r.top)
				+ '  ' + Math.round(r.width) + '×' + Math.round(r.height)
				+ (inInd ? '\n（这是 #indicators 里的元素）' : '');

			mark(e.clientX, e.clientY, self);

			/* 再等半秒，看这次点击到底有没有引出任何反应：
			   弹窗、顶部提示、按钮转圈、页面跳走，一样都没有就是 JS 没跑 */
			setTimeout(function () {
				var env = (window.L && window.L.env) || {};
				var modals = doc.querySelectorAll('.modal').length;
				var notes = doc.querySelectorAll('#indicators > *').length;
				var spin = doc.querySelectorAll('.spinning').length;
				var cvN = doc.querySelectorAll('canvas').length;
		var cvF = cvN ? getComputedStyle(doc.querySelector('canvas')).filter : '-';
		dbgT.textContent += '\ncanvas ' + cvN + ' 个 filter=' + String(cvF).slice(0, 40)
			+ '\nL=' + (window.L ? 'ok' : 'NO')
					+ ' token=' + (env.sessionid ? 'ok' : 'NO')
					+ ' type=' + (tgt.getAttribute ? (tgt.getAttribute('type') || '-') : '?')
					+ ' modal=' + modals + ' 提示=' + notes + ' 转圈=' + spin;
			}, 600);
		}, true);
	}

	/* ------------------------------------------------------------ 视口切换自愈
	 * 安卓 Chrome 在“桌面版网站”和普通模式之间来回切之后，有时不会重新计算
	 * 媒体查询和视口单位：桌面分支的字号（时钟 86px 那套）会留在手机上，
	 * 看起来就是卡片突然变得非常大。刷新也不一定清掉。
	 * 这里检测宽度突变就重载一次；转屏不动（那是 normal 行为，浏览器自己会重排）。
	 * ---------------------------------------------------------------- */
	(function () {
		var lastW = window.innerWidth;
		var lastAngle = (window.screen && window.screen.orientation && window.screen.orientation.angle) || 0;

		window.addEventListener('resize', function () {
			var w = window.innerWidth;
			var angle = (window.screen && window.screen.orientation && window.screen.orientation.angle) || 0;

			/* 转屏：只更新基准，不重载 */
			if (angle !== lastAngle) {
				lastAngle = angle;
				lastW = w;
				return;
			}

			/* 跨模式切换一般差 400px 以上，普通地址栏收起只差几十 */
			if (Math.abs(w - lastW) > 200) {
				lastW = w;
				try {
					var t = +sessionStorage.getItem('p2.rl') || 0;
					if (Date.now() - t > 3000) {
						sessionStorage.setItem('p2.rl', Date.now());
						location.reload();
					}
				}
				catch (e) {
					location.reload();
				}
			}
		});
	})();

	/* 弹窗宽度交给样式表的比例算（见 pocket.css 1.93 段）。
	   之前在这里按 innerWidth 写死像素，换个屏幕就是一个补丁，已移除。 */


	/* ------------------------------------------------------------ 顶部提示区兜底
	 * LuCI 有些页面会往 #indicators 里塞一个「刷新」按钮，而这个容器本来
	 * 只放错误提示。结果就是页面顶上多一个框，按钮还常因为容器宽度/层级
	 * 的原因点不动 —— 用户看到的就是“多了个刷新，点了没反应”。
	 * 顶栏右边本来就有刷新图标（⟳），这个重复的按钮没有存在价值，
	 * 这里直接把它连同那张光秃秃的卡片一起收掉。真正的错误提示照常显示。
	 * ---------------------------------------------------------------- */
	function fixNotices() {
		var box = doc.getElementById('indicators');
		if (!box) return;

		/* 关键结论（1.107 实测）：那个“刷新”根本不是 button，是个 span。
		   canvas 也是 0 个 —— 图表是 SVG 画的。所以之前按 button 找、
		   按 canvas 反色，两条全打偏了。
		   这里改成看文本、不看标签：找出所有叶子节点，文字正好是“刷新”的，
		   连同它所在的空壳卡片一起删掉。 */
		var leaves = box.querySelectorAll('*');
		Array.prototype.forEach.call(leaves, function (n) {
			if (n.children && n.children.length) return;
			var t = (n.textContent || '').replace(/\s+/g, '');
			if (!/^(刷新|Refresh|Reload|重新加载)$/i.test(t)) return;

			var card = n.closest('.alert-message') || n.parentNode || n;

			/* 卡片里还有别的实义文字（“保存失败”之类）就只摘掉这一块 */
			var rest = (card.textContent || '').replace(/\s+/g, '')
				.replace(/刷新|Refresh|Reload|重新加载/gi, '');

			if (rest === '') card.remove();
			else n.remove();
		});
	}

	function watchNotices() {
		/* 不能只在 boot 里跑一次：这个按钮是页面脚本渲染完才塞进来的，
		   boot 执行时 #indicators 往往还是空的。三手一起来 —— 立刻扫一次、
		   盯着 DOM 变化、再每隔 800ms 兜一次（LuCI 有异步补内容的情况）。 */
		fixNotices();

		var box = doc.getElementById('indicators');
		if (box && window.MutationObserver) {
			var t = 0;
			new MutationObserver(function () {
				clearTimeout(t);
				t = setTimeout(fixNotices, 40);
			}).observe(box, { childList: true, subtree: true });
		}

		setInterval(function () {
			var b2 = doc.getElementById('indicators');
			if (b2 && b2.children.length) fixNotices();
		}, 800);
	}

	function boot() {
		/* 开发模式最先挂上，任何跳转都不影响它 */
		initDev();

		if (gotoDesktop()) return;
		if (fixMidNode()) return;

		window.setTimeout(dumpDom, 2200);

		watchCharts();
		bindBack();
		dumpTable();
		window.setTimeout(twoRowTables, 1300);
		watchNotices();
		setupEdge();
		bindDrawer();
		buildPeek();

		var s = $('#p2-sheet');
		if (s) {
			var closeBtn = $('#p2-sheet-close');
			if (closeBtn) closeBtn.addEventListener('click', closeSheet);

			var q = $('#p2-search');
			if (q) q.addEventListener('input', renderSheet);
		}

		var pop = $('#p2-pop');
		if (pop) {
			var mask = $('#p2-pop-mask');
			if (mask) mask.addEventListener('click', closePop);
			var pc = $('#p2-pop-close');
			if (pc) pc.addEventListener('click', closePop);
			var sv = $('#p2-pop-save');
			if (sv) sv.addEventListener('click', savePop);
		}

		doc.addEventListener('keydown', function (e) {
			if (e.key !== 'Escape') return;
			if (pop && !pop.hidden) { closePop(); return; }
			if (sheetOpen) closeSheet();
		});

		/* 桌面页的宫格按钮是 view 渲染时才插进 DOM 的，boot 时还不存在，
		   所以走委托，别直接绑在元素上 */
		doc.addEventListener('click', function (e) {
			var b = e.target.closest && e.target.closest('#p2-menu');
			if (!b) return;
			e.preventDefault();
			if (sheetOpen) closeSheet(); else openSheet();
		});

		/* 菜单树：给 tab 和宫格用 */
		loadMenu(function () { if (sheetOpen) renderSheet(); });
		loadCfg();
	}

	if (doc.readyState === 'loading')
		doc.addEventListener('DOMContentLoaded', boot);
	else
		boot();
})();

/* ==========================================================================
   1.200 —— 弹窗（#modal_overlay）里的 .cbi-dropdown
   这些控件是点开弹窗时才生成的，主流程排不到；而且 LuCI 的开合靠
   cascade.css 里那条 .open 规则，我们没加载。这里手动接管：点一下开，
   点外面关。选中仍然交给 LuCI 自己的 li 点击处理，提交链路不动。
   ========================================================================== */
(function () {
	function bind(dd) {
		if (dd.getAttribute('data-p2-mb') === '1') return;
		dd.setAttribute('data-p2-mb', '1');

		dd.addEventListener('click', function (e) {
			var li = e.target.closest ? e.target.closest('li') : null;
			if (li) {
				/* 让它自己选中，选完把列表收起来 */
				setTimeout(function () { dd.classList.remove('p2-open'); }, 60);
				return;
			}
			var open = dd.classList.contains('p2-open');
			doc.querySelectorAll('#modal_overlay .cbi-dropdown.p2-open').forEach(function (o) {
				o.classList.remove('p2-open');
			});
			if (!open) dd.classList.add('p2-open');
			e.stopPropagation();
		}, true);
	}

	function scan() {
		doc.querySelectorAll('#modal_overlay .cbi-dropdown').forEach(bind);
	}

	function init() {
		scan();
		try {
			new MutationObserver(scan).observe(doc.body, { childList: true, subtree: true });
		} catch (e) { }
		doc.addEventListener('click', function (e) {
			if (e.target.closest && e.target.closest('#modal_overlay .cbi-dropdown')) return;
			doc.querySelectorAll('#modal_overlay .cbi-dropdown.p2-open').forEach(function (o) {
				o.classList.remove('p2-open');
			});
		});
	}

	if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
	else init();
})();
