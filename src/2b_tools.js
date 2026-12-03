// ------------------------------------------------------------------ more TradingView drawing tools
// Each tool: { icon, init(d, pt), geo(d, P, g) -> fills g.segs/boxes/polys/handles, draw(d, g, P, fillPoly), finish?(d), handle?(d,h,pt), move?(d,orig,dx,dy), screen?, full? }
{
const lx = l => ts.logicalToCoordinate(l);
const L = (x1, y1, x2, y2) => [x1, y1, x2, y2];
const segsOf = pts => { const o = []; for (let i = 1; i < pts.length; i++) o.push([...pts[i - 1], ...pts[i]]); return o; };
const lvls = (list) => list.map(([v, c, on]) => ({ v, c, on: on !== 0 }));
const COLS = ['#787b86', '#f23645', '#ff9800', '#4caf50', '#089981', '#00bcd4', '#787b86', '#2962ff', '#f23645', '#9c27b0', '#e91e63'];
const FIBV = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236];
const fibLv = (extraOff = []) => lvls(FIBV.map((v, i) => [v, COLS[i], extraOff.includes(v) ? 0 : 1]));
const on = d => (d.levels || []).filter(x => x.on);
function stroke(c, w, dash) { ctx.strokeStyle = c; ctx.lineWidth = w || 1; ctx.setLineDash(DASH[dash || 0]); }
function path(pts, close) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (close) ctx.closePath(); }
function txt(s, x, y, c, align = 'left', base = 'middle', sz = 11) { ctx.font = font(sz); ctx.fillStyle = c; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(s, x, y); ctx.textAlign = 'left'; }
const ray = (x1, y1, x2, y2) => extendSeg(x1, y1, x2, y2, false, true);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const bars = () => S.bars;
const clampL = l => Math.max(0, Math.min(S.bars.length - 1, Math.round(l)));
function arcPts(cx, cy, r, a0, a1, n = 64) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }
function labelsFor(d, P, names, c) { P.forEach(([x, y], i) => { if (!names[i]) return; const up = i === 0 ? (P[1] && P[1][1] > y) : P[i - 1][1] > y; box(x, y + (up ? -16 : 16), names[i], c, '#fff', 'center'); }); }
const textBox = (d, x, y, pad = 8) => { ctx.font = font(d.size || 14, d.bold, d.italic); const lines = String(d.text || 'Text').split('\n'); const lh = (d.size || 14) + 5; return { lines, w: Math.max(...lines.map(l => ctx.measureText(l).width)) + pad * 2, h: lines.length * lh + pad, lh }; };
function drawLines(lines, x, y, lh, col, d) { ctx.font = font(d.size || 14, d.bold, d.italic); ctx.fillStyle = col; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; lines.forEach((l, i) => ctx.fillText(l, x, y + lh * i + lh / 2)); }

const def = (id, o) => { EXT[id] = o; if (o.icon) ICON[id] = I(o.icon); };

// ======================= LINES =======================
def('regr', { icon: '<path d="M4 20L24 8M4 15L24 3M4 25L24 13" />',
  init: d => { d.color = '#2962ff'; d.fill = 'rgba(41,98,255,0.08)'; d.width = 1; },
  geo(d, P, g) {
    const B = bars(); if (!B.length) throw 0;
    let a = clampL(t2l(d.pts[0].t)), b = clampL(t2l(d.pts[1].t)); if (a > b) [a, b] = [b, a]; if (b - a < 1) b = Math.min(B.length - 1, a + 1);
    const n = b - a + 1; let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let i = a; i <= b; i++) { const k = i - a, y = B[i].close; sx += k; sy += y; sxy += k * y; sxx += k * k; }
    const sl = (n * sxy - sx * sy) / ((n * sxx - sx * sx) || 1), ic = (sy - sl * sx) / n; let sd = 0; for (let i = a; i <= b; i++) sd += (B[i].close - (ic + sl * (i - a))) ** 2; sd = Math.sqrt(sd / n) * 2;
    const yv = (i, o) => p2y(ic + sl * (i - a) + o), x1 = lx(a), x2 = lx(b);
    g.c = L(x1, yv(a, 0), x2, yv(b, 0)); g.u = L(x1, yv(a, sd), x2, yv(b, sd)); g.l = L(x1, yv(a, -sd), x2, yv(b, -sd));
    g.segs.push(g.c, g.u, g.l); g.polys.push([[g.u[0], g.u[1]], [g.u[2], g.u[3]], [g.l[2], g.l[3]], [g.l[0], g.l[1]]]); g.handles = [[g.c[0], g.c[1]], [g.c[2], g.c[3]]];
  },
  draw(d, g, P, fill) { fill(g.polys[0], d.fill); stroke(d.color, d.width, 0); line(g.c); ctx.setLineDash([5, 4]); line(g.u); line(g.l); },
});
def('flat', { icon: '<path d="M4 20L24 8M4 22h20" />',
  init: d => { d.fill = 'rgba(41,98,255,0.12)'; },
  geo(d, P, g) { const [a, b, c] = P; g.segs.push(L(...a, ...b), L(a[0], c[1], b[0], c[1])); g.polys.push([a, b, [b[0], c[1]], [a[0], c[1]]]); g.handles = [a, b, [(a[0] + b[0]) / 2, c[1]]]; },
  draw(d, g, P, fill) { fill(g.polys[0], d.fill); g.segs.forEach(line); },
});
def('disjoint', { icon: '<path d="M4 18L24 6M4 22L24 26" />',
  init: d => { d.fill = 'rgba(41,98,255,0.12)'; },
  geo(d, P, g) { const [a, b, c] = P; const e = [c[0] + (b[0] - a[0]), c[1] - (b[1] - a[1])]; g.segs.push(L(...a, ...b), L(...c, ...e)); g.polys.push([a, b, e, c]); },
  draw(d, g, P, fill) { fill(g.polys[0], d.fill); g.segs.forEach(line); },
});
function forkGeo(kind) {
  return function (d, P, g) {
    const [p0, p1, p2] = P, m = mid(p1, p2);
    const s = kind === 'schiff' ? [p0[0], (p0[1] + p1[1]) / 2] : kind === 'mschiff' ? mid(p0, p1) : p0;
    const vx = m[0] - s[0], vy = m[1] - s[1];
    const par = (q, f = 1) => ray(q[0], q[1], q[0] + vx * f, q[1] + vy * f);
    g.med = ray(s[0], s[1], m[0], m[1]);
    const outer = kind === 'ipitch' ? [mid(p1, m), mid(p2, m)] : [p1, p2];
    g.o1 = par(outer[0]); g.o2 = par(outer[1]); g.h1 = par(mid(outer[0], m)); g.h2 = par(mid(outer[1], m));
    g.segs.push(g.med, g.o1, g.o2, L(...p1, ...p2), L(...s, ...m));
    g.polys.push([[g.o1[0], g.o1[1]], [g.o1[2], g.o1[3]], [g.o2[2], g.o2[3]], [g.o2[0], g.o2[1]]]);
  };
}
for (const [k, ic] of [['pitchfork', '<path d="M4 14L24 14M10 6L24 6M10 22L24 22M10 6v16"/>'], ['schiff', '<path d="M4 18L24 12M10 6L24 4M10 24L24 20M10 6v18"/>'], ['mschiff', '<path d="M7 16L24 13M10 6L24 5M10 23L24 21M10 6v17"/>'], ['ipitch', '<path d="M4 14H24M10 9H24M10 19H24M10 9v10"/>']])
  def(k, { icon: ic, init: d => { d.color = '#f23645'; d.fill = 'rgba(242,54,69,0.08)'; d.width = 1; }, geo: forkGeo(k),
    draw(d, g, P, fill) { fill(g.polys[0], d.fill); stroke(d.color, d.width, d.dash); [g.med, g.o1, g.o2].forEach(line); ctx.setLineDash([4, 4]); [g.h1, g.h2].forEach(line); ctx.setLineDash([]); ctx.strokeStyle = withAlpha(d.color, .6); line(L(...P[1], ...P[2])); } });

// ======================= FIB & GANN =======================
def('fibchan', { icon: '<path d="M3 20L17 6M7 24L21 10M11 27L25 13"/>',
  init: d => { d.levels = fibLv([3.618, 4.236]); d.width = 1; d.color = '#787b86'; },
  geo(d, P, g) {
    const [a, b] = P, la = t2l(d.pts[0].t), lb = t2l(d.pts[1].t), lc = t2l(d.pts[2].t);
    const pl = la === lb ? d.pts[0].p : d.pts[0].p + (d.pts[1].p - d.pts[0].p) * (lc - la) / (lb - la), off = d.pts[2].p - pl;
    g.lv = on(d).map(L0 => { const y1 = p2y(d.pts[0].p + off * L0.v), y2 = p2y(d.pts[1].p + off * L0.v); const s = d.extR ? ray(a[0], y1, b[0], y2) : L(a[0], y1, b[0], y2); g.segs.push(s); return { ...L0, s }; });
    g.handles = [a, b, P[2]];
  },
  draw(d, g) { for (let i = 0; i < g.lv.length - 1; i++) { const s = g.lv[i].s, t = g.lv[i + 1].s; ctx.fillStyle = withAlpha(g.lv[i + 1].c, .1); path([[s[0], s[1]], [s[2], s[3]], [t[2], t[3]], [t[0], t[1]]], true); ctx.fill(); }
    for (const l of g.lv) { stroke(l.c, d.width, d.dash); line(l.s); if (d.labels !== false) txt(String(l.v), l.s[0] - 4, l.s[1], l.c, 'right'); } },
});
const vlines = (g, d, xs) => { xs.forEach(o => g.segs.push(L(o.x, 0, o.x, G.taTop))); g.vl = xs; };
def('fibtime', { icon: '<path d="M5 4v20M9 4v20M13 4v20M19 4v20M27 4v20"/>', full: true,
  init: d => { d.width = 1; d.levels = lvls([[0, '#787b86'], [1, '#2962ff'], [2, '#2962ff'], [3, '#089981'], [5, '#089981'], [8, '#00bcd4'], [13, '#ff9800'], [21, '#f23645'], [34, '#9c27b0'], [55, '#e91e63'], [89, '#787b86'], [144, '#787b86']]); },
  geo(d, P, g) { const l0 = t2l(d.pts[0].t), dl = t2l(d.pts[1].t) - l0; vlines(g, d, on(d).map(L0 => ({ x: lx(l0 + dl * L0.v), c: L0.c, v: L0.v })).filter(o => o.x != null)); g.handles = [[P[0][0], P[0][1]], [P[1][0], P[1][1]]]; },
  draw(d, g) { for (const o of g.vl) { stroke(o.c, d.width, d.dash); line(L(o.x, 0, o.x, G.taTop)); if (d.labels !== false) txt(String(o.v), o.x + 3, G.PH - 10, o.c); } stroke('#787b86', 1, 1); line(L(...g.handles[0], ...g.handles[1])); },
});
def('fibtbt', { icon: '<path d="M4 22l6-12 6 6M18 4v20M22 4v20M26 4v20"/>', full: true,
  init: d => { d.width = 1; d.levels = lvls([[0, '#787b86'], [0.382, '#f23645'], [0.5, '#ff9800'], [0.618, '#4caf50'], [1, '#089981'], [1.382, '#00bcd4'], [1.618, '#2962ff'], [2, '#9c27b0'], [2.382, '#e91e63'], [2.618, '#f23645'], [3, '#787b86'], [4.236, '#787b86', 0]]); },
  geo(d, P, g) { const l0 = t2l(d.pts[0].t), dl = t2l(d.pts[1].t) - l0, l2 = t2l(d.pts[2].t); vlines(g, d, on(d).map(L0 => ({ x: lx(l2 + dl * L0.v), c: L0.c, v: L0.v })).filter(o => o.x != null)); g.segs.push(L(...P[0], ...P[1]), L(...P[1], ...P[2])); },
  draw(d, g, P) { for (const o of g.vl) { stroke(o.c, d.width, d.dash); line(L(o.x, 0, o.x, G.taTop)); if (d.labels !== false) txt(String(o.v), o.x + 3, G.PH - 10, o.c); } stroke('#787b86', 1, 1); line(L(...P[0], ...P[1])); line(L(...P[1], ...P[2])); },
});
const FAN = [[0, '#787b86'], [0.25, '#f23645'], [0.382, '#ff9800'], [0.5, '#4caf50'], [0.618, '#089981'], [0.75, '#00bcd4'], [1, '#787b86']];
def('fibfan', { icon: '<path d="M4 24L24 4M4 24L24 10M4 24L24 16M4 24L24 22"/>',
  init: d => { d.width = 1; d.levels = lvls(FAN); },
  geo(d, P, g) { const [a, b] = P; g.f = on(d).map(L0 => ({ ...L0, p: ray(a[0], a[1], b[0], a[1] + (b[1] - a[1]) * L0.v), t: ray(a[0], a[1], a[0] + (b[0] - a[0]) * L0.v, b[1]) })); g.f.forEach(f => g.segs.push(f.p, f.t)); g.box = [a, b]; },
  draw(d, g) {
    const [a, b] = g.box; stroke('#787b86', 1, 2); ctx.strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    for (const f of g.f) { stroke(f.c, d.width, d.dash); line(f.p); line(f.t); if (d.labels !== false) { txt(String(f.v), b[0] + 4, a[1] + (b[1] - a[1]) * f.v, f.c); txt(String(f.v), a[0] + (b[0] - a[0]) * f.v, b[1] + (b[1] > a[1] ? 10 : -10), f.c, 'center'); } }
  },
});
const CIRC = [[0.236, '#f23645'], [0.382, '#ff9800'], [0.5, '#4caf50'], [0.618, '#089981'], [0.786, '#00bcd4'], [1, '#787b86'], [1.618, '#2962ff'], [2.618, '#9c27b0'], [3.618, '#e91e63', 0], [4.236, '#787b86', 0]];
def('fibcirc', { icon: '<circle cx="14" cy="14" r="4"/><circle cx="14" cy="14" r="8"/><circle cx="14" cy="14" r="12"/>',
  init: d => { d.width = 1; d.levels = lvls(CIRC); },
  geo(d, P, g) { const [a, b] = P, c = mid(a, b), r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; g.cc = on(d).map(L0 => ({ ...L0, r: r * L0.v })); g.cen = c; g.cc.forEach(o => g.segs.push(...segsOf(arcPts(c[0], c[1], o.r, 0, Math.PI * 2, 48)))); },
  draw(d, g, P) { for (const o of g.cc) { stroke(o.c, d.width, d.dash); ctx.beginPath(); ctx.arc(g.cen[0], g.cen[1], o.r, 0, Math.PI * 2); ctx.stroke(); if (d.labels !== false) txt(String(o.v), g.cen[0] + o.r + 3, g.cen[1], o.c); } stroke('#787b86', 1, 1); line(L(...P[0], ...P[1])); },
});
def('fibspiral', { icon: '<path d="M14 14a2 2 0 012 2 4 4 0 01-4 4 6 6 0 01-6-6 8 8 0 018-8 10 10 0 0110 10"/>',
  init: d => { d.color = '#ff9800'; },
  geo(d, P, g) {
    const [a, b] = P, r0 = Math.hypot(b[0] - a[0], b[1] - a[1]), a0 = Math.atan2(b[1] - a[1], b[0] - a[0]), phi = 1.6180339887, pts = [];
    for (let th = -4 * Math.PI; th <= 2.5 * Math.PI; th += 0.05) { const r = r0 * Math.pow(phi, th * 2 / Math.PI); if (r > 8000) break; pts.push([a[0] + r * Math.cos(a0 + th), a[1] + r * Math.sin(a0 + th)]); }
    g.sp = pts; g.segs.push(...segsOf(pts), L(...a, ...b));
  },
  draw(d, g, P) { stroke(d.color, d.width, d.dash); path(g.sp); ctx.stroke(); stroke('#787b86', 1, 1); line(L(...P[0], ...P[1])); },
});
def('fibarcs', { icon: '<path d="M6 22a8 8 0 0116 0M2 22a12 12 0 0124 0"/>',
  init: d => { d.width = 1; d.levels = lvls([[0.236, '#f23645'], [0.382, '#ff9800'], [0.5, '#4caf50'], [0.618, '#089981'], [0.786, '#00bcd4'], [1, '#787b86']]); },
  geo(d, P, g) { const [a, b] = P, r = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(a[1] - b[1], a[0] - b[0]); g.ar = on(d).map(L0 => ({ ...L0, pts: arcPts(b[0], b[1], r * L0.v, dir - Math.PI / 2, dir + Math.PI / 2, 40) })); g.ar.forEach(o => g.segs.push(...segsOf(o.pts))); g.segs.push(L(...a, ...b)); },
  draw(d, g, P) { for (const o of g.ar) { stroke(o.c, d.width, d.dash); path(o.pts); ctx.stroke(); if (d.labels !== false) { const m = o.pts[20]; txt(String(o.v), m[0], m[1], o.c, 'center', 'bottom'); } } stroke('#787b86', 1, 1); line(L(...P[0], ...P[1])); },
});
def('fibwedge', { icon: '<path d="M4 24L24 6M4 24L26 20M14 15a10 10 0 012 8M18 11a15 15 0 013 11"/>',
  init: d => { d.width = 1; d.levels = lvls([[0.236, '#f23645'], [0.382, '#ff9800'], [0.5, '#4caf50'], [0.618, '#089981'], [0.786, '#00bcd4'], [1, '#787b86']]); },
  geo(d, P, g) { const [a, b, c] = P, r = Math.hypot(b[0] - a[0], b[1] - a[1]); let a1 = Math.atan2(b[1] - a[1], b[0] - a[0]), a2 = Math.atan2(c[1] - a[1], c[0] - a[0]); if (a2 - a1 > Math.PI) a2 -= 2 * Math.PI; if (a1 - a2 > Math.PI) a2 += 2 * Math.PI;
    g.w = on(d).map(L0 => ({ ...L0, pts: arcPts(a[0], a[1], r * L0.v, a1, a2, 30) })); g.e1 = L(a[0], a[1], a[0] + r * Math.cos(a1), a[1] + r * Math.sin(a1)); g.e2 = L(a[0], a[1], a[0] + r * Math.cos(a2), a[1] + r * Math.sin(a2)); g.segs.push(g.e1, g.e2); g.w.forEach(o => g.segs.push(...segsOf(o.pts))); },
  draw(d, g) { stroke('#787b86', 1, 0); line(g.e1); line(g.e2); for (const o of g.w) { stroke(o.c, d.width, d.dash); path(o.pts); ctx.stroke(); if (d.labels !== false) { const m = o.pts[o.pts.length - 1]; txt(String(o.v), m[0] + 4, m[1], o.c); } } },
});
def('pitchfan', { icon: '<path d="M4 22L24 4M4 22L24 10M4 22L24 16M14 3v20"/>',
  init: d => { d.width = 1; d.levels = lvls([[0, '#787b86'], [0.25, '#f23645'], [0.382, '#ff9800'], [0.5, '#4caf50'], [0.618, '#089981'], [0.75, '#00bcd4'], [1, '#787b86']]); },
  geo(d, P, g) { const [a, b, c] = P; g.pf = on(d).map(L0 => { const q = [b[0] + (c[0] - b[0]) * L0.v, b[1] + (c[1] - b[1]) * L0.v]; return { ...L0, s: ray(a[0], a[1], q[0], q[1]), q }; }); g.pf.forEach(o => g.segs.push(o.s)); g.segs.push(L(...b, ...c)); },
  draw(d, g, P) { stroke('#787b86', 1, 0); line(L(...P[1], ...P[2])); for (const o of g.pf) { stroke(o.c, d.width, d.dash); line(o.s); if (d.labels !== false) txt(String(o.v), o.q[0] + 4, o.q[1], o.c); } },
});
const GANN = [[0, '#787b86'], [0.25, '#f23645'], [0.382, '#ff9800'], [0.5, '#4caf50'], [0.618, '#089981'], [0.75, '#00bcd4'], [1, '#787b86']];
function gannGeo(square) {
  return function (d, P, g) {
    let [a, b] = P; if (square) { const s = Math.sign(b[1] - a[1]) || 1; b = [b[0], a[1] + s * Math.abs(b[0] - a[0])]; }
    const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]), y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]);
    g.gb = { x1, x2, y1, y2, a, b }; g.boxes.push([x1, y1, x2 - x1, y2 - y1]); g.handles = [a, b];
  };
}
function gannDraw(d, g) {
  const { x1, x2, y1, y2, a, b } = g.gb, w = x2 - x1, h = y2 - y1, L0 = on(d);
  for (let i = 0; i < L0.length - 1; i++) { ctx.fillStyle = withAlpha(L0[i + 1].c, .08); ctx.fillRect(x1, y1 + h * L0[i].v, w, h * (L0[i + 1].v - L0[i].v)); }
  for (const l of L0) { stroke(l.c, d.width, d.dash); line(L(x1, y1 + h * l.v, x2, y1 + h * l.v)); line(L(x1 + w * l.v, y1, x1 + w * l.v, y2)); if (d.labels !== false) { txt(String(l.v), x1 - 4, y1 + h * l.v, l.c, 'right'); txt(String(l.v), x1 + w * l.v, y2 + 10, l.c, 'center'); } }
  if (d.type !== 'gannbox') { stroke(withAlpha(d.color, .8), 1, 0); line(L(x1, y1, x2, y2)); line(L(x1, y2, x2, y1)); for (const l of L0) { line(L(a[0], a[1], x1 + w * l.v, b[1])); line(L(a[0], a[1], b[0], y1 + h * (a[1] === y1 ? l.v : 1 - l.v))); } }
}
def('gannbox', { icon: '<rect x="4" y="4" width="20" height="20"/><path d="M4 10h20M4 16h20M10 4v20M16 4v20"/>', init: d => { d.width = 1; d.levels = lvls(GANN); d.color = '#787b86'; }, geo: gannGeo(false), draw: gannDraw });
def('gannsqf', { icon: '<rect x="4" y="4" width="20" height="20"/><path d="M4 4l20 20M24 4L4 24"/>', init: d => { d.width = 1; d.levels = lvls(GANN); d.color = '#787b86'; }, geo: gannGeo(true), draw: gannDraw });
def('gannsq', { icon: '<rect x="4" y="6" width="20" height="16"/><path d="M4 6l20 16M24 6L4 22M14 6v16"/>', init: d => { d.width = 1; d.levels = lvls(GANN); d.color = '#787b86'; }, geo: gannGeo(false), draw: gannDraw });
const GFAN = [['1/8', 1, 8, '#f23645'], ['1/4', 1, 4, '#ff9800'], ['1/3', 1, 3, '#4caf50'], ['1/2', 1, 2, '#089981'], ['1/1', 1, 1, '#2962ff'], ['2/1', 2, 1, '#00bcd4'], ['3/1', 3, 1, '#9c27b0'], ['4/1', 4, 1, '#e91e63'], ['8/1', 8, 1, '#787b86']];
def('gannfan', { icon: '<path d="M4 24L24 4M4 24L26 12M4 24L26 20M4 24L14 2"/>',
  init: d => { d.width = 1; },
  geo(d, P, g) { const [a, b] = P, dx = b[0] - a[0], dy = b[1] - a[1]; g.gf = GFAN.map(([n, tx, py, c]) => ({ n, c, s: ray(a[0], a[1], a[0] + dx * tx, a[1] + dy * py), q: [a[0] + dx * tx, a[1] + dy * py] })); g.gf.forEach(o => g.segs.push(o.s)); },
  draw(d, g) { for (const o of g.gf) { stroke(o.c, d.width, d.dash); line(o.s); if (d.labels !== false) txt(o.n, o.q[0] + 4, o.q[1], o.c); } },
});

// ======================= PATTERNS =======================
function patDraw(names, fillTris, opts = {}) {
  return {
    init: d => { d.color = '#2962ff'; d.fill = 'rgba(41,98,255,0.12)'; },
    geo(d, P, g) { g.segs.push(...segsOf(P)); if (fillTris) for (const t of fillTris) if (P[t[2]]) g.polys.push(t.map(i => P[i])); if (opts.extra) opts.extra(d, P, g); },
    draw(d, g, P, fill) { g.polys.forEach(p => fill(p, d.fill)); stroke(d.color, d.width, d.dash); g.segs.forEach(line); if (opts.draw) opts.draw(d, g, P); labelsFor(d, P, names, d.color); },
  };
}
const ratioLab = (P, d, pairs) => { const pr = d.pts.map(p => p.p); ctx.setLineDash([3, 3]); ctx.lineWidth = 1; for (const [i, j, k] of pairs) { if (!P[k]) continue; line(L(...P[i], ...P[k])); const r = Math.abs((pr[k] - pr[j]) / ((pr[j] - pr[i]) || 1)).toFixed(3); box((P[i][0] + P[k][0]) / 2, (P[i][1] + P[k][1]) / 2, r, 'rgba(19,23,34,.85)', '#d1d4dc', 'center', 'middle', 4, 11); } };
def('cypher', { icon: '<path d="M3 20l5-13 5 9 5-12 7 15"/>', ...patDraw(['X', 'A', 'B', 'C', 'D'], [[0, 1, 2], [2, 3, 4]], { draw: (d, g, P) => ratioLab(P, d, [[0, 1, 2], [1, 2, 3], [0, 3, 4]]) }) });
def('hs', { icon: '<path d="M2 22l4-8 4 4 4-12 4 12 4-4 4 8M6 18h16"/>', ...patDraw(['', 'Left Shoulder', '', 'Head', '', 'Right Shoulder', ''], [[0, 1, 2], [2, 3, 4], [4, 5, 6]], {
  extra: (d, P, g) => { if (P[4]) { g.neck = extendSeg(...P[2], ...P[4], true, true); g.segs.push(g.neck); } },
  draw: (d, g, P) => { if (g.neck) { stroke(d.color, 1, 1); const x1 = P[0][0], x2 = P[P.length - 1][0], s = g.neck, k = (s[3] - s[1]) / ((s[2] - s[0]) || 1); line(L(x1, s[1] + k * (x1 - s[0]), x2, s[1] + k * (x2 - s[0]))); } } }) });
def('tripat', { icon: '<path d="M3 6l6 16 6-12 6 8M3 6l22 11M9 22l16-5"/>', ...patDraw(['A', 'B', 'C', 'D'], [[0, 1, 2], [1, 2, 3]], {
  extra: (d, P, g) => { if (P[3]) { g.t1 = ray(...P[0], ...P[2]); g.t2 = ray(...P[1], ...P[3]); g.segs.push(g.t1, g.t2); } },
  draw: (d, g) => { if (g.t1) { stroke(d.color, 1, 1); line(g.t1); line(g.t2); } } }) });
def('threedrv', { icon: '<path d="M2 24l4-8 3 3 5-10 3 3 5-10 3 3"/>', ...patDraw(['', '', 'Drive 1', '', 'Drive 2', '', 'Drive 3'], [], { draw: (d, g, P) => ratioLab(P, d, [[1, 2, 3], [3, 4, 5]]) }) });
def('ewtri', { icon: '<path d="M3 6l5 16 4-12 4 9 4-6 4 4"/>', ...patDraw(['(0)', '(A)', '(B)', '(C)', '(D)', '(E)'], []), init: d => { d.color = '#3179f5'; d.fill = null; } });
def('ewwxy', { icon: '<path d="M3 22l7-14 6 8 8-12"/>', ...patDraw(['(0)', '(W)', '(X)', '(Y)'], []), init: d => { d.color = '#3179f5'; d.fill = null; } });
def('ewwxyxz', { icon: '<path d="M2 22l5-12 4 6 5-10 4 6 6-10"/>', ...patDraw(['(0)', '(W)', '(X)', '(Y)', '(X)', '(Z)'], []), init: d => { d.color = '#3179f5'; d.fill = null; } });
def('cyclic', { icon: '<path d="M5 4v20M11 4v20M17 4v20M23 4v20"/>', full: true,
  init: d => { d.width = 1; },
  geo(d, P, g) { const l0 = t2l(d.pts[0].t), dl = t2l(d.pts[1].t) - l0, xs = []; if (Math.abs(dl) >= 1) { const r = ts.getVisibleLogicalRange(); for (let k = 0; k < 400; k++) { const l = l0 + dl * k; if (r && (dl > 0 ? l > r.to + 2 : l < r.from - 2)) break; const x = lx(l); if (x != null) xs.push({ x, c: d.color, v: k }); } } vlines(g, d, xs); },
  draw(d, g) { for (const o of g.vl) { stroke(d.color, d.width, d.dash); line(L(o.x, 0, o.x, G.taTop)); } },
});
def('timecyc', { icon: '<path d="M2 20a6 6 0 0112 0a6 6 0 0112 0"/>',
  init: d => { d.width = 1; d.fill = 'rgba(41,98,255,0.06)'; },
  geo(d, P, g) { const [a, b] = P, dx = b[0] - a[0], r = Math.abs(dx) / 2; g.tc = []; if (r < 2) return; for (let k = 0; k < 60; k++) { const c = a[0] + dx * k + dx / 2; if (c - r > G.PW || c + r < 0) { if (k > 1) break; continue; } g.tc.push(c); g.segs.push(...segsOf(arcPts(c, a[1], r, Math.PI, 2 * Math.PI, 16))); } g.r = r; g.y = a[1]; },
  draw(d, g) { for (const c of g.tc) { ctx.beginPath(); ctx.arc(c, g.y, g.r, Math.PI, 2 * Math.PI); if (d.fill) { ctx.fillStyle = d.fill; ctx.fill(); } stroke(d.color, d.width, d.dash); ctx.stroke(); } stroke(d.color, 1, 1); line(L(0, g.y, G.PW, g.y)); },
});
def('sine', { icon: '<path d="M2 14c3-10 6-10 8 0s5 10 8 0 5-10 8 0"/>',
  geo(d, P, g) { const [a, b] = P, half = b[0] - a[0], amp = (b[1] - a[1]) / 2, cy = (a[1] + b[1]) / 2, pts = []; if (Math.abs(half) < 2) return; for (let x = 0; x <= G.PW; x += 3) pts.push([x, cy - amp * Math.cos(Math.PI * (x - a[0]) / half)]); g.sn = pts; g.segs.push(...segsOf(pts)); },
  draw(d, g) { if (!g.sn) return; stroke(d.color, d.width, d.dash); path(g.sn); ctx.stroke(); },
});

// ======================= FORECASTING & MEASUREMENT =======================
def('forecast', { icon: '<path d="M4 20l8-6M12 14l10-8" stroke-dasharray="3 2"/><circle cx="4" cy="20" r="2"/><circle cx="22" cy="6" r="2"/>',
  init: d => { d.color = '#2962ff'; d.width = 2; },
  geo(d, P, g) { g.segs.push(L(...P[0], ...P[1])); },
  draw(d, g, P) {
    const [a, b] = P, s = d.pts[0], t = d.pts[1], up = t.p >= s.p, dp = t.p - s.p; stroke(d.color, d.width, 1); line(L(...a, ...b)); arrowHead(...a, ...b, 10, d.color);
    let hit = null; const B = bars(); for (let i = clampL(t2l(s.t)) + 1; i < B.length; i++) { if (up ? B[i].high >= t.p : B[i].low <= t.p) { hit = B[i].time; break; } }
    const status = hit ? '✓ Success' : B.length && B[B.length - 1].time > t.t ? '✕ Failure' : 'In progress';
    box(b[0] + 8, b[1], `${dp >= 0 ? '+' : ''}${fmt(dp)} (${(dp / s.p * 100).toFixed(2)}%)\n${fmtDate(t.t)}\n${status}`, hit ? '#089981' : status === 'In progress' ? d.color : '#f23645', '#fff', 'left');
    box(a[0], a[1] + 14, 'Source ' + fmt(s.p), '#2a2e39', '#fff', 'center', 'top');
  },
});
def('barspat', { icon: '<path d="M6 6v16M10 10v8M14 8v12M18 12v6M22 9v10" stroke-dasharray="2 2"/>',
  init: d => { d.color = '#2962ff'; },
  finish(d) {
    const B = bars(); let a = clampL(t2l(d.pts[0].t)), b = clampL(t2l(d.pts[1].t)); if (a > b) [a, b] = [b, a];
    const o0 = B[a].open; d.snap = B.slice(a, b + 1).map(x => [x.open - o0, x.high - o0, x.low - o0, x.close - o0]);
    d.pts = [{ t: l2t(b + 1), p: B[b].close }];
  },
  geo(d, P, g) {
    if (!d.snap) { g.segs.push(L(P[0][0], 0, P[0][0], G.PH)); if (P[1]) g.segs.push(L(P[1][0], 0, P[1][0], G.PH)); g.pre = true; return; }
    const l0 = t2l(d.pts[0].t), base = d.pts[0].p - (d.snap[0] ? d.snap[0][0] : 0), w = Math.max(1, (lx(l0 + 1) - lx(l0)) * 0.7);
    g.cs = d.snap.map((s, i) => ({ x: lx(l0 + i), o: p2y(base + s[0]), h: p2y(base + s[1]), l: p2y(base + s[2]), c: p2y(base + s[3]), up: s[3] >= s[0] })).filter(c => c.x != null);
    if (g.cs.length) { const ys = g.cs.flatMap(c => [c.h, c.l]); g.boxes.push([g.cs[0].x - w, Math.min(...ys), g.cs[g.cs.length - 1].x - g.cs[0].x + 2 * w, Math.max(...ys) - Math.min(...ys)]); }
    g.w = w; g.handles = [P[0]];
  },
  draw(d, g) {
    if (g.pre) { ctx.fillStyle = 'rgba(41,98,255,.12)'; const [a, b] = [g.segs[0][0], g.segs[1] ? g.segs[1][0] : g.segs[0][0]]; ctx.fillRect(Math.min(a, b), 0, Math.abs(b - a), G.PH); return; }
    for (const c of g.cs) { ctx.strokeStyle = withAlpha(d.color, .9); ctx.lineWidth = 1; ctx.setLineDash([]); line(L(c.x, c.h, c.x, c.l)); ctx.fillStyle = withAlpha(d.color, c.up ? .15 : .55); ctx.fillRect(c.x - g.w / 2, Math.min(c.o, c.c), g.w, Math.max(1, Math.abs(c.c - c.o))); ctx.strokeRect(c.x - g.w / 2, Math.min(c.o, c.c), g.w, Math.max(1, Math.abs(c.c - c.o))); }
  },
});
def('projection', { icon: '<path d="M4 22L14 8l10 8M14 8a8 8 0 018 8"/>',
  init: d => { d.color = '#2962ff'; d.fill = 'rgba(41,98,255,0.1)'; },
  geo(d, P, g) { const [a, b, c] = P; g.segs.push(L(...a, ...b), L(...b, ...c)); g.polys.push([a, b, c]); },
  draw(d, g, P, fill) {
    const [a, b, c] = P; fill(g.polys[0], d.fill); stroke(d.color, d.width, d.dash); g.segs.forEach(line);
    const r1 = Math.hypot(a[0] - b[0], a[1] - b[1]), an0 = Math.atan2(a[1] - b[1], a[0] - b[0]), an1 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    stroke(d.color, 1, 1); ctx.beginPath(); ctx.arc(b[0], b[1], Math.min(r1, 60), Math.min(an0, an1), Math.max(an0, an1)); ctx.stroke();
    const [p0, p1, p2] = d.pts.map(p => p.p), ret = Math.abs((p2 - p1) / ((p1 - p0) || 1)) * 100;
    box(c[0] + 6, c[1], `${fmt(p2 - p1)} (${ret.toFixed(1)}% of move)`, d.color, '#fff', 'left');
  },
});
def('avwap', { icon: '<path d="M4 20c4-2 6-8 10-8s6 4 10 2"/><circle cx="4" cy="20" r="2" fill="currentColor"/>',
  init: d => { d.color = '#2962ff'; d.width = 2; },
  geo(d, P, g) {
    const B = bars(); const a = clampL(t2l(d.pts[0].t)); let pv = 0, vv = 0; const r = ts.getVisibleLogicalRange(), pts = [];
    for (let i = a; i < B.length; i++) { const tp = (B[i].high + B[i].low + B[i].close) / 3, v = B[i].volume || 1; pv += tp * v; vv += v; if (!r || (i >= r.from - 2 && i <= r.to + 2)) { const x = lx(i), y = p2y(pv / vv); if (x != null && y != null) pts.push([x, y]); } }
    g.av = pts; g.last = vv ? pv / vv : null; g.segs.push(...segsOf(pts)); g.handles = [[lx(a), p2y(B[a].low)]];
  },
  draw(d, g) { stroke(d.color, d.width, d.dash); path(g.av); ctx.stroke(); const h = g.handles[0]; ctx.fillStyle = d.color; ctx.beginPath(); ctx.moveTo(h[0], h[1] + 4); ctx.lineTo(h[0] - 5, h[1] + 12); ctx.lineTo(h[0] + 5, h[1] + 12); ctx.fill(); if (g.av.length) { const e = g.av[g.av.length - 1]; box(e[0] + 6, e[1], 'AVWAP ' + fmt(g.last), d.color, '#fff', 'left'); } },
});
def('frvp', { icon: '<path d="M5 4v20M5 7h10M5 11h16M5 15h12M5 19h7M5 23h4"/>',
  init: d => { d.rows = 24; },
  geo(d, P, g) {
    const B = bars(); let a = clampL(t2l(d.pts[0].t)), b = clampL(t2l(d.pts[1].t)); if (a > b) [a, b] = [b, a];
    let hi = -Infinity, lo = Infinity; for (let i = a; i <= b; i++) { hi = Math.max(hi, B[i].high); lo = Math.min(lo, B[i].low); }
    const n = d.rows || 24, step = (hi - lo) / n || 1, up = Array(n).fill(0), dn = Array(n).fill(0);
    for (let i = a; i <= b; i++) { const x = B[i], span = Math.max(x.high - x.low, step / 1e6); for (let k = 0; k < n; k++) { const r0 = lo + k * step, r1 = r0 + step, ov = Math.max(0, Math.min(r1, x.high) - Math.max(r0, x.low)); if (ov <= 0 && !(x.high === x.low && x.low >= r0 && x.low < r1)) continue; const v = (x.volume || 0) * (ov > 0 ? ov / span : 1); if (x.close >= x.open) up[k] += v; else dn[k] += v; } }
    const tot = up.map((u, k) => u + dn[k]), mx = Math.max(...tot, 1), poc = tot.indexOf(Math.max(...tot));
    // value area 70%
    const sum = tot.reduce((s, v) => s + v, 0); let va = new Set([poc]), acc = tot[poc], lo2 = poc, hi2 = poc; while (acc < sum * 0.7 && (lo2 > 0 || hi2 < n - 1)) { const nl = lo2 > 0 ? tot[lo2 - 1] : -1, nh = hi2 < n - 1 ? tot[hi2 + 1] : -1; if (nh >= nl) { hi2++; acc += tot[hi2]; va.add(hi2); } else { lo2--; acc += tot[lo2]; va.add(lo2); } }
    const x1 = lx(a), x2 = lx(b); g.vp = { x1, x2, rows: tot.map((t, k) => ({ y1: p2y(lo + (k + 1) * step), y2: p2y(lo + k * step), u: up[k] / mx, dn: dn[k] / mx, va: va.has(k) })), poc: p2y(lo + (poc + .5) * step), hi: p2y(hi), lo: p2y(lo) };
    g.boxes.push([Math.min(x1, x2), g.vp.hi, Math.abs(x2 - x1), g.vp.lo - g.vp.hi]); g.handles = [[x1, g.vp.hi], [x2, g.vp.lo]];
  },
  draw(d, g) {
    const v = g.vp, W = Math.abs(v.x2 - v.x1) * 0.4, x0 = Math.min(v.x1, v.x2);
    ctx.fillStyle = 'rgba(41,98,255,.05)'; ctx.fillRect(x0, v.hi, Math.abs(v.x2 - v.x1), v.lo - v.hi);
    for (const r of v.rows) { const h = Math.max(1, r.y2 - r.y1 - 1); ctx.fillStyle = r.va ? 'rgba(8,153,129,.55)' : 'rgba(8,153,129,.25)'; ctx.fillRect(x0, r.y1, W * r.u, h); ctx.fillStyle = r.va ? 'rgba(242,54,69,.55)' : 'rgba(242,54,69,.25)'; ctx.fillRect(x0 + W * r.u, r.y1, W * r.dn, h); }
    stroke('#f23645', 2, 0); line(L(x0, v.poc, Math.max(v.x1, v.x2), v.poc)); txt('POC', Math.max(v.x1, v.x2) + 4, v.poc, '#f23645');
  },
});

// ======================= SHAPES =======================
def('arrowmk', { icon: '<path d="M4 20L18 10l-2-3 8 0-2 8-2-3L6 22z"/>',
  init: d => { d.color = '#2962ff'; d.fill = 'rgba(41,98,255,1)'; },
  geo(d, P, g) { const [a, b] = P, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = Math.hypot(b[0] - a[0], b[1] - a[1]), hl = Math.min(22, len * .45), sw = 5, hw = 12, c = Math.cos(ang), s = Math.sin(ang);
    const pt = (u, v) => [a[0] + u * c - v * s, a[1] + u * s + v * c]; g.polys.push([pt(0, -sw), pt(len - hl, -sw), pt(len - hl, -hw), pt(len, 0), pt(len - hl, hw), pt(len - hl, sw), pt(0, sw)]); },
  draw(d, g, P, fill) { fill(g.polys[0], d.fill || d.color); },
});
def('rotrect', { icon: '<path d="M4 16L14 4l10 8-10 12z"/>',
  init: d => { d.color = '#9c27b0'; d.fill = 'rgba(156,39,176,0.15)'; },
  geo(d, P, g) { const [a, b, c] = P, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, w = (c[0] - a[0]) * nx + (c[1] - a[1]) * ny;
    const q = [a, b, [b[0] + nx * w, b[1] + ny * w], [a[0] + nx * w, a[1] + ny * w]]; g.polys.push(q); g.segs.push(...segsOf([...q, q[0]])); g.handles = [a, b, mid(q[2], q[3])]; },
  draw(d, g, P, fill) { fill(g.polys[0], d.fill); stroke(d.color, d.width, d.dash); g.segs.forEach(line); },
});
def('path', { icon: '<path d="M4 22l6-10 6 6 8-12M20 6h4v4"/>',
  geo(d, P, g) { g.segs.push(...segsOf(P)); },
  draw(d, g, P) { stroke(d.color, d.width, d.dash); path(P); ctx.stroke(); if (P.length > 1) arrowHead(...P[P.length - 2], ...P[P.length - 1], 8 + (d.width || 1) * 2, d.color); },
});
def('polyline', { icon: '<path d="M4 20l5-14 9 4 6 10-12 4z"/>',
  init: d => { d.fill = 'rgba(41,98,255,0.15)'; },
  geo(d, P, g) { g.segs.push(...segsOf(P)); if (P.length > 2) { g.segs.push([...P[P.length - 1], ...P[0]]); g.polys.push(P); } },
  draw(d, g, P, fill) { if (P.length > 2) fill(P, d.fill); stroke(d.color, d.width, d.dash); path(P, P.length > 2); ctx.stroke(); },
});
def('ellipse', { icon: '<ellipse cx="14" cy="14" rx="11" ry="7"/>',
  init: d => { d.color = '#9c27b0'; d.fill = 'rgba(156,39,176,0.15)'; },
  geo(d, P, g) { const [a, b] = P, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2, ry = Math.abs(b[1] - a[1]) / 2, pts = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2; pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); } g.el = [cx, cy, rx, ry]; g.segs.push(...segsOf(pts)); g.polys.push(pts); },
  draw(d, g) { const [cx, cy, rx, ry] = g.el; ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(rx, .5), Math.max(ry, .5), 0, 0, Math.PI * 2); if (d.fill) { ctx.fillStyle = d.fill; ctx.fill(); } stroke(d.color, d.width, d.dash); ctx.stroke(); },
});
function circum(a, b, c) { const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-6) return null; const ux = ((a[0] ** 2 + a[1] ** 2) * (b[1] - c[1]) + (b[0] ** 2 + b[1] ** 2) * (c[1] - a[1]) + (c[0] ** 2 + c[1] ** 2) * (a[1] - b[1])) / d, uy = ((a[0] ** 2 + a[1] ** 2) * (c[0] - b[0]) + (b[0] ** 2 + b[1] ** 2) * (a[0] - c[0]) + (c[0] ** 2 + c[1] ** 2) * (b[0] - a[0])) / d; return [ux, uy, Math.hypot(a[0] - ux, a[1] - uy)]; }
def('arc', { icon: '<path d="M4 22a12 12 0 0120 0"/>',
  geo(d, P, g) { const [a, b, c] = P; const cc = circum(a, b, c); if (!cc) { g.ap = [a, b, c]; g.segs.push(...segsOf(g.ap)); return; } const [ux, uy, r] = cc; let t0 = Math.atan2(a[1] - uy, a[0] - ux), t1 = Math.atan2(b[1] - uy, b[0] - ux), t2 = Math.atan2(c[1] - uy, c[0] - ux); const norm = t => (t - t0 + 4 * Math.PI) % (2 * Math.PI); let e = norm(t1); if (norm(t2) > e) e -= 2 * Math.PI; g.ap = arcPts(ux, uy, r, t0, t0 + e, 64); g.segs.push(...segsOf(g.ap)); },
  draw(d, g) { stroke(d.color, d.width, d.dash); path(g.ap); ctx.stroke(); },
});
const quad = (a, c, b, n = 40) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return o; };
const cubic = (a, c1, c2, b, n = 50) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u ** 3 * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * b[0], u ** 3 * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * b[1]]); } return o; };
def('curve', { icon: '<path d="M4 22Q14 0 24 22"/>',
  geo(d, P, g) { const [a, b, c] = P; g.cv = c ? quad(a, c, b) : [a, b]; g.segs.push(...segsOf(g.cv)); },
  draw(d, g, P) { stroke(d.color, d.width, d.dash); path(g.cv); ctx.stroke(); if (D.sel === d && P[2]) { stroke('#787b86', 1, 1); line(L(...P[0], ...P[2])); line(L(...P[2], ...P[1])); } },
});
def('dcurve', { icon: '<path d="M3 14C8 0 12 0 14 14S20 28 25 14"/>',
  geo(d, P, g) { const [a, b, c1, c2] = P; g.cv = c2 ? cubic(a, c1, c2, b) : c1 ? quad(a, c1, b) : [a, b]; g.segs.push(...segsOf(g.cv)); },
  draw(d, g, P) { stroke(d.color, d.width, d.dash); path(g.cv); ctx.stroke(); if (D.sel === d && P[3]) { stroke('#787b86', 1, 1); line(L(...P[0], ...P[2])); line(L(...P[3], ...P[1])); } },
});

// ======================= ANNOTATION =======================
const noteIcon = (x, y, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x - 9, y - 9, 18, 18, 3); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.setLineDash([]); [-3, 1, 5].forEach(o => { ctx.beginPath(); ctx.moveTo(x - 5, y + o - 1); ctx.lineTo(x + 5, y + o - 1); ctx.stroke(); }); };
function tooltip(d, x, y) { if (!d.text) return; const tb = textBox({ ...d, size: d.size || 13 }, 0, 0, 8); const bx = Math.min(x + 14, G.PW - tb.w - 4), by = Math.max(4, y - tb.h - 8); ctx.fillStyle = 'rgba(255,255,255,.97)'; ctx.strokeStyle = '#d1d4dc'; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.beginPath(); ctx.roundRect(bx, by, tb.w, tb.h, 4); ctx.fill(); ctx.stroke(); drawLines(tb.lines, bx + 8, by + 4, tb.lh, '#131722', { ...d, size: d.size || 13 }); }
const scrMove = (d, orig, dx, dy) => { d.ax = Math.max(0, Math.min(.98, orig.ax + dx / G.PW)); d.ay = Math.max(.02, Math.min(1, orig.ay + dy / G.PH)); };
const scrInit = (d, pt) => { const x = t2x(pt.t), y = p2y(pt.p); d.ax = x != null ? x / G.PW : .5; d.ay = y != null ? y / G.PH : .5; };
def('atext', { icon: '<path d="M7 7h14M14 7v15"/><rect x="3" y="3" width="22" height="22" rx="2" stroke-dasharray="2 2"/>', screen: true,
  init: (d, pt) => { scrInit(d, pt); d.text = ''; d.color = TH().draw; d.size = 14; },
  geo(d, P, g) { const tb = textBox(d, 0, 0, 0); g.cb = [P[0][0], P[0][1] - d.size, tb.w + 4, tb.h]; g.boxes.push(g.cb); g.handles = []; g.tb = tb; },
  draw(d, g, P) { drawLines(g.tb.lines, P[0][0], P[0][1] - d.size, g.tb.lh, d.color, d); if (D.sel === d) { stroke('#2962ff', 1, 1); ctx.strokeRect(...g.cb); } },
  move: scrMove,
});
for (const [id, scr] of [['note', false], ['anote', true]])
  def(id, { icon: id === 'note' ? '<rect x="5" y="5" width="18" height="18" rx="2"/><path d="M9 11h10M9 15h10M9 19h6"/>' : '<rect x="5" y="5" width="18" height="18" rx="2"/><path d="M9 11h10M9 15h10"/><path d="M14 23v3" />', screen: scr,
    init: (d, pt) => { if (scr) scrInit(d, pt); d.text = ''; d.color = '#2962ff'; d.size = 13; },
    geo(d, P, g) { g.boxes.push([P[0][0] - 10, P[0][1] - 10, 20, 20]); g.cb = [P[0][0] + 14, P[0][1] - 30, 200, 24]; g.handles = []; },
    draw(d, g, P) { noteIcon(P[0][0], P[0][1], d.color); if (D.sel === d || D.hover === d) tooltip(d, P[0][0], P[0][1]); },
    move: scr ? scrMove : undefined });
def('pin', { icon: '<path d="M14 25s-7-8-7-13a7 7 0 0114 0c0 5-7 13-7 13z"/><circle cx="14" cy="12" r="2.5"/>',
  init: d => { d.text = ''; d.color = '#f23645'; d.size = 13; },
  geo(d, P, g) { g.boxes.push([P[0][0] - 9, P[0][1] - 26, 18, 26]); g.cb = [P[0][0] + 14, P[0][1] - 40, 200, 24]; g.handles = []; },
  draw(d, g, P) { const [x, y] = P[0]; ctx.fillStyle = d.color; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - 4, y - 8, x - 9, y - 12, x - 9, y - 17); ctx.arc(x, y - 17, 9, Math.PI, 0); ctx.bezierCurveTo(x + 9, y - 12, x + 4, y - 8, x, y); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - 17, 3.5, 0, 7); ctx.fill(); if (D.sel === d || D.hover === d) tooltip(d, x, y - 26); },
});
def('comment', { icon: '<path d="M5 6h18v12h-8l-6 5v-5H5z"/>',
  init: d => { d.text = ''; d.color = '#131722'; d.fill = 'rgba(255,255,255,1)'; d.size = 13; },
  geo(d, P, g) { const tb = textBox(d, 0, 0, 10); const [x, y] = P[0]; g.cb = [x, y - tb.h - 12, Math.max(tb.w, 40), tb.h]; g.boxes.push(g.cb); g.tb = tb; g.handles = [P[0]]; },
  draw(d, g, P) { const [x, y] = P[0], [bx, by, w, h] = g.cb; ctx.fillStyle = d.fill || '#fff'; ctx.strokeStyle = '#2962ff'; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.beginPath(); ctx.roundRect(bx, by, w, h, 10); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx + 8, by + h - 1); ctx.lineTo(bx + 20, by + h - 1); ctx.closePath(); ctx.fill(); drawLines(g.tb.lines, bx + 10, by + 5, g.tb.lh, d.color, d); },
});
def('signpost', { icon: '<path d="M14 25V8"/><rect x="6" y="3" width="16" height="7" rx="2"/>',
  init: d => { d.text = ''; d.color = '#2962ff'; d.size = 13; },
  geo(d, P, g) { const tb = textBox(d, 0, 0, 8); const [x, y] = P[0]; g.cb = [x - tb.w / 2, y - 46 - tb.h, tb.w, tb.h]; g.boxes.push(g.cb); g.segs.push(L(x, y, x, y - 46)); g.tb = tb; },
  draw(d, g, P) { const [x, y] = P[0], [bx, by, w, h] = g.cb; stroke(d.color, 1.5, 0); line(L(x, y, x, y - 46)); ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.roundRect(bx, by, w, h, 4); ctx.fill(); drawLines(g.tb.lines, bx + 8, by + 4, g.tb.lh, '#fff', d); },
});
def('pnote', { icon: '<path d="M4 22L16 10"/><rect x="15" y="5" width="10" height="7" rx="1.5"/>',
  init: d => { d.color = '#2962ff'; d.size = 12; },
  geo(d, P, g) { g.segs.push(L(...P[0], ...P[1])); ctx.font = font(12); const w = ctx.measureText(fmt(d.pts[0].p)).width + 14; g.cb = [P[1][0] - w / 2, P[1][1] - 22, w, 20]; g.boxes.push(g.cb); },
  draw(d, g, P) { stroke(d.color, d.width, d.dash); line(L(...P[0], ...P[1])); ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(P[0][0], P[0][1], 3, 0, 7); ctx.fill(); const [bx, by, w, h] = g.cb; ctx.beginPath(); ctx.roundRect(bx, by, w, h, 4); ctx.fill(); txt(fmt(d.pts[0].p), bx + w / 2, by + h / 2, '#fff', 'center', 'middle', 12); },
});

// ======================= added to match TradingView's menus =======================
// Ghost feed: draw a path, get made-up candles that follow it
def('ghost', { icon: '<path d="M6 8v12M10 11v10M14 6v10M18 9v8M22 5v9" stroke-dasharray="2 1.5"/><path d="M4 20l6-6 4 2 10-10"/>',
  init: d => { d.color = '#787b86'; d.seed = Math.floor(Math.random() * 1e6); },
  geo(d, P, g) {
    g.segs.push(...segsOf(P)); g.cs = []; const pts = d.pts; let rnd = d.seed || 1; const R = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
    for (let i = 1; i < pts.length; i++) {
      const la = Math.round(t2l(pts[i - 1].t)), lb = Math.round(t2l(pts[i].t)); if (lb <= la) continue;
      const pa = pts[i - 1].p, pb = pts[i].p, n = lb - la, amp = Math.abs(pb - pa) / n || Math.abs(pa) * 0.0005;
      for (let k = 0; k < n; k++) {
        const o = pa + (pb - pa) * k / n + (R() - .5) * amp * .6, c = pa + (pb - pa) * (k + 1) / n + (R() - .5) * amp * .6;
        const hi = Math.max(o, c) + R() * amp * .8, lo = Math.min(o, c) - R() * amp * .8, x = lx(la + k + 1);
        if (x != null) g.cs.push({ x, o: p2y(o), c: p2y(c), h: p2y(hi), l: p2y(lo), up: c >= o });
      }
    }
    const l0 = t2l(pts[0].t); g.w = Math.max(1, ((lx(l0 + 1) || 0) - (lx(l0) || 0)) * 0.7);
  },
  draw(d, g, P) {
    const up = (S.cfg && S.cfg.up) || '#089981', dn = (S.cfg && S.cfg.dn) || '#f23645';
    for (const c of g.cs) { const col = withAlpha(c.up ? up : dn, .55); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1; ctx.setLineDash([]); line(L(c.x, c.h, c.x, c.l)); ctx.fillRect(c.x - g.w / 2, Math.min(c.o, c.c), g.w, Math.max(1, Math.abs(c.c - c.o))); }
    if (D.sel === d || D.creating) { stroke(d.color, 1, 1); path(P); ctx.stroke(); }
  },
});
// Anchored volume profile: from the anchor bar to the latest bar
def('avp', { icon: '<path d="M5 4v20M5 7h8M5 11h14M5 15h10M5 19h6"/><circle cx="5" cy="24" r="2" fill="currentColor"/>',
  init: d => { d.rows = 24; },
  geo(d, P, g) { const B = bars(); if (!B.length) return; const d2 = { ...d, pts: [d.pts[0], { t: B[B.length - 1].time, p: d.pts[0].p }] }; EXT.frvp.geo(d2, P, g); g.handles = [g.handles[0]]; },
  draw(d, g) { if (g.vp) EXT.frvp.draw(d, g); },
  handle(d, h, pt) { d.pts[0] = { t: pt.t, p: pt.p }; },
});
// Table: rows separated by ";" or new lines, cells by "|"
def('table', { icon: '<rect x="4" y="6" width="20" height="16" rx="1"/><path d="M4 11.5h20M4 17h20M11 6v16M17.5 6v16"/>',
  init: d => { d.text = ''; d.color = '#d1d4dc'; d.fill = 'rgba(19,23,34,0.85)'; d.size = 13; },
  geo(d, P, g) {
    const rows = String(d.text || 'Cell | Cell ; Cell | Cell').split(/\n|;/).map(r => r.split('|').map(c => c.trim()));
    const nc = Math.max(...rows.map(r => r.length)); ctx.font = font(d.size || 13);
    const cw = Array(nc).fill(40); rows.forEach(r => r.forEach((c, i) => cw[i] = Math.max(cw[i], ctx.measureText(c).width + 16)));
    const rh = (d.size || 13) + 12, [x, y] = P[0], W = cw.reduce((a, b) => a + b, 0);
    g.tbl = { rows, cw, rh, x, y }; g.cb = [x, y, W, rh * rows.length]; g.boxes.push(g.cb); g.handles = [P[0]];
  },
  draw(d, g) {
    const { rows, cw, rh, x, y } = g.tbl, [, , W, H] = g.cb;
    ctx.fillStyle = d.fill || 'rgba(19,23,34,.85)'; ctx.fillRect(x, y, W, H); stroke('#5d606b', 1, 0); ctx.strokeRect(x + .5, y + .5, W, H);
    let cx = x; cw.forEach((w, i) => { if (i) line(L(cx, y, cx, y + H)); cx += w; }); rows.forEach((r, i) => { if (i) line(L(x, y + i * rh, x + W, y + i * rh)); });
    ctx.font = font(d.size || 13, d.bold, d.italic); ctx.fillStyle = d.color || '#d1d4dc'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    rows.forEach((r, ri) => { let xx = x; r.forEach((c, ci) => { ctx.fillText(c, xx + 8, y + ri * rh + rh / 2); xx += cw[ci]; }); });
    if (D.sel === d) { stroke('#2962ff', 1, 1); ctx.strokeRect(x - 2, y - 2, W + 4, H + 4); }
  },
});
// Image: pick a picture from the computer and place it between two points
const IMG_CACHE = {};
function pickImage(d) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => {
    const k = Math.min(1, 800 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    d.img = c.toDataURL(f.type === 'image/png' ? 'image/png' : 'image/jpeg', .85); delete IMG_CACHE[d.id]; saveDrawings(); draw(); }; im.src = r.result; }; r.readAsDataURL(f); };
  inp.click();
}
window.pickImage = pickImage;
def('image', { icon: '<rect x="4" y="6" width="20" height="16" rx="2"/><circle cx="10" cy="11" r="2"/><path d="M4 20l6-5 4 3 4-4 6 6"/>',
  init: d => { d.color = '#2962ff'; },
  finish: d => setTimeout(() => pickImage(d), 50),
  geo(d, P, g) { const [a, b] = P; if (!b) return; g.r = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])]; g.boxes.push(g.r); },
  draw(d, g) {
    if (!g.r) return; const [x, y, w, h] = g.r;
    if (d.img) { let im = IMG_CACHE[d.id]; if (!im || im.src !== d.img) { im = IMG_CACHE[d.id] = new Image(); im.onload = () => draw(); im.src = d.img; } if (im.complete && im.naturalWidth) ctx.drawImage(im, x, y, w, h); }
    else { ctx.fillStyle = 'rgba(41,98,255,.08)'; ctx.fillRect(x, y, w, h); stroke(d.color, 1, 1); ctx.strokeRect(x, y, w, h); txt('Double-click to choose an image', x + w / 2, y + h / 2, '#787b86', 'center'); }
    if (D.sel === d) { stroke('#2962ff', 1, 1); ctx.strokeRect(x, y, w, h); }
  },
});

// AI range: pick a stretch of bars and get an automatic summary of it (trend, change, volatility, extremes)
function rangeStats(a, b) {
  const B = bars(); a = clampL(a); b = clampL(b); if (a > b) [a, b] = [b, a]; const xs = B.slice(a, b + 1); if (xs.length < 2) return null;
  let hi = -Infinity, lo = Infinity, hiI = a, loI = a, vol = 0, tr = 0, peak = xs[0].close, dd = 0, up = 0;
  xs.forEach((x, i) => { if (x.high > hi) { hi = x.high; hiI = a + i; } if (x.low < lo) { lo = x.low; loI = a + i; } vol += x.volume || 0; tr += x.high - x.low; if (x.close >= x.open) up++; peak = Math.max(peak, x.close); dd = Math.max(dd, (peak - x.close) / peak); });
  const n = xs.length, mx = (n - 1) / 2, my = xs.reduce((s, x) => s + x.close, 0) / n; let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { sxy += (i - mx) * (x.close - my); sxx += (i - mx) ** 2; syy += (x.close - my) ** 2; });
  const slope = sxy / sxx, r2 = syy ? (sxy * sxy) / (sxx * syy) : 0, ch = xs[n - 1].close - xs[0].open, chp = ch / xs[0].open * 100, atr = tr / n;
  const trend = r2 < 0.25 ? 'Sideways / ranging' : slope > 0 ? (r2 > 0.6 ? 'Strong uptrend' : 'Uptrend') : (r2 > 0.6 ? 'Strong downtrend' : 'Downtrend');
  return { a, b, n, hi, lo, hiI, loI, ch, chp, atr, vol, up, dd, trend, r2, first: xs[0], last: xs[n - 1] };
}
def('airange', { icon: '<path d="M5 6v16M23 6v16"/><path d="M14 8l1.6 4.4L20 14l-4.4 1.6L14 20l-1.6-4.4L8 14l4.4-1.6z"/>',
  init: d => { d.color = '#7e57c2'; },
  geo(d, P, g) { const [a, b] = P; if (!b) { g.segs.push([a[0], 0, a[0], G.PH]); return; } const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]); g.r = [x1, 0, x2 - x1, G.PH]; g.boxes.push([x1, 0, x2 - x1, G.PH]); g.handles = [[a[0], G.PH / 2], [b[0], G.PH / 2]]; g.st = rangeStats(t2l(d.pts[0].t), t2l(d.pts[1].t)); },
  handle(d, h, pt) { d.pts[h] = { t: pt.t, p: pt.p }; },
  draw(d, g) {
    if (!g.r) { stroke(d.color, 1, 1); g.segs.forEach(line); return; }
    const [x, , w] = g.r; ctx.fillStyle = withAlpha(d.color, .08); ctx.fillRect(x, 0, w, G.PH); stroke(d.color, 1, 0); line(L(x, 0, x, G.PH)); line(L(x + w, 0, x + w, G.PH));
    const s = g.st; if (!s) return;
    const yh = p2y(s.hi), yl = p2y(s.lo); stroke(d.color, 1, 1); line(L(x, yh, x + w, yh)); line(L(x, yl, x + w, yl));
    const rows = [['Trend', s.trend], ['Change', `${s.ch >= 0 ? '+' : ''}${fmt(s.ch)} (${s.chp >= 0 ? '+' : ''}${s.chp.toFixed(2)}%)`], ['High / Low', `${fmt(s.hi)} / ${fmt(s.lo)}`], ['Range', `${fmt(s.hi - s.lo)} (${((s.hi - s.lo) / s.lo * 100).toFixed(2)}%)`], ['Avg bar range', fmt(s.atr)], ['Bars', `${s.n} (${s.up} up, ${s.n - s.up} down)`], ['Max drawdown', (s.dd * 100).toFixed(2) + '%']];
    if (s.vol) rows.push(['Volume', fmtN ? fmtN(s.vol) : String(Math.round(s.vol))]);
    ctx.font = font(12); const lw = Math.max(...rows.map(r => ctx.measureText(r[0]).width)), vw = Math.max(...rows.map(r => ctx.measureText(r[1]).width)), bw = lw + vw + 34, bh = rows.length * 18 + 34;
    let bx = x + w + 10; if (bx + bw > G.PW) bx = Math.max(4, x - bw - 10); const by = Math.max(8, Math.min(G.PH - bh - 8, (yh + yl) / 2 - bh / 2));
    ctx.fillStyle = 'rgba(255,255,255,.97)'; ctx.strokeStyle = withAlpha(d.color, .6); ctx.lineWidth = 1; ctx.setLineDash([]); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.fill(); ctx.stroke();
    ctx.font = font(12, true); ctx.fillStyle = d.color; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText('✦ Range summary', bx + 12, by + 16);
    rows.forEach((r, i) => { const yy = by + 36 + i * 18; ctx.font = font(12); ctx.fillStyle = '#787b86'; ctx.fillText(r[0], bx + 12, yy); ctx.fillStyle = i === 1 ? (s.ch >= 0 ? '#089981' : '#f23645') : '#131722'; ctx.font = font(12, i === 0); ctx.fillText(r[1], bx + 22 + lw, yy); });
  },
});
// Post: a small social-post style card; Idea: a light-bulb marker that shows its text on hover
def('post', { icon: '<rect x="4" y="4" width="20" height="20" rx="3"/><path d="M9 9l10 10M19 9L9 19"/>',
  init: d => { d.text = ''; d.color = '#131722'; d.size = 13; },
  geo(d, P, g) { const tb = textBox({ ...d, text: d.text || 'Post' }, 0, 0, 0); const [x, y] = P[0], w = Math.max(180, tb.w + 24), h = tb.h + 44; g.cb = [x, y - h, w, h]; g.boxes.push(g.cb); g.tb = tb; g.handles = [P[0]]; },
  draw(d, g) {
    const [bx, by, w, h] = g.cb; ctx.fillStyle = '#fff'; ctx.strokeStyle = D.sel === d ? '#2962ff' : '#d1d4dc'; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.beginPath(); ctx.roundRect(bx, by, w, h, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#131722'; ctx.beginPath(); ctx.arc(bx + 18, by + 18, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = font(10, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('GT', bx + 18, by + 18.5); ctx.textAlign = 'left';
    ctx.fillStyle = '#131722'; ctx.font = font(12, true); ctx.fillText('Gurleen Trader', bx + 34, by + 14); ctx.fillStyle = '#787b86'; ctx.font = font(11); ctx.fillText(disp(S.symbol) + ' · ' + S.tf, bx + 34, by + 27);
    drawLines(g.tb.lines.map(l => l || ' '), bx + 12, by + 36, g.tb.lh, d.text ? '#131722' : '#9598a1', d);
  },
});
def('idea', { icon: '<path d="M10 17a6 6 0 118 0c-1 1-1.5 2-1.5 3h-5c0-1-.5-2-1.5-3zM11.5 23h5"/><path d="M14 13v3"/>',
  init: d => { d.text = ''; d.color = '#ff9800'; d.size = 13; },
  geo(d, P, g) { g.boxes.push([P[0][0] - 11, P[0][1] - 24, 22, 26]); g.cb = [P[0][0] + 14, P[0][1] - 40, 200, 24]; g.handles = []; },
  draw(d, g, P) { const [x, y] = P[0]; ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(x, y - 14, 9, 0, 7); ctx.fill(); ctx.fillRect(x - 4, y - 6, 8, 5); ctx.fillStyle = '#fff'; ctx.font = font(11, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, y - 13.5); ctx.textAlign = 'left'; if (D.sel === d || D.hover === d) tooltip(d, x, y - 4); },
});
}
