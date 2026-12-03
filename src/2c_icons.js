// ------------------------------------------------------------------ tool icons in TradingView's style
// (own drawings: thin 1px lines, small hollow circles where a tool has anchor points)
{
const o = (x, y, r = 2) => `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--chrome)"/>`;
const t = (x, y, s, sz = 6) => `<text x="${x}" y="${y}" font-size="${sz}" font-family="Segoe UI,Arial" fill="currentColor" stroke="none" font-weight="600" text-anchor="middle">${s}</text>`;
const zig = (pts) => 'M' + pts.map(p => p.join(' ')).join('L');
const nodes = pts => pts.map(p => o(p[0], p[1], 1.6)).join('');
const set = (id, svg) => { ICON[id] = I(svg); };

// cursors
set('cross', '<path d="M14 4v8M14 16v8M4 14h8M16 14h8"/>');
set('dot', '<circle cx="14" cy="14" r="2.5" fill="currentColor"/>');
set('arrowc', '<path d="M10 6v15l3.6-3.4 2.6 5.8 2.2-1-2.6-5.7H21z"/>');
set('demo', '<circle cx="14" cy="14" r="9"/><path d="M12 10.5v7l5.5-3.5z"/>');
set('magic', '<path d="M6 22l11-11 2 2L8 24z"/><path d="M15 13l2 2"/><path d="M20 4l.8 2.2L23 7l-2.2.8L20 10l-.8-2.2L17 7l2.2-.8z" fill="currentColor" stroke="none"/>');
set('eraser', '<path d="M7 18l9.5-9.5a1.5 1.5 0 012 0l3 3a1.5 1.5 0 010 2L14 21H10z"/><path d="M12 13l5 5M10 21h13"/>');
// lines
set('trend', '<path d="M8.4 19.6L19.6 8.4"/>' + o(7, 21) + o(21, 7));
set('ray', '<path d="M8.4 19.6L13.6 14.4M16.4 11.6L24 4"/>' + o(7, 21) + o(15, 13));
set('info', '<path d="M7.4 18.6L17.6 8.4"/>' + o(6, 20) + o(19, 7) + '<rect x="16" y="17" width="8" height="6" rx="1.5"/>');
set('ext', '<path d="M4 24l5.6-5.6M12.4 15.6l3.2-3.2M18.4 9.6L24 4"/>' + o(11, 17) + o(17, 11));
set('angle', '<path d="M8.4 19.6L21 7M10 21h13"/><path d="M15 21a6 6 0 00-1.8-4.3"/>' + o(7, 21));
set('hline', '<path d="M4 14h8M16 14h8"/>' + o(14, 14));
set('hray', '<path d="M8 14h16"/>' + o(6, 14));
set('vline', '<path d="M14 4v8M14 16v8"/>' + o(14, 14));
set('crossl', '<path d="M14 4v8M14 16v8M4 14h8M16 14h8"/>' + o(14, 14));
set('channel', '<path d="M5.4 15.6L15.6 5.4M12.4 22.6L22.6 12.4"/>' + o(4, 17) + o(17, 4) + o(24, 11));
set('regr', '<path d="M4 17l20-9M4 22l20-9M4 12l20-9" />' + o(4, 17) + o(24, 8));
set('flat', '<path d="M5.4 12.6L15 5M4 21h20"/>' + o(4, 14) + o(17, 4) + o(14, 21));
set('disjoint', '<path d="M5.4 11.6L22.6 5.4M5.4 16.4L22.6 22.6"/>' + o(4, 12) + o(24, 5) + o(4, 16));
set('pitchfork', '<path d="M5.4 22.6L14 14M14 14l9-3M14 14l3 9M18 8l6 6"/>' + o(4, 24) + o(18, 8) + o(24, 14));
set('schiff', '<path d="M4 20l10-6M14 14l9-4M14 14l4 9M18 7l6 6"/>' + o(4, 20) + o(18, 7) + o(24, 13) + '<path d="M4 24h6" stroke-dasharray="1.5 1.5"/>');
set('mschiff', '<path d="M4 18l10-4M14 14l9-4M14 14l4 9M18 7l6 6"/>' + o(4, 18) + o(18, 7) + o(24, 13) + '<path d="M4 24h6" stroke-dasharray="1.5 1.5"/>');
set('ipitch', '<path d="M5.4 22.6L13 15M13 15l10-2M13 15l2 9"/>' + o(4, 24) + o(13, 15) + '<path d="M18 6l6 6" stroke-dasharray="1.5 1.5"/>');
// fibonacci & gann
set('fib', '<path d="M8 6h16M4 11h20M4 16h20M4 21h16"/>' + o(5.5, 21) + o(22.5, 6));
set('fibext', '<path d="M6 21l5-10 5 6"/>' + o(6, 21) + o(11, 11) + '<path d="M18 6h6M18 11h6M18 16h6M18 21h6"/>');
set('fibchan', '<path d="M4 15L15 4M8 22L22 8M14 24l10-10"/>' + o(4, 15) + o(15, 4));
set('fibtime', '<path d="M6 4v20M10 8v16M13 4v20M18 4v20M24 4v20"/>' + o(6, 22) + o(10, 22));
set('fibfan', '<path d="M5 23L24 6M5 23L24 12M5 23L24 18M5 23h19M5 23V4"/>' + o(5, 23));
set('fibtbt', '<path d="M9 4v20M13 4v20M20 4v20"/><path d="M4 22l3-8 3 5"/>' + o(4, 22) + o(7, 14));
set('fibcirc', '<circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="6.5"/><circle cx="14" cy="14" r="3"/>');
set('fibspiral', '<path d="M14 14a2 2 0 012 2 4 4 0 01-4 4 6 6 0 01-6-6 8 8 0 018-8 10 10 0 0110 10"/>' + o(14, 14, 1.4));
set('fibarcs', '<path d="M4 22a10 10 0 0120 0M8 22a6 6 0 0112 0M11 22a3 3 0 016 0M4 22h20"/>' + o(14, 22));
set('fibwedge', '<path d="M5 22L22 6M5 22h18"/><path d="M12 22a7 7 0 00-2-5M17 22a12 12 0 00-3.5-8.5M22 22a17 17 0 00-5-12"/>' + o(5, 22));
set('pitchfan', '<path d="M5 23L18 4M5 23L22 8M5 23L24 14M5 23l14 1"/>' + o(5, 23) + o(18, 4) + o(24, 14));
set('gannbox', '<rect x="5" y="5" width="18" height="18"/><path d="M5 11h18M5 17h18M11 5v18M17 5v18"/>');
set('gannsqf', '<rect x="5" y="5" width="18" height="18"/><path d="M5 11h18M5 17h18M11 5v18M17 5v18M5 23L23 5"/>');
set('gannsq', '<rect x="5" y="5" width="18" height="18"/><path d="M5 14h18M14 5v18M5 23L23 5M5 5l18 18"/>');
set('gannfan', '<path d="M5 23L12 4M5 23L18 5M5 23L23 6M5 23l18-6M5 23l18-1"/>' + o(5, 23));
// patterns
set('xabcd', '<path d="' + zig([[4, 21], [9, 7], [14, 17], [19, 5], [24, 19]]) + '"/><path d="M4 21l10-4M14 17l10 2" stroke-dasharray="1.5 1.5"/>' + nodes([[4, 21], [9, 7], [14, 17], [19, 5], [24, 19]]));
set('cypher', '<path d="' + zig([[4, 20], [9, 6], [13, 15], [19, 4], [24, 21]]) + '"/><path d="M4 20l9-5" stroke-dasharray="1.5 1.5"/>' + nodes([[4, 20], [9, 6], [13, 15], [19, 4], [24, 21]]) + t(15, 26, 'C', 5));
set('hs', '<path d="' + zig([[3, 21], [7, 12], [10, 17], [14, 5], [18, 17], [21, 12], [25, 21]]) + '"/><path d="M5 17h19" stroke-dasharray="1.5 1.5"/>' + nodes([[7, 12], [14, 5], [21, 12]]));
set('abcd', '<path d="' + zig([[5, 22], [10, 8], [17, 17], [23, 5]]) + '"/>' + nodes([[5, 22], [10, 8], [17, 17], [23, 5]]));
set('tripat', '<path d="' + zig([[4, 5], [9, 22], [14, 9], [19, 19], [24, 12]]) + '"/><path d="M4 5l20 7M9 22l15-10" stroke-dasharray="1.5 1.5"/>' + nodes([[4, 5], [9, 22], [14, 9], [19, 19]]));
set('threedrv', '<path d="' + zig([[3, 22], [7, 15], [10, 19], [15, 10], [18, 15], [23, 5], [25, 8]]) + '"/>' + nodes([[7, 15], [15, 10], [23, 5]]));
const ew = (a, b) => '<path d="' + zig([[4, 23], [9, 15], [13, 19], [19, 10], [24, 14]]) + '"/>' + nodes([[4, 23], [9, 15], [13, 19], [19, 10], [24, 14]]) + t(9, 10, a, 5.5) + t(20, 6, b, 5.5);
set('ew5', ew('1', '5')); set('ew3', ew('A', 'C')); set('ewtri', ew('A', 'E')); set('ewwxy', ew('W', 'Y')); set('ewwxyxz', ew('W', 'Z'));
set('cyclic', '<path d="M6 4v20M11 4v20M16 4v20M21 4v20"/>' + o(6, 14) + o(11, 14));
set('timecyc', '<path d="M3 20a4 4 0 018 0a4 4 0 018 0a4 4 0 018 0"/>' + o(3, 20, 1.6) + o(11, 20, 1.6));
set('sine', '<path d="M3 15c3-11 6-11 9 0s6 11 9 0 3-5 4-5"/>');
// forecasting & measuring
set('long', '<path d="M6 6h16M6 11h16M6 21h16"/><rect x="11" y="13" width="6" height="6" rx="1"/>' + t(14, 18, 'L', 5.5) + o(4, 11, 1.6));
set('short', '<path d="M6 7h16M6 17h16M6 22h16"/><rect x="11" y="9" width="6" height="6" rx="1"/>' + t(14, 14, 'S', 5.5) + o(4, 17, 1.6));
set('forecast', '<path d="M7 9v10M7 11h-2M7 16h2M14 6v16M21 9v10"/><rect x="5" y="11" width="4" height="5"/>' + o(14, 6, 1.6) + o(14, 22, 1.6) + o(21, 9, 1.6));
set('barspat', '<path d="M6 7v14M12 5v18M18 8v13M24 10v10"/><rect x="4.5" y="10" width="3" height="7"/><rect x="10.5" y="8" width="3" height="10"/><rect x="16.5" y="11" width="3" height="6"/><rect x="22.5" y="12" width="3" height="5"/>');
set('ghost', '<path d="M5 12v10M10 9v10M15 11v9M20 6v10M25 4v8"/><rect x="3.5" y="14" width="3" height="5"/><rect x="8.5" y="11" width="3" height="5"/><rect x="13.5" y="13" width="3" height="4" stroke-dasharray="1 1"/><rect x="18.5" y="8" width="3" height="5" stroke-dasharray="1 1"/>');
set('projection', '<path d="M5 22L13 7M5 22h17"/><path d="M22 22A17 17 0 0013 7"/>' + o(5, 22) + o(13, 7));
set('avwap', '<path d="M4 21c4-1 6-8 10-8s6 5 10 3"/><path d="M13 7v13"/><rect x="11.5" y="10" width="3" height="6"/>' + o(4, 21));
set('frvp', '<path d="M6 4v20M6 7h9M6 11h14M6 15h11M6 19h6M6 23h3"/>' + o(6, 4, 1.6) + o(6, 24, 1.6));
set('avp', '<path d="M12 7h12M12 11h9M12 15h12M12 19h6M12 5v18"/><path d="M4 18h8"/>' + o(4, 18));
set('prange', '<path d="M5 5h18M5 23h18M14 7v14M11 18l3 3 3-3"/>' + o(14, 5, 1.6));
set('drange', '<path d="M5 5v18M23 5v18M7 14h14M18 11l3 3-3 3"/>' + o(5, 14, 1.6));
set('dprange', '<rect x="5" y="5" width="18" height="18"/><path d="M14 8v12M8 14h12M12 10l2-2 2 2M18 12l2 2-2 2"/>');
// shapes
set('brush', '<path d="M6 21c3 0 4-1.5 4-3.5S9 15 11 13l9-8 3 3-8 9c-2 2-2 4-4 5s-4 0-5-1z"/>');
set('hl', '<path d="M5 22h9M8 19l9-12 4 3-8 11-5-1zM17 7l2-2 4 3-2 2"/>');
set('arrowmk', '<path d="M6 22L18 10l-2-3h8v8l-3-2L9 25z"/>');
set('arrow', '<path d="M7.4 20.6L21 7M15 7h6v6"/>' + o(6, 22));
set('arrowup', '<path d="M14 5l8 9h-5v9h-6v-9H6z"/>');
set('arrowdn', '<path d="M14 23l8-9h-5V5h-6v9H6z"/>');
set('rect', '<rect x="6" y="6" width="16" height="16"/>' + o(6, 6) + o(22, 22) + o(22, 6) + o(6, 22));
set('rotrect', '<path d="M14 4l10 10-10 10L4 14z"/>' + o(14, 4) + o(24, 14) + o(9, 19));
set('path', '<path d="M5 20l5-7 5 4 8-10M19 7h4v4"/>' + o(5, 20) + o(10, 13) + o(15, 17));
set('circle', '<circle cx="14" cy="14" r="9"/>' + o(14, 14) + o(23, 14));
set('ellipse', '<ellipse cx="14" cy="14" rx="10" ry="6"/>' + o(4, 14) + o(24, 14) + o(14, 8));
set('polyline', '<path d="M5 18l4-11 10 2 5 9-10 5z"/>' + nodes([[5, 18], [9, 7], [19, 9], [24, 18], [14, 23]]));
set('tri3', '<path d="M6 22L10 6l13 16z"/>' + o(6, 22) + o(10, 6) + o(23, 22));
set('arc', '<path d="M5 22C5 13 12 6 21 6"/><path d="M5 22h17" stroke-dasharray="1.5 1.5"/>' + o(5, 22) + o(21, 6) + o(22, 22));
set('curve', '<path d="M5 22C8 9 16 5 23 6"/>' + o(5, 22) + o(23, 6));
set('dcurve', '<path d="M4 18C7 6 11 6 14 14s7 8 10-4"/>' + o(4, 18) + o(24, 10));
// text & notes
set('text', '<path d="M7 7h14M14 7v15M11 22h6M7 7v2M21 7v2"/>');
set('note', '<rect x="5" y="5" width="18" height="18" rx="1.5"/><path d="M9 9h10M14 9v10"/>');
set('pnote', '<rect x="5" y="5" width="18" height="18" rx="1.5"/>' + t(14, 18.5, '$', 11));
set('pin', '<path d="M14 24s-7-7.5-7-12.5a7 7 0 0114 0C21 16.5 14 24 14 24z"/><circle cx="14" cy="11.5" r="2.5"/>');
set('table', '<rect x="4" y="6" width="20" height="16" rx="1"/><path d="M4 11h20M4 16.5h20M11 6v16M17.5 6v16"/>');
set('callout', '<path d="M5 6h18v12H11l-5 4v-4H5z"/>');
set('comment', '<path d="M10 6h8a6 6 0 010 12h-7l-5 4v-6a6 6 0 014-10z"/>');
set('plabel', '<path d="M6 6h16v12H11l-5 5z"/>');
set('signpost', '<path d="M14 24V17"/><circle cx="14" cy="11" r="6"/><path d="M14 8l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z"/>');
set('flag', '<path d="M8 24V5M8 6h14l-3.5 5 3.5 5H8"/>');
set('image', '<rect x="4" y="6" width="20" height="16" rx="2"/><circle cx="10" cy="11" r="2"/><path d="M4 20l6-5 4 3 4-4 6 6"/>');
set('post', '<rect x="4" y="4" width="20" height="20" rx="3"/><path d="M9 9l10 10M19 9L9 19"/>');
set('idea', '<path d="M10 17a6 6 0 118 0c-1 1-1.5 2-1.5 3h-5c0-1-.5-2-1.5-3zM11.5 23h5"/><path d="M14 13v3"/>');
set('emoji', '<circle cx="14" cy="14" r="9.5"/><path d="M10 16.5c1.6 2 6.4 2 8 0"/><circle cx="11" cy="12" r=".9" fill="currentColor"/><circle cx="17" cy="12" r=".9" fill="currentColor"/>');
// right part of the toolbar
set('airange', '<path d="M5 6v16M23 6v16"/><path d="M14 8l1.6 4.4L20 14l-4.4 1.6L14 20l-1.6-4.4L8 14l4.4-1.6z"/>');
set('measure', '<path d="M4 19L19 4l5 5L9 24zM8 15l2 2M11 12l3 3M14 9l2 2M17 6l3 3"/>');
set('zoom', '<circle cx="12" cy="12" r="8"/><path d="M18 18l6 6M9 12h6M12 9v6"/>');
set('magnet', '<path d="M7 5v9a7 7 0 0014 0V5h-4v9a3 3 0 01-6 0V5zM7 9h4M17 9h4"/>');
set('stay', '<path d="M6 22l2-6L18 6l4 4-10 10zM15 9l4 4"/><rect x="17" y="18" width="7" height="6" rx="1"/><path d="M18.5 18v-1.5a2 2 0 014 0V18"/>');
set('lockall', '<rect x="7" y="13" width="14" height="10" rx="1.5"/><path d="M10 13V9a4 4 0 018 0v4"/>');
set('unlock', '<rect x="7" y="13" width="14" height="10" rx="1.5"/><path d="M10 13V9a4 4 0 017.6-1.7"/>');
set('eye', '<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/>');
set('eyeoff', '<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/><path d="M5 23L23 5"/>');
set('trash', '<path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15M12 12v7M16 12v7"/>');
}
