'use strict';
const LC = LightweightCharts;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('cp_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cp_' + k, JSON.stringify(v)); } catch (e) {} }
};
const uid = () => Math.random().toString(36).slice(2, 10);
function toast(msg, kind = '') {
  const el = document.createElement('div'); el.className = 'toast ' + kind; el.textContent = msg;
  $('#toasts').appendChild(el); setTimeout(() => el.remove(), 4500);
}
function beep() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(); const g = a.createGain();
    o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .08; o.start(); setTimeout(() => { o.stop(); a.close(); }, 350); } catch (e) {}
}

const TF = { '1m': 60, '3m': 180, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '2h': 7200, '4h': 14400, '1d': 86400, '1w': 604800 };
const TF_LABEL = { '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1h', '2h': '2h', '4h': '4h', '1d': '1D', '1w': '1W' };
const TF_NAME = { '1m': '1 minute', '3m': '3 minutes', '5m': '5 minutes', '15m': '15 minutes', '30m': '30 minutes', '1h': '1 hour', '2h': '2 hours', '4h': '4 hours', '1d': '1 day', '1w': '1 week' };
const TF_LEG = { '1m': '1', '3m': '3', '5m': '5', '15m': '15', '30m': '30', '1h': '60', '2h': '120', '4h': '240', '1d': '1D', '1w': '1W' };

const S = {
  symbol: store.get('symbol2', 'YH:GC=F'),
  tf: store.get('tf', '1h'),
  ctype: store.get('ctype', 'candles'),
  bars: [], dec: 2,
  prices: {}, changes: {}, chg: {}, info: {}, meta: {},
  loadingMore: false, noMore: false, unsub: null,
};
// chart colour themes — light (white, TradingView default) or dark
const THEMES = {
  light: { bg: '#ffffff', grid: '#f0f3fa', text: '#131722', border: '#e0e3eb', cross: '#9598a1', crossLbl: '#131722', ctx: '#131722', draw: '#131722' },
  dark: { bg: '#0f0f0f', grid: '#1c1f26', text: '#d1d4dc', border: '#2a2e39', cross: '#9598a1', crossLbl: '#363a45', ctx: '#d1d4dc', draw: '#ffffff' },
};
const CFG_DEFAULT = { theme: 'light', up: '#089981', dn: '#f23645', bg: '#ffffff', grid: true, gridColor: '#f0f3fa', vol: false, countdown: true, axisLabels: true, watermark: false, legendVals: true };
S.cfg = Object.assign({}, CFG_DEFAULT, store.get('cfg', {}));
// 1.5.0: start with a clean chart — no volume and no indicators until the user adds them (then remembered)
// 1.5.5: white chart by default (dark stays available in Settings)
if (!store.get('light155', false)) { if (S.cfg.bg === '#0f0f0f') { S.cfg.theme = 'light'; S.cfg.bg = THEMES.light.bg; S.cfg.gridColor = THEMES.light.grid; } else if (!S.cfg.theme) S.cfg.theme = 'dark'; store.set('cfg', S.cfg); store.set('light155', true); }
const TH = () => THEMES[S.cfg.theme] || THEMES.light;
if (!store.get('clean150', false)) { S.cfg.vol = false; store.set('cfg', S.cfg); store.set('inds3', []); store.set('clean150', true); }
const src = s => s.split(':')[0];
const tick = s => s.slice(s.indexOf(':') + 1);
async function xfetch(url, opts) { return fetch(url, opts); }

// ------------------------------------------------------------------ data feeds
const Binance = {
  rest: ['https://api.binance.com', 'https://data-api.binance.vision', 'https://api1.binance.com', 'https://api3.binance.com'],
  ws: ['wss://stream.binance.com:9443/ws', 'wss://data-stream.binance.vision/ws'],
  ri: 0, wi: 0, symbols: [],
  async get(path) {
    let err;
    for (let k = 0; k < this.rest.length; k++) {
      const i = (this.ri + k) % this.rest.length;
      try {
        const r = await xfetch(this.rest[i] + path);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        this.ri = i; return await r.json();
      } catch (e) { err = e; }
    }
    throw err;
  },
  async loadSymbols() {
    const t = await this.get('/api/v3/ticker/24hr');
    this.symbols = t.filter(x => /(USDT|FDUSD|USDC|BTC|ETH|BNB|TRY|EUR)$/.test(x.symbol) && +x.quoteVolume > 0)
      .map(x => ({ t: x.symbol, name: x.symbol, desc: 'Spot · Binance', s: x.symbol, last: +x.lastPrice, chg: +x.priceChangePercent, qv: +x.quoteVolume, hi: +x.highPrice, lo: +x.lowPrice }))
      .sort((a, b) => (b.s.endsWith('USDT') - a.s.endsWith('USDT')) || b.qv - a.qv);
    for (const x of this.symbols) { const f = 'BINANCE:' + x.s; S.prices[f] = x.last; S.changes[f] = x.chg; S.info[f] = { hi: x.hi, lo: x.lo, qv: x.qv }; }
    return this.symbols;
  },
  async klines(sym, tf, endTime) {
    let q = `/api/v3/klines?symbol=${sym}&interval=${tf}&limit=1000`;
    if (endTime) q += `&endTime=${endTime * 1000 - 1}`;
    const r = await this.get(q);
    return r.map(k => ({ time: k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
  },
  openWS(stream, onMsg, onState) {
    let ws, dead = false, retry = 0, poll = null;
    const connect = () => {
      if (dead) return;
      const url = this.ws[this.wi % this.ws.length] + '/' + stream;
      try { ws = new WebSocket(url); } catch (e) { fail(); return; }
      ws.onopen = () => { retry = 0; onState && onState(true); };
      ws.onmessage = ev => { try { onMsg(JSON.parse(ev.data)); } catch (e) {} };
      ws.onclose = () => { if (dead) return; onState && onState(false); fail(); };
    };
    const fail = () => { retry++; if (retry % 2 === 0) this.wi++; setTimeout(connect, Math.min(1000 * retry, 8000)); };
    connect();
    return () => { dead = true; clearInterval(poll); try { ws && ws.close(); } catch (e) {} };
  },
  subscribe(sym, tf, onBar, onState) {
    let polled = null, gotWs = false;
    const close = this.openWS(sym.toLowerCase() + '@kline_' + tf, m => {
      gotWs = true; const k = m.k; if (!k) return;
      onBar({ time: k.t / 1000, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v });
    }, onState);
    // REST fallback if websocket is blocked on this network
    const fb = setTimeout(() => {
      if (gotWs) return;
      polled = setInterval(async () => {
        if (gotWs) { clearInterval(polled); return; }
        try { const r = await this.get(`/api/v3/klines?symbol=${sym}&interval=${tf}&limit=2`); onState && onState(true, 'REST');
          r.forEach(k => onBar({ time: k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] })); } catch (e) { onState && onState(false); }
      }, 2000);
    }, 6000);
    return () => { close(); clearTimeout(fb); clearInterval(polled); };
  },
  tickers(cb) {
    return this.openWS('!miniTicker@arr', arr => { if (Array.isArray(arr)) cb(arr.map(t => ({ s: 'BINANCE:' + t.s, last: +t.c, chg: (+t.c - +t.o) / +t.o * 100, hi: +t.h, lo: +t.l, qv: +t.q }))); });
  }
};

const feedOf = s => FEEDS[src(s)] || Binance;

// ------------------------------------------------------------------ chart
const chart = LC.createChart($('#chart'), {
  autoSize: true,
  layout: { background: { type: 'solid', color: S.cfg.bg }, textColor: TH().text, fontSize: 12, fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Ubuntu,sans-serif',
    panes: { separatorColor: TH().border, separatorHoverColor: 'rgba(41,98,255,.4)', enableResize: true }, attributionLogo: false },
  grid: { vertLines: { color: S.cfg.gridColor, visible: S.cfg.grid }, horzLines: { color: S.cfg.gridColor, visible: S.cfg.grid } },
  crosshair: { mode: LC.CrosshairMode.Normal, vertLine: { color: TH().cross, width: 1, style: 3, labelBackgroundColor: TH().crossLbl }, horzLine: { color: TH().cross, width: 1, style: 3, labelBackgroundColor: TH().crossLbl } },
  rightPriceScale: { borderColor: TH().border, scaleMargins: { top: .1, bottom: .12 }, entireTextOnly: true },
  timeScale: { borderColor: TH().border, timeVisible: true, secondsVisible: false, rightOffset: 12, barSpacing: 7, minBarSpacing: .5 },
  localization: { priceFormatter: p => fmt(p) },
});
const ts = chart.timeScale();
document.documentElement.style.setProperty('--cbg', S.cfg.bg); document.documentElement.style.setProperty('--ctx', TH().ctx); document.documentElement.dataset.theme = S.cfg.theme;
let main = null, vol = null;
function fmt(p, d = S.dec) { if (p == null || !isFinite(p)) return '—'; return (+p).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function fmtP(p) { if (p == null || !isFinite(p)) return '—'; const a = Math.abs(p); const d = a < 0.0001 ? 8 : a < 0.01 ? 6 : a < 1 ? 5 : a < 10 ? 4 : a < 1000 ? 3 : 2; return (+p).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function fmtN(n) { n = +n; if (!isFinite(n)) return '—'; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (n / 1e3).toFixed(2) + 'K' : n.toFixed(2); }
function guessDec(bars) {
  const m = symMeta(S.symbol); if (m && m.digits != null) return m.digits;
  const p = bars.length ? bars[bars.length - 1].close : 1;
  return p < 0.0001 ? 8 : p < 0.01 ? 6 : p < 1 ? 5 : p < 10 ? 4 : p < 1000 ? 3 : 2;
}
function heikin(bars) {
  const out = []; let po, pc;
  for (const b of bars) {
    const c = (b.open + b.high + b.low + b.close) / 4; const o = po == null ? (b.open + b.close) / 2 : (po + pc) / 2;
    out.push({ time: b.time, open: o, high: Math.max(b.high, o, c), low: Math.min(b.low, o, c), close: c }); po = o; pc = c;
  }
  return out;
}
function mainData() {
  const b = S.bars;
  if (S.ctype === 'heikin') return heikin(b);
  if (['line', 'area', 'baseline', 'linemk', 'step'].includes(S.ctype)) return b.map(x => ({ time: x.time, value: x.close }));
  return b.map(x => ({ time: x.time, open: x.open, high: x.high, low: x.low, close: x.close }));
}
function mainPoint(b) {
  if (S.ctype === 'heikin') return heikin(S.bars.slice(-300)).pop();
  if (['line', 'area', 'baseline', 'linemk', 'step'].includes(S.ctype)) return { time: b.time, value: b.close };
  return { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close };
}
const rgbaA = (hex, a) => { const n = parseInt(hex.slice(1, 7), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
function buildMain() {
  if (main) chart.removeSeries(main);
  const pf = { type: 'price', precision: S.dec, minMove: 1 / 10 ** S.dec };
  const t = S.ctype, up = S.cfg.up, dn = S.cfg.dn;
  if (t === 'line' || t === 'linemk' || t === 'step') main = chart.addSeries(LC.LineSeries, { color: '#2962ff', lineWidth: 2, priceFormat: pf, lineType: t === 'step' ? 1 : 0, pointMarkersVisible: t === 'linemk' });
  else if (t === 'area') main = chart.addSeries(LC.AreaSeries, { lineColor: '#2962ff', topColor: 'rgba(41,98,255,.28)', bottomColor: 'rgba(41,98,255,.02)', lineWidth: 2, priceFormat: pf });
  else if (t === 'baseline') { const v = S.bars.length ? S.bars[Math.max(0, S.bars.length - 200)].close : 0; main = chart.addSeries(LC.BaselineSeries, { baseValue: { type: 'price', price: v }, topLineColor: up, bottomLineColor: dn, topFillColor1: rgbaA(up, .28), topFillColor2: rgbaA(up, .05), bottomFillColor1: rgbaA(dn, .05), bottomFillColor2: rgbaA(dn, .28), priceFormat: pf }); }
  else if (t === 'bars') main = chart.addSeries(LC.BarSeries, { upColor: up, downColor: dn, priceFormat: pf, thinBars: false });
  else main = chart.addSeries(LC.CandlestickSeries, {
    upColor: t === 'hollow' ? 'rgba(0,0,0,0)' : up, downColor: dn, borderUpColor: up, borderDownColor: dn, wickUpColor: up, wickDownColor: dn, priceFormat: pf });
  main.setData(mainData());
  if (!vol) {
    vol = chart.addSeries(LC.HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: .85, bottom: 0 } });
  }
  vol.setData(S.bars.map(volPt)); vol.applyOptions({ visible: S.cfg.vol });
  if (typeof attachSessionPrim === 'function') attachSessionPrim();
}
const volPt = b => ({ time: b.time, value: b.volume, color: b.close >= b.open ? rgbaA(S.cfg.up, .35) : rgbaA(S.cfg.dn, .35) });
function applyTheme() {
  const t = TH(); document.documentElement.style.setProperty('--ctx', t.ctx); document.documentElement.dataset.theme = S.cfg.theme;
  chart.applyOptions({ layout: { textColor: t.text, panes: { separatorColor: t.border } }, rightPriceScale: { borderColor: t.border }, timeScale: { borderColor: t.border },
    crosshair: { vertLine: { color: t.cross, labelBackgroundColor: t.crossLbl }, horzLine: { color: t.cross, labelBackgroundColor: t.crossLbl } } });
}
function setTheme(name) {
  const from = TH().draw, to = THEMES[name].draw;   // drawings in the default text colour follow the theme
  if (from !== to && typeof D !== 'undefined') { let ch = false; D.list.forEach(d => { if ((d.color || '').toLowerCase() === from) { d.color = to; ch = true; } }); if (ch) saveDrawings(); }
  S.cfg.theme = name; S.cfg.bg = THEMES[name].bg; S.cfg.gridColor = THEMES[name].grid; applyCfg(); }
function applyCfg() {
  applyTheme();
  chart.applyOptions({ layout: { background: { type: 'solid', color: S.cfg.bg } }, grid: { vertLines: { color: S.cfg.gridColor, visible: S.cfg.grid }, horzLines: { color: S.cfg.gridColor, visible: S.cfg.grid } } });
  document.documentElement.style.setProperty('--cbg', S.cfg.bg);
  store.set('cfg', S.cfg); buildMain(); if (typeof buildIndicators === 'function') buildIndicators();
}
