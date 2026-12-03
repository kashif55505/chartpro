// ------------------------------------------------------------------ Sessions & ICT Killzones
// Our own implementation (the TradingView script by 0xCryptoVince is closed source):
// trading sessions as high/low boxes, ICT killzones (as a strip at the bottom, boxes or background),
// optional session high/low lines extended until price takes them, day separators, day labels and weekends.
IND_DEFS.KZ = { name: 'Sessions & ICT Killzones', short: 'Sessions & ICT Killzones', pane: 0, p: {}, plots: [], custom: true };

const KZ_DEFAULT = () => ({
  sessions: [
    { on: true, name: 'Asia', tz: 'UTC', from: '00:00', to: '09:00', color: '#2962ff' },
    { on: true, name: 'London', tz: 'UTC', from: '07:00', to: '16:00', color: '#ff9800' },
    { on: true, name: 'New York', tz: 'UTC', from: '13:00', to: '22:00', color: '#089981' },
  ],
  killzones: [
    { on: true, name: 'Asia KZ', tz: 'NY', from: '20:00', to: '00:00', color: '#7e57c2' },
    { on: true, name: 'London KZ', tz: 'NY', from: '02:00', to: '05:00', color: '#00bcd4' },
    { on: true, name: 'NY AM KZ', tz: 'NY', from: '07:00', to: '10:00', color: '#f23645' },
    { on: false, name: 'NY Lunch', tz: 'NY', from: '12:00', to: '13:00', color: '#787b86' },
    { on: true, name: 'NY PM KZ', tz: 'NY', from: '13:30', to: '16:00', color: '#e91e63' },
    { on: false, name: 'London Close KZ', tz: 'NY', from: '10:00', to: '12:00', color: '#4caf50' },
  ],
  showSessions: true, sessMode: 'box',          // box | background | lines
  showKZ: true, kzMode: 'bottom',               // bottom | box | background
  labels: true, hiloLabels: true, extend: false, weekendsSess: false, weekendsKZ: false,
  daySep: true, dayLabels: true, weekendBg: true,
  maxTfSess: 3600, maxTfKZ: 3600, opacity: 12,
});
const kzOf = ind => { if (!ind.kz) ind.kz = KZ_DEFAULT(); return ind.kz; };

// time zone: UTC or New York (ICT times, summer/winter time handled automatically)
const nyFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
const nyOffCache = new Map();
function nyOffset(t) {   // seconds to add to UTC to get New York wall time, cached per hour
  const k = Math.floor(t / 3600); let v = nyOffCache.get(k); if (v != null) return v;
  const p = Object.fromEntries(nyFmt.formatToParts(new Date(k * 3600000)).map(x => [x.type, x.value]));
  v = (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour % 24, +p.minute) / 1000) - k * 3600; nyOffCache.set(k, v); return v;
}
const wall = (t, tz) => t + (tz === 'NY' ? nyOffset(t) : 0);
const hm = s => { const [h, m] = String(s).split(':').map(Number); return ((h || 0) * 60 + (m || 0)) % 1440; };

// find every window of one session in the loaded bars: [{i0, i1, hi, lo, hiI, loI, day}]
function kzWindows(item, weekends) {
  const B = S.bars, out = [], f = hm(item.from), to = hm(item.to); if (f === to) return out;
  const wrap = to < f, len = (to - f + 1440) % 1440; let cur = null;
  for (let i = 0; i < B.length; i++) {
    const w = wall(B[i].time, item.tz), mins = Math.floor(w / 60) % 1440;
    const inS = wrap ? (mins >= f || mins < to) : (mins >= f && mins < to);
    if (!inS) { if (cur) { out.push(cur); cur = null; } continue; }
    const startDay = Math.floor((w / 60 - ((mins - f + 1440) % 1440)) / 1440);   // day the window started (wall time)
    if (cur && cur.day !== startDay) { out.push(cur); cur = null; }
    if (!cur) {
      const dow = new Date(startDay * 86400000).getUTCDay();
      if (!weekends && (dow === 0 || dow === 6)) continue;
      cur = { i0: i, i1: i, hi: B[i].high, lo: B[i].low, hiI: i, loI: i, day: startDay, len };
    }
    cur.i1 = i; if (B[i].high > cur.hi) { cur.hi = B[i].high; cur.hiI = i; } if (B[i].low < cur.lo) { cur.lo = B[i].low; cur.loI = i; }
  }
  if (cur) { cur.live = true; out.push(cur); }
  // a window still running: is the current time inside it?
  for (const o of out) { const endWall = (o.day * 1440 + hm(item.from) + o.len) * 60; o.done = wall(B[o.i1].time, item.tz) + TF[S.tf] > endWall - 1 || !o.live; }
  return out;
}
// session high / low lines run on until price trades through them
function mitigation(o) { const B = S.bars; let hEnd = null, lEnd = null; for (let i = o.i1 + 1; i < B.length && (hEnd == null || lEnd == null); i++) { if (hEnd == null && B[i].high >= o.hi) hEnd = i; if (lEnd == null && B[i].low <= o.lo) lEnd = i; } o.hEnd = hEnd; o.lEnd = lEnd; }

const kzCache = { key: '', data: null };
function kzData(ind) {
  const c = kzOf(ind), B = S.bars; if (!B.length) return null;
  const L = B[B.length - 1], key = ind.id + B.length + ':' + B[0].time + ':' + L.time + ':' + L.high + ':' + L.low + ':' + S.tf + JSON.stringify(c);
  if (kzCache.key === key) return kzCache.data;
  const sess = c.sessions.filter(s => s.on).map(s => ({ s, w: kzWindows(s, c.weekendsSess) }));
  const kz = c.killzones.filter(s => s.on).map(s => ({ s, w: kzWindows(s, c.weekendsKZ) }));
  if (c.extend) sess.forEach(x => x.w.forEach(mitigation));
  kzCache.key = key; kzCache.data = { sess, kz }; return kzCache.data;
}

const hexA = (hex, a) => { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
class SessionPrim {
  constructor() { this._v = { zOrder: () => 'bottom', renderer: () => this }; this._t = { zOrder: () => 'top', renderer: () => ({ draw: tg => this.drawTop(tg) }) }; }
  attached(p) { this.req = p.requestUpdate; }
  detached() { this.req = null; }
  updateAllViews() {}
  paneViews() { return [this._v, this._t]; }
  list() { return S.inds.filter(i => i.type === 'KZ' && !i.hidden); }
  geom(scope) {
    const r = ts.getVisibleLogicalRange(); if (!r) return null;
    const bs = ts.options().barSpacing || 6, X = i => ts.logicalToCoordinate(i), Y = p => main.priceToCoordinate(p);
    return { r, bs, X, Y, W: scope.mediaSize.width, H: scope.mediaSize.height, from: Math.floor(r.from) - 2, to: Math.ceil(r.to) + 2 };
  }
  draw(target) {   // backgrounds, boxes (behind the candles)
    const inds = this.list(); if (!inds.length || !S.bars.length) return;
    target.useMediaCoordinateSpace(scope => {
      const g = this.geom(scope); if (!g) return; const c = scope.context, B = S.bars, tfs = TF[S.tf];
      for (const ind of inds) {
        const k = kzOf(ind), d = kzData(ind); if (!d) continue; const op = Math.max(2, Math.min(60, +k.opacity || 12)) / 100;
        // weekends and day separators
        if ((k.weekendBg || k.daySep) && tfs < 86400) {
          let prevDay = null;
          for (let i = Math.max(0, g.from); i <= Math.min(B.length - 1, g.to); i++) {
            const day = Math.floor(B[i].time / 86400), x = g.X(i); if (x == null) continue;
            const dow = new Date(day * 86400000).getUTCDay();
            if (k.weekendBg && (dow === 0 || dow === 6)) { c.fillStyle = 'rgba(120,123,134,.07)'; c.fillRect(x - g.bs / 2, 0, g.bs + .5, g.H); }
            if (k.daySep && prevDay != null && day !== prevDay) { c.strokeStyle = 'rgba(120,123,134,.45)'; c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(Math.round(x - g.bs / 2) + .5, 0); c.lineTo(Math.round(x - g.bs / 2) + .5, g.H); c.stroke(); c.setLineDash([]); }
            prevDay = day;
          }
        }
        if (k.showSessions && tfs <= k.maxTfSess) for (const { s, w } of d.sess) for (const o of w) {
          if (o.i1 < g.from || o.i0 > g.to) continue;
          const x0 = g.X(o.i0) - g.bs / 2, x1 = g.X(o.i1) + g.bs / 2;
          if (k.sessMode === 'background') { c.fillStyle = hexA(s.color, op * .8); c.fillRect(x0, 0, x1 - x0, g.H); continue; }
          const yh = g.Y(o.hi), yl = g.Y(o.lo); if (yh == null || yl == null) continue;
          if (k.sessMode === 'box') { c.fillStyle = hexA(s.color, op); c.fillRect(x0, yh, x1 - x0, yl - yh); c.strokeStyle = hexA(s.color, .75); c.lineWidth = 1; c.setLineDash(o.done ? [] : [4, 3]); c.strokeRect(Math.round(x0) + .5, Math.round(yh) + .5, Math.round(x1 - x0), Math.round(yl - yh)); c.setLineDash([]); }
        }
        if (k.showKZ && tfs <= k.maxTfKZ && k.kzMode !== 'bottom') for (const { s, w } of d.kz) for (const o of w) {
          if (o.i1 < g.from || o.i0 > g.to) continue;
          const x0 = g.X(o.i0) - g.bs / 2, x1 = g.X(o.i1) + g.bs / 2;
          if (k.kzMode === 'background') { c.fillStyle = hexA(s.color, op * .9); c.fillRect(x0, 0, x1 - x0, g.H); continue; }
          const yh = g.Y(o.hi), yl = g.Y(o.lo); if (yh == null || yl == null) continue;
          c.fillStyle = hexA(s.color, op * 1.3); c.fillRect(x0, yh, x1 - x0, yl - yh); c.strokeStyle = hexA(s.color, .9); c.lineWidth = 1; c.strokeRect(Math.round(x0) + .5, Math.round(yh) + .5, Math.round(x1 - x0), Math.round(yl - yh));
        }
      }
    });
  }
  drawTop(target) {   // lines, labels and the killzone strip (on top, so they are readable)
    const inds = this.list(); if (!inds.length || !S.bars.length) return;
    target.useMediaCoordinateSpace(scope => {
      const g = this.geom(scope); if (!g) return; const c = scope.context, B = S.bars, tfs = TF[S.tf], th = TH();
      c.font = '11px -apple-system,BlinkMacSystemFont,"Trebuchet MS",Roboto,Ubuntu,sans-serif'; c.textBaseline = 'middle';
      const lbl = (txt, x, y, col, align = 'left') => { c.fillStyle = col; c.textAlign = align; c.fillText(txt, x, y); };
      for (const ind of inds) {
        const k = kzOf(ind), d = kzData(ind); if (!d) continue;
        if (k.dayLabels && tfs < 86400) {   // weekday names at the top, in the middle of each day
          let s0 = null;
          const flush = (a, b) => { const xa = g.X(a), xb = g.X(b); if (xa == null || xb == null || xb - xa < 30) return; lbl(DAYS[new Date(Math.floor(B[a].time / 86400) * 86400000).getUTCDay()], (xa + xb) / 2, g.H - (k.showKZ && k.kzMode === 'bottom' && tfs <= k.maxTfKZ ? 24 : 10), th.text, 'center'); };
          for (let i = Math.max(0, g.from); i <= Math.min(B.length - 1, g.to); i++) { if (s0 == null) s0 = i; if (i === B.length - 1 || Math.floor(B[i + 1].time / 86400) !== Math.floor(B[i].time / 86400)) { flush(s0, i); s0 = null; } }
        }
        if (k.showSessions && tfs <= k.maxTfSess) for (const { s, w } of d.sess) for (const o of w) {
          const x0 = g.X(o.i0) - g.bs / 2, x1 = g.X(o.i1) + g.bs / 2; const yh = g.Y(o.hi), yl = g.Y(o.lo); if (yh == null || yl == null) continue;
          const xe = q => q == null ? g.W : g.X(q);
          if (k.sessMode === 'lines' || k.extend) {
            c.strokeStyle = hexA(s.color, .9); c.lineWidth = 1;
            const hx = k.extend && o.done ? xe(o.hEnd) : x1, lx = k.extend && o.done ? xe(o.lEnd) : x1;
            if (o.i1 >= g.from || hx > 0) { c.beginPath(); c.moveTo(x0, Math.round(yh) + .5); c.lineTo(hx, Math.round(yh) + .5); c.moveTo(x0, Math.round(yl) + .5); c.lineTo(lx, Math.round(yl) + .5); c.stroke(); }
          }
          if (o.i1 < g.from || o.i0 > g.to) continue;
          if (k.labels && k.sessMode !== 'background') lbl(s.name, x0 + 4, k.sessMode === 'box' ? yh + 9 : yh - 8, s.color);   // name inside the box, prices outside
          if (k.labels && k.sessMode === 'background') lbl(s.name, x0 + 3, 22, s.color);
          if (k.hiloLabels && k.sessMode !== 'background' && x1 - x0 > 60) { lbl(fmt(o.hi), x1 - 3, yh - 8, hexA(s.color, .9), 'right'); lbl(fmt(o.lo), x1 - 3, yl + 9, hexA(s.color, .9), 'right'); }
        }
        if (k.showKZ && tfs <= k.maxTfKZ) {
          const hideKzLbl = k.labels && k.showSessions && k.sessMode !== 'background' && k.kzMode !== 'bottom';   // when session labels show, killzone labels step aside
          for (const { s, w } of d.kz) for (const o of w) {
            if (o.i1 < g.from || o.i0 > g.to) continue;
            const x0 = g.X(o.i0) - g.bs / 2, x1 = g.X(o.i1) + g.bs / 2;
            if (k.kzMode === 'bottom') {
              const y = g.H - 14; c.fillStyle = hexA(s.color, .85); c.fillRect(x0, y, x1 - x0, 10);
              if (k.labels && x1 - x0 > c.measureText(s.name).width + 6) { c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '600 9px -apple-system,BlinkMacSystemFont,Roboto,sans-serif'; c.fillText(s.name, (x0 + x1) / 2, y + 5.5); c.font = '11px -apple-system,BlinkMacSystemFont,"Trebuchet MS",Roboto,Ubuntu,sans-serif'; }
            } else if (k.labels && !hideKzLbl) {
              if (k.kzMode === 'background') lbl(s.name, x0 + 3, 36, s.color); else { const yh = g.Y(o.hi); if (yh != null) lbl(s.name, x0 + 3, yh - 8, s.color); }
            }
          }
        }
      }
    });
  }
}
const sessionPrim = new SessionPrim();
let sessionHost = null;
function attachSessionPrim() {   // the main series is rebuilt when the chart type changes, so re-attach each time
  if (typeof main === 'undefined' || !main) return;
  if (sessionHost !== main) { try { if (sessionHost) sessionHost.detachPrimitive(sessionPrim); } catch (e) {} try { main.attachPrimitive(sessionPrim); sessionHost = main; } catch (e) {} }
  kzCache.key = ''; if (sessionPrim.req) sessionPrim.req();
}

// settings dialog: Sessions · Killzones · Display
function kzSettings(ind) {
  const k = kzOf(ind), orig = JSON.stringify(k);
  const root = openModal(IND_DEFS.KZ.name, `<div class="tabs"><button data-tab="s" class="on">Sessions</button><button data-tab="k">Killzones</button><button data-tab="d">Display</button></div><div id="kzb" class="kzb"></div>`, '', '<button class="btn g" id="kzReset" style="margin-right:auto">Defaults</button><button class="btn g" id="dsCancel">Cancel</button><button class="btn" id="iOk">Ok</button>');
  let tab = 's';
  const rows = (arr, key) => `<div class="kzh"><span></span><span>Name</span><span>Time zone</span><span>From</span><span>To</span><span></span></div>` + arr.map((x, i) => `<div class="kzr" data-l="${key}" data-i="${i}">
      <input type="checkbox" data-f="on" ${x.on ? 'checked' : ''}><input data-f="name" value="${esc(x.name)}">
      <select data-f="tz"><option value="UTC" ${x.tz === 'UTC' ? 'selected' : ''}>UTC</option><option value="NY" ${x.tz === 'NY' ? 'selected' : ''}>New York</option></select>
      <input type="time" data-f="from" value="${x.from}"><input type="time" data-f="to" value="${x.to}">${swatch(key + i, x.color)}</div>`).join('');
  const tfOpt = (key, v) => `<select data-k="${key}">${[[300, '5 minutes'], [900, '15 minutes'], [1800, '30 minutes'], [3600, '1 hour'], [7200, '2 hours'], [14400, '4 hours']].map(([s, n]) => `<option value="${s}" ${+v === s ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const ck = (key, n) => `<label class="chk"><input type="checkbox" data-k="${key}" ${k[key] ? 'checked' : ''}>${n}</label>`;
  const body = () => {
    root.querySelector('#kzb').innerHTML = tab === 's'
      ? `<div class="fr"><label>Sessions</label><div class="ctl">${ck('showSessions', 'Show sessions')}</div></div><div class="fr"><label>Show as</label><div class="ctl"><select data-k="sessMode">${[['box', 'High / low box'], ['lines', 'High / low lines'], ['background', 'Background colour only']].map(([v, n]) => `<option value="${v}" ${k.sessMode === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>${rows(k.sessions, 'sessions')}<div class="fr" style="margin-top:8px"><label>Weekends</label><div class="ctl">${ck('weekendsSess', 'Include weekends')}</div></div><div class="fr"><label>Hide above</label><div class="ctl">${tfOpt('maxTfSess', k.maxTfSess)}</div></div>`
      : tab === 'k'
      ? `<div class="fr"><label>Killzones</label><div class="ctl">${ck('showKZ', 'Show killzones')}</div></div><div class="fr"><label>Show as</label><div class="ctl"><select data-k="kzMode">${[['bottom', 'Strip at the bottom'], ['box', 'High / low box'], ['background', 'Background colour only']].map(([v, n]) => `<option value="${v}" ${k.kzMode === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>${rows(k.killzones, 'killzones')}<p class="note">ICT killzones use New York time, so summer / winter time is handled automatically.</p><div class="fr"><label>Weekends</label><div class="ctl">${ck('weekendsKZ', 'Include weekends')}</div></div><div class="fr"><label>Hide above</label><div class="ctl">${tfOpt('maxTfKZ', k.maxTfKZ)}</div></div>`
      : `<div class="fr"><label>Labels</label><div class="ctl">${ck('labels', 'Session / killzone names')}</div></div><div class="fr"><label></label><div class="ctl">${ck('hiloLabels', 'High / low prices')}</div></div>
         <div class="fr"><label>Session levels</label><div class="ctl">${ck('extend', 'Extend highs / lows until price takes them')}</div></div>
         <div class="fr"><label>Days</label><div class="ctl">${ck('daySep', 'Day separators')}</div></div><div class="fr"><label></label><div class="ctl">${ck('dayLabels', 'Day labels')}</div></div><div class="fr"><label></label><div class="ctl">${ck('weekendBg', 'Highlight weekends')}</div></div>
         <div class="fr"><label>Fill opacity</label><div class="ctl"><input type="number" min="2" max="60" data-k="opacity" value="${k.opacity}" style="width:70px"> %</div></div>`;
  };
  body();
  const upd = () => { store.set('inds3', S.inds); attachSessionPrim(); };
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === t)); body(); return; }
    const sw = e.target.closest('[data-sw]'); if (!sw) return; const r = sw.closest('.kzr'), it = k[r.dataset.l][+r.dataset.i], rc = sw.getBoundingClientRect();
    colorMenu(rc.left, rc.bottom + 4, it.color, c => { it.color = toHex(c); sw.querySelector('i').style.background = c; upd(); }, false);
  });
  const onIn = e => {
    const el = e.target, r = el.closest('.kzr');
    if (r && el.dataset.f) { const it = k[r.dataset.l][+r.dataset.i]; it[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; }
    else if (el.dataset.k) { const key = el.dataset.k; k[key] = el.type === 'checkbox' ? el.checked : ['maxTfSess', 'maxTfKZ', 'opacity'].includes(key) ? +el.value : el.value; }
    upd();
  };
  root.addEventListener('input', onIn); root.addEventListener('change', onIn);
  $('#kzReset').onclick = () => { Object.assign(k, KZ_DEFAULT()); body(); upd(); };
  $('#iOk').onclick = () => { closeModal(); upd(); };
  $('#dsCancel').onclick = () => { Object.assign(k, JSON.parse(orig)); closeModal(); upd(); };
}
