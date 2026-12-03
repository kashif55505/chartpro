// ------------------------------------------------------------------ drawing pen panel (top bar "Draw" button)
// A floating, draggable toolbar for quick freehand marking on the chart: pen, highlighter, eraser, line,
// arrow, text, size, colours, undo, clear, snapshot and copy. Everything drawn sticks to the chart like any drawing.
{
D.penColor = store.get('penColor', '#f23645'); D.penSize = store.get('penSize', 2); D.penMode = false;
const PEN_SIZES = [1, 2, 3, 5, 8];
const PEN_SWATCHES = ['#f23645', '#2962ff', '#089981', '#ff9800', '#00bcd4', '#e91e63', '#ffeb3b', '#131722'];
const PI = p => `<svg viewBox="0 0 28 28"><g transform="translate(.5 .5)">${p}</g></svg>`;
const PEN_ICONS = {
  close: PI('<path d="M7 21l1.5-5L18 6.5l3.5 3.5L12 19.5z"/><path d="M16 8.5l3.5 3.5"/>'),
  eye: ICON.eye, eyeoff: ICON.eyeoff,
  cursor: PI('<path d="M10 6v15l3.6-3.4 2.6 5.8 2.2-1-2.6-5.7H21z"/>'),
  brush: PI('<path d="M7 21l1.5-5L18 6.5l3.5 3.5L12 19.5z"/><path d="M16 8.5l3.5 3.5M7 21l3.5-1.5"/>'),
  hl: PI('<path d="M8 20l9-12 4 3-8 11-5-1zM17 7l2-2 4 3-2 2M5 23h9"/>'),
  eraser: PI('<path d="M7 18l9.5-9.5a1.5 1.5 0 012 0l3 3a1.5 1.5 0 010 2L14 21H10z"/><path d="M12 13l5 5M10 21h13"/>'),
  trend: PI('<path d="M6 22L22 6"/>'),
  arrow: PI('<path d="M6 22L21 7M14 7h7v7"/>'),
  text: PI('<path d="M8 7h12M14 7v15M11 22h6"/>'),
  undo: PI('<path d="M8 11h10a5 5 0 010 10h-4M8 11l4-4M8 11l4 4"/>'),
  clear: PI('<path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15M12 12v7M16 12v7"/>'),
  shot: PI('<path d="M4 9h5l2-3h6l2 3h5v13H4z"/><circle cx="14" cy="15" r="4"/>'),
  copy: PI('<rect x="7" y="6" width="14" height="18" rx="2"/><path d="M11 6V4h6v2M10 12h8M10 16h8M10 20h5"/>'),
};
const penTools = ['brush', 'hl', 'eraser', 'trend', 'arrow', 'text'];
const penTitles = { brush: 'Pen', hl: 'Highlighter', eraser: 'Eraser (click a drawing to delete it)', trend: 'Straight line', arrow: 'Arrow', text: 'Text' };

function renderPenBar() {
  const b = $('#penBar'); const on = t => D.tool === t ? 'on' : '';
  b.innerHTML = `<button class="pgrip" data-p="close" title="Close drawing pen (Esc)">${PEN_ICONS.close}</button>
    <button data-p="hide" class="${D.hide ? 'on' : ''}" title="${D.hide ? 'Show' : 'Hide'} drawings">${D.hide ? PEN_ICONS.eyeoff : PEN_ICONS.eye}</button>
    <button data-p="cursor" class="${isCursorTool() ? 'on' : ''}" title="Cursor — use the chart normally">${PEN_ICONS.cursor}</button>
    <div class="psep"></div>
    ${penTools.map(t => `<button data-p="${t}" class="${on(t)}" title="${penTitles[t]}">${PEN_ICONS[t]}${t === 'brush' || t === 'hl' ? `<i class="pdot" style="background:${D.penColor}"></i>` : ''}</button>`).join('')}
    <button data-p="size" title="Size: ${D.penSize}px (click to change)"><span class="psize"><i style="width:${3 + D.penSize * 1.6}px;height:${3 + D.penSize * 1.6}px;background:${D.penColor}"></i></span></button>
    <div class="psep"></div>
    <button data-p="undo" title="Undo (Ctrl+Z)">${PEN_ICONS.undo}</button>
    <button data-p="clear" title="Clear pen drawings">${PEN_ICONS.clear}</button>
    <button data-p="color" title="More colours"><span class="pcol" style="background:${D.penColor}"></span></button>
    <button data-p="shot" title="Save snapshot (Alt+S)">${PEN_ICONS.shot}</button>
    <button data-p="copy" title="Copy chart image">${PEN_ICONS.copy}</button>
    <div class="pswatch">${PEN_SWATCHES.map(c => `<span data-c="${c}" class="${c === D.penColor ? 'on' : ''}" style="background:${c}" title="${c}"></span>`).join('')}</div>`;
  $('#penBtn').classList.toggle('on', !b.classList.contains('hidden'));
}
function placePenBar() {
  const b = $('#penBar'); if (b.classList.contains('hidden')) return;
  const W = area.clientWidth, H = area.clientHeight, pos = store.get('penPos', null);
  let x = pos ? pos[0] : 12, y = pos ? pos[1] : 46; x = Math.max(0, Math.min(x, W - b.offsetWidth)); y = Math.max(0, Math.min(y, H - b.offsetHeight));
  b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px';
}
function openPen(open = $('#penBar').classList.contains('hidden')) {
  $('#penBar').classList.toggle('hidden', !open);
  if (open) { if (D.hide) { D.hide = false; renderTools(); draw(); } setTool('brush'); }
  else if (penTools.includes(D.tool)) setTool(D.cursor);
  renderPenBar(); placePenBar();
}
window.openPen = openPen;
$('#penBtn').onclick = () => openPen();
$('#penBar').addEventListener('click', e => {
  const sw = e.target.closest('[data-c]'); if (sw) { setPenColor(sw.dataset.c); return; }
  const b = e.target.closest('[data-p]'); if (!b || D.penDragged) return; const a = b.dataset.p;
  if (a === 'close') return openPen(false);
  if (penTools.includes(a)) setTool(a);
  if (a === 'cursor') setTool(D.cursor);
  if (a === 'hide') { D.hide = !D.hide; D.sel = null; showDtb(); renderTools(); draw(); }
  if (a === 'size') { D.penSize = PEN_SIZES[(PEN_SIZES.indexOf(D.penSize) + 1) % PEN_SIZES.length]; store.set('penSize', D.penSize); }
  if (a === 'undo') undo();
  if (a === 'clear') { const n = D.list.filter(d => d.pen).length; if (n) { pushUndo(); D.list = D.list.filter(d => !d.pen); D.sel = null; saveDrawings(); showDtb(); draw(); toast(`${n} pen drawing${n === 1 ? '' : 's'} cleared — Ctrl+Z to undo`); } else toast('No pen drawings to clear'); }
  if (a === 'color') { const r = b.getBoundingClientRect(); colorMenu(r.right + 6, r.top, D.penColor, c => setPenColor(typeof toHex === 'function' ? toHex(c) : c), false); return; }
  if (a === 'shot') $('#shotBtn').click();
  if (a === 'copy') copyChartImage();
  renderPenBar();
});
function setPenColor(c) {
  D.penColor = c; store.set('penColor', c);
  renderPenBar();
}
async function copyChartImage() {
  try {
    const c = chart.takeScreenshot(), x = c.getContext('2d'), k = c.width / chartEl.clientWidth; x.drawImage(ov, 0, 0, G.W * k, G.H * k);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('Chart image copied — paste it anywhere (Ctrl+V)', 's');
  } catch (e) { toast('Could not copy the image: ' + e.message, 'e'); }
}
// drag the panel by its top button
$('#penBar').addEventListener('mousedown', e => {
  const g = e.target.closest('.pgrip'); if (!g) return; e.preventDefault(); e.stopPropagation();
  const b = $('#penBar'), r = b.getBoundingClientRect(), pr = area.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, sx = e.clientX, sy = e.clientY; D.penDragged = false;
  const mv = ev => { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 3) D.penDragged = true; if (!D.penDragged) return;
    const x = Math.round(Math.max(0, Math.min(ev.clientX - pr.left - dx, pr.width - r.width))), y = Math.round(Math.max(0, Math.min(ev.clientY - pr.top - dy, pr.height - r.height))); b.style.left = x + 'px'; b.style.top = y + 'px'; store.set('penPos', [x, y]); };
  const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); setTimeout(() => D.penDragged = false, 0); };
  addEventListener('mousemove', mv); addEventListener('mouseup', up);
});
window.addEventListener('resize', placePenBar);
// keep the panel's highlighted tool in step with the rest of the app
const _setTool = setTool;
setTool = function (id) { const open = !$('#penBar').classList.contains('hidden'); D.penMode = open && penTools.includes(id); _setTool(id); if (open) renderPenBar(); };
document.addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.altKey && e.code === 'KeyD') { e.preventDefault(); openPen(); }
  if (e.key === 'Escape' && D.penMode && !$('#penBar').classList.contains('hidden') && !D.creating) openPen(false);
}, true);
}
