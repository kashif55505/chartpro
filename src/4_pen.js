// ------------------------------------------------------------------ Epic-Pen style screen ink (top bar "Draw" button, Alt+D)
// A transparent ink layer over the whole window with a floating vertical toolbar. Everything is drag-to-draw:
// pen, highlighter, eraser, line, arrow, rectangle, ellipse, text; size, colours, undo/redo, clear, hide ink,
// cursor mode (click through to the chart), whiteboard / blackboard, screenshot and copy.
// Ink stays where it is drawn on the screen (like Epic Pen); chart-anchored drawings remain in the left sidebar.
{
const P = { open: false, tool: 'pen', color: store.get('inkColor', '#f23645'), size: store.get('inkSize', 4), hidden: false, board: '', strokes: [], redo: [], undoStack: [], cur: null };
const SIZES = [2, 4, 6, 10, 16];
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
  undo: SVG('<path d="M8 11h10a5 5 0 010 10h-4M8 11l4-4M8 11l4 4"/>'),
  redo: SVG('<path d="M20 11H10a5 5 0 000 10h4M20 11l-4-4M20 11l-4 4"/>'),
  clear: SVG('<path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15M12 12v7M16 12v7"/>'),
  board: SVG('<rect x="4" y="5" width="20" height="14" rx="1"/><path d="M10 23l4-4 4 4"/>'),
  shot: SVG('<path d="M4 9h5l2-3h6l2 3h5v13H4z"/><circle cx="14" cy="15" r="4"/>'),
  copy: SVG('<rect x="7" y="6" width="14" height="18" rx="2"/><path d="M11 6V4h6v2M10 12h8M10 16h8M10 20h5"/>'),
};
const TITLES = { pen: 'Pen (P)', hl: 'Highlighter (H)', eraser: 'Eraser — drag over ink to erase (E)', line: 'Line (L)', arrow: 'Arrow (A)', rect: 'Rectangle (R)', ellipse: 'Ellipse (O)', text: 'Text (T)' };
const DRAW_TOOLS = ['pen', 'hl', 'eraser', 'line', 'arrow', 'rect', 'ellipse', 'text'];

const layer = document.createElement('canvas'); layer.id = 'inkLayer'; document.body.appendChild(layer);
const ix = layer.getContext('2d');
const bar = $('#penBar');
function sizeLayer() { const d = window.devicePixelRatio || 1; layer.width = innerWidth * d; layer.height = innerHeight * d; ix.setTransform(d, 0, 0, d, 0, 0); paint(); }
addEventListener('resize', () => { if (P.open) sizeLayer(); placeBar(); });

const fontOf = s => `600 ${12 + s.size * 2}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif`;
function shapePath(s) {
  const a = s.pts[0], b = s.pts[s.pts.length - 1];
  ix.beginPath();
  if (s.type === 'line' || s.type === 'arrow') { ix.moveTo(a[0], a[1]); ix.lineTo(b[0], b[1]); }
  else if (s.type === 'rect') ix.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  else if (s.type === 'ellipse') ix.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(1, Math.abs(b[0] - a[0]) / 2), Math.max(1, Math.abs(b[1] - a[1]) / 2), 0, 0, Math.PI * 2);
  else s.pts.forEach((p, i) => i ? ix.lineTo(p[0], p[1]) : ix.moveTo(p[0], p[1]));
}
function paintStroke(s) {
  ix.save(); ix.lineCap = 'round'; ix.lineJoin = 'round'; ix.strokeStyle = s.color; ix.fillStyle = s.color; ix.lineWidth = s.size;
  if (s.type === 'text') { ix.font = fontOf(s); ix.textBaseline = 'top'; String(s.text).split('\n').forEach((l, i) => ix.fillText(l, s.pts[0][0], s.pts[0][1] + i * (16 + s.size * 2))); ix.restore(); return; }
  if (s.type === 'hl') { ix.globalAlpha = .38; ix.lineWidth = s.size * 4; }
  shapePath(s); ix.stroke();
  if (s.type === 'arrow') { const a = s.pts[0], b = s.pts[s.pts.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 10 + s.size * 2.5; ix.beginPath(); ix.moveTo(b[0], b[1]); ix.lineTo(b[0] - L * Math.cos(an - .45), b[1] - L * Math.sin(an - .45)); ix.lineTo(b[0] - L * Math.cos(an + .45), b[1] - L * Math.sin(an + .45)); ix.closePath(); ix.fill(); }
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
  if (s.type === 'rect') pts = [a, [b[0], a[1]], b, [a[0], b[1]], a];
  if (s.type === 'ellipse') { pts = []; for (let i = 0; i <= 36; i++) { const t = i / 36 * Math.PI * 2; pts.push([(a[0] + b[0]) / 2 + Math.abs(b[0] - a[0]) / 2 * Math.cos(t), (a[1] + b[1]) / 2 + Math.abs(b[1] - a[1]) / 2 * Math.sin(t)]); } }
  if (s.type === 'line' || s.type === 'arrow') pts = [a, b];
  const tol = r + (s.type === 'hl' ? s.size * 2 : s.size / 2);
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
  if (P.cur.type === 'pen' || P.cur.type === 'hl') {
    if (e.shiftKey) P.cur.pts = [P.cur.pts[0], [x, y]];
    else { const l = P.cur.pts[P.cur.pts.length - 1]; if (Math.hypot(l[0] - x, l[1] - y) > 1.5) P.cur.pts.push([x, y]); }
  } else { let px = x, py = y; if (e.shiftKey && (P.cur.type === 'rect' || P.cur.type === 'ellipse')) { const a = P.cur.pts[0], d = Math.max(Math.abs(x - a[0]), Math.abs(y - a[1])); px = a[0] + Math.sign(x - a[0]) * d; py = a[1] + Math.sign(y - a[1]) * d; } P.cur.pts[1] = [px, py]; }
  paint();
}, true);
function endStroke() {
  if (erasing) { if (erasing.hit) { P.redo = []; P.undoStack.push({ kind: 'set', before: erasing.before }); } erasing = null; return; }
  const s = P.cur; P.cur = null; if (!s) return;
  const a = s.pts[0], b = s.pts[s.pts.length - 1];
  if (!(s.type === 'pen' || s.type === 'hl') && Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) { paint(); return; }
  P.strokes.push(s); P.undoStack.push({ kind: 'add' }); P.redo = []; paint();
}
addEventListener('pointerup', e => { if (P.cur || erasing) { e.stopImmediatePropagation(); endStroke(); } }, true); addEventListener('pointercancel', endStroke, true);
function eraseAt(x, y) { const r = Math.max(6, P.size * 2); const keep = P.strokes.filter(s => !nearStroke(s, x, y, r)); if (keep.length !== P.strokes.length) { P.strokes = keep; erasing.hit = true; paint(); } }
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
function renderBar() {
  const b = (id, icon, title, on, extra = '') => `<button data-p="${id}" class="${on ? 'on' : ''}" title="${esc(title)}">${icon}${extra}</button>`;
  bar.innerHTML = `<button class="pgrip" data-p="close" title="Drag to move · click to close">${IC.logo}</button>`
    + b('hide', P.hidden ? IC.eyeoff : IC.eye, P.hidden ? 'Show ink' : 'Hide ink', P.hidden)
    + b('cursor', IC.cursor, 'Cursor — use the chart, ink stays (Esc)', P.tool === 'cursor') + '<div class="psep"></div>'
    + DRAW_TOOLS.map(t => b(t, IC[t], TITLES[t], P.tool === t, (t === 'pen' || t === 'hl') ? `<i class="pdot" style="background:${P.color}"></i>` : '')).join('')
    + `<button data-p="size" title="Size ${P.size} (click to change)"><span class="psize"><i style="width:${3 + P.size * 1.3}px;height:${3 + P.size * 1.3}px;background:${P.color}"></i></span></button><div class="psep"></div>`
    + b('undo', IC.undo, 'Undo (Ctrl+Z)', false) + b('redo', IC.redo, 'Redo (Ctrl+Y)', false) + b('clear', IC.clear, 'Clear all ink (Delete)', false)
    + b('board', IC.board, P.board === 'white' ? 'Blackboard' : P.board === 'black' ? 'Back to the chart' : 'Whiteboard', !!P.board)
    + `<button data-p="color" title="More colours"><span class="pcol" style="background:${P.color}"></span></button>`
    + b('shot', IC.shot, 'Save screenshot with ink', false) + b('copy', IC.copy, 'Copy screenshot with ink', false)
    + `<div class="pswatch">${SWATCHES.map(c => `<span data-c="${c}" class="${c === P.color ? 'on' : ''}" style="background:${c}"></span>`).join('')}</div>`;
  $('#penBtn').classList.toggle('on', P.open);
}
function placeBar() {
  if (!P.open) return; const pos = store.get('inkPos', null);
  let x = pos ? pos[0] : 70, y = pos ? pos[1] : 60; x = Math.max(0, Math.min(x, innerWidth - bar.offsetWidth)); y = Math.max(52, Math.min(y, innerHeight - bar.offsetHeight - 4));   // never over the top bar
  bar.style.left = Math.round(x) + 'px'; bar.style.top = Math.round(y) + 'px';
}
function openPen(open = !P.open) {
  P.open = open; if (bar.parentNode !== document.body) document.body.appendChild(bar);
  bar.classList.toggle('hidden', !open); layer.classList.toggle('on', open); if (!open) delete document.body.dataset.ink;
  if (open) { sizeLayer(); setInkTool(P.tool === 'cursor' ? 'pen' : P.tool); } else { P.board = ''; document.querySelector('.inkText')?.remove(); }
  renderBar(); placeBar(); paint();
}
window.openPen = openPen;
window.inkPassThrough = () => { if (P.open && P.tool !== 'cursor') setInkTool('cursor'); };   // chart tools and screen ink never mix
function setColor(c) { P.color = c; store.set('inkColor', c); if (P.tool === 'cursor' || P.tool === 'eraser') setInkTool('pen'); else renderBar(); }
async function captureInk() {
  if (window.chartproApp && window.chartproApp.capture) { bar.style.visibility = 'hidden'; await new Promise(r => setTimeout(r, 80)); try { return await window.chartproApp.capture(); } finally { bar.style.visibility = ''; } }
  const c = chart.takeScreenshot(), x = c.getContext('2d'), k = c.width / chartEl.clientWidth, r = chartEl.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  x.drawImage(ov, 0, 0, G.W * k, G.H * k); x.drawImage(layer, r.left * d, r.top * d, r.width * d, r.height * d, 0, 0, c.width, c.height); return c.toDataURL('image/png');
}
bar.addEventListener('click', async e => {
  const sw = e.target.closest('[data-c]'); if (sw) return setColor(sw.dataset.c);
  const t = e.target.closest('[data-p]'); if (!t || P.dragged) return; const a = t.dataset.p;
  if (a === 'close') return openPen(false);
  if (DRAW_TOOLS.includes(a) || a === 'cursor') return setInkTool(a);
  if (a === 'hide') { P.hidden = !P.hidden; if (P.hidden) setInkTool('cursor'); else renderBar(); return paint(); }
  if (a === 'size') { P.size = SIZES[(SIZES.indexOf(P.size) + 1) % SIZES.length]; store.set('inkSize', P.size); return renderBar(); }
  if (a === 'undo') return undoInk(); if (a === 'redo') return redoInk(); if (a === 'clear') return clearInk();
  if (a === 'board') { P.board = P.board === '' ? 'white' : P.board === 'white' ? 'black' : ''; if (P.tool === 'cursor' && P.board) setInkTool('pen'); renderBar(); return paint(); }
  if (a === 'color') { const r = t.getBoundingClientRect(); return colorMenu(r.right + 6, r.top, P.color, c => setColor(toHex(c)), false); }
  if (a === 'shot' || a === 'copy') {
    try {
      const url = await captureInk();
      if (a === 'shot') { const l = document.createElement('a'); l.href = url; l.download = `Gurleen-Trader_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`; l.click(); toast('Screenshot saved', 's'); }
      else { const blob = await (await fetch(url)).blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('Screenshot copied — paste it anywhere (Ctrl+V)', 's'); }
    } catch (err) { toast('Screenshot failed: ' + err.message, 'e'); }
  }
});
bar.addEventListener('pointerdown', e => {
  if (!e.target.closest('.pgrip')) return; e.preventDefault();
  const r = bar.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, sx = e.clientX, sy = e.clientY; P.dragged = false;
  const mv = ev => { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 3) P.dragged = true; if (!P.dragged) return; const x = Math.round(Math.max(0, Math.min(ev.clientX - dx, innerWidth - r.width))), y = Math.round(Math.max(0, Math.min(ev.clientY - dy, innerHeight - r.height))); bar.style.left = x + 'px'; bar.style.top = y + 'px'; store.set('inkPos', [x, y]); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); setTimeout(() => P.dragged = false, 0); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
});
$('#penBtn').onclick = () => openPen();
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
  const map = { p: 'pen', h: 'hl', e: 'eraser', l: 'line', a: 'arrow', r: 'rect', o: 'ellipse', t: 'text' };
  if (!ctrl && !e.altKey && map[k]) { stop(); setInkTool(map[k]); }
}, true);
}
