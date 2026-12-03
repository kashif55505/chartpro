// ------------------------------------------------------------------ drawing tools (TradingView-style)
// 1px strokes moved half a pixel so straight lines land on whole pixels (sharp, like TradingView's icons)
const I = p => `<svg viewBox="0 0 28 28" class="ti"><g transform="translate(.5 .5)">${p}</g></svg>`;
const hc = (x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="currentColor"/>`;
const ICON = {
  cross: I('<path d="M14 4v20M4 14h20"/>'), dot: I('<circle cx="14" cy="14" r="3" fill="currentColor"/>'), arrowc: I('<path d="M9 5l12 9-5.5 1 3.4 6.4-2.2 1.2-3.4-6.4L9 20z"/>'),
  eraser: I('<path d="M5 18l9-9 7 7-6 6H9zM11 12l7 7M9 22h14"/>'),
  demo: I('<circle cx="14" cy="14" r="9" fill="rgba(242,54,69,.25)" stroke="none"/><circle cx="14" cy="14" r="2.5" fill="currentColor"/>'),
  magic: I('<path d="M5 23L17 11M17 11l3-3M15 6l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM22 13l.7 1.3 1.3.7-1.3.7-.7 1.3-.7-1.3-1.3-.7 1.3-.7z"/>'),
  magnet2: I('<path d="M7 5v9a7 7 0 0014 0V5h-4v9a3 3 0 01-6 0V5z" fill="currentColor" fill-opacity=".35"/><path d="M7 9h4M17 9h4"/>'),
  snapind: I('<path d="M4 20c4-6 7-9 10-6s6 0 10-6"/><circle cx="14" cy="14" r="2.5"/>'),
  favtb: I('<path d="M14 5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>'),
  trend: I('<path d="M6 22L22 6"/>' + hc(6, 22) + hc(22, 6)), ray: I('<path d="M6 22L25 3"/>' + hc(6, 22) + hc(14, 14)), info: I('<path d="M5 21L19 9"/>' + hc(5, 21) + hc(19, 9) + '<rect x="16" y="15" width="9" height="7" rx="1"/>'),
  ext: I('<path d="M2 26L26 2"/>' + hc(10, 18) + hc(18, 10)), angle: I('<path d="M5 21L21 7M5 21h16"/><path d="M12 21a7 7 0 00-1.5-4.5"/>'),
  hline: I('<path d="M3 14h22"/>' + hc(14, 14)), hray: I('<path d="M8 14h18"/>' + hc(8, 14)), vline: I('<path d="M14 3v22"/>' + hc(14, 14)), crossl: I('<path d="M14 3v22M3 14h22"/>' + hc(14, 14)),
  channel: I('<path d="M3 17L17 5M11 24L25 12"/>' + hc(3, 17) + hc(17, 5)),
  fib: I('<path d="M4 5h20M4 10h20M4 14h20M4 19h20M4 23h20"/>' + hc(4, 23) + hc(24, 5)), fibext: I('<path d="M4 20l6-10 5 6M12 6h13M12 11h13M12 16h13M12 21h13"/>'),
  xabcd: I('<path d="M3 20l5-13 5 9 5-12 7 15"/><path d="M3 20L13 16M13 16l12 3" stroke-dasharray="2 2"/>'), abcd: I('<path d="M4 21l7-14 6 9 7-11"/>'),
  ew5: I('<path d="M3 22l4-8 3 4 6-13 3 6 6-6"/>'), ew3: I('<path d="M4 6l8 14 5-7 7 9"/>'),
  long: I('<rect x="5" y="5" width="18" height="9" fill="rgba(8,153,129,.35)" stroke="none"/><rect x="5" y="14" width="18" height="8" fill="rgba(242,54,69,.35)" stroke="none"/><path d="M5 14h18"/>'),
  short: I('<rect x="5" y="5" width="18" height="9" fill="rgba(242,54,69,.35)" stroke="none"/><rect x="5" y="14" width="18" height="8" fill="rgba(8,153,129,.35)" stroke="none"/><path d="M5 14h18"/>'),
  drange: I('<path d="M6 5v18M22 5v18M9 14h10M16 11l3 3-3 3"/>'), prange: I('<path d="M5 6h18M5 22h18M14 9v10M11 16l3 3 3-3"/>'), dprange: I('<rect x="5" y="6" width="18" height="16"/><path d="M9 14h10M14 9v10"/>'),
  brush: I('<path d="M4 20c4-8 7 2 10-5s5-6 10-8"/>'), hl: I('<path d="M5 21c4-6 8 0 11-5s4-5 8-7" stroke-width="4" stroke-opacity=".5"/>'),
  rect: I('<rect x="5" y="8" width="18" height="12"/>' + hc(5, 8) + hc(23, 20)), circle: I('<circle cx="14" cy="14" r="9"/>' + hc(14, 14)), tri3: I('<path d="M5 22L14 5l9 17z"/>'),
  arrow: I('<path d="M6 22L21 7M13 7h8v8"/>'),
  text: I('<path d="M7 7h14M14 7v15M11 22h6"/>'), callout: I('<path d="M5 6h18v11H14l-5 5v-5H5z"/>'), plabel: I('<path d="M5 9h14l5 5-5 5H5z"/>'),
  arrowup: I('<path d="M14 5l7 8h-4v9h-6v-9H7z"/>'), arrowdn: I('<path d="M14 23l7-8h-4V6h-6v9H7z"/>'), flag: I('<path d="M8 24V5M8 5h13l-3 5 3 5H8"/>'),
  emoji: I('<circle cx="14" cy="14" r="9"/><path d="M10 16c1.5 2 6.5 2 8 0"/><circle cx="11" cy="12" r=".9" fill="currentColor"/><circle cx="17" cy="12" r=".9" fill="currentColor"/>'),
  measure: I('<path d="M4 18L18 4l6 6-14 14zM8 14l2 2M11 11l3 3M14 8l2 2"/>'), zoom: I('<circle cx="12" cy="12" r="7"/><path d="M17 17l7 7M9 12h6M12 9v6"/>'),
  magnet: I('<path d="M7 5v9a7 7 0 0014 0V5h-4v9a3 3 0 01-6 0V5zM7 9h4M17 9h4"/>'), stay: I('<path d="M8 20l11-11 3 3-11 11H8zM16 6l3-3 6 6-3 3"/><path d="M4 8h5M6.5 5.5v5"/>'),
  lockall: I('<rect x="7" y="13" width="14" height="10" rx="1.5"/><path d="M10 13V9a4 4 0 018 0v4"/>'), unlock: I('<rect x="7" y="13" width="14" height="10" rx="1.5"/><path d="M10 13V9a4 4 0 017.5-2"/>'),
  eye: I('<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/>'), eyeoff: I('<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/><path d="M5 23L23 5"/>'),
  trash: I('<path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15M12 12v7M16 12v7"/>'), gear: I('<path d="M14 4l8.5 5v10L14 24l-8.5-5V9z"/><circle cx="14" cy="14" r="3"/>'),
  more: I('<circle cx="7" cy="14" r="1.6" fill="currentColor"/><circle cx="14" cy="14" r="1.6" fill="currentColor"/><circle cx="21" cy="14" r="1.6" fill="currentColor"/>'),
  pencil: I('<path d="M6 22l2-6L19 5l4 4-11 11zM16 8l4 4"/>'), bucket: I('<path d="M7 13l7-7 7 7-7 7zM21 16s2 2.5 2 4a2 2 0 01-4 0c0-1.5 2-4 2-4z"/>'), textc: I('<path d="M8 6h12M14 6v13"/>'),
  grip: '<svg viewBox="0 0 8 20"><g fill="currentColor" stroke="none"><circle cx="2" cy="4" r="1.2"/><circle cx="6" cy="4" r="1.2"/><circle cx="2" cy="10" r="1.2"/><circle cx="6" cy="10" r="1.2"/><circle cx="2" cy="16" r="1.2"/><circle cx="6" cy="16" r="1.2"/></g></svg>',
  clone: I('<rect x="9" y="9" width="13" height="13" rx="1.5"/><path d="M6 18V6h12"/>'),
};
// [id, name, points, shortcut]
const TOOL_GROUPS = [
  { id: 'g_cursor', tools: [['cross', 'Cross'], ['dot', 'Dot'], ['arrowc', 'Arrow'], ['demo', 'Demonstration'], ['magic', 'Magic'], ['eraser', 'Eraser']] },
  { id: 'g_lines', tip: 'Trend tools', secs: { trend: 'Lines', channel: 'Channels', pitchfork: 'Pitchforks' }, tools: [['trend', 'Trendline', 2, 'Alt + T'], ['ray', 'Ray', 2], ['info', 'Info line', 2], ['ext', 'Extended line', 2], ['angle', 'Trend angle', 2], ['hline', 'Horizontal line', 1, 'Alt + H'], ['hray', 'Horizontal ray', 1, 'Alt + J'], ['vline', 'Vertical line', 1, 'Alt + V'], ['crossl', 'Crossline', 1, 'Alt + C'],
    ['channel', 'Parallel channel', 3], ['regr', 'Regression trend', 2], ['flat', 'Flat top/bottom', 3], ['disjoint', 'Disjoint channel', 3], ['pitchfork', 'Pitchfork', 3], ['schiff', 'Schiff pitchfork', 3], ['mschiff', 'Modified Schiff pitchfork', 3], ['ipitch', 'Inside pitchfork', 3]] },
  { id: 'g_fib', tip: 'Gann and Fibonacci tools', secs: { fib: 'Fibonacci', gannbox: 'Gann' }, tools: [['fib', 'Fib retracement', 2, 'Alt + F'], ['fibext', 'Trend-based fib extension', 3], ['fibchan', 'Fib channel', 3], ['fibtime', 'Fib time zone', 2], ['fibfan', 'Fib speed resistance fan', 2], ['fibtbt', 'Trend-based fib time', 3],
    ['fibcirc', 'Fib circles', 2], ['fibspiral', 'Fib spiral', 2], ['fibarcs', 'Fib speed resistance arcs', 2], ['fibwedge', 'Fib wedge', 3], ['pitchfan', 'Pitchfan', 3], ['gannbox', 'Gann box', 2], ['gannsqf', 'Gann square fixed', 2], ['gannsq', 'Gann square', 2], ['gannfan', 'Gann fan', 2]] },
  { id: 'g_pat', tip: 'Patterns', secs: { xabcd: 'Chart patterns', ew5: 'Elliott waves', cyclic: 'Cycles' }, tools: [['xabcd', 'XABCD pattern', 5], ['cypher', 'Cypher pattern', 5], ['hs', 'Head and shoulders', 7], ['abcd', 'ABCD pattern', 4], ['tripat', 'Triangle pattern', 4], ['threedrv', 'Three drives pattern', 7],
    ['ew5', 'Elliott impulse wave (1·2·3·4·5)', 6], ['ew3', 'Elliott correction wave (A·B·C)', 4], ['ewtri', 'Elliott triangle wave (A·B·C·D·E)', 6], ['ewwxy', 'Elliott double combo wave (W·X·Y)', 4], ['ewwxyxz', 'Elliott triple combo wave (W·X·Y·X·Z)', 6],
    ['cyclic', 'Cyclic lines', 2], ['timecyc', 'Time cycles', 2], ['sine', 'Sine line', 2]] },
  { id: 'g_proj', tip: 'Forecasting and measurement tools', secs: { long: 'Forecasting', avwap: 'Volume-based', prange: 'Measurers' }, tools: [['long', 'Long position', 1], ['short', 'Short position', 1], ['forecast', 'Position forecast', 2], ['barspat', 'Bars pattern', 2], ['ghost', 'Ghost feed', -1], ['projection', 'Sector', 3],
    ['avwap', 'Anchored VWAP', 1], ['frvp', 'Fixed range volume profile', 2], ['avp', 'Anchored volume profile', 1], ['prange', 'Price range', 2], ['drange', 'Date range', 2], ['dprange', 'Date and price range', 2]] },
  { id: 'g_shape', tip: 'Geometric shapes', secs: { brush: 'Brushes', arrowmk: 'Arrows', rect: 'Shapes' }, tools: [['brush', 'Brush', 0], ['hl', 'Highlighter', 0], ['arrowmk', 'Arrow marker', 2], ['arrow', 'Arrow', 2], ['arrowup', 'Arrow mark up', 1], ['arrowdn', 'Arrow mark down', 1],
    ['rect', 'Rectangle', 2, 'Alt + Shift + R'], ['rotrect', 'Rotated rectangle', 3], ['path', 'Path', -1], ['circle', 'Circle', 2], ['ellipse', 'Ellipse', 2], ['polyline', 'Polyline', -1], ['tri3', 'Triangle', 3], ['arc', 'Arc', 3], ['curve', 'Curve', 3], ['dcurve', 'Double curve', 4]] },
  { id: 'g_text', tip: 'Annotation tools', secs: { text: 'Text and notes', image: 'Content' }, tools: [['text', 'Text', 1], ['note', 'Note', 1], ['pnote', 'Price note', 2], ['pin', 'Pin', 1], ['table', 'Table', 1], ['callout', 'Callout', 2], ['comment', 'Comment', 1], ['plabel', 'Price label', 1], ['signpost', 'Signpost', 1], ['flag', 'Flag mark', 1], ['image', 'Image', 2], ['post', 'Post', 1], ['idea', 'Idea', 1]] },
  { id: 'g_emoji', tip: 'Icons', tools: [['emoji', 'Icon', 1]] },
  { id: 'g_ai', hidden: true, tools: [['airange', 'AI range', 2]] },
  { id: 'g_old', hidden: true, tools: [['atext', 'Anchored text', 1], ['anote', 'Anchored note', 1]] },  // kept so old drawings still work
];
const EXT = {}; // extra tools registered in 2b_tools.js
// callout: the price it points at is shown automatically on top, the text (if any) under it
const calloutLines = d => [...(d.showPrice === false ? [] : [fmt(d.pts[0].p)]), ...(d.text ? d.text.split('\n') : d.showPrice === false ? ['Text'] : [])];
const TEXT_EDIT = new Set(['text', 'callout', 'atext', 'note', 'anote', 'comment', 'signpost', 'pin', 'table', 'post', 'idea']);
const TOOL = {}; TOOL_GROUPS.forEach(g => g.tools.forEach(([id, name, n, key]) => TOOL[id] = { id, name, n, key, g: g.id }));
const EMOJIS = ['🚀', '📈', '📉', '🔥', '⭐', '✅', '❌', '⚠️', '💰', '🎯', '👀', '🐂', '🐻', '💎', '⏰', '📌', '🙂', '😎', '😱', '🤔', '👍', '👎', '❤️', '⚡'];
const FIB_LEVELS = () => [[0, '#787b86'], [0.236, '#f23645'], [0.382, '#ff9800'], [0.5, '#4caf50'], [0.618, '#089981'], [0.786, '#00bcd4'], [1, '#787b86'], [1.618, '#2962ff'], [2.618, '#f23645'], [3.618, '#9c27b0'], [4.236, '#e91e63'],
  [1.272, '#ff9800', 0], [1.414, '#f23645', 0], [2.272, '#ff9800', 0], [2.414, '#4caf50', 0], [2, '#089981', 0], [3, '#00bcd4', 0], [3.272, '#787b86', 0], [3.414, '#2962ff', 0], [4, '#f23645', 0], [4.272, '#9c27b0', 0], [4.414, '#e91e63', 0], [4.618, '#ff9800', 0], [4.764, '#089981', 0]].map(([v, c, on]) => ({ v, c, on: on !== 0 }));
const FIBEXT_LEVELS = () => [[0, '#787b86'], [0.382, '#ff9800'], [0.618, '#089981'], [1, '#787b86'], [1.272, '#00bcd4'], [1.618, '#2962ff'], [2, '#f23645'], [2.618, '#9c27b0']].map(([v, c]) => ({ v, c, on: true }));
const LINE_TYPES = ['trend', 'ray', 'info', 'ext', 'angle', 'hline', 'hray', 'vline', 'crossl', 'arrow'];
const FILL_TYPES = ['rect', 'circle', 'tri3', 'channel', 'xabcd', 'callout', 'drange', 'prange', 'dprange'];
const TEXT_TYPES = ['text', 'callout', 'plabel', 'arrowup', 'arrowdn', 'flag', 'emoji', 'atext', 'note', 'anote', 'comment', 'signpost', 'pin', 'pnote'];

const STYLE_KEYS = ['color', 'width', 'dash', 'fill', 'tcolor', 'size', 'bold', 'italic', 'extL', 'extR', 'levels', 'trendOn', 'trendColor', 'trendW', 'trendDash', 'reverse', 'showPrices', 'showLevels', 'pct', 'lblH', 'lblV', 'fsize', 'bgOn', 'bgAlpha', 'oneColor', 'labels'];
const D = {
  tool: 'cross', cursor: store.get('cursor', 'cross'), list: [], sel: null, multi: [], trail: [], mouse: null, snapInd: store.get('snapInd', false), longTip: store.get('longTip', true), lockInd: false, rmLocked: store.get('rmLocked', true), creating: null, drag: null, measure: null, zoomBox: null,
  magnet: store.get('magnet', 0), stay: false, lockAll: false, hide: false, hideInd: false, undo: [], redo: [],
  last: store.get('lastTool', {}), defs: store.get('toolDefs', {}), favs: store.get('favs', ['trend', 'hline', 'fib', 'rect', 'long', 'text']), clip: null,
};
const ov = $('#ov'), ctx = ov.getContext('2d'), area = $('#chartArea'), chartEl = $('#chart');

// ---------------------------------------------------------------- geometry of the chart (panes, axes)
const G = { W: 0, H: 0, PW: 0, P: [], taTop: 0 };
function geom() {
  G.W = chartEl.clientWidth; G.H = chartEl.clientHeight; G.PW = ts.width();
  let y = 0; G.P = chart.panes().map((p, i) => { let h = 0; try { h = chart.paneSize(i).height; } catch (e) { /* pane not laid out yet */ } const o = { top: y, h }; y += h + 1; return o; });
  G.taTop = Math.max(0, y - 1); G.PH = G.P.length ? G.P[0].h : 0;
}
function sizeOverlay() {
  geom(); const dpr = window.devicePixelRatio || 1;
  if (ov.width !== Math.round(G.W * dpr) || ov.height !== Math.round(G.H * dpr)) { ov.width = Math.round(G.W * dpr); ov.height = Math.round(G.H * dpr); ov.style.width = G.W + 'px'; ov.style.height = G.H + 'px'; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// ---------------------------------------------------------------- coordinate mapping (drawings store {t: unix sec, p: price})
function t2l(t) {
  const b = S.bars, n = b.length, iv = TF[S.tf]; if (!n) return 0;
  if (t >= b[n - 1].time) return n - 1 + (t - b[n - 1].time) / iv;
  if (t <= b[0].time) return (t - b[0].time) / iv;
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (b[m].time <= t) lo = m; else hi = m; }
  return lo + (t - b[lo].time) / (b[hi].time - b[lo].time);
}
function l2t(l) {
  const b = S.bars, n = b.length, iv = TF[S.tf]; if (!n) return 0;
  const i = Math.round(l);
  if (i < 0) return b[0].time + i * iv;
  if (i >= n) return b[n - 1].time + (i - n + 1) * iv;
  return b[i].time;
}
const t2x = t => ts.logicalToCoordinate(t2l(t));
// price <-> y for the pane being worked on (main chart, or an indicator pane such as RSI / MACD)
let PS = null;
const p2y = p => { const s = PS || main; return s ? s.priceToCoordinate(p) : null; };
const x2t = x => { const l = ts.coordinateToLogical(x); return l == null ? null : l2t(l); };
const y2p = y => { const s = PS || main; return s ? s.coordinateToPrice(y) : null; };
function paneSeries(k) { if (!k) return main; if (typeof indSeries === 'undefined') return null; for (const id in indSeries) { const o = indSeries[id]; if (o.pane === k && o.list && o.list.length) return o.list.find(x => { try { return x.seriesType() === 'Line'; } catch (e) { return false; } }) || o.list[0]; } return null; }
function paneKey(k) { if (!k || typeof indSeries === 'undefined') return undefined; for (const id in indSeries) if (indSeries[id].pane === k && indSeries[id].list) return id; return undefined; }
const dPane = d => !d || !d.pane ? 0 : (typeof indSeries !== 'undefined' && indSeries[d.pane] && indSeries[d.pane].list ? indSeries[d.pane].pane : -1);
const topOf = d => { const k = dPane(d); return k > 0 && G.P[k] ? G.P[k].top : 0; };
// run fn with p2y/y2p/G.PH set up for pane k; paint=true also moves the canvas origin to that pane's top and clips to it
function withPane(k, fn, paint) {
  if (!k) return fn();
  const P = G.P[k], s = paneSeries(k); if (!P || !s) return null;
  const oPH = G.PH, oPS = PS; G.PH = P.h; PS = s; G.ptop = P.top;
  if (paint) { ctx.save(); ctx.beginPath(); ctx.rect(0, P.top, G.W, P.h); ctx.clip(); ctx.translate(0, P.top); }
  try { return fn(); } finally { if (paint) ctx.restore(); G.PH = oPH; PS = oPS; G.ptop = 0; }
}
function paneAt(x, y) { if (x < 0 || x > G.PW) return -1; for (let k = 0; k < G.P.length; k++) { const P = G.P[k]; if (y >= P.top && y <= P.top + P.h) return k === 0 || paneSeries(k) ? k : -1; } return -1; }
function ptAt(x, y, snap = D.magnet) {
  let t = x2t(x), p = y2p(y);
  if (snap && t != null && p != null) {
    const b = S.bars[Math.round(ts.coordinateToLogical(x))];
    const i = Math.round(ts.coordinateToLogical(x)), cand = b ? [b.open, b.high, b.low, b.close] : [];
    if (b && D.snapInd && typeof indSeries !== 'undefined') for (const k in indSeries) { const o = indSeries[k]; if (o.pane === 0 && o.data) for (const a of o.data) if (a && a[i] != null && isFinite(a[i])) cand.push(a[i]); }
    if (b) { let best = null, bd = 1e9; for (const v of cand) { const d = Math.abs(p2y(v) - y); if (d < bd) { bd = d; best = v; } } if (snap === 2 || bd < 30) p = best; }
  }
  return { t, p };
}
const fmtDur = s => { s = Math.abs(s); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.round(s % 3600 / 60); return [d && d + 'd', h && h + 'h', (!d && m) && m + 'm'].filter(Boolean).join(' ') || '0m'; };
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtDate(t, withTime = TF[S.tf] < 86400) { const d = new Date(t * 1000); const p = n => String(n).padStart(2, '0'); return `${WD[d.getUTCDay()]} ${p(d.getUTCDate())} ${MO[d.getUTCMonth()]} '${String(d.getUTCFullYear()).slice(2)}` + (withTime ? `  ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}` : ''); }

// ---------------------------------------------------------------- helpers
const DASH = [[], [6, 4], [1.5, 3]];
function distSeg(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy; let u = L ? ((px - x1) * dx + (py - y1) * dy) / L : 0; u = Math.max(0, Math.min(1, u)); return Math.hypot(px - (x1 + u * dx), py - (y1 + u * dy)); }
function extendSeg(x1, y1, x2, y2, l, r) {
  const dx = x2 - x1, dy = y2 - y1; if (!dx && !dy) return [x1, y1, x2, y2]; const k = 6000 / Math.max(Math.abs(dx), Math.abs(dy), 1e-6);
  return [l ? x1 - dx * k : x1, l ? y1 - dy * k : y1, r ? x2 + dx * k : x2, r ? y2 + dy * k : y2];
}
function inPoly(x, y, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function withAlpha(c, a) { if (!c) return c; if (c.startsWith('rgba')) return c.replace(/[\d.]+\)$/, a + ')'); if (c.startsWith('#')) return rgbaA(c, a); return c; }
function font(sz = 13, bold, italic) { return `${italic ? 'italic ' : ''}${bold ? '600 ' : ''}${sz}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Ubuntu,sans-serif`; }
function box(x, y, text, bg, fg = '#fff', align = 'left', valign = 'middle', pad = 6, sz = 12) {
  ctx.font = font(sz); const lines = String(text).split('\n'); const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + pad * 2, lh = sz + 5, h = lines.length * lh + 4;
  const bx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, by = valign === 'top' ? y : valign === 'bottom' ? y - h : y - h / 2;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(bx, by, w, h, 3); ctx.fill();
  ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; lines.forEach((l, i) => ctx.fillText(l, bx + pad, by + 2 + lh * i + lh / 2));
  return [bx, by, w, h];
}

// ---------------------------------------------------------------- creating drawings
function newDrawing(type, pt) {
  const d = { id: uid(), type, pts: [{ ...pt }], color: '#2962ff', width: 2, dash: 0, z: Date.now() };
  if (['hline', 'hray', 'vline', 'crossl'].includes(type)) d.width = 1;
  if (['trend', 'ray', 'info', 'ext', 'angle'].includes(type)) { d.color = TH().draw; d.width = 1; d.tcolor = '#2962ff'; d.size = 14; }
  if (type === 'ray') d.extR = true;
  if (type === 'ext') { d.extL = true; d.extR = true; }
  if (FILL_TYPES.includes(type)) d.fill = 'rgba(41,98,255,0.15)';
  if (type === 'rect') { d.color = '#9c27b0'; d.fill = 'rgba(156,39,176,0.15)'; }
  if (type === 'fib') { d.color = '#787b86'; d.width = 1; d.levels = FIB_LEVELS(); d.labels = true; d.dash = 0; }
  if (type === 'fibext') { d.color = '#787b86'; d.width = 1; d.levels = FIBEXT_LEVELS(); d.labels = true; }
  if (['xabcd', 'abcd', 'ew5', 'ew3'].includes(type)) { d.color = type.startsWith('ew') ? '#3179f5' : '#2962ff'; d.fill = 'rgba(41,98,255,0.15)'; }
  if (type === 'brush') { d.color = '#2962ff'; d.width = 2; }
  if (type === 'hl') { d.color = '#f9a825'; d.width = 14; }
  if (type === 'text') { d.text = ''; d.color = TH().draw; d.size = 14; }
  if (type === 'callout') { d.text = ''; d.color = '#ffffff'; d.size = 14; d.fill = 'rgba(41,98,255,1)'; }
  if (type === 'plabel') { d.color = '#2962ff'; d.size = 13; }
  if (type === 'arrowup') { d.color = '#089981'; d.text = ''; d.size = 13; }
  if (type === 'arrowdn') { d.color = '#f23645'; d.text = ''; d.size = 13; }
  if (type === 'flag') { d.color = '#2962ff'; d.text = ''; d.size = 13; }
  if (type === 'emoji') { d.text = D.emoji || '🚀'; d.size = D.emojiSize || 28; }
  if (type === 'long' || type === 'short') {
    const r = S.bars.length ? (Math.max(...S.bars.slice(-60).map(b => b.high)) - Math.min(...S.bars.slice(-60).map(b => b.low))) * 0.2 : pt.p * 0.01; const s = type === 'long' ? 1 : -1;
    d.pts = [{ ...pt }, { t: l2t(t2l(pt.t) + 25), p: pt.p + s * r * 2 }, { t: pt.t, p: pt.p - s * r }]; d.width = 1;
  }
  if (type === 'channel') d.off = 0;
  if (EXT[type] && EXT[type].init) EXT[type].init(d, pt);
  const def = D.defs[type]; if (def) for (const k of STYLE_KEYS) if (def[k] !== undefined) d[k] = JSON.parse(JSON.stringify(def[k]));   // last style used for this tool, like TradingView
  return d;
}
const nPts = type => TOOL[type] ? TOOL[type].n : 2;
const isDrawTool = id => TOOL[id] && TOOL[id].n !== undefined;

// ---------------------------------------------------------------- geometry per drawing (pixel space of pane 0)
function geo(d) {
  const E = EXT[d.type];
  if (E) {
    const P = E.screen ? [[d.ax * G.PW, d.ay * G.PH]] : d.pts.map(p => [t2x(p.t), p2y(p.p)]);
    if (P.some(q => q[0] == null || q[1] == null)) return null;
    const g = { segs: [], boxes: [], polys: [], handles: P.slice() };
    g.raw = P;
    try { E.geo(d, P, g); } catch (e) { return null; }
    return g;
  }
  const P = d.pts.map(p => [t2x(p.t), p2y(p.p)]);
  if (P.some(q => q[0] == null || q[1] == null)) {
    if (d.type === 'vline') { const x = t2x(d.pts[0].t); if (x == null) return null; return { segs: [[x, 0, x, G.taTop]], boxes: [], polys: [], handles: [[x, G.PH / 2]] }; }
    return null;
  }
  const g = { segs: [], boxes: [], polys: [], handles: P.slice(), raw: P };
  const [a, b, c] = P;
  switch (d.type) {
    case 'trend': case 'ray': case 'ext': case 'info': case 'angle': case 'arrow': g.segs.push(extendSeg(a[0], a[1], b[0], b[1], d.extL, d.extR)); break;
    case 'hline': g.segs.push([-10, a[1], G.PW + 10, a[1]]); g.handles = [[G.PW / 2, a[1]]]; g.hx = true; break;
    case 'hray': g.segs.push([a[0], a[1], G.PW + 10, a[1]]); break;
    case 'vline': g.segs.push([a[0], 0, a[0], G.taTop]); g.handles = [[a[0], G.PH / 2]]; break;
    case 'crossl': g.segs.push([-10, a[1], G.PW + 10, a[1]], [a[0], 0, a[0], G.taTop]); break;
    case 'rect': case 'dprange': g.boxes.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])]); g.handles.push([a[0], b[1]], [b[0], a[1]]); if (d.type === 'rect') { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.handles.push([a[0], my], [b[0], my], [mx, a[1]], [mx, b[1]]); } break;   // corners + middle of each side
    case 'drange': g.boxes.push([Math.min(a[0], b[0]), 0, Math.abs(b[0] - a[0]), G.PH]); g.handles = [[a[0], G.PH / 2], [b[0], G.PH / 2]]; break;
    case 'prange': g.boxes.push([0, Math.min(a[1], b[1]), G.PW, Math.abs(b[1] - a[1])]); g.handles = [[G.PW / 2 - 40, a[1]], [G.PW / 2 - 40, b[1]]]; break;
    case 'circle': { const r = Math.hypot(b[0] - a[0], b[1] - a[1]); g.circle = [a[0], a[1], r]; break; }
    case 'tri3': if (P.length < 3) { g.segs.push([...P[0], ...P[1]]); break; } g.polys.push(P); for (let i = 0; i < 3; i++) g.segs.push([...P[i], ...P[(i + 1) % 3]]); break;
    case 'channel': {
      const off = d.off || 0, a2 = [a[0], p2y(d.pts[0].p + off)], b2 = [b[0], p2y(d.pts[1].p + off)];
      g.segs.push(extendSeg(a[0], a[1], b[0], b[1], d.extL, d.extR), extendSeg(a2[0], a2[1], b2[0], b2[1], d.extL, d.extR)); g.polys.push([a, b, b2, a2]);
      g.handles = [a, b, [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2]]; g.a2 = a2; g.b2 = b2; break;
    }
    case 'fib': case 'fibext': {
      let base, rng, x1, x2;
      if (d.type === 'fib') { x1 = d.extL ? 0 : Math.min(a[0], b[0]); x2 = d.extR ? G.PW : Math.max(a[0], b[0]); base = d.reverse ? d.pts[0].p : d.pts[1].p; rng = (d.reverse ? -1 : 1) * (d.pts[0].p - d.pts[1].p); g.segs.push([a[0], a[1], b[0], b[1]]); }
      else { if (!c) return null; x1 = d.extL ? 0 : c[0]; x2 = d.extR ? G.PW : c[0] + Math.max(Math.abs(b[0] - a[0]), 40); base = d.pts[2].p; rng = (d.reverse ? -1 : 1) * (d.pts[1].p - d.pts[0].p); g.segs.push([...a, ...b], [...b, ...c]); }
      g.levels = d.levels.filter(L => L.on).map(L => { const pr = d.type === 'fib' ? base + rng * L.v : base + rng * L.v; const y = p2y(pr); g.segs.push([x1, y, x2, y]); return { ...L, pr, y }; });
      g.x1 = x1; g.x2 = x2; break;
    }
    case 'xabcd': case 'abcd': case 'ew5': case 'ew3': for (let i = 1; i < P.length; i++) g.segs.push([...P[i - 1], ...P[i]]); if (d.type === 'xabcd' && P.length >= 3) { g.polys.push(P.slice(0, 3)); if (P.length >= 5) g.polys.push(P.slice(2, 5)); } break;
    case 'long': case 'short': {
      const ye = a[1], yt = b[1], ys = p2y(d.pts[2].p), x1 = a[0], x2 = b[0];
      g.boxes.push([Math.min(x1, x2), Math.min(ye, yt, ys), Math.abs(x2 - x1), Math.max(ye, yt, ys) - Math.min(ye, yt, ys)]);
      g.handles = [[x1, ye], [x1, yt], [x1, ys], [x2, ye], [x1, ye], [x2, yt], [x2, ys]]; Object.assign(g, { ye, yt, ys, x1, x2 }); break;   // entry, target, stop, width, (left edge), and the two right corners
    }
    case 'brush': case 'hl': for (let i = 1; i < P.length; i++) g.segs.push([...P[i - 1], ...P[i]]); g.handles = []; break;
    case 'text': case 'emoji': { ctx.font = font(d.size, d.bold, d.italic); const lines = (d.text || 'Text').split('\n'); const w = Math.max(...lines.map(l => ctx.measureText(l).width)); g.boxes.push([a[0] - 2, a[1] - d.size, w + 4, lines.length * (d.size + 4) + 2]); g.handles = []; break; }
    case 'callout': { ctx.font = font(d.size, true, d.italic); const lines = calloutLines(d); const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 20, h = lines.length * (d.size + 5) + 14; g.cb = [b[0], b[1] - h / 2, w, h]; g.boxes.push(g.cb); g.segs.push([...a, b[0] + 10, b[1]]); break; }
    case 'plabel': { ctx.font = font(d.size); const w = ctx.measureText(fmt(d.pts[0].p)).width + 16; g.cb = [a[0] + 12, a[1] - 26, w, 22]; g.boxes.push(g.cb); g.handles = [a]; break; }
    case 'arrowup': g.boxes.push([a[0] - 9, a[1], 18, 24]); break;
    case 'arrowdn': g.boxes.push([a[0] - 9, a[1] - 24, 18, 24]); break;
    case 'flag': g.boxes.push([a[0], a[1] - 26, 20, 26]); break;
  }
  return g;
}
function hitDrawing(d, x, y) {
  if (d.hidden || !visibleNow(d)) return null; const g = geo(d); if (!g) return null;
  if (!d.locked) for (let i = 0; i < g.handles.length; i++) if (Math.hypot(g.handles[i][0] - x, g.handles[i][1] - y) < (D.sel === d ? 8 : 6)) return { h: i };
  if ((d.type === 'long' || d.type === 'short') && D.sel === d) {           // drag any side of the box to resize it
    const xl = Math.min(g.x1, g.x2), xr = Math.max(g.x1, g.x2), yTop = Math.min(g.yt, g.ys), yBot = Math.max(g.yt, g.ys), inX = x >= xl - 4 && x <= xr + 4, inY = y >= yTop - 4 && y <= yBot + 4;
    if (inY && Math.abs(x - (g.x2 >= g.x1 ? xr : xl)) <= 5) return { h: 3 };
    if (inY && Math.abs(x - (g.x2 >= g.x1 ? xl : xr)) <= 5) return { h: 4 };
    if (inX && Math.abs(y - g.yt) <= 5) return { h: 1, side: true };
    if (inX && Math.abs(y - g.ys) <= 5) return { h: 2, side: true };
  }
  const tol = Math.max(5, (d.width || 1) / 2 + 3);
  for (const s of g.segs) if (distSeg(x, y, ...s) < tol) return { h: -1 };
  for (const [bx, by, bw, bh] of g.boxes) if (x >= bx - 3 && x <= bx + bw + 3 && y >= by - 3 && y <= by + bh + 3) return { h: -1 };
  for (const p of g.polys) if (inPoly(x, y, p)) return { h: -1 };
  if (g.circle) { const r = Math.hypot(x - g.circle[0], y - g.circle[1]); if (Math.abs(r - g.circle[2]) < tol || (d.fill && r < g.circle[2])) return { h: -1 }; }
  if (g.levels) for (const L of g.levels) if (y > Math.min(L.y, g.levels[0].y) && y < Math.max(L.y, g.levels[0].y) && x >= g.x1 && x <= g.x2) return { h: -1 };
  return null;
}
function hitAny(x, y) {
  if (D.hide) return null;
  const hit = d => { const k = dPane(d); if (k < 0) return null; if (!k) return y <= G.PH ? hitDrawing(d, x, y) : null; const P = G.P[k]; if (!P || y < P.top || y > P.top + P.h) return null; return withPane(k, () => hitDrawing(d, x, y - P.top)); };
  if (D.sel) { const r = hit(D.sel); if (r) return { d: D.sel, ...r }; }
  const L = [...D.list].sort((a, b) => (b.z || 0) - (a.z || 0));
  for (const d of L) { const r = hit(d); if (r) return { d, ...r }; }
  return null;
}

// ---------------------------------------------------------------- rendering
function line(s) { ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke(); }
function arrowHead(x1, y1, x2, y2, sz, col) { const an = Math.atan2(y2 - y1, x2 - x1); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - sz * Math.cos(an - .4), y2 - sz * Math.sin(an - .4)); ctx.lineTo(x2 - sz * Math.cos(an + .4), y2 - sz * Math.sin(an + .4)); ctx.closePath(); ctx.fill(); }
// text written on a line (TradingView: Text tab of a trend line), drawn along the line above it
function lineText(d, P) {
  if (!d.text || !P || !P[1]) return; const [a, b] = P[0][0] <= P[1][0] ? [P[0], P[1]] : [P[1], P[0]];
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]); ctx.save(); ctx.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ctx.rotate(an);
  ctx.font = font(d.size || 14, d.bold, d.italic); ctx.fillStyle = d.tcolor || '#2962ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(d.text, 0, -4); ctx.restore();
}
const visibleNow = d => !d.tfs || d.tfs.includes(S.tf);
function drawOne(d, ghost) {
  if (!ghost && !visibleNow(d)) return;
  const g = geo(d); if (!g) return;
  const c = d.color || '#2962ff', P = g.raw || g.handles;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, G.PW, ['vline', 'crossl'].includes(d.type) || (EXT[d.type] && EXT[d.type].full) ? G.taTop : G.PH); ctx.clip();
  ctx.strokeStyle = c; ctx.lineWidth = d.width || 1; ctx.setLineDash(DASH[d.dash || 0]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const fillPoly = (pts, col) => { if (!col) return; ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); };
  if (EXT[d.type]) EXT[d.type].draw(d, g, g.raw || P, fillPoly); else switch (d.type) {
    case 'trend': case 'ray': case 'ext': case 'hray': case 'vline': case 'crossl': case 'hline': g.segs.forEach(line); lineText(d, P); break;
    case 'arrow': line(g.segs[0]); arrowHead(...g.segs[0], 8 + (d.width || 1) * 2, c); break;
    case 'info': case 'angle': {
      line(g.segs[0]); const [a, b] = [d.pts[0], d.pts[1]]; const [ax, ay] = [t2x(a.t), p2y(a.p)], [bx, by] = [t2x(b.t), p2y(b.p)];
      if (d.type === 'angle') { const an = Math.atan2(-(by - ay), bx - ax); ctx.setLineDash([]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + 50, ay); ctx.stroke(); ctx.beginPath(); ctx.arc(ax, ay, 30, -an > 0 ? 0 : -an, -an > 0 ? -an : 0, false); ctx.stroke(); box(ax + 36, ay - (an > 0 ? 12 : -12), (an * 180 / Math.PI).toFixed(2) + '°', 'rgba(0,0,0,0)', c, 'left'); }
      else { const dp = b.p - a.p, bars = Math.round(t2l(b.t) - t2l(a.t)); box(bx + 10, by, `${dp >= 0 ? '+' : ''}${fmt(dp)} (${(dp / a.p * 100).toFixed(2)}%)\n${bars} bars, ${fmtDur(b.t - a.t)}\n∠ ${(Math.atan2(-(by - ay), bx - ax) * 180 / Math.PI).toFixed(2)}°`, 'rgba(41,98,255,.9)', '#fff', 'left'); }
      break;
    }
    case 'rect': { const [x, y, w, h] = g.boxes[0]; if (d.fill) { ctx.fillStyle = d.fill; ctx.fillRect(x, y, w, h); } ctx.strokeRect(x, y, w, h); break; }
    case 'circle': { const [x, y, r] = g.circle; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (d.fill) { ctx.fillStyle = d.fill; ctx.fill(); } ctx.stroke(); break; }
    case 'tri3': if (g.polys[0]) fillPoly(g.polys[0], d.fill); g.segs.forEach(line); break;
    case 'channel': { fillPoly(g.polys[0], d.fill); g.segs.forEach(line); ctx.setLineDash([4, 4]); ctx.lineWidth = 1; const [s1, s2] = g.segs; line([(s1[0] + s2[0]) / 2, (s1[1] + s2[1]) / 2, (s1[2] + s2[2]) / 2, (s1[3] + s2[3]) / 2]); break; }
    case 'fib': case 'fibext': {
      const L = [...g.levels].sort((p, q) => p.v - q.v), col = l => d.oneColor || l.c;
      if (d.bgOn !== false) for (let i = 0; i < L.length - 1; i++) { ctx.fillStyle = withAlpha(col(L[i + 1]), d.bgAlpha ?? 0.12); ctx.fillRect(g.x1, Math.min(L[i].y, L[i + 1].y), g.x2 - g.x1, Math.abs(L[i + 1].y - L[i].y)); }
      ctx.setLineDash(DASH[d.dash || 0]);
      const showLv = d.showLevels !== false && d.labels !== false, showPr = d.showPrices !== false && d.labels !== false, H = d.lblH || 'left', V = d.lblV || 'middle';
      for (const l of L) {
        ctx.strokeStyle = col(l); ctx.lineWidth = d.width || 1; line([g.x1, l.y, g.x2, l.y]);
        if (!showLv && !showPr) continue;
        const lv = d.pct ? (l.v * 100).toFixed(1).replace(/\.0$/, '') + '%' : String(l.v), txt = showLv && showPr ? `${lv}(${fmt(l.pr)})` : showLv ? lv : fmt(l.pr);
        ctx.font = font(d.fsize || 12); ctx.fillStyle = col(l); ctx.textBaseline = V === 'top' ? 'bottom' : V === 'bottom' ? 'top' : 'middle';
        const ty = l.y + (V === 'top' ? -2 : V === 'bottom' ? 2 : 0);
        if (H === 'left') { ctx.textAlign = V === 'middle' ? 'right' : 'left'; ctx.fillText(txt, V === 'middle' ? g.x1 - 6 : g.x1 + 4, ty); }
        else if (H === 'right') { ctx.textAlign = V === 'middle' && !d.extR ? 'left' : 'right'; ctx.fillText(txt, V === 'middle' && !d.extR ? g.x2 + 6 : g.x2 - 4, ty); }
        else { ctx.textAlign = 'center'; ctx.fillText(txt, (g.x1 + g.x2) / 2, ty); }
        ctx.textAlign = 'left';
      }
      if (d.trendOn !== false) { ctx.setLineDash(DASH[d.trendDash ?? 1]); ctx.strokeStyle = d.trendColor || d.color || '#787b86'; ctx.lineWidth = d.trendW || 1; g.segs.slice(0, d.type === 'fib' ? 1 : 2).forEach(line); }
      ctx.setLineDash([]); break;
    }
    case 'xabcd': case 'abcd': case 'ew5': case 'ew3': {
      g.polys.forEach(p => fillPoly(p, d.fill)); g.segs.forEach(line);
      const labels = { xabcd: ['X', 'A', 'B', 'C', 'D'], abcd: ['A', 'B', 'C', 'D'], ew5: ['(0)', '(1)', '(2)', '(3)', '(4)', '(5)'], ew3: ['(0)', '(A)', '(B)', '(C)'] }[d.type];
      P.forEach(([x, y], i) => { if (!labels[i]) return; const up = i === 0 ? P[1] && P[1][1] > y : P[i - 1][1] > y; box(x, y + (up ? -16 : 16), labels[i], c, '#fff', 'center'); });
      if (d.type === 'xabcd' || d.type === 'abcd') { // fib ratios like TradingView
        const pr = d.pts.map(p => p.p), r = (i, j, k) => Math.abs((pr[k] - pr[j]) / (pr[j] - pr[i] || 1)).toFixed(3);
        ctx.setLineDash([3, 3]); ctx.lineWidth = 1; const lab = (i, k, txt) => { if (!P[k]) return; line([...P[i], ...P[k]]); box((P[i][0] + P[k][0]) / 2, (P[i][1] + P[k][1]) / 2, txt, 'rgba(19,23,34,.85)', '#d1d4dc', 'center', 'middle', 4, 11); };
        if (d.type === 'xabcd') { lab(0, 2, r(0, 1, 2)); lab(1, 3, r(1, 2, 3)); lab(2, 4, r(2, 3, 4)); } else { lab(0, 2, r(0, 1, 2)); lab(1, 3, r(1, 2, 3)); }
      }
      break;
    }
    case 'long': case 'short': {
      const { x1, x2, ye, yt, ys } = g, xl = Math.min(x1, x2), w = Math.abs(x2 - x1);
      ctx.setLineDash([]); ctx.fillStyle = 'rgba(8,153,129,.2)'; ctx.fillRect(xl, Math.min(ye, yt), w, Math.abs(yt - ye)); ctx.fillStyle = 'rgba(242,54,69,.2)'; ctx.fillRect(xl, Math.min(ye, ys), w, Math.abs(ys - ye));
      ctx.strokeStyle = '#787b86'; ctx.lineWidth = 1; line([xl, ye, xl + w, ye]);
      const e = d.pts[0].p, tp = d.pts[1].p, sl = d.pts[2].p, rr = Math.abs(tp - e) / Math.max(Math.abs(e - sl), 1e-12), pct = v => Math.abs((v - e) / e * 100).toFixed(2), cx = xl + w / 2;
      const dragging = D.drag && D.drag.d === d && D.drag.moved, showMid = (D.sel === d || D.hover === d) && !dragging && !ghost;
      // target above the green box, stop below the red box (outside, so they never sit on the box)
      box(cx, yt + (yt < ye ? -3 : 3), `Target: ${fmt(tp)} (${pct(tp)}%) ${fmt(Math.abs(tp - e))}`, '#089981', '#fff', 'center', yt < ye ? 'bottom' : 'top', 5, 11);
      box(cx, ys + (ys > ye ? 3 : -3), `Stop: ${fmt(sl)} (${pct(sl)}%) ${fmt(Math.abs(e - sl))}`, '#f23645', '#fff', 'center', ys > ye ? 'top' : 'bottom', 5, 11);
      if (showMid) { ctx.font = font(11); const txt = `${d.type === 'long' ? 'Long' : 'Short'} ${fmt(e)} · Risk/Reward ${rr.toFixed(2)}`, tw = ctx.measureText(txt).width + 10, fits = tw < w - 8 && Math.min(Math.abs(yt - ye), Math.abs(ys - ye)) > 10;
        if (fits) box(cx, ye, txt, 'rgba(42,46,57,.92)', '#fff', 'center', 'middle', 5, 11); else box(xl + w + 8, ye, txt, 'rgba(42,46,57,.92)', '#fff', 'left', 'middle', 5, 11); }
      break;
    }
    case 'drange': case 'prange': case 'dprange': {
      const [x, y, w, h] = g.boxes[0], a = d.pts[0], b = d.pts[1], up = d.type === 'drange' ? b.t >= a.t : b.p >= a.p, col = up ? '#2962ff' : '#f23645';
      ctx.fillStyle = withAlpha(col, .18); ctx.fillRect(x, y, w, h); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([]);
      const ax = t2x(a.t), bx = t2x(b.t), ay = p2y(a.p), by = p2y(b.p);
      if (d.type !== 'prange') { line([ax, y, ax, y + h]); line([bx, y, bx, y + h]); const my = d.type === 'drange' ? G.PH / 2 : (ay + by) / 2; line([ax, my, bx, my]); arrowHead(ax, my, bx, my, 8, col); }
      if (d.type !== 'drange') { line([x, ay, x + w, ay]); line([x, by, x + w, by]); const mx = d.type === 'prange' ? G.PW / 2 - 40 : (ax + bx) / 2; line([mx, ay, mx, by]); arrowHead(mx, ay, mx, by, 8, col); }
      const dp = b.p - a.p, bars = Math.round(t2l(b.t) - t2l(a.t)), tick = 1 / 10 ** S.dec;
      const txt = d.type === 'drange' ? `${bars} bars, ${fmtDur(b.t - a.t)}` : d.type === 'prange' ? `${fmt(dp)} (${(dp / a.p * 100).toFixed(2)}%) ${Math.round(dp / tick)}` : `${fmt(dp)} (${(dp / a.p * 100).toFixed(2)}%) ${Math.round(dp / tick)}\n${bars} bars, ${fmtDur(b.t - a.t)}`;
      const lx = d.type === 'prange' ? G.PW / 2 - 40 : (ax + bx) / 2, ly = d.type === 'drange' ? G.PH / 2 + 14 : (up ? Math.min(ay, by) - 6 : Math.max(ay, by) + 6);
      box(lx, ly, txt, col, '#fff', 'center', d.type === 'drange' ? 'top' : up ? 'bottom' : 'top'); break;
    }
    case 'brush': case 'hl': ctx.globalAlpha = d.type === 'hl' ? 0.45 : 1; ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.globalAlpha = 1; break;
    case 'text': case 'emoji': { ctx.font = font(d.size, d.bold, d.italic); ctx.fillStyle = d.color || TH().draw; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; (d.text || 'Text').split('\n').forEach((l, i) => ctx.fillText(l, P[0][0], P[0][1] + i * (d.size + 4))); if (D.sel === d) { ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.strokeStyle = '#2962ff'; ctx.strokeRect(...g.boxes[0]); } break; }
    case 'callout': { const [x, y, w, h] = g.cb; ctx.fillStyle = d.fill || '#2962ff'; ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); ctx.lineTo(x + 8, y + h / 2 - 6); ctx.lineTo(x + 8, y + h / 2 + 6); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill(); ctx.fillStyle = d.color; ctx.textBaseline = 'middle'; calloutLines(d).forEach((l, i) => { ctx.font = font(d.size, d.bold || (i === 0 && !d.showPrice === false), d.italic); ctx.fillText(l, x + 10, y + 7 + (d.size + 5) * i + (d.size + 5) / 2); }); break; }
    case 'plabel': { const [x, y, w, h] = g.cb; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); ctx.lineTo(x + 6, y + h - 2); ctx.lineTo(x + 14, y + h); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill(); ctx.font = font(d.size); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(fmt(d.pts[0].p), x + 8, y + h / 2); break; }
    case 'arrowup': case 'arrowdn': { const [x, y] = P[0], s = d.type === 'arrowup' ? 1 : -1; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 9, y + s * 10); ctx.lineTo(x + 4, y + s * 10); ctx.lineTo(x + 4, y + s * 24); ctx.lineTo(x - 4, y + s * 24); ctx.lineTo(x - 4, y + s * 10); ctx.lineTo(x - 9, y + s * 10); ctx.closePath(); ctx.fill(); if (d.text) { ctx.font = font(d.size); ctx.textAlign = 'center'; ctx.textBaseline = s > 0 ? 'top' : 'bottom'; ctx.fillText(d.text, x, y + s * 28); ctx.textAlign = 'left'; } break; }
    case 'flag': { const [x, y] = P[0]; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.setLineDash([]); line([x, y, x, y - 26]); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + 18, y - 26); ctx.lineTo(x + 13, y - 20.5); ctx.lineTo(x + 18, y - 15); ctx.lineTo(x, y - 15); ctx.closePath(); ctx.fill(); if (d.text) { ctx.font = font(d.size); ctx.textBaseline = 'middle'; ctx.fillText(d.text, x + 22, y - 20); } break; }
  }
  ctx.restore();
  // handles (hollow circles like TradingView)
  if ((isSel(d) || ghost) && !d.locked) for (const [hx, hy] of g.handles) { ctx.beginPath(); ctx.arc(hx, hy, 5, 0, 7); ctx.fillStyle = S.cfg.bg; ctx.fill(); ctx.lineWidth = 1.5; ctx.setLineDash([]); ctx.strokeStyle = '#2962ff'; ctx.stroke(); }
}
// price / time axis highlights for the selected drawing (blue bands + labels)
function axisMarks(d) {
  if (!d || d.hidden || (EXT[d.type] && EXT[d.type].screen)) return;
  const pts = d.pts; if (!pts.length) return; const ys = [], xs = [];
  const priceOnly = ['hline', 'hray', 'plabel', 'prange'].includes(d.type), timeOnly = ['vline', 'drange'].includes(d.type);
  const pList = d.type === 'channel' ? [...pts.slice(0, 2).map(p => p.p), pts[0].p + (d.off || 0), pts[1].p + (d.off || 0)] : pts.map(p => p.p);
  if (!timeOnly) for (const p of pList) { const y = p2y(p); if (y != null) ys.push([y, p]); }
  if (!priceOnly && !['brush', 'hl'].includes(d.type)) for (const p of pts) { const x = t2x(p.t); if (x != null) xs.push([x, p.t]); }
  if (['brush', 'hl'].includes(d.type)) return;
  const taH = G.H - G.taTop;
  if (ys.length) {
    const y1 = Math.min(...ys.map(v => v[0])), y2 = Math.max(...ys.map(v => v[0]));
    const o = G.ptop || 0;
    ctx.fillStyle = 'rgba(41,98,255,.25)'; ctx.fillRect(G.PW, o + Math.max(0, y1), G.W - G.PW, Math.min(G.PH, y2) - Math.max(0, y1));
    for (const [y, p] of ys) if (y >= 0 && y <= G.PH) { ctx.fillStyle = '#2962ff'; ctx.fillRect(G.PW, o + y - 10, G.W - G.PW, 20); ctx.fillStyle = '#fff'; ctx.font = font(12); ctx.textBaseline = 'middle'; ctx.fillText(PS && PS !== main ? (+p).toFixed(2) : fmt(p), G.PW + 6, o + y + .5); }
  }
  if (xs.length) {
    const x1 = Math.min(...xs.map(v => v[0])), x2 = Math.max(...xs.map(v => v[0]));
    ctx.fillStyle = 'rgba(41,98,255,.25)'; ctx.fillRect(Math.max(0, x1), G.taTop, Math.min(G.PW, x2) - Math.max(0, x1), taH);
    for (const [x, t] of xs) { if (x < 0 || x > G.PW) continue; ctx.font = font(12); const s = fmtDate(t), w = ctx.measureText(s).width + 14; const bx = Math.min(Math.max(0, x - w / 2), G.PW - w); ctx.fillStyle = '#2962ff'; ctx.fillRect(bx, G.taTop + 1, w, taH - 2); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(s, bx + 7, G.taTop + taH / 2); }
  }
}
// labels on the price axis for horizontal lines (always visible, like TradingView)
// price labels on the price axis for drawings (always visible): horizontal lines like TradingView, and the
// anchor prices of trend lines, rays, channels, rectangles, fibs, patterns… in the drawing's own colour
const NO_AXIS = new Set(['brush', 'hl', 'text', 'emoji', 'atext', 'anote', 'note', 'comment', 'pin', 'signpost', 'callout', 'table', 'image', 'post', 'idea', 'vline', 'drange', 'fibtime', 'cyclic', 'timecyc', 'avwap', 'frvp', 'avp', 'barspat', 'ghost', 'airange', 'long', 'short']);
function axisLabels() {
  if (D.hide || S.cfg.axisLabels === false) return;
  const used = [];
  const label = (y, p, col, o) => {
    if (y == null || y < 0 || y > G.PH) return; const yy = o + y;
    if (used.some(u => Math.abs(u - yy) < 18)) return; used.push(yy);
    ctx.fillStyle = col; ctx.fillRect(G.PW, yy - 10, G.W - G.PW, 20); ctx.fillStyle = '#fff'; ctx.font = font(12); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(PS && PS !== main ? (+p).toFixed(2) : fmt(p), G.PW + 6, yy + .5);
  };
  for (const d of D.list) {
    if (d.hidden || isSel(d) || !visibleNow(d) || NO_AXIS.has(d.type) || (EXT[d.type] && EXT[d.type].screen)) continue;
    const k = dPane(d); if (k < 0) continue;
    withPane(k, () => {
      const o = k ? G.P[k].top : 0, col = toHex(d.color || '#2962ff');
      const prices = d.type === 'channel' ? [d.pts[0].p, d.pts[1] && d.pts[1].p, d.pts[0].p + (d.off || 0), d.pts[1] && d.pts[1].p + (d.off || 0)] : d.pts.map(q => q.p);
      for (const p of prices) if (p != null && isFinite(p)) label(p2y(p), p, col, o);
    });
  }
}
// countdown to bar close under the last-price label
function countdown() {
  if (!S.cfg.countdown || !S.bars.length || !main) return;
  const b = S.bars[S.bars.length - 1], y = p2y(b.close); if (y == null || y < 0 || y > G.PH) return;
  const left = b.time + TF[S.tf] - Date.now() / 1000; if (left < 0 || left > TF[S.tf]) return;
  const h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60), s = Math.floor(left % 60), p = n => String(n).padStart(2, '0');
  const txt = (h ? p(h) + ':' : '') + p(m) + ':' + p(s); const up = b.close >= b.open;
  ctx.fillStyle = up ? S.cfg.up : S.cfg.dn; ctx.fillRect(G.PW, y + 10, G.W - G.PW, 18); ctx.fillStyle = '#fff'; ctx.font = font(12); ctx.textBaseline = 'middle'; ctx.fillText(txt, G.PW + 6, y + 19.5);
}
let drawExtra = () => {};
// Demonstration / Magic cursors
function drawPointer() {
  if (D.lt) valuesTip(...D.lt);
  if (!D.mouse || paneAt(...D.mouse) < 0) return;
  const [x, y] = D.mouse;
  if (D.tool === 'demo') { ctx.setLineDash([]); ctx.fillStyle = D.mdown ? 'rgba(242,54,69,.35)' : 'rgba(242,54,69,.22)'; ctx.beginPath(); ctx.arc(x, y, D.mdown ? 22 : 18, 0, 7); ctx.fill(); ctx.fillStyle = '#f23645'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
  if (D.tool === 'magic' && D.trail.length > 1) {
    const now = performance.now(); ctx.setLineDash([]); ctx.lineCap = 'round';
    for (let i = 1; i < D.trail.length; i++) { const [x1, y1] = D.trail[i - 1], [x2, y2, t] = D.trail[i], a = Math.max(0, 1 - (now - t) / 700); ctx.strokeStyle = `rgba(242,54,69,${a})`; ctx.lineWidth = 2 + 4 * a; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.lineCap = 'butt';
  }
}
// "Values tooltip on long press": hold the mouse on the chart to see the bar's values
function valuesTip(x, y) {
  const i = Math.round(ts.coordinateToLogical(x)), b = S.bars[Math.max(0, Math.min(S.bars.length - 1, i))]; if (!b) return;
  const pv = S.bars[S.bars.indexOf(b) - 1], ch = pv ? b.close - pv.close : b.close - b.open, chp = ch / (pv ? pv.close : b.open) * 100;
  const rows = [['Date', fmtDate(b.time)], ['Open', fmt(b.open)], ['High', fmt(b.high)], ['Low', fmt(b.low)], ['Close', fmt(b.close)], ['Change', `${ch >= 0 ? '+' : ''}${fmt(ch)} (${chp >= 0 ? '+' : ''}${chp.toFixed(2)}%)`]];
  if (b.volume) rows.push(['Vol', fmtN(b.volume)]);
  ctx.font = font(12); const lw = Math.max(...rows.map(r => ctx.measureText(r[0]).width)), vw = Math.max(...rows.map(r => ctx.measureText(r[1]).width)), w = lw + vw + 30, h = rows.length * 19 + 14;
  let bx = x + 16, by = y + 16; if (bx + w > G.PW) bx = x - w - 16; if (by + h > G.PH) by = Math.max(4, y - h - 16);
  ctx.fillStyle = 'rgba(255,255,255,.98)'; ctx.strokeStyle = '#d1d4dc'; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.beginPath(); ctx.roundRect(Math.round(bx) + .5, Math.round(by) + .5, w, h, 6); ctx.fill(); ctx.stroke();
  ctx.textBaseline = 'middle'; rows.forEach((r, k) => { const yy = Math.round(by + 16 + k * 19); ctx.textAlign = 'left'; ctx.fillStyle = '#787b86'; ctx.font = font(12); ctx.fillText(r[0], Math.round(bx + 10), yy); ctx.textAlign = 'right'; ctx.fillStyle = k === 5 ? (ch >= 0 ? S.cfg.up : S.cfg.dn) : '#131722'; ctx.fillText(r[1], Math.round(bx + w - 10), yy); }); ctx.textAlign = 'left';
}
let trailRAF = 0;
function kickTrail() { if (trailRAF) return; const step = () => { const now = performance.now(); D.trail = D.trail.filter(p => now - p[2] < 700); draw(); trailRAF = D.trail.length ? requestAnimationFrame(step) : 0; }; trailRAF = requestAnimationFrame(step); }
const isSel = d => d === D.sel || (!!D.sel && D.multi.includes(d));
function draw() {
  sizeOverlay(); ctx.clearRect(0, 0, G.W, G.H);
  if (!main || !S.bars.length) return;
  const keepPS = PS; PS = null;
  const paint = (d, ghost) => { const k = dPane(d); if (k >= 0) withPane(k, () => drawOne(d, ghost), true); };
  if (!D.hide) { const L = [...D.list].sort((a, b) => (a.z || 0) - (b.z || 0)); for (const d of L) if (!d.hidden) paint(d); }
  if (D.measure) paint(D.measure, true);
  if (D.creating) paint(D.creating.d, true);
  if (D.zoomBox) { const z = D.zoomBox; ctx.fillStyle = 'rgba(41,98,255,.15)'; ctx.fillRect(Math.min(z.x1, z.x2), 0, Math.abs(z.x2 - z.x1), G.PH); }
  drawExtra(); axisLabels(); countdown(); drawPointer();
  { const am = D.creating ? D.creating.d : D.measure || (D.sel && !D.hide ? D.sel : null); if (am && dPane(am) >= 0) withPane(dPane(am), () => axisMarks(am)); }
  PS = keepPS;
  positionDtb();
}
let lastSig = '';
(function loop() {
  if (main && S.bars.length) {
    const r = ts.getVisibleLogicalRange(); const sig = [r && r.from, r && r.to, p2y(S.bars[S.bars.length - 1].close), p2y(S.bars[0].close), chartEl.clientWidth, chartEl.clientHeight, chart.panes().length, (() => { try { return chart.panes().map((p, i) => chart.paneSize(i).height).join(','); } catch (e) { return 'x'; } })()].join('|');
    if (sig !== lastSig) { lastSig = sig; draw(); if (typeof renderLegends === 'function') placeLegends(); placeFavBar(); }
  }
  requestAnimationFrame(loop);
})();
setInterval(() => draw(), 1000);

// ---------------------------------------------------------------- persistence & undo
const drKey = () => 'dr2_' + S.symbol;
const saveDrawings = () => { store.set(drKey(), D.list); if (typeof renderTree === 'function') renderTree(); };
function loadDrawings() { D.list = store.get(drKey(), []); D.sel = null; D.undo = []; D.redo = []; D.measure = null; showDtb(); if (typeof renderTree === 'function') renderTree(); }
function pushUndo() { D.undo.push(JSON.stringify(D.list)); if (D.undo.length > 150) D.undo.shift(); D.redo = []; }
function undo() { if (!D.undo.length) return; D.redo.push(JSON.stringify(D.list)); D.list = JSON.parse(D.undo.pop()); D.sel = null; saveDrawings(); showDtb(); draw(); }
function redo() { if (!D.redo.length) return; D.undo.push(JSON.stringify(D.list)); D.list = JSON.parse(D.redo.pop()); D.sel = null; saveDrawings(); showDtb(); draw(); }
function select(d, add) { if (add && D.sel && d !== D.sel) { if (D.multi.includes(d)) D.multi = D.multi.filter(x => x !== d); else D.multi.push(d); draw(); return; } D.sel = d; D.multi = []; showDtb(); draw(); if (typeof renderTree === 'function') renderTree(); }
function removeDrawing(d) { if (!d) return; pushUndo(); D.list = D.list.filter(x => x !== d); if (D.sel === d) D.sel = null; D.multi = D.multi.filter(x => x !== d); saveDrawings(); showDtb(); draw(); if (typeof renderTree === 'function') renderTree(); }
// every selected drawing (Ctrl+A / Ctrl+click select several, like TradingView)
const selected = () => D.sel ? [D.sel, ...D.multi.filter(x => x !== D.sel && D.list.includes(x))] : [];
function removeSelected() { const sel = selected(); if (!sel.length) return; if (D.lockAll) { toast('Drawings are locked', 'e'); return; } pushUndo(); D.list = D.list.filter(x => !sel.includes(x)); D.sel = null; D.multi = []; saveDrawings(); showDtb(); draw(); if (typeof renderTree === 'function') renderTree(); }
function selectAll() { const vis = D.list.filter(d => !d.hidden); if (!vis.length || D.hide) return; D.sel = vis[vis.length - 1]; D.multi = vis.slice(0, -1); showDtb(); draw(); if (typeof renderTree === 'function') renderTree(); toast(vis.length + ' drawing' + (vis.length === 1 ? '' : 's') + ' selected'); }
function cloneDrawing(d, shiftBars = 4) { pushUndo(); const c = JSON.parse(JSON.stringify(d)); c.id = uid(); c.z = Date.now(); c.locked = false; c.pts.forEach(p => p.t = l2t(Math.round(t2l(p.t)) + shiftBars)); D.list.push(c); saveDrawings(); select(c); return c; }
const drawingName = d => (TOOL[d.type] ? TOOL[d.type].name : d.type) + (d.text && TEXT_TYPES.includes(d.type) ? ': ' + d.text.split('\n')[0].slice(0, 20) : '');

// ---------------------------------------------------------------- left toolbar with flyouts
function setTool(id) {
  if (id !== D.cursor && typeof window.inkPassThrough === 'function') window.inkPassThrough();
  D.tool = id; D.creating = null; D.zoomBox = null;
  if (CURSORS.includes(id)) { D.cursor = id; store.set('cursor', id); }
  const tg = TOOL[id] && TOOL[id].g; if (tg) { D.last[tg] = id; store.set('lastTool', D.last); }
  const cur = isDrawTool(id) || id === 'measure' || id === 'zoom' || id === 'eraser' ? id : D.cursor;
  const hideLines = ['arrowc', 'dot', 'demo', 'magic'].includes(cur);
  chart.applyOptions({ crosshair: { vertLine: { visible: !hideLines, labelVisible: true }, horzLine: { visible: !hideLines, labelVisible: true } } });
  area.style.cursor = cursorCss(cur);
  chart.applyOptions({ handleScroll: true, handleScale: true });
  renderTools(); renderFavBar();
}
const CURSORS = ['cross', 'dot', 'arrowc', 'demo', 'magic'];
const isCursorTool = () => CURSORS.includes(D.tool);
const cursorCss = c => c === 'arrowc' || c === 'magic' ? 'default' : c === 'eraser' ? 'cell' : c === 'demo' ? 'none' : 'crosshair';
function renderTools() {
  const btn = (id, icon, title, on, arr, arrTip) => `<div class="tw"><button data-t="${id}" title="${esc(title)}" class="${on ? 'on' : ''}">${icon}</button>${arr ? `<button class="arr" data-fly="${arr}" title="${esc(arrTip || 'More tools')}"></button>` : ''}</div>`;
  let h = '';
  TOOL_GROUPS.forEach(g => {
    if (g.hidden) return;
    const cur = g.id === 'g_cursor' ? D.cursor : (D.last[g.id] && TOOL[D.last[g.id]] && TOOL[D.last[g.id]].g === g.id ? D.last[g.id] : g.id === 'g_shape' ? 'rect' : g.tools[0][0]);   // shapes show Rectangle until another shape is used
    const active = g.tools.some(t => t[0] === D.tool) ? D.tool : cur;
    h += btn(active, ICON[active], TOOL[active].name + (TOOL[active].key ? ` (${TOOL[active].key.replace(/ /g, '')})` : ''), g.tools.some(t => t[0] === D.tool), g.id, g.tip || (g.id === 'g_cursor' ? 'Cursors' : ''));
    if (g.id === 'g_emoji') h += '<hr>';
  });
  h += btn('airange', ICON.airange, 'AI range — select a range of bars to get an automatic summary of it', D.tool === 'airange') + btn('measure', ICON.measure, 'Measure', D.tool === 'measure') + btn('zoom', ICON.zoom, 'Zoom in', D.tool === 'zoom') + '<hr>';
  h += btn('magnet', D.magnet === 2 ? ICON.magnet2 : ICON.magnet, 'Magnet mode snaps drawings placed near price bars to the closest OHLC value', !!D.magnet, 'g_magnet', 'Magnets');
  h += btn('stay', ICON.stay, 'Keep drawing', D.stay);
  h += btn('lockall', D.lockAll ? ICON.lockall : ICON.unlock, 'Lock drawings and indicators', D.lockAll, 'g_lock', 'Lock options');
  h += btn('hide', D.hide ? ICON.eyeoff : ICON.eye, D.hide ? 'Show all drawings' : 'Hide all drawings', D.hide, 'g_hide', 'Hide options') + '<hr>';
  h += btn('remove', ICON.trash, 'Remove objects', false, 'g_remove', 'Remove options');
  h += '<div class="tsp"></div>' + btn('favtb', ICON.favtb, (store.get('favBar', true) ? 'Hide' : 'Show') + ' Favorite Drawing Tools Toolbar', store.get('favBar', true));
  $('#tools').innerHTML = h;
}
$('#tools').addEventListener('click', e => {
  const fly = e.target.closest('[data-fly]');
  if (fly) { const open = !$('#menu').classList.contains('hidden') && D.flyOpen === fly.dataset.fly; if (open) { closeMenu(); D.flyOpen = ''; return; } openFly(fly.dataset.fly, fly.closest('.tw')); D.flyOpen = fly.dataset.fly; return; }   // arrow opens / closes
  const b = e.target.closest('[data-t]'); if (!b) return; const id = b.dataset.t;
  if (id === 'magnet') { D.magnet = D.magnet ? 0 : 1; store.set('magnet', D.magnet); renderTools(); return; }
  if (id === 'stay') { D.stay = !D.stay; renderTools(); return; }
  if (id === 'lockall') { D.lockAll = !D.lockAll; D.lockInd = D.lockAll; toast(D.lockAll ? 'Drawings and indicators locked' : 'Drawings and indicators unlocked'); renderTools(); return; }
  if (id === 'favtb') { store.set('favBar', !store.get('favBar', true)); if (!D.favs.length && store.get('favBar', true)) toast('Star ☆ a tool in any tool menu to add it to the favorites toolbar'); renderFavBar(); renderTools(); return; }
  if (id === 'hide') { D.hide = !D.hide; if (D.hide) D.sel = null; showDtb(); renderTools(); draw(); return; }
  if (id === 'remove') { removeAll('all'); return; }
  if (id === 'emoji') { openFly('g_emoji', b.closest('.tw')); return; }
  setTool(D.tool === id && isDrawTool(id) ? D.cursor : id);
});
function removeAll(what) {
  const keep = D.rmLocked ? [] : D.list.filter(d => d.locked);
  if ((what === 'drawings' || what === 'all') && D.list.length > keep.length) { pushUndo(); D.list = keep; D.sel = null; D.multi = []; saveDrawings(); showDtb(); toast('Drawings removed — Ctrl+Z to undo'); }
  if ((what === 'indicators' || what === 'all') && S.inds.length) { if (D.lockInd) toast('Indicators are locked', 'e'); else { S.inds = []; buildIndicators(); } }
  if (typeof renderTree === 'function') renderTree();
  draw();
}
// popup menu helper
function openMenu(html, x, y, onClick, cls = '') {
  const m = $('#menu'); m.className = 'menu ' + cls; m.innerHTML = html; m.style.left = '0px'; m.style.top = '0px';
  const r = m.getBoundingClientRect(); m.style.left = Math.min(x, innerWidth - r.width - 6) + 'px'; m.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 6)) + 'px';
  m.onclick = e => onClick(e, m); m.oninput = e => onClick(e, m, true);
}
function closeMenu() { $('#menu').classList.add('hidden'); D.flyOpen = ''; }
document.addEventListener('mousedown', e => { if (!e.target.closest('#menu') && !e.target.closest('[data-fly]') && !e.target.closest('#dtb')) closeMenu(); }, true);
const chkMi = (v, label, on, icon) => `<div class="mi" data-v="${v}">${icon || ''}<span>${label}</span><span class="ck">${on ? '✓' : ''}</span></div>`;
function openFly(gid, anchor) {
  const r = anchor.getBoundingClientRect(), x = r.right + 4, y = r.top;
  if (gid === 'g_magnet') return openMenu(chkMi('1', 'Weak magnet', D.magnet === 1, ICON.magnet) + chkMi('2', 'Strong magnet', D.magnet === 2, ICON.magnet2) + '<div class="msep"></div>' + chkMi('ind', 'Snap to indicators', D.snapInd, ICON.snapind), x, y, e => {
    const it = e.target.closest('[data-v]'); if (!it) return; const v = it.dataset.v;
    if (v === 'ind') { D.snapInd = !D.snapInd; store.set('snapInd', D.snapInd); if (D.snapInd && !D.magnet) D.magnet = 1; }
    else D.magnet = D.magnet === +v ? 0 : +v;
    store.set('magnet', D.magnet); renderTools(); closeMenu(); });
  if (gid === 'g_lock') return openMenu(chkMi('d', 'Lock drawings', D.lockAll, ICON.lockall) + chkMi('i', 'Lock indicators', D.lockInd, ICON.lockall) + chkMi('a', 'Lock all', D.lockAll && D.lockInd, ICON.lockall), x, y, e => {
    const it = e.target.closest('[data-v]'); if (!it) return; const v = it.dataset.v, all = D.lockAll && D.lockInd;
    if (v === 'd') D.lockAll = !D.lockAll; if (v === 'i') D.lockInd = !D.lockInd; if (v === 'a') D.lockAll = D.lockInd = !all;
    renderTools(); closeMenu(); });
  if (gid === 'g_hide') return openMenu(chkMi('d', 'Hide drawings', D.hide, ICON.eyeoff) + chkMi('i', 'Hide indicators', D.hideInd, ICON.eyeoff) + chkMi('p', 'Hide positions and orders', D.hidePos, ICON.eyeoff) + chkMi('a', 'Hide all', D.hide && D.hideInd && D.hidePos, ICON.eyeoff), x, y, e => {
    const it = e.target.closest('[data-v]'); if (!it) return; const v = it.dataset.v, all = D.hide && D.hideInd && D.hidePos;
    if (v === 'd') D.hide = !D.hide; if (v === 'p') D.hidePos = !D.hidePos;
    if (v === 'a') { D.hide = D.hideInd = D.hidePos = !all; S.inds.forEach(i => i.hidden = D.hideInd); buildIndicators(); }
    if (v === 'i') { D.hideInd = !D.hideInd; S.inds.forEach(i => i.hidden = D.hideInd); buildIndicators(); }
    D.sel = null; D.multi = []; showDtb(); renderTools(); draw(); closeMenu(); });
  if (gid === 'g_remove') { const nd = D.rmLocked ? D.list.length : D.list.filter(d => !d.locked).length, ni = S.inds.length;
    return openMenu(`<div class="mi" data-v="drawings">${ICON.trash}<span>Remove ${nd} drawing${nd === 1 ? '' : 's'}</span></div><div class="mi" data-v="indicators">${ICON.trash}<span>Remove ${ni} indicator${ni === 1 ? '' : 's'}</span></div><div class="mi" data-v="all">${ICON.trash}<span>Remove ${nd} drawing${nd === 1 ? '' : 's'} & ${ni} indicator${ni === 1 ? '' : 's'}</span></div><div class="msep"></div>${chkMi('locked', 'Always remove locked drawings', D.rmLocked)}`, x, y, e => {
      const it = e.target.closest('[data-v]'); if (!it) return; if (it.dataset.v === 'locked') { D.rmLocked = !D.rmLocked; store.set('rmLocked', D.rmLocked); closeMenu(); return; } removeAll(it.dataset.v); closeMenu(); }); }
  if (gid === 'g_emoji') return iconPicker(x, y);
  const g = TOOL_GROUPS.find(g => g.id === gid);
  const STAR = '<svg viewBox="0 0 18 18" class="st"><path d="M9 2l2.1 4.5 4.9.6-3.6 3.4.9 4.9L9 13l-4.3 2.4.9-4.9L2 7.1l4.9-.6z"/></svg>';
  let html = g.tools.map(([id, name, n, key]) => (g.secs && g.secs[id] ? `<div class="mh">${g.secs[id]}</div>` : '') + (gid === 'g_cursor' && id === 'eraser' ? '<div class="msep"></div>' : '') + `<div class="mi ${D.tool === id ? 'act' : ''}" data-id="${id}">${ICON[id]}<span>${name}</span>${key ? `<span class="k">${key}</span>` : ''}${n !== undefined ? `<span class="star ${D.favs.includes(id) ? 'f' : ''}" data-fav="${id}" title="${D.favs.includes(id) ? 'Remove from favorites' : 'Add to favorites'}">${STAR}</span>` : ''}</div>`).join('');
  if (gid === 'g_cursor') html += `<div class="msep"></div><div class="mi tgl" data-v="longtip"><span>Values tooltip on long press</span><span class="sw ${D.longTip ? 'on' : ''}"><i></i></span></div>`;
  openMenu(html, x, y, e => {
    const lt = e.target.closest('[data-v=longtip]'); if (lt) { D.longTip = !D.longTip; store.set('longTip', D.longTip); lt.querySelector('.sw').classList.toggle('on', D.longTip); return; }
    const f = e.target.closest('[data-fav]'); if (f) { const id = f.dataset.fav; D.favs = D.favs.includes(id) ? D.favs.filter(x => x !== id) : [...D.favs, id]; store.set('favs', D.favs); f.classList.toggle('f', D.favs.includes(id)); renderFavBar(); return; }
    const it = e.target.closest('[data-id]'); if (!it) return; setTool(it.dataset.id); closeMenu();
  }, 'fly');
}
// Icons flyout: Emojis / Stickers / Icons tabs like TradingView
const ICON_SETS = {
  Emojis: ['😀', '😂', '😉', '😍', '😎', '🤔', '😱', '😡', '😭', '🥳', '🤑', '😴', '👍', '👎', '👌', '👏', '🙏', '💪', '👀', '🤝', '✌️', '☝️', '👇', '👉', '🔥', '🚀', '💰', '💎', '🎯', '⭐', '⚡', '💥', '❤️', '💔', '✅', '❌', '⚠️', '⛔', '⏰', '📌', '📈', '📉', '🐂', '🐻', '🌙', '☀️', '🏁', '🎉'],
  Stickers: ['🚀', '🌕', '🐳', '🦈', '🐂', '🐻', '🦄', '🤖', '👑', '💸', '🏦', '🧨', '🛑', '🎰', '🧠', '🍀', '🪙', '📊'],
  Icons: ['▲', '▼', '◀', '▶', '●', '■', '◆', '★', '✚', '✖', '✔', '⬆', '⬇', '⬅', '➡', '↗', '↘', '⚑', '☂', '☯', '♠', '♣', '♥', '♦', '⌛', '⚙', '⚓', '✈', '☎', '✉', '✎', '⚐'],
};
function iconPicker(x, y, tab = store.get('iconTab', 'Emojis')) {
  const big = tab === 'Stickers';
  openMenu(`<div class="itabs">${Object.keys(ICON_SETS).map(k => `<span data-tab="${k}" class="${k === tab ? 'on' : ''}">${k}</span>`).join('')}</div><div class="pal" style="grid-template-columns:repeat(${big ? 6 : 8},${big ? 44 : 34}px);gap:4px;padding:8px 10px">${ICON_SETS[tab].map(e => `<span data-e="${e}" style="font-size:${big ? 32 : 22}px;width:${big ? 44 : 34}px;height:${big ? 44 : 34}px;display:grid;place-items:center;border:0;color:#131722">${e}</span>`).join('')}</div>`, x, y, e => {
    const t = e.target.closest('[data-tab]'); if (t) { store.set('iconTab', t.dataset.tab); iconPicker(x, y, t.dataset.tab); return; }
    const it = e.target.closest('[data-e]'); if (!it) return; D.emoji = it.dataset.e; D.emojiSize = big ? 48 : 28; setTool('emoji'); closeMenu(); });
}
// favorites floating toolbar — same tools TradingView shows by default; star/unstar in any tool menu,
// drag a button to reorder, right-click a button to remove it, drag the grip to move the bar
const FAV_DEFAULT = ['trend', 'angle', 'regr', 'forecast', 'rect', 'brush', 'prange', 'barspat', 'text', 'info', 'long', 'short', 'arc', 'curve', 'path', 'ellipse'];
if (!store.get('shapeRect178', false)) { if (D.last.g_shape === 'brush') { delete D.last.g_shape; store.set('lastTool', D.last); } store.set('shapeRect178', true); }   // Rectangle shown on the sidebar
if (!store.get('favs150', false)) { const old = store.get('favs', null); if (!old || old.join() === 'trend,hline,fib,rect,long,text') { D.favs = FAV_DEFAULT.slice(); store.set('favs', D.favs); } store.set('favs150', true); }
let favDragId = null;
function renderFavBar() {
  const fb = $('#favBar'); const show = store.get('favBar', true) && D.favs.length;
  fb.classList.toggle('hidden', !show); if (!show) return;
  fb.innerHTML = `<span class="grip" title="Move">${ICON.grip}</span>` + D.favs.filter(id => TOOL[id]).map(id => `<button data-t="${id}" draggable="true" class="${D.tool === id ? 'on' : ''}" title="${esc(TOOL[id].name)}">${ICON[id]}</button>`).join('');
  placeFavBar();
}
function placeFavBar() {
  const fb = $('#favBar'); if (fb.classList.contains('hidden')) return;
  const W = area.clientWidth, H = area.clientHeight, w = fb.offsetWidth, h = fb.offsetHeight, pos = store.get('favPos', null);
  let x = pos ? pos[0] : (G.PW || W) / 2 - w / 2, y = pos ? pos[1] : (G.PH || H) - h - 12;
  x = Math.max(0, Math.min(x, W - w)); y = Math.max(0, Math.min(y, H - h));
  fb.style.left = Math.round(x) + 'px'; fb.style.top = Math.round(y) + 'px'; fb.style.bottom = 'auto'; fb.style.transform = 'none';
}
window.addEventListener('resize', () => placeFavBar());
$('#favBar').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTool(D.tool === b.dataset.t ? D.cursor : b.dataset.t); });
$('#favBar').addEventListener('contextmenu', e => {
  const b = e.target.closest('[data-t]'); e.preventDefault(); e.stopPropagation(); const id = b && b.dataset.t;
  openMenu((id ? `<div class="mi" data-v="rm">${ICON.trash}<span>Remove ${esc(TOOL[id].name)} from favorites</span></div><div class="msep"></div>` : '') + `<div class="mi" data-v="reset">${ICON.favtb}<span>Reset favorite tools</span></div><div class="mi" data-v="pos">${ICON.grip}<span>Reset toolbar position</span></div><div class="mi" data-v="hide">${ICON.eyeoff}<span>Hide favorites toolbar</span></div>`, e.clientX, e.clientY, ev => {
    const it = ev.target.closest('[data-v]'); if (!it) return; const v = it.dataset.v;
    if (v === 'rm') D.favs = D.favs.filter(x => x !== id); if (v === 'reset') D.favs = FAV_DEFAULT.slice(); if (v === 'pos') store.set('favPos', null); if (v === 'hide') store.set('favBar', false);
    store.set('favs', D.favs); renderFavBar(); renderTools(); closeMenu(); });
});
$('#favBar').addEventListener('dragstart', e => { const b = e.target.closest('[data-t]'); if (!b) return; favDragId = b.dataset.t; e.dataTransfer.effectAllowed = 'move'; b.classList.add('drag'); });
$('#favBar').addEventListener('dragover', e => { if (!favDragId) return; e.preventDefault(); const b = e.target.closest('[data-t]'); $$('#favBar button').forEach(x => x.classList.toggle('dropl', x === b && b.dataset.t !== favDragId)); });
$('#favBar').addEventListener('drop', e => {
  e.preventDefault(); const b = e.target.closest('[data-t]'); if (!favDragId || !b || b.dataset.t === favDragId) return;
  const r = b.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2, list = D.favs.filter(x => x !== favDragId);
  list.splice(list.indexOf(b.dataset.t) + (after ? 1 : 0), 0, favDragId); D.favs = list; store.set('favs', D.favs);
});
$('#favBar').addEventListener('dragend', () => { favDragId = null; renderFavBar(); });
function dragEl(el, gripSel, key) {
  el.addEventListener('mousedown', e => {
    if (!e.target.closest(gripSel)) return; e.preventDefault(); e.stopPropagation();
    const r = el.getBoundingClientRect(), pr = area.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = ev => { const x = Math.round(Math.max(0, Math.min(ev.clientX - pr.left - dx, pr.width - r.width))), y = Math.round(Math.max(0, Math.min(ev.clientY - pr.top - dy, pr.height - r.height))); el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.bottom = 'auto'; el.style.transform = 'none'; store.set(key, [x, y]); };
    const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); };
    addEventListener('mousemove', mv); addEventListener('mouseup', up);
  });
}
dragEl($('#favBar'), '.grip', 'favPos');

// ---------------------------------------------------------------- floating toolbar for the selected drawing
const PAL_BASE = ['#f23645', '#ff9800', '#ffeb3b', '#4caf50', '#089981', '#00bcd4', '#2962ff', '#673ab7', '#9c27b0', '#e91e63'];
const mix = (hex, t) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, f = v => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)); return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join(''); };
const PALETTE = [['#ffffff', '#d1d4dc', '#b2b5be', '#9598a1', '#787b86', '#5d606b', '#434651', '#2a2e39', '#131722', '#000000'], ...[.8, .6, .4, .2, 0, -.25, -.5].map(t => PAL_BASE.map(c => t ? mix(c, t) : c))].flat();
const toHex = c => { if (!c) return '#2962ff'; if (c.startsWith('#')) return c.slice(0, 7); const m = c.match(/[\d.]+/g); return '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join(''); };
const alphaOf = c => { if (!c || c.startsWith('#')) return 1; const m = c.match(/[\d.]+/g); return m[3] != null ? +m[3] : 1; };
function colorMenu(x, y, cur, onPick, withAlpha = true) {
  const a = alphaOf(cur);
  openMenu(`<div class="pal">${PALETTE.map(c => `<span data-c="${c}" style="background:${c}" class="${toHex(cur) === c ? 'on' : ''}"></span>`).join('')}</div>` +
    (withAlpha ? `<div class="opac">Opacity <input type="range" min="0" max="100" value="${Math.round(a * 100)}" data-a><span>${Math.round(a * 100)}%</span></div>` : ''), x, y, (e, m, isInput) => {
    const al = m.querySelector('[data-a]'); const alpha = al ? +al.value / 100 : 1;
    if (isInput && e.target.dataset.a !== undefined) { e.target.nextElementSibling.textContent = e.target.value + '%'; onPick(alpha === 1 ? toHex(cur) : rgbaA(toHex(cur), alpha), true); cur = alpha === 1 ? toHex(cur) : rgbaA(toHex(cur), alpha); return; }
    const s = e.target.closest('[data-c]'); if (!s) return; cur = alpha === 1 ? s.dataset.c : rgbaA(s.dataset.c, alpha); m.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === s)); onPick(cur);
  });
}
if (!ICON.textc) ICON.textc = I('<path d="M7 7h14M14 7v15M10 22h8"/>');
const DTB_IC = {
  tpl: I('<rect x="5" y="5" width="7" height="7" rx="1"/><rect x="16" y="5" width="7" height="7" rx="1"/><rect x="5" y="16" width="7" height="7" rx="1"/><path d="M19.5 16v7M16 19.5h7"/>'),
  alert: I('<circle cx="13" cy="15" r="7.5"/><path d="M13 11v4l2.5 1.5M5 6l3-2.5M21 6l-3-2.5M22 19v6M19 22h6"/>'),
};
const LINE_TEXT = ['trend', 'ray', 'ext', 'info', 'angle'];
function showDtb() {
  const t = $('#dtb'), d = D.sel;
  if (!d || D.hide) { t.classList.add('hidden'); return; }
  const lineCol = !TEXT_TYPES.includes(d.type) || ['plabel', 'arrowup', 'arrowdn', 'flag', 'signpost', 'pnote'].includes(d.type);
  const hasW = !['text', 'emoji', 'callout', 'plabel', 'arrowup', 'arrowdn', 'flag', 'long', 'short', 'atext', 'note', 'anote', 'comment', 'pin', 'signpost', 'barspat', 'frvp', 'avp', 'table', 'image', 'post', 'idea'].includes(d.type);
  const hasText = TEXT_EDIT.has(d.type), lineText = LINE_TEXT.includes(d.type);
  const dashSvg = ['none', '5 3', '1.5 3'][d.dash || 0];
  t.innerHTML = `<button class="grip" title="Drag">${ICON.grip}</button>` +
    `<button data-a="tpl" title="Templates">${DTB_IC.tpl}</button>` +
    (lineCol ? `<button data-a="color" title="Line tool colors"><span class="clr">${ICON.pencil}<i style="background:${d.color}"></i></span></button>` : '') +
    (d.fill && !['long', 'short'].includes(d.type) ? `<button data-a="fill" title="Background color"><span class="clr">${ICON.bucket}<i style="background:${d.fill}"></i></span></button>` : '') +
    (hasText || lineText ? `<button data-a="${lineText ? 'ltext' : 'tcolor'}" title="${lineText ? 'Text' : 'Text color'}"><span class="clr">${ICON.textc}<i style="background:${lineText ? (d.tcolor || '#2962ff') : d.color}"></i></span></button>` : '') +
    (hasText ? `<button data-a="size" title="Font size">${d.size}</button>` : '') +
    (hasW ? `<button data-a="width" title="Line width"><svg viewBox="0 0 28 28" style="width:22px"><path d="M4 14h20" stroke-width="${Math.min(d.width || 1, 4)}"/></svg>${d.width || 1}px</button><button data-a="dash" title="Line style"><svg viewBox="0 0 28 28"><path d="M3 14h22" stroke-width="2" stroke-dasharray="${dashSvg}"/></svg></button>` : '') +
    `<span class="sep"></span><button data-a="settings" title="Settings">${ICON.gear}</button>` +
    `<button data-a="alert" title="Add alert">${DTB_IC.alert}</button>` +
    `<button data-a="lock" title="${d.locked ? 'Unlock' : 'Lock'}" class="${d.locked ? 'on' : ''}">${d.locked ? ICON.lockall : ICON.unlock}</button><button data-a="del" title="Remove (Del)">${ICON.trash}</button><button data-a="more" title="More">${ICON.more}</button>`;
  t.classList.remove('hidden'); positionDtb(true);
}
// remember the style the user gives a tool, so the next drawing of that tool looks the same (TradingView does this)
function rememberStyle(d) { const o = {}; for (const k of STYLE_KEYS) if (d[k] !== undefined) o[k] = JSON.parse(JSON.stringify(d[k])); D.defs[d.type] = o; store.set('toolDefs', D.defs); }
function positionDtb(force) {
  const t = $('#dtb'); if (t.classList.contains('hidden')) return;
  const pos = store.get('dtbPos', null), W = area.clientWidth;
  if (pos) { t.style.left = Math.round(Math.min(pos[0], W - t.offsetWidth - 4)) + 'px'; t.style.top = pos[1] + 'px'; }
  else if (force) { const lg = $('#legends .leg'); const top = lg ? Math.min(lg.offsetTop + lg.offsetHeight + 8, G.PH - 60) : 10; t.style.left = Math.round(Math.max(10, (G.PW - t.offsetWidth) / 2)) + 'px'; t.style.top = Math.round(Math.max(10, top)) + 'px'; }
}
dragEl($('#dtb'), '.grip', 'dtbPos');
$('#dtb').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'), d = D.sel; if (!b || !d) return; const r = b.getBoundingClientRect(), a = b.dataset.a;
  const set = (k, v, live) => { if (!live) pushUndo(); d[k] = v; saveDrawings(); rememberStyle(d); draw(); if (!live) showDtb(); };
  const swatchFix = (c) => { const i = b.querySelector('i'); if (i) i.style.background = c; };
  if (a === 'color' || a === 'tcolor') colorMenu(r.left, r.bottom + 6, d.color, c => { d.color = c; saveDrawings(); rememberStyle(d); draw(); swatchFix(c); }, a === 'color');
  if (a === 'fill') colorMenu(r.left, r.bottom + 6, d.fill, c => { d.fill = c; saveDrawings(); rememberStyle(d); draw(); swatchFix(c); });
  if (a === 'ltext') openMenu(`<div class="mi" data-v="edit">${ICON.textc}<span>${d.text ? 'Edit text' : 'Add text'}</span></div><div class="mi" data-v="col"><span class="clr" style="margin-left:6px"><i style="position:static;display:inline-block;width:16px;height:16px;border-radius:3px;background:${d.tcolor || '#2962ff'}"></i></span><span>Text color</span></div>${d.text ? `<div class="mi" data-v="rm">${ICON.trash}<span>Remove text</span></div>` : ''}`, r.left, r.bottom + 6, ev => {
    const it = ev.target.closest('[data-v]'); if (!it) return; closeMenu();
    if (it.dataset.v === 'edit') editText(d);
    if (it.dataset.v === 'rm') set('text', '');
    if (it.dataset.v === 'col') colorMenu(r.left, r.bottom + 6, d.tcolor || '#2962ff', c => { d.tcolor = c; saveDrawings(); rememberStyle(d); draw(); swatchFix(c); }, false);
  });
  if (a === 'width') openMenu([1, 2, 3, 4].map(w => `<div class="lw ${d.width == w ? 'on' : ''}" data-w="${w}"><i style="height:${w}px"></i>${w}px</div>`).join(''), r.left, r.bottom + 6, ev => { const it = ev.target.closest('[data-w]'); if (!it) return; set('width', +it.dataset.w); closeMenu(); });
  if (a === 'dash') openMenu(['Line', 'Dashed line', 'Dotted line'].map((n, i) => `<div class="lw ${(d.dash || 0) == i ? 'on' : ''}" data-s="${i}"><svg viewBox="0 0 60 4" style="width:60px;height:4px"><path d="M0 2h60" stroke-width="2" stroke-dasharray="${['none', '6 4', '1.5 4'][i]}"/></svg>${n}</div>`).join(''), r.left, r.bottom + 6, ev => { const it = ev.target.closest('[data-s]'); if (!it) return; set('dash', +it.dataset.s); closeMenu(); });
  if (a === 'size') openMenu([10, 11, 12, 14, 16, 20, 24, 28, 32, 40].map(s => `<div class="mi ${d.size == s ? 'act' : ''}" data-z="${s}">${s}</div>`).join(''), r.left, r.bottom + 6, ev => { const it = ev.target.closest('[data-z]'); if (!it) return; set('size', +it.dataset.z); closeMenu(); });
  if (a === 'tpl') openMenu(`<div class="mh">Template</div><div class="mi" data-v="save">${ICON.favtb}<span>Save as default for ${esc(TOOL[d.type] ? TOOL[d.type].name : d.type)}</span></div><div class="mi" data-v="apply">${ICON.clone}<span>Apply default</span></div><div class="mi" data-v="reset">${ICON.trash}<span>Reset to factory default</span></div>`, r.left, r.bottom + 6, ev => {
    const it = ev.target.closest('[data-v]'); if (!it) return; closeMenu(); const v = it.dataset.v;
    if (v === 'save') { rememberStyle(d); toast('Saved as the default style'); }
    if (v === 'apply' && D.defs[d.type]) { pushUndo(); Object.assign(d, JSON.parse(JSON.stringify(D.defs[d.type]))); saveDrawings(); draw(); showDtb(); }
    if (v === 'reset') { delete D.defs[d.type]; store.set('toolDefs', D.defs); pushUndo(); const f = newDrawing(d.type, d.pts[0]); for (const k of STYLE_KEYS) if (f[k] !== undefined) d[k] = f[k]; else delete d[k]; saveDrawings(); draw(); showDtb(); }
  });
  if (a === 'settings') drawingSettings(d);
  if (a === 'alert') { const p = drawingPriceNow(d); if (p == null) toast('This drawing has no price to alert on', 'e'); else if (typeof addAlert === 'function') addAlert(p); }
  if (a === 'lock') { set('locked', !d.locked); }
  if (a === 'del') removeDrawing(d);
  if (a === 'more') drawingMenu(d, r.left, r.bottom + 6);
});
// price of a drawing at the latest bar (lines are extended to it), used for "Add alert"
function drawingPriceNow(d) {
  const pts = d.pts || []; if (!pts.length) return null;
  if (pts.length === 1 || ['hline', 'hray', 'crossl', 'plabel', 'pnote'].includes(d.type)) return pts[0].p;
  if (LINE_TEXT.includes(d.type) || d.type === 'arrow') { const la = t2l(pts[0].t), lb = t2l(pts[1].t), ln = S.bars.length - 1; return lb === la ? pts[1].p : pts[0].p + (pts[1].p - pts[0].p) * (ln - la) / (lb - la); }
  return pts[pts.length - 1].p;
}
// TradingView "More" menu with side submenus: Visual order, Visibility on intervals
function drawingMenu(d, x, y) {
  const TFS = Object.keys(TF);
  const visHtml = () => `<div class="mi" data-tf="all"><span>All intervals</span><span class="ck">${!d.tfs ? '✓' : ''}</span></div><div class="msep"></div>` + TFS.map(tf => `<div class="mi" data-tf="${tf}"><span>${TF_NAME[tf] || tf}</span><span class="ck">${!d.tfs || d.tfs.includes(tf) ? '✓' : ''}</span></div>`).join('');
  const sub = { order: () => `<div class="mi" data-o="front"><span>Bring to front</span></div><div class="mi" data-o="back"><span>Send to back</span></div><div class="mi" data-o="fwd"><span>Bring forward</span></div><div class="mi" data-o="bwd"><span>Send backward</span></div>`, vis: visHtml };
  openMenu(`<div class="mi" data-sub="order">${I('<path d="M14 5l9 5-9 5-9-5z"/><path d="M5 15l9 5 9-5"/>')}<span>Visual order</span><span class="k">›</span></div>
    <div class="mi" data-sub="vis"><span style="width:28px"></span><span>Visibility on intervals</span><span class="k">›</span></div><div class="msep"></div>
    <div class="mi" data-m="clone">${ICON.clone}<span>Clone</span><span class="k">Ctrl + Drag</span></div><div class="mi" data-m="copy"><span style="width:28px"></span><span>Copy</span><span class="k">Ctrl + C</span></div><div class="msep"></div>
    <div class="mi" data-m="hide">${ICON.eyeoff}<span>Hide</span></div>`, x, y, e => {
    const it = e.target.closest('[data-m]'); if (!it) return; const m = it.dataset.m; closeMenu(); closeSub();
    if (m === 'clone') cloneDrawing(d); if (m === 'copy') { D.clip = JSON.parse(JSON.stringify(d)); toast('Drawing copied — Ctrl+V to paste'); }
    if (m === 'hide') { pushUndo(); d.hidden = true; D.sel = null; saveDrawings(); showDtb(); if (typeof renderTree === 'function') renderTree(); }
    draw();
  }, 'dmore');
  const m = $('#menu');
  const onSub = (row, ev) => {
    const o = ev.target.closest('[data-o]'), tf = ev.target.closest('[data-tf]');
    if (o) { pushUndo(); const L = [...D.list].sort((a, b) => (a.z || 0) - (b.z || 0)), i = L.indexOf(d), v = o.dataset.o;
      if (v === 'front') { L.splice(i, 1); L.push(d); } if (v === 'back') { L.splice(i, 1); L.unshift(d); }
      if (v === 'fwd' && i < L.length - 1) { L[i] = L[i + 1]; L[i + 1] = d; } if (v === 'bwd' && i > 0) { L[i] = L[i - 1]; L[i - 1] = d; }
      L.forEach((x, k) => x.z = k + 1); saveDrawings(); draw(); closeMenu(); closeSub(); }
    if (tf) { pushUndo(); const v = tf.dataset.tf; if (v === 'all') delete d.tfs; else { let l = d.tfs ? d.tfs.slice() : TFS.slice(); l = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; if (l.length === TFS.length) delete d.tfs; else d.tfs = l; }
      saveDrawings(); draw(); openSub(row, sub.vis(), e2 => onSub(row, e2)); }
  };
  m.querySelectorAll('[data-sub]').forEach(row => row.addEventListener('mouseenter', () => openSub(row, sub[row.dataset.sub](), ev => onSub(row, ev))));
  m.querySelectorAll('[data-m]').forEach(row => row.addEventListener('mouseenter', closeSub));
}
let subEl = null;
function openSub(row, html, onClick) {
  if (!subEl) { subEl = document.createElement('div'); subEl.className = 'menu'; document.body.appendChild(subEl); }
  subEl.innerHTML = html; subEl.classList.remove('hidden'); const r = row.getBoundingClientRect(), w = subEl.offsetWidth || 180;
  subEl.style.left = (r.left - w - 6 > 0 && r.right + w + 6 > innerWidth ? r.left - w - 6 : r.right + 4) + 'px'; subEl.style.top = Math.max(6, Math.min(r.top - 6, innerHeight - subEl.offsetHeight - 6)) + 'px';
  subEl.onclick = onClick;
}
function closeSub() { if (subEl) subEl.classList.add('hidden'); }
document.addEventListener('mousedown', e => { if (subEl && !e.target.closest('.menu')) closeSub(); }, true);
function chartMenu(x, y) {
  openMenu(`<div class="mi" data-m="reset">${ICON.zoom}Reset chart view<span class="k">Alt+R</span></div>${D.clip ? `<div class="mi" data-m="paste">${ICON.clone}Paste<span class="k">Ctrl+V</span></div>` : ''}<div class="msep"></div>
    <div class="mi" data-m="hidden">${ICON.eye}Show hidden drawings</div><div class="mi danger" data-m="rd">${ICON.trash}Remove drawings</div><div class="mi danger" data-m="ri">${ICON.trash}Remove indicators</div><div class="msep"></div>
    <div class="mi" data-m="theme">${ICON.eye}${S.cfg.theme === 'dark' ? 'Light (white) chart' : 'Dark chart'}</div><div class="mi" data-m="settings">${ICON.gear}Chart settings…</div>`, x, y, e => {
    const it = e.target.closest('[data-m]'); if (!it) return; const m = it.dataset.m; closeMenu();
    if (m === 'reset') resetView(); if (m === 'paste') pasteDrawing(); if (m === 'rd') removeAll('drawings'); if (m === 'ri') removeAll('indicators');
    if (m === 'hidden') { D.list.forEach(d => d.hidden = false); D.hide = false; saveDrawings(); renderTools(); draw(); }
    if (m === 'settings') chartSettings();
    if (m === 'theme') { setTheme(S.cfg.theme === 'dark' ? 'light' : 'dark'); renderLegends(); draw(); }
  });
}
function pasteDrawing() {
  if (!D.clip) return; pushUndo(); const src = Array.isArray(D.clip) ? D.clip : [D.clip], out = [];
  src.forEach((o, i) => { const c = JSON.parse(JSON.stringify(o)); c.id = uid(); c.z = Date.now() + i; c.pts.forEach(p => p.t = l2t(Math.round(t2l(p.t)) + 3)); D.list.push(c); out.push(c); });
  D.clip = JSON.parse(JSON.stringify(out)); saveDrawings(); select(out[out.length - 1]); D.multi = out.slice(0, -1); draw();
}
function copySelected() { const sel = selected(); if (!sel.length) return false; D.clip = JSON.parse(JSON.stringify(sel)); toast(sel.length > 1 ? sel.length + ' drawings copied' : 'Drawing copied'); return true; }
function resetView() { const n = S.bars.length; chart.priceScale('right').applyOptions({ autoScale: true }); if (n) ts.setVisibleLogicalRange({ from: Math.max(0, n - 150), to: n + 12 }); $('#autoBtn').classList.add('on'); }

// ---------------------------------------------------------------- settings dialog for one drawing (Style / Text / Coordinates)
function swatch(id, col) { return `<button class="swb" data-sw="${id}" type="button"><i style="background:${col}"></i></button>`; }
function drawingSettings(d) {
  const tabs = ['Style']; if (TEXT_EDIT.has(d.type) || ['arrowup', 'arrowdn', 'flag', 'emoji'].includes(d.type)) tabs.push('Text'); tabs.push('Coordinates', 'Visibility');
  const orig = JSON.stringify(d);
  const root = openModal(TOOL[d.type] ? TOOL[d.type].name : 'Drawing', `<div class="tabs">${tabs.map((t, i) => `<button data-tab="${t}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div><div id="dsBody"></div>`, 'wide', `<button class="btn g" id="dsTpl" style="margin-right:auto">Template ▾</button><button class="btn g" id="dsCancel">Cancel</button><button class="btn" id="dsOk">Ok</button>`);
  let tab = 'Style';
  const body = () => {
    let h = '';
    if (tab === 'Style') {
      if (!['text', 'emoji', 'callout', 'atext', 'note', 'anote', 'comment', 'pin', 'fib', 'fibext'].includes(d.type)) h += `<div class="fr"><label>${['long', 'short'].includes(d.type) ? 'Lines' : 'Line'}</label><div class="ctl">${swatch('color', d.color)}<select data-k="width">${[1, 2, 3, 4].map(w => `<option value="${w}" ${d.width == w ? 'selected' : ''}>${w}px</option>`).join('')}${d.type === 'hl' ? `<option value="${d.width}" selected>${d.width}px</option>` : ''}</select><select data-k="dash">${['Solid', 'Dashed', 'Dotted'].map((n, i) => `<option value="${i}" ${(d.dash || 0) == i ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>`;
      if (d.fill !== undefined && !['long', 'short'].includes(d.type)) h += `<div class="fr"><label>Background</label><div class="ctl"><label class="chk"><input type="checkbox" data-b="fillOn" ${d.fill ? 'checked' : ''}></label>${swatch('fill', d.fill || 'rgba(41,98,255,0.15)')}</div></div>`;
      if (d.type === 'callout') h += `<div class="fr"><label>Price</label><div class="ctl"><label class="chk"><input type="checkbox" data-b="showPrice" ${d.showPrice !== false ? 'checked' : ''}>Show price</label></div></div>`;
      if (['trend', 'info', 'angle', 'channel', 'arrow'].includes(d.type) || d.type === 'ray' || d.type === 'ext') h += `<div class="fr"><label>Extend</label><div class="ctl"><label class="chk"><input type="checkbox" data-b="extL" ${d.extL ? 'checked' : ''}>Left</label><label class="chk"><input type="checkbox" data-b="extR" ${d.extR ? 'checked' : ''}>Right</label></div></div>`;
      if (d.type === 'fib' || d.type === 'fibext') {
        if (d.type === 'fib' && d.levels.length < 24) FIB_LEVELS().forEach(n => { if (!d.levels.some(L => L.v === n.v)) d.levels.push({ ...n, on: false }); });
        const wSel = (k, v) => `<select data-k="${k}">${[1, 2, 3, 4].map(w => `<option value="${w}" ${v == w ? 'selected' : ''}>${w}px</option>`).join('')}</select>`;
        const dSel = (k, v) => `<select data-k="${k}">${['Solid', 'Dashed', 'Dotted'].map((n, i) => `<option value="${i}" ${v == i ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
        const cb = (k, n, on) => `<label class="chk"><input type="checkbox" data-b="${k}" ${on ? 'checked' : ''}>${n}</label>`;
        const opt = (k, v, list) => `<select data-k="${k}">${list.map(([x, n]) => `<option value="${x}" ${v === x ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
        h += `<div class="fr"><label>${cb('trendOn', 'Trend line', d.trendOn !== false)}</label><div class="ctl">${swatch('trendColor', d.trendColor || d.color || '#787b86')}${wSel('trendW', d.trendW || 1)}${dSel('trendDash', d.trendDash ?? 1)}</div></div>`;
        h += `<div class="fr"><label>Levels line</label><div class="ctl">${wSel('width', d.width || 1)}${dSel('dash', d.dash || 0)}</div></div>`;
        h += `<div class="fr"><label>Extend</label><div class="ctl"><select data-ext>${[['', "Don't extend"], ['l', 'Extend left'], ['r', 'Extend right'], ['lr', 'Extend both']].map(([v, n]) => `<option value="${v}" ${(d.extL ? 'l' : '') + (d.extR ? 'r' : '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>`;
        h += `<div class="fr"><label>Reverse</label><div class="ctl">${cb('reverse', '', d.reverse)}</div></div>`;
        h += `<div class="fr"><label>Prices</label><div class="ctl">${cb('showPrices', '', d.showPrices !== false)}</div></div>`;
        h += `<div class="fr"><label>Levels</label><div class="ctl">${cb('showLevels', '', d.showLevels !== false)}${opt('pct', d.pct ? '1' : '', [['', 'Values'], ['1', 'Percents']])}</div></div>`;
        h += `<div class="fr"><label>Labels</label><div class="ctl">${opt('lblH', d.lblH || 'left', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']])}${opt('lblV', d.lblV || 'middle', [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']])}</div></div>`;
        h += `<div class="fr"><label>Font size</label><div class="ctl"><select data-k="fsize">${[10, 11, 12, 14, 16, 20, 24].map(z => `<option ${(d.fsize || 12) == z ? 'selected' : ''}>${z}</option>`).join('')}</select></div></div>`;
        h += `<div class="fr"><label>${cb('bgOn', 'Background', d.bgOn !== false)}</label><div class="ctl"><input type="range" min="0" max="100" data-bga value="${Math.round(100 - (d.bgAlpha ?? 0.12) * 100)}" style="width:150px"><span class="note" style="margin:0">${Math.round(100 - (d.bgAlpha ?? 0.12) * 100)}% transparent</span></div></div>`;
        h += `<div class="fr"><label>${cb('oneColorOn', 'Use one color', !!d.oneColor)}</label><div class="ctl">${swatch('oneColor', d.oneColor || '#2962ff')}</div></div>`;
        h += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;margin-top:10px">${d.levels.map((L, i) => `<div class="ctl fiblv ${L.on ? '' : 'off'}" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-lv-on="${i}" ${L.on ? 'checked' : ''} style="width:16px;height:16px;accent-color:#131722"><input type="number" step="any" data-lv="${i}" value="${L.v}" style="width:90px">${swatch('lv' + i, L.c)}</div>`).join('')}</div>`;
      } else if (d.levels) {
        h += `<div class="fr"><label>Options</label><div class="ctl"><label class="chk"><input type="checkbox" data-b="labels" ${d.labels !== false ? 'checked' : ''}>Show prices &amp; levels</label><label class="chk"><input type="checkbox" data-b="extR" ${d.extR ? 'checked' : ''}>Extend lines right</label></div></div>`;
        h += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;margin-top:6px">${d.levels.map((L, i) => `<div class="ctl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-lv-on="${i}" ${L.on ? 'checked' : ''} style="width:16px;height:16px;accent-color:#2962ff"><input type="number" step="any" data-lv="${i}" value="${L.v}" style="width:90px">${swatch('lv' + i, L.c)}</div>`).join('')}</div>`;
      }
    }
    if (tab === 'Text') h += `<div class="fr"><label>Text</label><div class="ctl">${swatch('color', d.color)}<select data-k="size">${[10, 11, 12, 14, 16, 20, 24, 28, 32, 40].map(s => `<option ${d.size == s ? 'selected' : ''}>${s}</option>`).join('')}</select><label class="chk"><input type="checkbox" data-b="bold" ${d.bold ? 'checked' : ''}><b>B</b></label><label class="chk"><input type="checkbox" data-b="italic" ${d.italic ? 'checked' : ''}><i>I</i></label></div></div><textarea data-k="text" placeholder="Add text">${esc(d.text || '')}</textarea>`;
    if (tab === 'Visibility') h += `<p class="note" style="margin-top:0">Show this drawing on these timeframes:</p>` + Object.keys(TF).map(tf => `<div class="fr"><label class="chk"><input type="checkbox" data-tfv="${tf}" ${!d.tfs || d.tfs.includes(tf) ? 'checked' : ''}>${TF_NAME[tf]}</label></div>`).join('');
    if (tab === 'Coordinates') {
      const names = { long: ['Entry', 'Target', 'Stop'], short: ['Entry', 'Target', 'Stop'], xabcd: ['X', 'A', 'B', 'C', 'D'], abcd: ['A', 'B', 'C', 'D'] }[d.type] || [];
      const pts = ['brush', 'hl'].includes(d.type) ? [] : d.pts;
      const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
      h += pts.map((p, i) => `<div class="fr"><label>${names[i] || '#' + (i + 1)}</label><div class="ctl">${d.type === 'vline' || d.type === 'drange' ? '' : `<input type="number" step="any" data-pp="${i}" value="${+p.p.toFixed(S.dec)}" style="width:130px">`}${['hline', 'prange', 'plabel'].includes(d.type) || (['long', 'short'].includes(d.type) && i === 2) ? '' : `<input type="datetime-local" data-pt="${i}" value="${iso(p.t)}">`}</div></div>`).join('') || '<p class="note">This drawing has no editable coordinates.</p>';
      if (pts.length) h += '<p class="note">Times are in UTC.</p>';
    }
    root.querySelector('#dsBody').innerHTML = h;
  };
  body();
  const apply = () => { saveDrawings(); draw(); };
  root.addEventListener('click', e => {
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === tb)); body(); return; }
    const sw = e.target.closest('[data-sw]'); if (!sw) return; const k = sw.dataset.sw, r = sw.getBoundingClientRect();
    const cur = k.startsWith('lv') ? d.levels[+k.slice(2)].c : d[k] || 'rgba(41,98,255,0.15)';
    colorMenu(r.left, r.bottom + 4, cur, c => { if (k.startsWith('lv')) d.levels[+k.slice(2)].c = c; else d[k] = c; sw.querySelector('i').style.background = c; apply(); }, k !== 'color' || !TEXT_TYPES.includes(d.type));
  });
  root.addEventListener('change', e => { if (e.target.tagName === 'SELECT') root.dispatchEvent(new Event('input-proxy')); });
  root.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.k) { const k = el.dataset.k; d[k] = ['width', 'dash', 'size', 'trendW', 'trendDash', 'fsize'].includes(k) ? +el.value : k === 'pct' ? !!el.value : el.value; }
    if (el.dataset.bga !== undefined) { d.bgAlpha = (100 - +el.value) / 100; const n = el.nextElementSibling; if (n) n.textContent = el.value + '% transparent'; }
    if (el.dataset.b) { if (el.dataset.b === 'oneColorOn') d.oneColor = el.checked ? (d._one || '#2962ff') : (d._one = d.oneColor, null); else if (el.dataset.b === 'fillOn') d.fill = el.checked ? (d._fill || 'rgba(41,98,255,0.15)') : (d._fill = d.fill, null); else d[el.dataset.b] = el.checked; }
    if (el.dataset.lv !== undefined) d.levels[+el.dataset.lv].v = +el.value;
    if (el.dataset.lvOn !== undefined) { d.levels[+el.dataset.lvOn].on = el.checked; el.parentElement.classList.toggle('off', !el.checked); }
    if (el.dataset.ext !== undefined) { d.extL = el.value.includes('l'); d.extR = el.value.includes('r'); }
    if (el.dataset.tfv !== undefined) { const all = Object.keys(TF), on = [...root.querySelectorAll('[data-tfv]')].filter(x => x.checked).map(x => x.dataset.tfv); if (on.length === all.length) delete d.tfs; else d.tfs = on; }
    if (el.dataset.pp !== undefined && el.value !== '') { d.pts[+el.dataset.pp].p = +el.value; if (['long', 'short'].includes(d.type) && el.dataset.pp === '0') d.pts[2].t = d.pts[0].t; }
    if (el.dataset.pt !== undefined && el.value) { const t = Date.parse(el.value + 'Z') / 1000; if (isFinite(t)) d.pts[+el.dataset.pt].t = t; }
    apply();
  });
  $('#dsTpl').onclick = e => { const r = e.currentTarget.getBoundingClientRect();
    openMenu(`<div class="mi" data-v="save"><span>Save as default</span></div><div class="mi" data-v="apply"><span>Apply default</span></div><div class="mi" data-v="reset"><span>Reset to factory default</span></div>`, r.left, r.top - 112, ev => {
      const it = ev.target.closest('[data-v]'); if (!it) return; closeMenu(); const v = it.dataset.v;
      if (v === 'save') { rememberStyle(d); toast('Saved as default'); }
      if (v === 'apply' && D.defs[d.type]) Object.assign(d, JSON.parse(JSON.stringify(D.defs[d.type])));
      if (v === 'reset') { delete D.defs[d.type]; store.set('toolDefs', D.defs); const f = newDrawing(d.type, d.pts[0]); for (const k of STYLE_KEYS) if (f[k] !== undefined) d[k] = JSON.parse(JSON.stringify(f[k])); else delete d[k]; }
      body(); apply(); }); };
  $('#dsOk').onclick = () => { rememberStyle(d); const now = JSON.stringify(d); if (now !== orig) { D.undo.push(JSON.stringify(D.list.map(x => x === d ? JSON.parse(orig) : x))); D.redo = []; } closeModal(); saveDrawings(); showDtb(); draw(); };
  $('#dsCancel').onclick = () => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, JSON.parse(orig)); closeModal(); saveDrawings(); showDtb(); draw(); };
}

// ---------------------------------------------------------------- text editing in place
function editText(d) {
  const inp = $('#textEdit'); const g = withPane(dPane(d), () => geo(d)); if (!g) return;
  const [x, y0] = g.cb ? [g.cb[0], g.cb[1]] : g.handles[0] || withPane(dPane(d), () => [t2x(d.pts[0].t), p2y(d.pts[0].p)]), y = y0 + topOf(d);
  inp.classList.remove('hidden'); inp.value = d.text || ''; inp.style.left = Math.min(x, G.PW - 250) + 'px'; inp.style.top = Math.max(4, y - 44) + 'px'; setTimeout(() => inp.focus(), 0);
  const done = ok => { inp.onkeydown = inp.onblur = null; inp.blur(); inp.classList.add('hidden'); const v = inp.value.trim();
    if (ok && (v || !['text', 'atext'].includes(d.type))) { pushUndo(); d.text = v || (['comment', 'signpost'].includes(d.type) || (d.type === 'callout' && d.showPrice === false) ? 'Text' : ''); if (!D.list.includes(d)) D.list.push(d); saveDrawings(); select(d); }
    else if (!D.list.includes(d)) { D.sel = null; showDtb(); } draw(); };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); };
  inp.onblur = () => done(true);
}

// ---------------------------------------------------------------- mouse interaction on the chart
let extraHit = () => null;
const local = e => { const r = chartEl.getBoundingClientRect(); const p = e.touches ? e.touches[0] || e.changedTouches[0] : e; return [p.clientX - r.left, p.clientY - r.top]; };
const inPane0 = (x, y) => x >= 0 && y >= 0 && x <= G.PW && y <= G.PH;
const UI_SEL = '#dtb,#textEdit,#legends .row,#legends button,#favBar,#penBar,.menu';
function onDown(e) {
  if (e.target.closest && e.target.closest(UI_SEL)) return;     // clicks on our own toolbars never reach the chart
  if (e.button === 2) return;
  geom(); const [x, y] = local(e);
  if (D.measure && !D.creating) { D.measure = null; draw(); if (D.tool !== 'measure' && !e.shiftKey) return; }
  const pk = paneAt(x, y); if (pk < 0) return;                    // axes keep their normal behaviour (drag to scale)
  const ptop = G.P[pk].top;
  if (D.longTip && isCursorTool() && e.button === 0 && !e.shiftKey) { clearTimeout(D.ltTimer); D.ltStart = [x, y]; D.ltTimer = setTimeout(() => { D.ltTimer = 0; if (D.drag || D.creating) return; D.lt = D.mouse || [x, y]; chart.applyOptions({ handleScroll: false, handleScale: false }); draw(); }, 450); }
  const pt = withPane(pk, () => ptAt(x, y - ptop, pk ? 0 : D.magnet)) || { t: null, p: null };
  const startMeasure = D.tool === 'measure' || (e.shiftKey && !isDrawTool(D.tool));
  if ((isDrawTool(D.tool) || startMeasure || D.tool === 'zoom') && pt.t != null) {
    e.stopPropagation(); e.preventDefault();
    if (D.tool === 'zoom') { D.zoomBox = { x1: x, x2: x, l1: ts.coordinateToLogical(x) }; chart.applyOptions({ handleScroll: false, handleScale: false }); return; }
    if (D.creating) { advance(); return; }
    const type = startMeasure ? 'dprange' : D.tool, n = startMeasure ? 2 : nPts(type);
    const d = withPane(pk, () => newDrawing(type, pt)); if (pk) d.pane = paneKey(pk);   // drawings can live on indicator panes too
    if (n === 0) { D.creating = { d, stage: 1, x, y, brush: true }; chart.applyOptions({ handleScroll: false, handleScale: false }); return; }
    if (n <= 1 && n !== -1) {
      if (TEXT_EDIT.has(type)) { D.sel = d; editText(d); }
      else { pushUndo(); D.list.push(d); saveDrawings(); select(d); if (['arrowup', 'arrowdn', 'flag'].includes(type)) {} }
      if (!D.stay) setTool(D.cursor); draw(); return;
    }
    if (n > 1 || n === -1) d.pts.push({ ...pt });
    D.creating = { d, stage: 1, x, y, n, measure: startMeasure }; chart.applyOptions({ handleScroll: false, handleScale: false }); draw(); return;
  }
  if (D.tool === 'eraser') { const h = hitAny(x, y); if (h) { e.stopPropagation(); e.preventDefault(); removeDrawing(h.d); } return; }
  // cursor: trading lines / alerts first, then drawings
  const th = extraHit(x, y);
  if (th) { e.stopPropagation(); e.preventDefault(); D.drag = { extra: th }; chart.applyOptions({ handleScroll: false, handleScale: false }); return; }
  const h = hitAny(x, y);
  if (h) {
    e.stopPropagation(); e.preventDefault();
    let d = h.d; const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && D.sel && d !== D.sel && !isSel(d)) select(d, true);       // Ctrl+click adds to the selection
    else if (!isSel(d)) select(d);
    if (d.locked || D.lockAll) return;
    const group = h.h < 0 ? selected().filter(x => x !== d && !x.locked && !(EXT[x.type] && EXT[x.type].screen)) : [];
    D.drag = { d, h: h.h, side: !!h.side, start: withPane(dPane(d), () => ptAt(x, y - topOf(d), false)), sx: x, sy: y, orig: JSON.parse(JSON.stringify(d)), moved: false, snap: JSON.stringify(D.list), ctrl, wasSel: D.sel, group: group.map(g => [g, JSON.parse(JSON.stringify(g))]) };
    chart.applyOptions({ handleScroll: false, handleScale: false });
  } else if (D.sel) { D.sel = null; D.multi = []; showDtb(); draw(); renderTree && renderTree(); }
}
// path / polyline: finish on double-click, right-click or Enter
function finishVarTool() {
  const c = D.creating; if (!c) return; const d = c.d;
  const px = d.pts.map(p => [t2x(p.t), p2y(p.p)]); const keep = [];
  d.pts.forEach((p, i) => { if (!keep.length || Math.hypot(px[i][0] - px[keep[keep.length - 1]][0], px[i][1] - px[keep[keep.length - 1]][1]) > 4) keep.push(i); });
  d.pts = keep.map(i => d.pts[i]);
  if (d.pts.length < (d.type === 'polyline' ? 3 : 2)) { D.creating = null; chart.applyOptions({ handleScroll: true, handleScale: true }); draw(); return; }
  advance(true);
}
function advance(finishVar) {
  const c = D.creating; if (!c) return;
  if (c.n === -1 && !finishVar) { c.stage++; c.d.pts.push({ ...c.d.pts[c.stage - 1] }); draw(); return; }
  c.stage++;
  if (finishVar || c.stage >= c.n) {
    const d = c.d; D.creating = null; chart.applyOptions({ handleScroll: true, handleScale: true });
    if (c.measure) { D.measure = d; draw(); return; }
    if (EXT[d.type] && EXT[d.type].finish) EXT[d.type].finish(d);
    if (TEXT_EDIT.has(d.type)) { D.sel = d; editText(d); }
    else { pushUndo(); D.list.push(d); saveDrawings(); select(d); }
    if (!D.stay) setTool(D.cursor);
  } else { c.d.pts.push({ ...c.d.pts[c.stage - 1] }); }
  draw();
}
let hoverRAF = 0;
function onMove(e) {
  if (!D.creating && !D.drag && !D.zoomBox && e.target.closest && !e.target.closest('#chartArea')) return;
  const [x, y] = local(e);
  D.mouse = [x, y];
  if (D.ltTimer && D.ltStart && Math.hypot(x - D.ltStart[0], y - D.ltStart[1]) > 5) { clearTimeout(D.ltTimer); D.ltTimer = 0; }
  if (D.lt) { D.lt = [x, y]; draw(); return; }
  if (D.tool === 'magic' && !D.drag) { D.trail.push([x, y, performance.now()]); if (D.trail.length > 80) D.trail.shift(); kickTrail(); }
  else if (D.tool === 'demo') draw();
  const obj = D.creating ? D.creating.d : D.drag && !D.drag.extra ? D.drag.d : null, ok = obj ? dPane(obj) : 0;
  if (ok > 0) return withPane(ok, () => onMoveIn(e, x, y - G.P[ok].top));
  return onMoveIn(e, x, y);
}
function onMoveIn(e, x, y) {
  if (D.zoomBox) { D.zoomBox.x2 = x; draw(); return; }
  if (D.creating) {
    const c = D.creating; const pt = ptAt(x, y, PS ? 0 : D.magnet); if (pt.t == null) return;
    if (c.brush) { const last = c.d.pts[c.d.pts.length - 1]; const lx = t2x(last.t), ly = p2y(last.p); if (Math.hypot(lx - x, ly - y) > 2) c.d.pts.push(ptAt(x, y, false)); draw(); return; }
    if (c.d.type === 'channel' && c.stage === 2) { const a = c.d.pts[0], b = c.d.pts[1]; const la = t2l(a.t), lb = t2l(b.t), lp = t2l(pt.t); const pl = lb === la ? a.p : a.p + (b.p - a.p) * (lp - la) / (lb - la); c.d.off = pt.p - pl; c.d.pts.length = 2; }
    else c.d.pts[c.stage] = pt;
    draw(); return;
  }
  if (D.drag) {
    e.preventDefault();
    if (D.drag.extra) { const p = y2p(y); if (p != null) D.drag.extra.move(p); draw(); return; }
    const { d, h, start, orig } = D.drag;
    const pt = ptAt(x, y, h >= 0 && !PS ? D.magnet : 0); if (pt.t == null) return;
    if (!D.drag.moved) {
      if (Math.hypot(x - D.drag.sx, y - D.drag.sy) < 3) return;
      D.drag.moved = true;
      if (D.drag.ctrl && h < 0) { const c = cloneDrawing(d, 0); D.drag.d = c; D.drag.group = []; return onMove(e); } // Ctrl+drag clones like TradingView
    }
    const dl = Math.round(t2l(pt.t) - t2l(start.t)), dp = pt.p - start.p, E = EXT[d.type];
    if (h < 0) for (const [g, o] of D.drag.group) g.pts = o.pts.map(p => ({ t: l2t(Math.round(t2l(p.t)) + dl), p: p.p + dp }));
    if (E && E.move && (h < 0 || E.screen)) E.move(d, orig, x - D.drag.sx, y - D.drag.sy);
    else if (E && E.handle && h >= 0) E.handle(d, h, pt, orig);
    else if (h < 0) d.pts = orig.pts.map(p => ({ t: l2t(Math.round(t2l(p.t)) + dl), p: p.p + dp }));
    else if (d.type === 'long' || d.type === 'short') {
      const o = orig.pts;
      if (h === 0) { const dp0 = pt.p - o[0].p; d.pts[0] = { t: pt.t, p: pt.p }; d.pts[2].t = pt.t; d.pts[1].p = o[1].p + dp0; d.pts[2].p = o[2].p + dp0; d.pts[1].t = l2t(Math.round(t2l(o[1].t) + t2l(pt.t) - t2l(o[0].t))); } // entry moves the whole position
      const lng = d.type === 'long';
      const tgt = () => { d.pts[1].p = lng ? Math.max(pt.p, o[0].p) : Math.min(pt.p, o[0].p); };              // target stays on its side
      const stp = () => { d.pts[2].p = lng ? Math.min(pt.p, o[0].p) : Math.max(pt.p, o[0].p); };              // stop stays on its side
      const right = () => { if (t2l(pt.t) > t2l(d.pts[0].t)) d.pts[1].t = pt.t; };                            // width
      const left = () => { if (t2l(pt.t) < t2l(d.pts[1].t)) { d.pts[0].t = pt.t; d.pts[2].t = pt.t; } };    // start
      // corners resize both ways (price + time), sides resize one way, like TradingView
      if (h === 1) { tgt(); if (!D.drag.side) left(); } else if (h === 2) { stp(); if (!D.drag.side) left(); }
      else if (h === 3) right(); else if (h === 4) left();
      else if (h === 5) { tgt(); right(); } else if (h === 6) { stp(); right(); }
    }
    else if (d.type === 'channel' && h === 2) d.off = orig.off + dp;
    else if ((d.type === 'rect' || d.type === 'dprange') && h >= 2) { if (h === 2) { d.pts[0].t = pt.t; d.pts[1].p = pt.p; } else if (h === 3) { d.pts[1].t = pt.t; d.pts[0].p = pt.p; } else if (h === 4) d.pts[0].t = pt.t; else if (h === 5) d.pts[1].t = pt.t; else if (h === 6) d.pts[0].p = pt.p; else if (h === 7) d.pts[1].p = pt.p; }
    else if (d.type === 'hline') d.pts[0].p = pt.p;
    else if (d.type === 'vline' || d.type === 'drange') d.pts[h].t = pt.t;
    else if (d.type === 'prange') d.pts[h].p = pt.p;
    else d.pts[h] = pt;
    draw(); return;
  }
  if (hoverRAF) return; hoverRAF = requestAnimationFrame(() => {
    hoverRAF = 0; geom(); if (paneAt(x, y) < 0) { area.style.cursor = ''; return; }
    if (isCursorTool() || D.tool === 'eraser') { const h = extraHit(x, y) ? { h: -2 } : hitAny(x, y); const nh = h && h.d ? h.d : null; if (nh !== D.hover) { D.hover = nh; draw(); } area.style.cursor = h ? (D.tool === 'eraser' ? 'cell' : h.h >= 0 ? (h.d && (h.d.type === 'long' || h.d.type === 'short') ? (h.side ? 'ns-resize' : ['move', 'nwse-resize', 'nesw-resize', 'ew-resize', 'ew-resize', 'nesw-resize', 'nwse-resize'][h.h]) : 'move') : h.h === -2 ? 'ns-resize' : 'pointer') : cursorCss(D.tool); }
  });
}
function onUp(e) {
  if (D.zoomBox) { const z = D.zoomBox, l2 = ts.coordinateToLogical(z.x2); D.zoomBox = null; chart.applyOptions({ handleScroll: true, handleScale: true }); if (Math.abs(z.x2 - z.x1) > 8 && l2 != null) { ts.setVisibleLogicalRange({ from: Math.min(z.l1, l2), to: Math.max(z.l1, l2) }); } setTool(D.cursor); draw(); return; }
  if (D.creating) {
    const c = D.creating;
    if (c.brush) { D.creating = null; chart.applyOptions({ handleScroll: true, handleScale: true }); if (c.d.pts.length > 1) { pushUndo(); D.list.push(c.d); saveDrawings(); select(c.d); } if (!D.stay) setTool(D.cursor); draw(); return; }
    const [x, y] = local(e); if (Math.hypot(x - c.x, y - c.y) > 6 && c.stage === 1) advance();
    return;
  }
  if (D.drag) {
    if (D.drag.extra) D.drag.extra.done();
    else if (D.drag.moved) { D.undo.push(D.drag.snap); D.redo = []; saveDrawings(); }
    D.drag = null; chart.applyOptions({ handleScroll: true, handleScale: true }); draw();
  }
}
area.addEventListener('mousedown', onDown, true);
area.addEventListener('mousedown', () => { D.mdown = true; if (D.tool === 'demo') draw(); }, true);
window.addEventListener('mouseup', () => { clearTimeout(D.ltTimer); D.ltTimer = 0; if (D.lt) { D.lt = null; chart.applyOptions({ handleScroll: true, handleScale: true }); draw(); } if (D.mdown) { D.mdown = false; if (D.tool === 'demo') draw(); } });
area.addEventListener('mouseleave', () => { D.mouse = null; if (D.tool === 'demo' || D.tool === 'magic') draw(); });
area.addEventListener('touchstart', e => { if (!e.target.closest(UI_SEL)) onDown(e); }, { capture: true, passive: false });
window.addEventListener('mousemove', onMove);
window.addEventListener('touchmove', e => { if (D.drag || D.creating) onMove(e); }, { passive: false });
window.addEventListener('mouseup', onUp);
window.addEventListener('touchend', onUp);
area.addEventListener('dblclick', e => {
  if (e.target.closest(UI_SEL)) return;
  if (D.creating && D.creating.n === -1) { e.stopPropagation(); e.preventDefault(); finishVarTool(); return; }
  geom(); const [x, y] = local(e); const h = hitAny(x, y);
  if (h) { e.stopPropagation(); e.preventDefault(); if (h.d.type === 'image') pickImage(h.d); else if (TEXT_EDIT.has(h.d.type)) editText(h.d); else drawingSettings(h.d); }
}, true);
area.addEventListener('contextmenu', e => {
  if (e.target.closest(UI_SEL)) return; e.preventDefault();
  if (D.creating) { if (D.creating.n === -1) { finishVarTool(); return; } D.creating = null; chart.applyOptions({ handleScroll: true, handleScale: true }); draw(); return; }
  geom(); const [x, y] = local(e); const h = paneAt(x, y) >= 0 ? hitAny(x, y) : null;
  if (h) { select(h.d); drawingMenu(h.d, e.clientX, e.clientY); } else chartMenu(e.clientX, e.clientY);
});
