// ------------------------------------------------------------------ Epic-Pen style screen ink (top bar "Draw" button, Alt+D)
// A transparent ink layer over the whole window with a floating vertical toolbar. Everything is drag-to-draw:
// pen, highlighter, eraser, line, arrow, rectangle, ellipse, text; size, colours, undo/redo, clear, hide ink,
// cursor mode (click through to the chart), whiteboard / blackboard, screenshot and copy.
// Ink stays where it is drawn on the screen (like Epic Pen); chart-anchored drawings remain in the left sidebar.
{
const P = { open: false, tool: 'pen', color: store.get('inkColor', '#f23645'), hidden: false, board: '', strokes: [], redo: [], undoStack: [], cur: null };
const SIZES = [1, 2, 3, 4, 6, 8, 10, 14, 18, 24];
// every tool keeps its own size, like Epic Pen
const SIZE_DEF = { pen: 3, marker: 8, hl: 6, eraser: 8, line: 3, arrow: 3, darrow: 3, dashed: 3, rect: 3, frect: 3, ellipse: 3, text: 4 };
P.sizes = Object.assign({}, SIZE_DEF, store.get('inkSizes', {}));
Object.defineProperty(P, 'size', { get: () => P.sizes[P.tool] || 3, set: v => { P.sizes[P.tool] = v; store.set('inkSizes', P.sizes); } });
// tools grouped like Epic Pen: each group button has a small arrow that opens the rest of its tools + its size
const GROUPS = [
  { id: 'gpen', tools: ['pen', 'marker', 'hl'] },
  { id: 'gerase', tools: ['eraser'], extra: [['clear', 'Clear all ink', 'Delete']] },
  { id: 'gline', tools: ['line', 'arrow', 'darrow', 'dashed'] },
  { id: 'gshape', tools: ['rect', 'frect', 'ellipse'] },
  { id: 'gtext', tools: ['text'] },
];
P.cur_ = store.get('inkGroupTool', {});
const SWATCHES = ['#f23645', '#ff9800', '#ffeb3b', '#4caf50', '#00bcd4', '#2962ff', '#e91e63', '#9c27b0', '#ffffff', '#131722'];
const SVG = p => `<svg viewBox="0 0 28 28"><g transform="translate(.5 .5)">${p}</g></svg>`;
const IC = {
  logo: SVG('<path d="M7 21l1.5-5L18 6.5l3.5 3.5L12 19.5z"/><path d="M16 8.5l3.5 3.5"/>'),
  eye: SVG('<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/>'),
  eyeoff: SVG('<path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/><path d="M5 23L23 5"/>'),
  cursor: SVG('<path d="M10 6v15l3.6-3.4 2.6 5.8 2.2-1-2.6-5.7H21z"/>'),
  pen: SVG('<path d="M7 21l1.5-5L18 6.5l3.5 3.5L12 19.5z"/><path d="M16 8.5l3.5 3.5M7 21l3.5-1.5"/>'),
  hl: SVG('<path d="M8 20l9-12 4 3-8 11-5-1zM17 7l2-2 4 3-2 2M5 23h9"/>'),
  eraser: SVG('<path d="M7 18l9.5-9.5a1.5 1.5 0 012 0l3 3a1.5 1.5 0 010 2L14 21H10z"/><path d="M12 13l5 5M10 21h13"/>'),
  line: SVG('<path d="M6 22L22 6"/>'),
  arrow: SVG('<path d="M6 22L21 7M14 7h7v7"/>'),
  rect: SVG('<rect x="5" y="7" width="18" height="14" rx="1"/>'),
  ellipse: SVG('<ellipse cx="14" cy="14" rx="10" ry="7"/>'),
  text: SVG('<path d="M8 7h12M14 7v15M11 22h6"/>'),
  marker: SVG('<path d="M9 19l8.5-12.5 4 2.8L13 21.5z"/><path d="M9 19l-2 4 6-1.5M6 24h16"/>'),
  darrow: SVG('<path d="M7 21L21 7M14 7h7v7M7 14v7h7"/>'),
  dashed: SVG('<path d="M6 22l3-3M12 16l3-3M18 10l4-4"/>'),
  frect: SVG('<rect x="5" y="7" width="18" height="14" rx="1" fill="currentColor" fill-opacity=".3"/>'),
  more: SVG('<circle cx="8" cy="14" r="1.5" fill="currentColor"/><circle cx="14" cy="14" r="1.5" fill="currentColor"/><circle cx="20" cy="14" r="1.5" fill="currentColor"/>'),
  undo: SVG('<path d="M8 11h10a5 5 0 010 10h-4M8 11l4-4M8 11l4 4"/>'),
  redo: SVG('<path d="M20 11H10a5 5 0 000 10h4M20 11l-4-4M20 11l-4 4"/>'),
  clear: SVG('<path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15M12 12v7M16 12v7"/>'),
  board: SVG('<rect x="4" y="5" width="20" height="14" rx="1"/><path d="M10 23l4-4 4 4"/>'),
  shot: SVG('<path d="M4 9h5l2-3h6l2 3h5v13H4z"/><circle cx="14" cy="15" r="4"/>'),
  copy: SVG('<rect x="7" y="6" width="14" height="18" rx="2"/><path d="M11 6V4h6v2M10 12h8M10 16h8M10 20h5"/>'),
};
const NAMES = { pen: ['Pen', 'P'], marker: ['Marker', 'M'], hl: ['Highlighter', 'H'], eraser: ['Eraser', 'E'], line: ['Line', 'L'], arrow: ['Arrow', 'A'], darrow: ['Double arrow', ''], dashed: ['Dashed line', ''], rect: ['Rectangle', 'R'], frect: ['Filled rectangle', ''], ellipse: ['Ellipse', 'O'], text: ['Text', 'T'] };
const TITLES = Object.fromEntries(Object.entries(NAMES).map(([k, [n, key]]) => [k, key ? `${n} (${key})` : n]));
const DRAW_TOOLS = Object.keys(NAMES);

const layer = document.createElement('canvas'); layer.id = 'inkLayer'; document.body.appendChild(layer);
const ix = layer.getContext('2d');
const bar = $('#penBar');
function sizeLayer() { const d = window.devicePixelRatio || 1; layer.width = innerWidth * d; layer.height = innerHeight * d; ix.setTransform(d, 0, 0, d, 0, 0); paint(); }
addEventListener('resize', () => { if (P.open) sizeLayer(); placeBar(); });

const fontOf = s => `600 ${12 + s.size * 2}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif`;
function shapePath(s) {
  const a = s.pts[0], b = s.pts[s.pts.length - 1];
  ix.beginPath();
  if (['line', 'arrow', 'darrow', 'dashed'].includes(s.type)) { ix.moveTo(a[0], a[1]); ix.lineTo(b[0], b[1]); }
  else if (s.type === 'rect' || s.type === 'frect') ix.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  else if (s.type === 'ellipse') ix.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(1, Math.abs(b[0] - a[0]) / 2), Math.max(1, Math.abs(b[1] - a[1]) / 2), 0, 0, Math.PI * 2);
  else s.pts.forEach((p, i) => i ? ix.lineTo(p[0], p[1]) : ix.moveTo(p[0], p[1]));
}
function paintStroke(s) {
  ix.save(); ix.lineCap = 'round'; ix.lineJoin = 'round'; ix.strokeStyle = s.color; ix.fillStyle = s.color; ix.lineWidth = s.size;
  if (s.type === 'text') { ix.font = fontOf(s); ix.textBaseline = 'top'; String(s.text).split('\n').forEach((l, i) => ix.fillText(l, s.pts[0][0], s.pts[0][1] + i * (16 + s.size * 2))); ix.restore(); return; }
  if (s.type === 'hl') { ix.globalAlpha = .38; ix.lineWidth = s.size * 3; ix.lineCap = 'butt'; }
  if (s.type === 'marker') { ix.globalAlpha = .9; ix.lineCap = 'square'; }
  if (s.type === 'dashed') ix.setLineDash([s.size * 3, s.size * 2.5]);
  shapePath(s);
  if (s.type === 'frect') { ix.save(); ix.globalAlpha = .22; ix.fill(); ix.restore(); }
  ix.stroke(); ix.setLineDash([]);
  const head = (b, a) => { const an = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 9 + s.size * 2.2; ix.beginPath(); ix.moveTo(b[0], b[1]); ix.lineTo(b[0] - L * Math.cos(an - .45), b[1] - L * Math.sin(an - .45)); ix.lineTo(b[0] - L * Math.cos(an + .45), b[1] - L * Math.sin(an + .45)); ix.closePath(); ix.fill(); };
  if (s.type === 'arrow' || s.type === 'darrow') { const a = s.pts[0], b = s.pts[s.pts.length - 1]; head(b, a); if (s.type === 'darrow') head(a, b); }
  ix.restore();
}
function paint() {
  ix.clearRect(0, 0, innerWidth, innerHeight);
  if (!P.open) return;
  if (P.board) { ix.fillStyle = P.board === 'white' ? '#ffffff' : '#1e2a24'; ix.fillRect(0, 0, innerWidth, innerHeight); }
  if (P.hidden) return;
  P.strokes.forEach(paintStroke); if (P.cur) paintStroke(P.cur);
}
function nearStroke(s, x, y, r) {
  if (s.type === 'text') { ix.font = fontOf(s); const lines = String(s.text).split('\n'), w = Math.max(...lines.map(l => ix.measureText(l).width)), h = lines.length * (16 + s.size * 2); return x >= s.pts[0][0] - r && x <= s.pts[0][0] + w + r && y >= s.pts[0][1] - r && y <= s.pts[0][1] + h + r; }
  let pts = s.pts; const a = pts[0], b = pts[pts.length - 1];
  if (s.type === 'rect' || s.type === 'frect') pts = [a, [b[0], a[1]], b, [a[0], b[1]], a];
  if (s.type === 'ellipse') { pts = []; for (let i = 0; i <= 36; i++) { const t = i / 36 * Math.PI * 2; pts.push([(a[0] + b[0]) / 2 + Math.abs(b[0] - a[0]) / 2 * Math.cos(t), (a[1] + b[1]) / 2 + Math.abs(b[1] - a[1]) / 2 * Math.sin(t)]); } }
  if (['line', 'arrow', 'darrow', 'dashed'].includes(s.type)) pts = [a, b];
  const tol = r + (s.type === 'hl' ? s.size * 1.5 : s.size / 2);
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[i + 1] || p, dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy; let t = L ? ((x - p[0]) * dx + (y - p[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - (p[0] + t * dx), y - (p[1] + t * dy)) <= tol) return true; }
  return false;
}

let erasing = null;
// The ink layer never blocks the app: it only paints. Pen strokes start only on the chart area itself;
// the top bar, sidebar, watchlist, toolbars, menus and buttons keep working while the pen is on.
const UI_SEL = 'button,a,input,select,textarea,label,[role=button],[data-a],.menu,#dtb,#favBar,#penBar,#top,#tools,#panel,#legends,#textEdit,.inkText';
const inkOn = () => P.open && P.tool !== 'cursor' && !P.hidden;
function inkTarget(e) {
  if (!inkOn() || e.button !== 0) return false;
  if (P.board) return !e.target.closest('#penBar,.inkText');                  // whiteboard/blackboard covers the screen
  const ch = document.getElementById('chartArea'); return !!(ch && ch.contains(e.target)) && !e.target.closest(UI_SEL);
}
document.addEventListener('pointerdown', e => {
  if (!inkTarget(e)) return; e.preventDefault(); e.stopImmediatePropagation();
  if (fly) return penFlyClose();                                      // first click outside just closes the pen menu
  if (!$('#menu').classList.contains('hidden')) return closeMenu();   // first click outside just closes an open menu
  const x = e.clientX, y = e.clientY;
  if (P.tool === 'text') return addText(x, y);
  if (P.tool === 'eraser') { erasing = { before: P.strokes.slice(), hit: false }; eraseAt(x, y); return; }
  P.cur = { type: P.tool, color: P.color, size: P.size, pts: [[x, y], [x, y]] }; paint();
}, true);
['mousedown', 'click', 'dblclick', 'contextmenu'].forEach(t => document.addEventListener(t, e => { if (inkTarget(e) || (t === 'click' && (P.cur || erasing))) { e.stopImmediatePropagation(); if (t !== 'click') e.preventDefault(); } }, true));
addEventListener('pointermove', e => {
  if (!P.open) return; const x = e.clientX, y = e.clientY;
  if (erasing) { e.stopImmediatePropagation(); return eraseAt(x, y); }
  if (!P.cur) return; e.stopImmediatePropagation();
  if (['pen', 'hl', 'marker'].includes(P.cur.type)) {
    if (e.shiftKey) P.cur.pts = [P.cur.pts[0], [x, y]];
    else { const l = P.cur.pts[P.cur.pts.length - 1]; if (Math.hypot(l[0] - x, l[1] - y) > 1.5) P.cur.pts.push([x, y]); }
  } else { let px = x, py = y; if (e.shiftKey && (P.cur.type === 'rect' || P.cur.type === 'ellipse')) { const a = P.cur.pts[0], d = Math.max(Math.abs(x - a[0]), Math.abs(y - a[1])); px = a[0] + Math.sign(x - a[0]) * d; py = a[1] + Math.sign(y - a[1]) * d; } P.cur.pts[1] = [px, py]; }
  paint();
}, true);
function endStroke() {
  if (erasing) { if (erasing.hit) { P.redo = []; P.undoStack.push({ kind: 'set', before: erasing.before }); } erasing = null; return; }
  const s = P.cur; P.cur = null; if (!s) return;
  const a = s.pts[0], b = s.pts[s.pts.length - 1];
  if (!['pen', 'hl', 'marker'].includes(s.type) && Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) { paint(); return; }
  P.strokes.push(s); P.undoStack.push({ kind: 'add' }); P.redo = []; paint();
}
addEventListener('pointerup', e => { if (P.cur || erasing) { e.stopImmediatePropagation(); endStroke(); } }, true); addEventListener('pointercancel', endStroke, true);
function eraseAt(x, y) { const r = Math.max(4, P.sizes.eraser * 1.2); const keep = P.strokes.filter(s => !nearStroke(s, x, y, r)); if (keep.length !== P.strokes.length) { P.strokes = keep; erasing.hit = true; paint(); } }
function addText(x, y) {
  const inp = document.createElement('textarea'); inp.className = 'inkText'; inp.rows = 1; inp.placeholder = 'Type, then Enter';
  Object.assign(inp.style, { left: x + 'px', top: y + 'px', color: P.color, fontSize: (12 + P.size * 2) + 'px' }); document.body.appendChild(inp); setTimeout(() => inp.focus(), 0);
  let fin = false;
  const done = ok => { if (fin) return; fin = true; const v = inp.value.replace(/\s+$/, ''); inp.remove(); if (ok && v) { P.strokes.push({ type: 'text', text: v, color: P.color, size: P.size, pts: [[x, y]] }); P.undoStack.push({ kind: 'add' }); P.redo = []; paint(); } };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') done(false); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); done(true); } });
  inp.addEventListener('blur', () => done(true));
}
function undoInk() { const u = P.undoStack.pop(); if (!u) return; if (u.kind === 'add') P.redo.push({ kind: 'add', s: P.strokes.pop() }); else { P.redo.push({ kind: 'set', before: P.strokes.slice() }); P.strokes = u.before; } paint(); }
function redoInk() { const r = P.redo.pop(); if (!r) return; if (r.kind === 'add') { P.strokes.push(r.s); P.undoStack.push({ kind: 'add' }); } else { P.undoStack.push({ kind: 'set', before: P.strokes.slice() }); P.strokes = r.before; } paint(); }
function clearInk() { if (!P.strokes.length) return; P.undoStack.push({ kind: 'set', before: P.strokes.slice() }); P.redo = []; P.strokes = []; paint(); }

function setInkTool(t) { P.tool = t; if (P.hidden && t !== 'cursor') P.hidden = false; if (P.open && t !== 'cursor') document.body.dataset.ink = t; else delete document.body.dataset.ink; renderBar(); paint(); }
const groupOf = t => GROUPS.find(g => g.tools.includes(t));
function renderBar() {
  const b = (id, icon, title, on, extra = '') => `<button data-p="${id}" class="${on ? 'on' : ''}" title="${esc(title)}">${icon}${extra}</button>`;
  const grp = g => { const t = g.tools.includes(P.tool) ? P.tool : (P.cur_[g.id] && g.tools.includes(P.cur_[g.id]) ? P.cur_[g.id] : g.tools[0]);
    return `<button data-p="${t}" data-g="${g.id}" class="${P.tool === t ? 'on' : ''}" title="${esc(TITLES[t])} · size ${P.sizes[t]}">${IC[t]}${['pen', 'marker', 'hl'].includes(t) ? `<i class="pdot" style="background:${P.color}"></i>` : ''}<i class="parr" data-fly="${g.id}" title="More tools and size"></i></button>`; };
  bar.innerHTML = `<button class="pgrip" data-p="close" title="Drag to move · click to close">${IC.logo}</button>`
    + b('cursor', IC.cursor, 'Cursor — use the chart, ink stays (Esc)', P.tool === 'cursor')
    + GROUPS.map(grp).join('') + '<div class="psep"></div>'
    + `<button data-p="color" title="Colour"><span class="pcol" style="background:${P.color}"></span><i class="parr"></i></button>`
    + b('undo', IC.undo, 'Undo (Ctrl+Z)', false) + b('redo', IC.redo, 'Redo (Ctrl+Y)', false) + b('clearall', IC.clear, 'Delete all ink (Delete)', false)
    + `<button data-p="more" title="More: hide ink, whiteboard, screenshot">${IC.more}<i class="parr"></i></button><div class="presz" title="Drag to make the bar bigger or smaller"></div>`;
  $('#penBtn').classList.toggle('on', P.open);
}
// flyout next to the bar
let fly = null;
let flyKey = '';
function penFlyClose() { if (fly) { fly.remove(); fly = null; } flyKey = ''; }
function penFlyOpen(anchor, html, onClick, key = '') {
  if (key && flyKey === key) return penFlyClose();             // same arrow again = close it
  penFlyClose(); flyKey = key; fly = document.createElement('div'); fly.className = 'pfly'; fly.innerHTML = html; document.body.appendChild(fly);
  const r = anchor.getBoundingClientRect(), br = bar.getBoundingClientRect(), w = fly.offsetWidth, h = fly.offsetHeight;
  fly.style.left = (br.right + 6 + w > innerWidth ? br.left - w - 6 : br.right + 6) + 'px'; fly.style.top = Math.max(6, Math.min(r.top - 4, innerHeight - h - 6)) + 'px';
  fly.addEventListener('click', e => { e.stopPropagation(); onClick(e); });
}
document.addEventListener('pointerdown', e => { if (fly && !e.target.closest('.pfly,#penBar')) penFlyClose(); }, true);
const sizeRow = t => `<div class="pfh">Size · ${NAMES[t][0]}</div><div class="pfsz">${SIZES.map(z => `<span data-z="${z}" class="${P.sizes[t] === z ? 'on' : ''}" title="${z}px"><i style="width:${Math.min(22, 2 + z)}px;height:${Math.min(22, 2 + z)}px;background:${t === 'eraser' ? 'var(--tx)' : P.color}"></i></span>`).join('')}</div>`;
function groupFly(btn, gid) {
  const g = GROUPS.find(x => x.id === gid), cur = g.tools.includes(P.tool) ? P.tool : (P.cur_[gid] || g.tools[0]);
  const html = () => g.tools.map(t => `<div class="pfi ${t === cur ? 'on' : ''}" data-t="${t}">${IC[t]}<span>${NAMES[t][0]}</span><kbd>${NAMES[t][1]}</kbd></div>`).join('')
    + (g.extra || []).map(([id, n, k]) => `<div class="pfi" data-x="${id}">${IC.clear}<span>${n}</span><kbd>${k}</kbd></div>`).join('') + '<div class="pfs"></div>' + sizeRow(cur);
  penFlyOpen(btn, html(), e => {
    const t = e.target.closest('[data-t]'), z = e.target.closest('[data-z]'), x = e.target.closest('[data-x]');
    if (t) { P.cur_[gid] = t.dataset.t; store.set('inkGroupTool', P.cur_); setInkTool(t.dataset.t); penFlyClose(); }
    if (x && x.dataset.x === 'clear') { clearInk(); penFlyClose(); }
    if (z) { P.sizes[cur] = +z.dataset.z; store.set('inkSizes', P.sizes); if (P.tool !== cur) setInkTool(cur); else renderBar(); fly.querySelectorAll('[data-z]').forEach(el => el.classList.toggle('on', el === z)); }
  }, gid);
}
function placeBar() {
  if (!P.open) return; const pos = store.get('inkPos', null);
  let x = pos ? pos[0] : 70, y = pos ? pos[1] : 60; const k = P.scale || 1; x = Math.max(0, Math.min(x, innerWidth - bar.offsetWidth * k)); y = Math.max(52, Math.min(y, innerHeight - bar.offsetHeight * k - 4));   // never over the top bar
  bar.style.left = Math.round(x) + 'px'; bar.style.top = Math.round(y) + 'px';
}
function openPen(open = !P.open) {
  P.open = open; if (bar.parentNode !== document.body) document.body.appendChild(bar);
  if (!open) penFlyClose(); bar.classList.toggle('hidden', !open); layer.classList.toggle('on', open); if (!open) delete document.body.dataset.ink;
  if (open) { sizeLayer(); setInkTool(P.tool === 'cursor' ? 'pen' : P.tool); } else { P.board = ''; document.querySelector('.inkText')?.remove(); }
  renderBar(); placeBar(); paint();
}
window.openPen = openPen;
window.inkPassThrough = () => { if (P.open && P.tool !== 'cursor') setInkTool('cursor'); };   // chart tools and screen ink never mix
function setColor(c) { P.color = c; store.set('inkColor', c); if (P.tool === 'cursor' || P.tool === 'eraser') setInkTool(P.cur_.gpen || 'pen'); else renderBar(); }
async function captureInk() {
  if (window.chartproApp && window.chartproApp.capture) { bar.style.visibility = 'hidden'; await new Promise(r => setTimeout(r, 80)); try { return await window.chartproApp.capture(); } finally { bar.style.visibility = ''; } }
  const c = chart.takeScreenshot(), x = c.getContext('2d'), k = c.width / chartEl.clientWidth, r = chartEl.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  x.drawImage(ov, 0, 0, G.W * k, G.H * k); x.drawImage(layer, r.left * d, r.top * d, r.width * d, r.height * d, 0, 0, c.width, c.height); return c.toDataURL('image/png');
}
async function shoot(a) {
    try {
      const url = await captureInk();
      if (a === 'shot') { const l = document.createElement('a'); l.href = url; l.download = `Gurleen-Trader_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`; l.click(); toast('Screenshot saved', 's'); }
      else { const blob = await (await fetch(url)).blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('Screenshot copied — paste it anywhere (Ctrl+V)', 's'); }
    } catch (err) { toast('Screenshot failed: ' + err.message, 'e'); }
  }
bar.addEventListener('click', async e => {
  const t = e.target.closest('[data-p]'); if (!t || P.dragged) return; const a = t.dataset.p;
  if (e.target.closest('.parr') && t.dataset.g) return groupFly(t, t.dataset.g);
  if (t.dataset.g) { penFlyClose(); return setInkTool(a); }                                  // the tool itself only selects; its arrow opens the menu
  if (a === 'more') return penFlyOpen(t, `<div class="pfi" data-m="hide">${P.hidden ? IC.eye : IC.eyeoff}<span>${P.hidden ? 'Show ink' : 'Hide ink'}</span></div><div class="pfi ${P.board === 'white' ? 'on' : ''}" data-m="white">${IC.board}<span>Whiteboard</span></div><div class="pfi ${P.board === 'black' ? 'on' : ''}" data-m="black">${IC.board}<span>Blackboard</span></div><div class="pfs"></div><div class="pfi" data-m="shot">${IC.shot}<span>Save screenshot</span></div><div class="pfi" data-m="copy">${IC.copy}<span>Copy screenshot</span></div><div class="pfs"></div><div class="pfi" data-m="clear">${IC.clear}<span>Clear all ink</span><kbd>Delete</kbd></div>`, async ev => {
    const m = ev.target.closest('[data-m]'); if (!m) return; const v = m.dataset.m; penFlyClose();
    if (v === 'hide') { P.hidden = !P.hidden; if (P.hidden) setInkTool('cursor'); else renderBar(); return paint(); }
    if (v === 'white' || v === 'black') { P.board = P.board === v ? '' : v; if (P.tool === 'cursor' && P.board) setInkTool('pen'); renderBar(); return paint(); }
    if (v === 'clear') return clearInk();
    if (v === 'shot' || v === 'copy') return shoot(v);
  }, 'more');
  if (a === 'color') return penFlyOpen(t, `<div class="pfh">Colour</div><div class="pfc">${SWATCHES.map(c => `<span data-c="${c}" class="${c === P.color ? 'on' : ''}" style="background:${c}"></span>`).join('')}</div><div class="pfs"></div><div class="pfi" data-c="custom"><span class="pcol" style="background:${P.color};width:16px;height:16px"></span><span>Custom colour…</span></div>`, ev => {
    const c = ev.target.closest('[data-c]'); if (!c) return;
    if (c.dataset.c === 'custom') { const r = t.getBoundingClientRect(); penFlyClose(); return colorMenu(r.right + 6, r.top, P.color, v => setColor(toHex(v)), false); }
    setColor(c.dataset.c); penFlyClose();
  }, 'color');
  penFlyClose();
  if (a === 'close') return openPen(false);
  if (DRAW_TOOLS.includes(a) || a === 'cursor') return setInkTool(a);
  if (a === 'undo') return undoInk(); if (a === 'redo') return redoInk(); if (a === 'clearall') { clearInk(); return toast('All ink deleted — Ctrl+Z to undo'); }
});
bar.addEventListener('pointerdown', e => {
  if (!e.target.closest('.pgrip')) return; e.preventDefault();
  const r = bar.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, sx = e.clientX, sy = e.clientY; P.dragged = false;
  const mv = ev => { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 3) P.dragged = true; if (!P.dragged) return; const x = Math.round(Math.max(0, Math.min(ev.clientX - dx, innerWidth - r.width))), y = Math.round(Math.max(0, Math.min(ev.clientY - dy, innerHeight - r.height))); bar.style.left = x + 'px'; bar.style.top = y + 'px'; store.set('inkPos', [x, y]); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); setTimeout(() => P.dragged = false, 0); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
});
$('#penBtn').onclick = () => openPen();
// drag the bar's bottom / right border to make it smaller or bigger (only the size changes)
P.scale = store.get('inkScale', 1);
function applyScale() { bar.style.transformOrigin = '0 0'; bar.style.transform = P.scale === 1 ? '' : `scale(${P.scale})`; bar.style.maxHeight = `calc((100vh - 58px) / ${P.scale})`; }
applyScale();
bar.addEventListener('pointerdown', e => {
  const edge = e.target.closest('.presz'), r = bar.getBoundingClientRect(), nearRight = r.right - e.clientX < 5;
  if (!edge && !nearRight) return; e.preventDefault(); e.stopPropagation();
  const sx = e.clientX, sy = e.clientY, s0 = P.scale, h0 = r.height, w0 = r.width;
  const mv = ev => { const k = edge ? (h0 + ev.clientY - sy) / h0 : 1 + (ev.clientX - sx) / (w0 * 4); P.scale = Math.round(Math.max(.6, Math.min(1.6, s0 * k)) * 100) / 100; applyScale(); placeBar(); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); store.set('inkScale', P.scale); P.dragged = true; setTimeout(() => P.dragged = false, 0); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
}, true);
bar.addEventListener('pointermove', e => { if (e.target.closest('.presz')) return; const r = bar.getBoundingClientRect(); bar.style.cursor = r.right - e.clientX < 5 ? 'ew-resize' : ''; });
document.addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.altKey && e.code === 'KeyD') { e.preventDefault(); e.stopImmediatePropagation(); return openPen(); }
  if (!P.open) return;
  const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  const busy = [...document.querySelectorAll('#modal:not(.hidden), .menu:not(.hidden), #textEdit:not(.hidden)')].some(el => el.getClientRects().length);
  if (e.key === 'Escape' && busy) return;           // let the dialog / menu close first
  if (e.key === 'Escape') { stop(); return P.tool === 'cursor' ? openPen(false) : setInkTool('cursor'); }
  if (P.tool === 'cursor') return;                                    // cursor mode: the chart's own shortcuts work
  if (ctrl && k === 'z') { stop(); return e.shiftKey ? redoInk() : undoInk(); }
  if (ctrl && k === 'y') { stop(); return redoInk(); }
  if (e.key === 'Delete') { stop(); return clearInk(); }
  const map = { p: 'pen', m: 'marker', h: 'hl', e: 'eraser', l: 'line', a: 'arrow', r: 'rect', o: 'ellipse', t: 'text' };
  if (!ctrl && !e.altKey && map[k]) { stop(); setInkTool(map[k]); }
}, true);
}
