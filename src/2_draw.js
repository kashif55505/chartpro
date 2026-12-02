// ------------------------------------------------------------------ drawing tools
const I = p => `<svg viewBox="0 0 28 28">${p}</svg>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.2" fill="currentColor"/>`;
const TOOLS = [
  { id: 'cursor', name: 'Cursor (Esc)', icon: I('<path d="M8 4l13 9.5-6 1 3.6 6.6-2.4 1.3-3.6-6.6L8 20z"/>') },
  { id: 'cross', name: 'Crosshair', icon: I('<path d="M14 4v20M4 14h20"/>') },
  '-',
  { id: 'trend', name: 'Trend line (Alt+T)', n: 2, key: 't', icon: I('<path d="M6 22L22 6"/>' + dot(6, 22) + dot(22, 6)) },
  { id: 'ray', name: 'Ray', n: 2, icon: I('<path d="M6 22L25 3"/>' + dot(6, 22) + dot(15, 13)) },
  { id: 'ext', name: 'Extended line', n: 2, icon: I('<path d="M2 26L26 2"/>' + dot(10, 18) + dot(18, 10)) },
  { id: 'hline', name: 'Horizontal line (Alt+H)', n: 1, key: 'h', icon: I('<path d="M3 14h22"/>' + dot(14, 14)) },
  { id: 'hray', name: 'Horizontal ray', n: 1, icon: I('<path d="M9 14h17"/>' + dot(9, 14)) },
  { id: 'vline', name: 'Vertical line (Alt+V)', n: 1, key: 'v', icon: I('<path d="M14 3v22"/>' + dot(14, 14)) },
  { id: 'arrow', name: 'Arrow', n: 2, icon: I('<path d="M6 22L21 7M13 7h8v8"/>') },
  '-',
  { id: 'channel', name: 'Parallel channel', n: 3, icon: I('<path d="M3 18L18 5M10 24L25 11"/>' + dot(3, 18) + dot(18, 5)) },
  { id: 'rect', name: 'Rectangle (Alt+R)', n: 2, key: 'r', icon: I('<rect x="5" y="8" width="18" height="12"/>') },
  { id: 'fib', name: 'Fib retracement (Alt+F)', n: 2, key: 'f', icon: I('<path d="M4 5h20M4 10h20M4 14h20M4 19h20M4 23h20" stroke-dasharray="2 0"/>') },
  '-',
  { id: 'long', name: 'Long position', n: 1, icon: I('<rect x="5" y="5" width="18" height="9" fill="#08998155"/><rect x="5" y="14" width="18" height="9" fill="#f2364555"/><path d="M14 18V9m-3 3l3-3 3 3"/>') },
  { id: 'short', name: 'Short position', n: 1, icon: I('<rect x="5" y="5" width="18" height="9" fill="#f2364555"/><rect x="5" y="14" width="18" height="9" fill="#08998155"/><path d="M14 10v9m-3-3l3 3 3-3"/>') },
  { id: 'measure', name: 'Price range / measure', n: 2, icon: I('<path d="M14 4v20M10 8l4-4 4 4M10 20l4 4 4-4"/>') },
  '-',
  { id: 'text', name: 'Text', n: 1, icon: I('<path d="M7 7h14M14 7v15"/>') },
  { id: 'brush', name: 'Brush', n: 0, icon: I('<path d="M4 20c4-8 7 2 10-5s5-6 10-8"/>') },
  '-',
  { id: 'magnet', name: 'Magnet mode: snap to OHLC', toggle: true, icon: I('<path d="M7 5v9a7 7 0 0014 0V5h-4v9a3 3 0 01-6 0V5z"/>') },
  { id: 'stay', name: 'Stay in drawing mode', toggle: true, icon: I('<path d="M9 13V9a5 5 0 0110 0v4M7 13h14v10H7z"/>') },
  { id: 'hide', name: 'Hide all drawings', toggle: true, icon: I('<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/>') },
  { id: 'trash', name: 'Remove all drawings', icon: I('<path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15"/>') },
];
const FIB = [[0, '#787b86'], [0.236, '#f23645'], [0.382, '#ff9800'], [0.5, '#4caf50'], [0.618, '#089981'], [0.786, '#00bcd4'], [1, '#787b86'], [1.618, '#2962ff'], [2.618, '#f23645']];
const PALETTE = ['#2962ff', '#089981', '#f23645', '#ff9800', '#f7c948', '#ab47bc', '#00bcd4', '#ffffff', '#787b86'];

const D = { tool: 'cursor', list: [], sel: null, creating: null, drag: null, magnet: store.get('magnet', false), stay: false, hide: false, undo: [], redo: [] };
const ov = $('#ov'), ctx = ov.getContext('2d'), wrap = $('#chartWrap');

function renderTools() {
  $('#tools').innerHTML = TOOLS.map(t => t === '-' ? '<hr>' : `<button data-t="${t.id}" title="${t.name}" class="${(t.toggle ? D[t.id] : D.tool === t.id) ? 'on' : ''}">${t.icon}</button>`).join('');
}
$('#tools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const id = b.dataset.t; const t = TOOLS.find(x => x.id === id);
  if (t.toggle) { D[id] = !D[id]; if (id === 'magnet') store.set('magnet', D.magnet); }
  else if (id === 'trash') { if (D.list.length) { pushUndo(); D.list = []; D.sel = null; saveDrawings(); toast('All drawings removed — Ctrl+Z to undo'); } }
  else setTool(id);
  renderTools(); draw();
});
function setTool(id) {
  D.tool = id; D.creating = null;
  chart.applyOptions({ crosshair: { mode: id === 'cross' || TOOLS.find(t => t.id === id)?.n !== undefined ? LC.CrosshairMode.Normal : LC.CrosshairMode.Normal } });
  wrap.style.cursor = id === 'cursor' ? '' : 'crosshair';
  renderTools();
}

// ---- coordinate mapping: drawings are stored as {t: unix seconds, p: price}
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
const p2y = p => main ? main.priceToCoordinate(p) : null;
function x2t(x) { const l = ts.coordinateToLogical(x); return l == null ? null : l2t(l); }
function y2p(y) { return main ? main.coordinateToPrice(y) : null; }
function ptAt(x, y, snap = D.magnet) {
  let t = x2t(x), p = y2p(y);
  if (snap && t != null) {
    const l = Math.round(ts.coordinateToLogical(x)); const b = S.bars[l];
    if (b) { let best = null, bd = 1e9; for (const v of [b.open, b.high, b.low, b.close]) { const d = Math.abs(p2y(v) - y); if (d < bd) { bd = d; best = v; } } if (bd < 40) p = best; }
  }
  return { t, p };
}

// ---- overlay size
let OW = 0, OH = 0;
function sizeOverlay() {
  const w = ts.width(), h = chart.paneSize(0).height, dpr = window.devicePixelRatio || 1;
  if (!w || !h) return;
  if (w !== OW || h !== OH || ov.width !== Math.round(w * dpr)) {
    OW = w; OH = h; ov.width = Math.round(w * dpr); ov.height = Math.round(h * dpr); ov.style.width = w + 'px'; ov.style.height = h + 'px';
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// ---- geometry helpers
function distSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy; let u = L ? ((px - x1) * dx + (py - y1) * dy) / L : 0; u = Math.max(0, Math.min(1, u));
  return Math.hypot(px - (x1 + u * dx), py - (y1 + u * dy));
}
function extendLine(x1, y1, x2, y2, both) {
  const dx = x2 - x1, dy = y2 - y1; if (!dx && !dy) return [x1, y1, x2, y2];
  const k = 4000 / Math.max(Math.abs(dx), Math.abs(dy), 1e-6);
  return both ? [x1 - dx * k, y1 - dy * k, x2 + dx * k, y2 + dy * k] : [x1, y1, x2 + dx * k, y2 + dy * k];
}
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

// geometry of each drawing in pixels; returns {segs:[[x1,y1,x2,y2]], boxes:[[x,y,w,h]], handles:[[x,y]]}
function geo(d) {
  const P = d.pts.map(p => [t2x(p.t), p2y(p.p)]);
  if (P.some(q => q[0] == null || q[1] == null)) return null;
  const g = { segs: [], boxes: [], handles: P.slice() };
  const [a, b] = P;
  switch (d.type) {
    case 'trend': case 'arrow': g.segs.push([...a, ...b]); break;
    case 'ray': g.segs.push(extendLine(...a, ...b, false)); break;
    case 'ext': g.segs.push(extendLine(...a, ...b, true)); break;
    case 'hline': g.segs.push([-10, a[1], OW + 10, a[1]]); break;
    case 'hray': g.segs.push([a[0], a[1], OW + 10, a[1]]); break;
    case 'vline': g.segs.push([a[0], -10, a[0], OH + 10]); break;
    case 'rect': case 'measure': g.boxes.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])]);
      g.handles.push([a[0], b[1]], [b[0], a[1]]); break;
    case 'channel': {
      const off = d.off || 0; const a2 = [a[0], p2y(d.pts[0].p + off)], b2 = [b[0], p2y(d.pts[1].p + off)];
      g.segs.push([...a, ...b], [...a2, ...b2]); g.handles = [a, b, [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2]]; g.a2 = a2; g.b2 = b2; break;
    }
    case 'fib': {
      const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]);
      g.levels = FIB.map(([lv, c]) => { const pr = d.pts[1].p + (d.pts[0].p - d.pts[1].p) * lv; const y = p2y(pr); g.segs.push([x1, y, x2, y]); return { lv, c, pr, y }; });
      g.x1 = x1; g.x2 = x2; break;
    }
    case 'long': case 'short': {
      const ye = a[1], yt = b[1], ys = p2y(d.pts[2].p), x1 = a[0], x2 = b[0];
      g.boxes.push([Math.min(x1, x2), Math.min(ye, yt, ys), Math.abs(x2 - x1), Math.max(ye, yt, ys) - Math.min(ye, yt, ys)]);
      g.handles = [[x1, ye], [x1, yt], [x1, ys], [x2, ye]]; g.ye = ye; g.yt = yt; g.ys = ys; g.x1 = x1; g.x2 = x2; break;
    }
    case 'text': g.boxes.push([a[0], a[1] - 16, Math.max(20, (d.text || '').length * 7.6), 20]); break;
    case 'brush': for (let i = 1; i < P.length; i++) g.segs.push([...P[i - 1], ...P[i]]); g.handles = []; break;
  }
  return g;
}
function hit(d, x, y) {
  const g = geo(d); if (!g) return null;
  if (D.sel === d) for (let i = 0; i < g.handles.length; i++) if (Math.hypot(g.handles[i][0] - x, g.handles[i][1] - y) < 8) return { h: i };
  for (const s of g.segs) if (distSeg(x, y, ...s) < 6) return { h: -1 };
  for (const [bx, by, bw, bh] of g.boxes) if (x >= bx - 4 && x <= bx + bw + 4 && y >= by - 4 && y <= by + bh + 4) return { h: -1 };
  return null;
}
function hitAny(x, y) {
  if (D.hide) return null;
  if (D.sel) { const r = hit(D.sel, x, y); if (r) return { d: D.sel, ...r }; }
  for (let i = D.list.length - 1; i >= 0; i--) { const r = hit(D.list[i], x, y); if (r) return { d: D.list[i], ...r }; }
  return null;
}

// ---- render
function label(x, y, text, bg, fg = '#fff', align = 'left') {
  ctx.font = '11px -apple-system,Segoe UI,sans-serif'; const w = ctx.measureText(text).width + 10;
  const lx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(lx, y - 9, w, 18, 3) : ctx.rect(lx, y - 9, w, 18); ctx.fill();
  ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.fillText(text, lx + 5, y + .5);
}
function drawOne(d, ghost) {
  const g = geo(d); if (!g) return;
  const c = d.color || '#2962ff'; const sel = D.sel === d;
  ctx.strokeStyle = c; ctx.lineWidth = d.width || 2; ctx.setLineDash(d.dash ? [6, 4] : []);
  const line = s => { ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke(); };
  switch (d.type) {
    case 'trend': case 'ray': case 'ext': case 'hray': case 'vline': case 'brush': g.segs.forEach(line); break;
    case 'hline': line(g.segs[0]); label(OW - 4, g.segs[0][1], fmt(d.pts[0].p), c, '#fff', 'right'); break;
    case 'arrow': { line(g.segs[0]); const [x1, y1, x2, y2] = g.segs[0]; const an = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 12 * Math.cos(an - .45), y2 - 12 * Math.sin(an - .45)); ctx.lineTo(x2 - 12 * Math.cos(an + .45), y2 - 12 * Math.sin(an + .45)); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); break; }
    case 'rect': { const [x, y, w, h] = g.boxes[0]; ctx.fillStyle = rgba(c, .14); ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); break; }
    case 'channel': { g.segs.forEach(line); ctx.fillStyle = rgba(c, .1); ctx.beginPath(); ctx.moveTo(g.segs[0][0], g.segs[0][1]); ctx.lineTo(g.segs[0][2], g.segs[0][3]); ctx.lineTo(g.b2[0], g.b2[1]); ctx.lineTo(g.a2[0], g.a2[1]); ctx.closePath(); ctx.fill();
      ctx.setLineDash([4, 4]); ctx.lineWidth = 1; line([(g.segs[0][0] + g.a2[0]) / 2, (g.segs[0][1] + g.a2[1]) / 2, (g.segs[0][2] + g.b2[0]) / 2, (g.segs[0][3] + g.b2[1]) / 2]); break; }
    case 'fib': {
      for (let i = 0; i < g.levels.length; i++) {
        const L = g.levels[i]; if (i < g.levels.length - 1 && L.lv < 1) { const n = g.levels[i + 1]; ctx.fillStyle = rgba(L.c, .08); ctx.fillRect(g.x1, Math.min(L.y, n.y), g.x2 - g.x1, Math.abs(n.y - L.y)); }
        ctx.strokeStyle = L.c; ctx.lineWidth = 1; line([g.x1, L.y, g.x2, L.y]);
        ctx.fillStyle = L.c; ctx.font = '11px -apple-system,Segoe UI,sans-serif'; ctx.textBaseline = 'bottom'; ctx.textAlign = 'right'; ctx.fillText(`${L.lv} (${fmt(L.pr)})`, g.x1 - 4, L.y + 5); ctx.textAlign = 'left';
      }
      ctx.setLineDash([3, 3]); ctx.strokeStyle = '#787b86'; line([...g.handles[0], ...g.handles[1]]); break;
    }
    case 'long': case 'short': {
      const { x1, x2, ye, yt, ys } = g; const xl = Math.min(x1, x2), w = Math.abs(x2 - x1);
      ctx.fillStyle = 'rgba(8,153,129,.22)'; ctx.fillRect(xl, Math.min(ye, yt), w, Math.abs(yt - ye));
      ctx.fillStyle = 'rgba(242,54,69,.22)'; ctx.fillRect(xl, Math.min(ye, ys), w, Math.abs(ys - ye));
      ctx.strokeStyle = '#787b86'; ctx.lineWidth = 1; line([xl, ye, xl + w, ye]);
      const e = d.pts[0].p, tp = d.pts[1].p, sl = d.pts[2].p; const rr = Math.abs(tp - e) / Math.max(Math.abs(e - sl), 1e-12);
      const pct = v => ((v - e) / e * 100).toFixed(2) + '%';
      const cx = xl + w / 2;
      label(cx, yt + (yt < ye ? -12 : 12), `Target ${fmt(tp)}  (${pct(tp)})`, '#089981', '#fff', 'center');
      label(cx, ys + (ys > ye ? 12 : -12), `Stop ${fmt(sl)}  (${pct(sl)})`, '#f23645', '#fff', 'center');
      label(cx, ye, `${d.type === 'long' ? 'Long' : 'Short'} ${fmt(e)}   R:R ${rr.toFixed(2)}`, '#2a2e39', '#fff', 'center');
      break;
    }
    case 'measure': {
      const [x, y, w, h] = g.boxes[0]; const up = d.pts[1].p >= d.pts[0].p; const cc = up ? '#2962ff' : '#f23645';
      ctx.fillStyle = rgba(cc, .16); ctx.fillRect(x, y, w, h); ctx.strokeStyle = cc; ctx.lineWidth = 1;
      line([x + w / 2, y, x + w / 2, y + h]); line([x, y + h / 2, x + w, y + h / 2]);
      const dp = d.pts[1].p - d.pts[0].p, bars = Math.round(t2l(d.pts[1].t) - t2l(d.pts[0].t));
      const secs = Math.abs(d.pts[1].t - d.pts[0].t); const dur = secs >= 86400 ? (secs / 86400).toFixed(1) + 'd' : secs >= 3600 ? (secs / 3600).toFixed(1) + 'h' : Math.round(secs / 60) + 'm';
      label(x + w / 2, up ? y - 14 : y + h + 14, `${fmt(dp)} (${(dp / d.pts[0].p * 100).toFixed(2)}%)  ${bars} bars, ${dur}`, cc, '#fff', 'center'); break;
    }
    case 'text': ctx.font = `${d.size || 14}px -apple-system,Segoe UI,sans-serif`; ctx.fillStyle = c; ctx.textBaseline = 'alphabetic'; ctx.fillText(d.text || 'Text', g.handles[0][0], g.handles[0][1]);
      if (sel) { ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.strokeRect(...g.boxes[0]); } break;
  }
  ctx.setLineDash([]);
  if (sel || ghost) for (const [hx, hy] of g.handles) { ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, 7); ctx.fillStyle = '#131722'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = c === '#ffffff' ? '#2962ff' : c; ctx.stroke(); }
}
let drawExtra = () => {}; // set by trading module (positions, alerts)
function draw() {
  sizeOverlay(); ctx.clearRect(0, 0, OW, OH);
  if (!main || !S.bars.length) return;
  if (!D.hide) { for (const d of D.list) drawOne(d); if (D.creating) drawOne(D.creating.d, true); }
  drawExtra();
}
// redraw whenever view changes (scroll, zoom, price-scale drag, resize)
let lastSig = '';
(function loop() {
  if (main && S.bars.length) {
    const r = ts.getVisibleLogicalRange(); const sig = [r && r.from, r && r.to, p2y(S.bars[S.bars.length - 1].close), p2y(S.bars[0].close), ts.width(), chart.paneSize(0).height, OW].join('|');
    if (sig !== lastSig) { lastSig = sig; draw(); }
  }
  requestAnimationFrame(loop);
})();

// ---- persistence & undo
const saveDrawings = () => store.set('dr_' + S.symbol, D.list);
function loadDrawings() { D.list = store.get('dr_' + S.symbol, []); D.sel = null; D.undo = []; D.redo = []; showProps(); }
function pushUndo() { D.undo.push(JSON.stringify(D.list)); if (D.undo.length > 100) D.undo.shift(); D.redo = []; }
function undo() { if (!D.undo.length) return; D.redo.push(JSON.stringify(D.list)); D.list = JSON.parse(D.undo.pop()); D.sel = null; saveDrawings(); showProps(); draw(); }
function redo() { if (!D.redo.length) return; D.undo.push(JSON.stringify(D.list)); D.list = JSON.parse(D.redo.pop()); D.sel = null; saveDrawings(); showProps(); draw(); }

// ---- properties bar for the selected drawing
function showProps() {
  const bar = $('#propBar'); const d = D.sel;
  if (!d) { bar.classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  bar.innerHTML = PALETTE.map(c => `<span class="sw ${d.color === c ? 'on' : ''}" data-c="${c}" style="background:${c}"></span>`).join('') +
    `<select data-w title="Line width">${[1, 2, 3, 4].map(w => `<option ${d.width == w ? 'selected' : ''}>${w}</option>`).join('')}</select>` +
    `<button data-dash title="Dashed / solid">${d.dash ? '┅' : '━'}</button>` +
    (d.type === 'text' ? '<button data-edit title="Edit text">✎</button>' : '') +
    `<button data-clone title="Clone">⧉</button><button data-del title="Delete (Del)" style="color:#f23645">🗑</button>`;
}
$('#propBar').addEventListener('click', e => {
  const d = D.sel; if (!d) return; const t = e.target;
  if (t.dataset.c) { pushUndo(); d.color = t.dataset.c; }
  else if (t.closest('[data-dash]')) { pushUndo(); d.dash = !d.dash; }
  else if (t.closest('[data-del]')) { deleteSel(); return; }
  else if (t.closest('[data-clone]')) { pushUndo(); const c = JSON.parse(JSON.stringify(d)); c.id = uid(); const sh = 5 * TF[S.tf]; c.pts.forEach(p => p.t += sh); D.list.push(c); D.sel = c; }
  else if (t.closest('[data-edit]')) { editText(d); return; }
  else return;
  saveDrawings(); showProps(); draw();
});
$('#propBar').addEventListener('change', e => { if (e.target.dataset.w !== undefined && D.sel) { pushUndo(); D.sel.width = +e.target.value; saveDrawings(); draw(); } });
function deleteSel() { if (!D.sel) return; pushUndo(); D.list = D.list.filter(x => x !== D.sel); D.sel = null; saveDrawings(); showProps(); draw(); }
function editText(d) {
  const inp = $('#textEdit'); const g = geo(d); if (!g) return;
  inp.classList.remove('hidden'); inp.value = d.text || ''; inp.style.left = g.handles[0][0] + 'px'; inp.style.top = (g.handles[0][1] - 30) + 'px'; inp.focus();
  const done = ok => { inp.classList.add('hidden'); inp.onkeydown = inp.onblur = null; if (ok && inp.value.trim()) { pushUndo(); d.text = inp.value.trim(); if (!D.list.includes(d)) D.list.push(d); D.sel = d; saveDrawings(); } showProps(); draw(); };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); };
  inp.onblur = () => done(true);
}

// ---- mouse interaction (captured before the chart sees it)
let extraHit = () => null; // trading lines hook
const local = e => { const r = ov.getBoundingClientRect(); const p = e.touches ? e.touches[0] || e.changedTouches[0] : e; return [p.clientX - r.left, p.clientY - r.top]; };
const inPane = (x, y) => x >= 0 && y >= 0 && x <= OW && y <= OH;
function newDrawing(type, pt) {
  const d = { id: uid(), type, pts: [], color: type === 'fib' ? '#787b86' : type === 'text' ? '#ffffff' : '#2962ff', width: type === 'brush' ? 2 : 2 };
  if (type === 'long' || type === 'short') {
    const r = (S.bars.length ? (Math.max(...S.bars.slice(-50).map(b => b.high)) - Math.min(...S.bars.slice(-50).map(b => b.low))) : pt.p * .02) * .25 || pt.p * .01;
    const s = type === 'long' ? 1 : -1;
    d.pts = [{ ...pt }, { t: l2t(t2l(pt.t) + 25), p: pt.p + s * r * 2 }, { t: pt.t, p: pt.p - s * r }];
  } else { const n = Math.max(TOOLS.find(t => t.id === type).n, 1); for (let i = 0; i < Math.min(n, 2); i++) d.pts.push({ ...pt }); if (type === 'channel') d.off = 0; }
  return d;
}
function onDown(e) {
  if (e.button === 2) return;
  const [x, y] = local(e); if (!inPane(x, y)) return;
  const tool = TOOLS.find(t => t.id === D.tool);
  const pt = ptAt(x, y);
  if (tool && tool.n !== undefined && pt.t != null) {
    e.stopPropagation(); e.preventDefault();
    if (D.creating) { advance(); return; }
    const d = newDrawing(tool.id, pt);
    if (tool.n <= 1) {
      pushUndo();
      if (tool.id === 'text') { D.sel = d; editText(d); }
      else { D.list.push(d); D.sel = d; saveDrawings(); }
      if (tool.id === 'brush') { D.list.pop(); D.creating = { d, stage: 1, x, y, brush: true }; }
      else if (!D.stay) setTool('cursor');
      showProps(); draw(); return;
    }
    D.creating = { d, stage: 1, x, y }; chart.applyOptions({ handleScroll: false, handleScale: false }); draw(); return;
  }
  // cursor mode: select / drag
  const th = extraHit(x, y);
  if (th) { e.stopPropagation(); e.preventDefault(); D.drag = { trade: th }; chart.applyOptions({ handleScroll: false, handleScale: false }); return; }
  const h = hitAny(x, y);
  if (h) {
    e.stopPropagation(); e.preventDefault();
    D.sel = h.d; showProps(); pushUndo();
    D.drag = { d: h.d, h: h.h, start: ptAt(x, y, false), orig: JSON.parse(JSON.stringify(h.d)), moved: false };
    chart.applyOptions({ handleScroll: false, handleScale: false }); draw();
  } else if (D.sel) { D.sel = null; showProps(); draw(); }
}
function advance() {
  const c = D.creating; if (!c) return; const n = TOOLS.find(t => t.id === c.d.type).n;
  c.stage++;
  if (c.stage >= n) { pushUndo(); D.list.push(c.d); D.sel = c.d; D.creating = null; saveDrawings(); showProps(); chart.applyOptions({ handleScroll: true, handleScale: true }); if (!D.stay) setTool('cursor'); }
  draw();
}
function onMove(e) {
  const [x, y] = local(e);
  if (D.creating) {
    const c = D.creating; const pt = ptAt(x, y); if (pt.t == null) return;
    if (c.brush) { c.d.pts.push(pt); draw(); return; }
    if (c.d.type === 'channel' && c.stage === 2) { const a = c.d.pts[0], b = c.d.pts[1]; const la = t2l(a.t), lb = t2l(b.t), lp = t2l(pt.t); const pl = lb === la ? a.p : a.p + (b.p - a.p) * (lp - la) / (lb - la); c.d.off = pt.p - pl; }
    else c.d.pts[c.stage] = pt;
    draw(); return;
  }
  if (D.drag) {
    e.preventDefault();
    if (D.drag.trade) { const p = y2p(y); if (p != null) D.drag.trade.move(p); draw(); return; }
    const { d, h, start, orig } = D.drag; D.drag.moved = true;
    const pt = ptAt(x, y, h >= 0 && D.magnet); if (pt.t == null) return;
    const dl = Math.round(t2l(pt.t) - t2l(start.t)), dp = pt.p - start.p;
    if (h < 0) { d.pts = orig.pts.map(p => ({ t: l2t(Math.round(t2l(p.t)) + dl), p: p.p + dp })); }
    else if (d.type === 'long' || d.type === 'short') {
      if (h === 0) { d.pts[0] = { t: pt.t, p: pt.p }; d.pts[2].t = pt.t; }
      else if (h === 1) d.pts[1].p = pt.p; else if (h === 2) d.pts[2].p = pt.p; else d.pts[1].t = pt.t;
    }
    else if (d.type === 'channel' && h === 2) { d.off = orig.off + dp; }
    else if ((d.type === 'rect' || d.type === 'measure') && h >= 2) { if (h === 2) { d.pts[0].t = pt.t; d.pts[1].p = pt.p; } else { d.pts[1].t = pt.t; d.pts[0].p = pt.p; } }
    else d.pts[h] = pt;
    draw(); return;
  }
  if (inPane(x, y) && D.tool === 'cursor') { const h = extraHit(x, y) ? { h: -2 } : hitAny(x, y); wrap.style.cursor = h ? (h.h >= 0 ? 'grab' : h.h === -2 ? 'ns-resize' : 'pointer') : ''; }
}
function onUp(e) {
  if (D.creating) {
    const c = D.creating; if (c.brush) { D.list.push(c.d); D.sel = c.d; D.creating = null; saveDrawings(); showProps(); if (!D.stay) setTool('cursor'); draw(); return; }
    const [x, y] = local(e); if (Math.hypot(x - c.x, y - c.y) > 6 && c.stage === 1) advance();
    return;
  }
  if (D.drag) {
    if (D.drag.trade) D.drag.trade.done();
    else if (!D.drag.moved) D.undo.pop(); else saveDrawings();
    D.drag = null; chart.applyOptions({ handleScroll: true, handleScale: true }); draw();
  }
}
wrap.addEventListener('mousedown', onDown, true);
wrap.addEventListener('touchstart', onDown, { capture: true, passive: false });
window.addEventListener('mousemove', onMove);
window.addEventListener('touchmove', e => { if (D.drag || D.creating) onMove(e); }, { passive: false });
window.addEventListener('mouseup', onUp);
window.addEventListener('touchend', onUp);
wrap.addEventListener('dblclick', e => { const [x, y] = local(e); const h = hitAny(x, y); if (h && h.d.type === 'text') { e.stopPropagation(); editText(h.d); } }, true);
wrap.addEventListener('contextmenu', e => { if (D.creating) { e.preventDefault(); D.creating = null; chart.applyOptions({ handleScroll: true, handleScale: true }); draw(); } });
