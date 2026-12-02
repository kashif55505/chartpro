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
const TF_LABEL = { '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '2h': '2H', '4h': '4H', '1d': 'D', '1w': 'W' };

const S = {
  symbol: store.get('symbol', 'BINANCE:BTCUSDT'),
  tf: store.get('tf', '1h'),
  ctype: store.get('ctype', 'candles'),
  bars: [],
  dec: 2,
  prices: {},       // full symbol -> last price
  changes: {},      // full symbol -> 24h change %
  info: {},         // full symbol -> {vol, high, low}
  loadingMore: false, noMore: false,
  unsub: null,
};
const src = s => s.split(':')[0];
const tick = s => s.split(':')[1];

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

const Bridge = {
  url: store.get('bridgeUrl', location.protocol.startsWith('http') && location.port === '8765' ? location.origin : 'http://127.0.0.1:8765'),
  ok: false, up: false, symbols: [],
  async call(path, body) {
    const r = await fetch(this.url + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || ('HTTP ' + r.status));
    return j;
  },
  async connect() {
    const st = await this.call('/status');
    this.up = true; this.ok = !!st.connected; this.status = st;
    if (this.ok) { this.symbols = (await this.call('/symbols')).symbols || []; }
    return st;
  },
  async klines(sym, tf, endTime) {
    const r = await this.call(`/candles?symbol=${encodeURIComponent(sym)}&tf=${tf}&count=1000${endTime ? '&end=' + endTime : ''}`);
    return r.candles;
  },
  subscribe(sym, tf, onBar, onState) {
    let dead = false;
    const loop = async () => {
      if (dead) return;
      try { const r = await this.call(`/candles?symbol=${encodeURIComponent(sym)}&tf=${tf}&count=2`); r.candles.forEach(onBar); onState(true, 'MT5'); }
      catch (e) { onState(false); }
      setTimeout(loop, 700);
    };
    loop();
    return () => { dead = true; };
  }
};
const feedOf = s => FEEDS[src(s)] || Binance;

// ------------------------------------------------------------------ chart
const COL = { up: '#089981', dn: '#f23645', grid: '#2a2e3955', tx: '#b2b5be', bd: '#363a45' };
const chart = LC.createChart($('#chart'), {
  autoSize: true,
  layout: { background: { type: 'solid', color: '#131722' }, textColor: COL.tx, fontSize: 12, panes: { separatorColor: '#2a2e39', separatorHoverColor: '#2962ff55', enableResize: true }, attributionLogo: false },
  grid: { vertLines: { color: COL.grid }, horzLines: { color: COL.grid } },
  crosshair: { mode: LC.CrosshairMode.Normal, vertLine: { color: '#758696', labelBackgroundColor: '#2a2e39' }, horzLine: { color: '#758696', labelBackgroundColor: '#2a2e39' } },
  rightPriceScale: { borderColor: COL.bd, scaleMargins: { top: .08, bottom: .2 } },
  timeScale: { borderColor: COL.bd, timeVisible: true, secondsVisible: false, rightOffset: 10, barSpacing: 8 },
  localization: { priceFormatter: p => fmt(p) },
});
const ts = chart.timeScale();
let main = null, vol = null;
function fmt(p, d = S.dec) { if (p == null || !isFinite(p)) return '—'; return (+p).toFixed(d); }
function fmtN(n) { n = +n; if (!isFinite(n)) return '—'; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (n / 1e3).toFixed(2) + 'K' : n.toFixed(2); }
function guessDec(bars) {
  let d = 2; const p = bars.length ? bars[bars.length - 1].close : 1;
  if (p < 0.0001) d = 8; else if (p < 0.01) d = 6; else if (p < 1) d = 5; else if (p < 10) d = 4; else if (p < 1000) d = 3; else d = 2;
  const m = symMeta(S.symbol); if (m && m.digits != null) d = m.digits;
  return d;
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
  if (S.ctype === 'line' || S.ctype === 'area') return b.map(x => ({ time: x.time, value: x.close }));
  return b.map(x => ({ time: x.time, open: x.open, high: x.high, low: x.low, close: x.close }));
}
function buildMain() {
  if (main) chart.removeSeries(main);
  const pf = { type: 'price', precision: S.dec, minMove: 1 / 10 ** S.dec };
  const t = S.ctype;
  if (t === 'line') main = chart.addSeries(LC.LineSeries, { color: '#2962ff', lineWidth: 2, priceFormat: pf });
  else if (t === 'area') main = chart.addSeries(LC.AreaSeries, { lineColor: '#2962ff', topColor: '#2962ff55', bottomColor: '#2962ff05', lineWidth: 2, priceFormat: pf });
  else if (t === 'bars') main = chart.addSeries(LC.BarSeries, { upColor: COL.up, downColor: COL.dn, priceFormat: pf });
  else main = chart.addSeries(LC.CandlestickSeries, {
    upColor: t === 'hollow' ? 'rgba(0,0,0,0)' : COL.up, downColor: COL.dn, borderUpColor: COL.up, borderDownColor: COL.dn,
    wickUpColor: COL.up, wickDownColor: COL.dn, priceFormat: pf });
  main.setData(mainData());
  if (!vol) {
    vol = chart.addSeries(LC.HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: .82, bottom: 0 } });
  }
  vol.setData(S.bars.map(volPt));
  refreshAlertLines();
}
const volPt = b => ({ time: b.time, value: b.volume, color: b.close >= b.open ? '#08998155' : '#f2364555' });

// ------------------------------------------------------------------ indicators
const IND_DEFS = {
  SMA: { name: 'Moving Average', pane: 0, p: { len: 20, src: 'close' }, colors: ['#ff9800'] },
  EMA: { name: 'Exponential MA', pane: 0, p: { len: 50, src: 'close' }, colors: ['#2196f3'] },
  WMA: { name: 'Weighted MA', pane: 0, p: { len: 20, src: 'close' }, colors: ['#e91e63'] },
  BB: { name: 'Bollinger Bands', pane: 0, p: { len: 20, mult: 2 }, colors: ['#2962ff', '#f23645', '#089981'] },
  VWAP: { name: 'VWAP (daily)', pane: 0, p: {}, colors: ['#ab47bc'] },
  ST: { name: 'Supertrend', pane: 0, p: { len: 10, mult: 3 }, colors: ['#089981', '#f23645'] },
  RSI: { name: 'Relative Strength Index', pane: 1, p: { len: 14 }, colors: ['#7e57c2'], levels: [70, 30] },
  MACD: { name: 'MACD', pane: 1, p: { fast: 12, slow: 26, sig: 9 }, colors: ['#2962ff', '#ff6d00', '#26a69a'] },
  STOCH: { name: 'Stochastic', pane: 1, p: { k: 14, d: 3, smooth: 3 }, colors: ['#2962ff', '#ff6d00'], levels: [80, 20] },
  ATR: { name: 'Average True Range', pane: 1, p: { len: 14 }, colors: ['#f23645'] },
};
S.inds = store.get('inds', [{ id: uid(), type: 'EMA', p: { len: 20, src: 'close' }, colors: ['#f7c948'] }, { id: uid(), type: 'EMA', p: { len: 50, src: 'close' }, colors: ['#2196f3'] }]);
S.volOn = store.get('volOn', true);

const pick = (b, s) => s === 'open' ? b.open : s === 'high' ? b.high : s === 'low' ? b.low : s === 'hl2' ? (b.high + b.low) / 2 : s === 'hlc3' ? (b.high + b.low + b.close) / 3 : b.close;
function sma(a, n) { const o = Array(a.length).fill(null); let s = 0, c = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v == null) continue; s += v; c++; if (c > n) s -= a[i - n]; if (c >= n) o[i] = s / n; } return o; }
function ema(a, n) { const o = Array(a.length).fill(null); const k = 2 / (n + 1); let p = null, c = 0, s = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v == null) continue; if (p == null) { s += v; c++; if (c === n) { p = s / n; o[i] = p; } } else { p = v * k + p * (1 - k); o[i] = p; } } return o; }
function rma(a, n) { const o = Array(a.length).fill(null); let p = null, c = 0, s = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v == null) continue; if (p == null) { s += v; c++; if (c === n) { p = s / n; o[i] = p; } } else { p = (p * (n - 1) + v) / n; o[i] = p; } } return o; }
function wma(a, n) { const o = Array(a.length).fill(null); const d = n * (n + 1) / 2; for (let i = n - 1; i < a.length; i++) { let s = 0; for (let j = 0; j < n; j++) s += a[i - j] * (n - j); o[i] = s / d; } return o; }
function stdev(a, n, m) { const o = Array(a.length).fill(null); for (let i = n - 1; i < a.length; i++) { let s = 0; for (let j = 0; j < n; j++) s += (a[i - j] - m[i]) ** 2; o[i] = Math.sqrt(s / n); } return o; }
function trueRange(b) { return b.map((x, i) => i ? Math.max(x.high - x.low, Math.abs(x.high - b[i - 1].close), Math.abs(x.low - b[i - 1].close)) : x.high - x.low); }

function calc(ind) {
  const b = S.bars, p = ind.p, t = b.map(x => x.time);
  const L = arr => arr.map((v, i) => v == null || !isFinite(v) ? { time: t[i] } : { time: t[i], value: v });
  const cl = b.map(x => x.close);
  switch (ind.type) {
    case 'SMA': return [L(sma(b.map(x => pick(x, p.src)), +p.len))];
    case 'EMA': return [L(ema(b.map(x => pick(x, p.src)), +p.len))];
    case 'WMA': return [L(wma(b.map(x => pick(x, p.src)), +p.len))];
    case 'BB': { const m = sma(cl, +p.len), sd = stdev(cl, +p.len, m); return [L(m), L(m.map((v, i) => v == null ? null : v + p.mult * sd[i])), L(m.map((v, i) => v == null ? null : v - p.mult * sd[i]))]; }
    case 'VWAP': { let pv = 0, vv = 0, day = -1; return [L(b.map(x => { const d = Math.floor(x.time / 86400); if (d !== day) { day = d; pv = 0; vv = 0; } const tp = (x.high + x.low + x.close) / 3; pv += tp * x.volume; vv += x.volume; return vv ? pv / vv : tp; }))]; }
    case 'ST': {
      const atr = rma(trueRange(b), +p.len); const up = [], dn = []; let fu = null, fl = null, dir = 1;
      b.forEach((x, i) => {
        if (atr[i] == null) { up.push(null); dn.push(null); return; }
        const hl = (x.high + x.low) / 2; let bu = hl + p.mult * atr[i], bl = hl - p.mult * atr[i];
        const pc = i ? b[i - 1].close : x.close;
        fu = fu == null || bu < fu || pc > fu ? bu : fu; fl = fl == null || bl > fl || pc < fl ? bl : fl;
        if (dir === 1 && x.close < fl) dir = -1; else if (dir === -1 && x.close > fu) dir = 1;
        up.push(dir === 1 ? fl : null); dn.push(dir === -1 ? fu : null);
      });
      return [L(up), L(dn)];
    }
    case 'RSI': {
      const g = cl.map((v, i) => i ? Math.max(v - cl[i - 1], 0) : null), l = cl.map((v, i) => i ? Math.max(cl[i - 1] - v, 0) : null);
      const ag = rma(g, +p.len), al = rma(l, +p.len);
      return [L(ag.map((v, i) => v == null ? null : al[i] === 0 ? 100 : 100 - 100 / (1 + v / al[i])))];
    }
    case 'MACD': {
      const f = ema(cl, +p.fast), s = ema(cl, +p.slow); const m = f.map((v, i) => v == null || s[i] == null ? null : v - s[i]); const sg = ema(m, +p.sig);
      const h = m.map((v, i) => v == null || sg[i] == null ? null : v - sg[i]);
      return [L(m), L(sg), h.map((v, i) => v == null ? { time: t[i] } : { time: t[i], value: v, color: v >= 0 ? (i && h[i - 1] > v ? '#26a69a88' : '#26a69a') : (i && h[i - 1] < v ? '#ef535088' : '#ef5350') })];
    }
    case 'STOCH': {
      const k = b.map((x, i) => { if (i < p.k - 1) return null; let hh = -Infinity, ll = Infinity; for (let j = 0; j < p.k; j++) { hh = Math.max(hh, b[i - j].high); ll = Math.min(ll, b[i - j].low); } return hh === ll ? 50 : (x.close - ll) / (hh - ll) * 100; });
      const ks = sma(k, +p.smooth); return [L(ks), L(sma(ks, +p.d))];
    }
    case 'ATR': return [L(rma(trueRange(b), +p.len))];
  }
  return [];
}
const indSeries = {}; // id -> [series]
function indLabel(ind) { const v = Object.values(ind.p).filter(x => typeof x !== 'string' || x !== 'close'); return ind.type + (v.length ? ' ' + v.join(' ') : ''); }
function buildIndicators() {
  for (const id in indSeries) { indSeries[id].forEach(s => { try { chart.removeSeries(s); } catch (e) {} }); delete indSeries[id]; }
  // drop empty panes
  for (let i = chart.panes().length - 1; i > 0; i--) { try { if (!chart.panes()[i].getSeries().length) chart.removePane(i); } catch (e) {} }
  let pane = 0;
  for (const ind of S.inds) {
    const def = IND_DEFS[ind.type]; if (!def) continue;
    const pi = def.pane ? ++pane : 0;
    const data = calc(ind), list = [];
    data.forEach((d, k) => {
      const color = (ind.colors && ind.colors[k]) || def.colors[k] || '#fff';
      let s;
      const common = { lastValueVisible: true, priceLineVisible: false, crosshairMarkerVisible: false, priceFormat: { type: 'price', precision: def.pane ? 2 : S.dec, minMove: def.pane ? .01 : 1 / 10 ** S.dec } };
      if (ind.type === 'MACD' && k === 2) s = chart.addSeries(LC.HistogramSeries, { ...common, lastValueVisible: false }, pi);
      else s = chart.addSeries(LC.LineSeries, { ...common, color, lineWidth: ind.type === 'BB' && k ? 1 : 2, lineStyle: 0 }, pi);
      s.setData(d); list.push(s);
    });
    if (def.levels) def.levels.forEach(lv => list[0].createPriceLine({ price: lv, color: '#787b86', lineStyle: 2, lineWidth: 1, axisLabelVisible: false }));
    if (ind.type === 'MACD' || ind.type === 'ATR') list[0].createPriceLine({ price: 0, color: '#787b8666', lineStyle: 2, lineWidth: 1, axisLabelVisible: false });
    indSeries[ind.id] = list;
  }
  chart.panes().forEach((p, i) => { try { p.setStretchFactor(i ? 0.28 : 1); } catch (e) {} });
  if (vol) vol.applyOptions({ visible: S.volOn });
  store.set('inds', S.inds);
  renderLegend();
  requestAnimationFrame(() => { sizeOverlay(); draw(); });
}
function updateIndicatorsLast() {
  for (const ind of S.inds) {
    const list = indSeries[ind.id]; if (!list) continue;
    const data = calc(ind);
    data.forEach((d, k) => { const pt = d[d.length - 1]; if (pt && list[k]) { try { list[k].update(pt); } catch (e) {} } });
  }
}
