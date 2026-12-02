// ------------------------------------------------------------------ more data sources (same venues TradingView uses)
// display name: OANDA "XAU_USD" -> XAUUSD, OKX "BTC-USDT-SWAP" -> BTCUSDT.P, Coinbase "BTC-USD" -> BTCUSD
const disp = s => tick(s).replace(/-SWAP$/, '.P').replace(/[-_]/g, '');
const SRC_LABEL = { BINANCE: 'Binance', BYBIT: 'Bybit', OKX: 'OKX', COINBASE: 'Coinbase', OANDA: 'OANDA', MT5: 'MT5' };

// fetch public market data; if the browser blocks it (CORS), go through the local ChartPro server
async function xfetch(url, opts) {
  try { const r = await fetch(url, opts); return r; }
  catch (e) {
    if (!Bridge.up) throw new Error('Blocked by browser — run chartpro_server.py (see guide) and connect it in ⚙ Settings');
    return fetch(Bridge.url + '/proxy?url=' + encodeURIComponent(url));
  }
}
async function getJSON(url) { const r = await xfetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }

// generic websocket with reconnect + keep-alive ping
function wsConn(url, { onOpen, onMsg, onState, ping, pingMs = 20000 }) {
  let ws, dead = false, retry = 0, pt;
  const connect = () => {
    if (dead) return;
    try { ws = new WebSocket(url); } catch (e) { return again(); }
    ws.onopen = () => { retry = 0; onOpen && onOpen(ws); onState && onState(true); if (ping) pt = setInterval(() => { try { ws.send(typeof ping === 'string' ? ping : JSON.stringify(ping)); } catch (e) {} }, pingMs); };
    ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } onMsg(m); };
    ws.onclose = () => { clearInterval(pt); if (!dead) { onState && onState(false); again(); } };
  };
  const again = () => { retry++; setTimeout(connect, Math.min(1000 * retry, 10000)); };
  connect();
  return () => { dead = true; clearInterval(pt); try { ws && ws.close(); } catch (e) {} };
}
// websocket stream with REST polling fallback when no message arrives
function liveWithFallback(openWs, poll, onState, ms = 2500) {
  let got = false, timer = null;
  const close = openWs(() => { got = true; });
  const fb = setTimeout(() => { if (got) return; timer = setInterval(async () => { if (got) return clearInterval(timer); try { await poll(); onState(true, 'REST'); } catch (e) { onState(false); } }, ms); }, 7000);
  return () => { close(); clearTimeout(fb); clearInterval(timer); };
}

// ---- timeframe aggregation for venues that lack some timeframes
const WEEK0 = 4 * 86400; // align weeks to Monday 00:00 UTC
const bucket = (t, tf) => tf === '1w' ? Math.floor((t - WEEK0) / TF[tf]) * TF[tf] + WEEK0 : Math.floor(t / TF[tf]) * TF[tf];
function aggregate(bars, tf) {
  const out = [];
  for (const b of bars) {
    const k = bucket(b.time, tf), l = out[out.length - 1];
    if (l && l.time === k) { l.high = Math.max(l.high, b.high); l.low = Math.min(l.low, b.low); l.close = b.close; l.volume += b.volume; }
    else out.push({ time: k, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume });
  }
  return out;
}
function withAgg(feed, baseOf) {
  feed.seed = {};
  feed.klines = async function (sym, tf, end) {
    const b = baseOf[tf] || tf; const raw = await this.rawKlines(sym, b, end);
    if (b === tf) return raw;
    if (!end && raw.length) { const k = bucket(raw[raw.length - 1].time, tf); this.seed[sym + tf] = raw.filter(x => bucket(x.time, tf) === k); }
    return aggregate(raw, tf);
  };
  feed.subscribe = function (sym, tf, onBar, onState) {
    const b = baseOf[tf] || tf; if (b === tf) return this.rawSub(sym, tf, onBar, onState);
    const parts = new Map(); let k = null;
    return this.rawSub(sym, b, bar => {
      const kk = bucket(bar.time, tf);
      if (kk !== k) { parts.clear(); if (k === null) (this.seed[sym + tf] || []).forEach(x => parts.set(x.time, x)); k = kk; }
      parts.set(bar.time, bar);
      const ps = [...parts.values()].sort((x, y) => x.time - y.time);
      onBar({ time: kk, open: ps[0].open, high: Math.max(...ps.map(x => x.high)), low: Math.min(...ps.map(x => x.low)), close: ps[ps.length - 1].close, volume: ps.reduce((s, x) => s + x.volume, 0) });
    }, onState);
  };
  return feed;
}
const setPx = (full, last, chg, hi, lo, qv) => { S.prices[full] = last; if (chg != null) S.changes[full] = chg; S.info[full] = { hi, lo, qv }; };

// ---- Bybit (spot + USDT perpetuals, like BYBIT:BTCUSDT and BYBIT:BTCUSDT.P on TradingView)
const BYBIT_IV = { '1m': '1', '3m': '3', '5m': '5', '15m': '15', '30m': '30', '1h': '60', '2h': '120', '4h': '240', '1d': 'D', '1w': 'W' };
const Bybit = {
  id: 'BYBIT', cat: 'crypto', host: 'https://api.bybit.com', symbols: [],
  split: s => s.endsWith('.P') ? ['linear', s.slice(0, -2)] : ['spot', s],
  async loadSymbols() {
    const out = [];
    for (const c of ['spot', 'linear']) {
      const j = await getJSON(`${this.host}/v5/market/tickers?category=${c}`);
      for (const t of j.result.list) {
        if (!/USDT$|USDC$/.test(t.symbol) || !(+t.turnover24h > 0)) continue;
        const tk = c === 'linear' ? t.symbol + '.P' : t.symbol;
        out.push({ t: tk, name: tk, desc: c === 'linear' ? 'Perpetual · Bybit' : 'Spot · Bybit', qv: +t.turnover24h });
        setPx('BYBIT:' + tk, +t.lastPrice, +t.price24hPcnt * 100, +t.highPrice24h, +t.lowPrice24h, +t.turnover24h);
      }
    }
    const seen = new Set(); this.symbols = out.filter(x => !seen.has(x.t) && seen.add(x.t)).sort((a, b) => b.qv - a.qv); return this.symbols;
  },
  async klines(sym, tf, end) {
    const [c, s] = this.split(sym);
    const j = await getJSON(`${this.host}/v5/market/kline?category=${c}&symbol=${s}&interval=${BYBIT_IV[tf]}&limit=1000${end ? '&end=' + (end * 1000 - 1) : ''}`);
    return j.result.list.map(k => ({ time: +k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] })).reverse();
  },
  subscribe(sym, tf, onBar, onState) {
    const [c, s] = this.split(sym);
    return liveWithFallback(got => wsConn(`wss://stream.bybit.com/v5/public/${c}`, {
      onOpen: ws => ws.send(JSON.stringify({ op: 'subscribe', args: [`kline.${BYBIT_IV[tf]}.${s}`] })), ping: { op: 'ping' }, onState,
      onMsg: m => { if (!m.topic || !m.data) return; got(); for (const k of m.data) onBar({ time: k.start / 1000, open: +k.open, high: +k.high, low: +k.low, close: +k.close, volume: +k.volume }); }
    }), async () => (await this.klines(sym, tf)).slice(-2).forEach(onBar), onState);
  },
  async tickers(list) { for (const c of ['spot', 'linear']) { if (!list.some(x => this.split(x)[0] === c)) continue; const j = await getJSON(`${this.host}/v5/market/tickers?category=${c}`); for (const t of j.result.list) { const f = 'BYBIT:' + t.symbol + (c === 'linear' ? '.P' : ''); if (list.includes(tick(f))) setPx(f, +t.lastPrice, +t.price24hPcnt * 100, +t.highPrice24h, +t.lowPrice24h, +t.turnover24h); } } }
};

// ---- OKX (spot + perpetual swaps)
const OKX_BAR = { '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1H', '2h': '2H', '4h': '4H', '1d': '1Dutc', '1w': '1Wutc' };
const OKX = {
  id: 'OKX', cat: 'crypto', host: 'https://www.okx.com', symbols: [],
  async loadSymbols() {
    const out = [];
    for (const ty of ['SPOT', 'SWAP']) {
      const j = await getJSON(`${this.host}/api/v5/market/tickers?instType=${ty}`);
      for (const t of j.data) {
        if (!/-USDT(-SWAP)?$|-USDC(-SWAP)?$/.test(t.instId)) continue;
        const qv = ty === 'SPOT' ? +t.volCcy24h : +t.volCcy24h * +t.last;
        out.push({ t: t.instId, name: disp('X:' + t.instId), desc: ty === 'SWAP' ? 'Perpetual · OKX' : 'Spot · OKX', qv });
        setPx('OKX:' + t.instId, +t.last, (+t.last / +t.open24h - 1) * 100, +t.high24h, +t.low24h, qv);
      }
    }
    const seen = new Set(); this.symbols = out.filter(x => !seen.has(x.t) && seen.add(x.t)).sort((a, b) => b.qv - a.qv); return this.symbols;
  },
  parse: d => d.map(k => ({ time: +k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] })).reverse(),
  async klines(sym, tf, end) {
    let bars = [];
    if (!end) bars = this.parse((await getJSON(`${this.host}/api/v5/market/candles?instId=${sym}&bar=${OKX_BAR[tf]}&limit=300`)).data);
    let after = end ? end * 1000 : (bars.length ? bars[0].time * 1000 : null);
    for (let i = 0; i < (end ? 3 : 2) && after; i++) {
      const older = this.parse((await getJSON(`${this.host}/api/v5/market/history-candles?instId=${sym}&bar=${OKX_BAR[tf]}&after=${after}&limit=100`)).data);
      if (!older.length) break; bars = older.concat(bars); after = older[0].time * 1000;
    }
    return bars;
  },
  subscribe(sym, tf, onBar, onState) {
    return liveWithFallback(got => wsConn('wss://ws.okx.com:8443/ws/v5/business', {
      onOpen: ws => ws.send(JSON.stringify({ op: 'subscribe', args: [{ channel: 'candle' + OKX_BAR[tf], instId: sym }] })), ping: 'ping', pingMs: 25000, onState,
      onMsg: m => { if (!m.data || !m.arg) return; got(); this.parse(m.data).forEach(onBar); }
    }), async () => this.parse((await getJSON(`${this.host}/api/v5/market/candles?instId=${sym}&bar=${OKX_BAR[tf]}&limit=2`)).data).forEach(onBar), onState);
  },
  async tickers(list) { for (const ty of ['SPOT', 'SWAP']) { if (!list.some(x => x.endsWith('-SWAP') === (ty === 'SWAP'))) continue; const j = await getJSON(`${this.host}/api/v5/market/tickers?instType=${ty}`); for (const t of j.data) if (list.includes(t.instId)) setPx('OKX:' + t.instId, +t.last, (+t.last / +t.open24h - 1) * 100, +t.high24h, +t.low24h, +t.volCcy24h); } }
};

// ---- Coinbase (no 3m/30m/2h/4h/1w candles -> built from smaller ones)
const Coinbase = withAgg({
  id: 'COINBASE', cat: 'crypto', host: 'https://api.exchange.coinbase.com', symbols: [], last: {},
  async loadSymbols() {
    const j = await getJSON(`${this.host}/products`);
    this.symbols = j.filter(p => p.status === 'online' && !p.trading_disabled && /^(USD|USDC|USDT|EUR|GBP|BTC)$/.test(p.quote_currency))
      .map(p => ({ t: p.id, name: p.id.replace('-', ''), desc: 'Spot · Coinbase', qv: p.quote_currency === 'USD' ? 2 : 1 })).sort((a, b) => b.qv - a.qv || a.t.localeCompare(b.t));
    return this.symbols;
  },
  async rawKlines(sym, tf, end) {
    const g = TF[tf]; let to = end || Math.floor(Date.now() / 1000) + g, bars = [];
    for (let i = 0; i < 3; i++) {
      const from = to - 300 * g;
      const d = await getJSON(`${this.host}/products/${sym}/candles?granularity=${g}&start=${new Date(from * 1000).toISOString()}&end=${new Date((to - 1) * 1000).toISOString()}`);
      if (!Array.isArray(d) || !d.length) break;
      bars = d.map(k => ({ time: k[0], low: +k[1], high: +k[2], open: +k[3], close: +k[4], volume: +k[5] })).reverse().concat(bars); to = from;
    }
    const seen = new Set(); bars = bars.filter(b => !seen.has(b.time) && seen.add(b.time)).sort((a, b) => a.time - b.time);
    if (!end && bars.length) this.last[sym + tf] = { ...bars[bars.length - 1] };
    return bars;
  },
  rawSub(sym, tf, onBar, onState) {
    const g = TF[tf];
    return liveWithFallback(got => wsConn('wss://ws-feed.exchange.coinbase.com', {
      onOpen: ws => ws.send(JSON.stringify({ type: 'subscribe', product_ids: [sym], channels: ['ticker'] })), onState,
      onMsg: m => {
        if (m.type !== 'ticker' || !m.price) return; got();
        const px = +m.price, t = Math.floor(Date.parse(m.time) / 1000 / g) * g; let b = this.last[sym + tf];
        if (!b || b.time !== t) b = this.last[sym + tf] = { time: t, open: px, high: px, low: px, close: px, volume: 0 };
        b.high = Math.max(b.high, px); b.low = Math.min(b.low, px); b.close = px; b.volume += +m.last_size || 0; onBar({ ...b });
      }
    }), async () => { const d = await getJSON(`${this.host}/products/${sym}/candles?granularity=${g}`); d.slice(0, 2).reverse().forEach(k => onBar({ time: k[0], low: +k[1], high: +k[2], open: +k[3], close: +k[4], volume: +k[5] })); }, onState, 3000);
  },
  async tickers(list) { for (const s of list.slice(0, 15)) { try { const t = await getJSON(`${this.host}/products/${s}/stats`); setPx('COINBASE:' + s, +t.last, (+t.last / +t.open - 1) * 100, +t.high, +t.low, +t.volume * +t.last); } catch (e) {} } }
}, { '3m': '1m', '30m': '15m', '2h': '1h', '4h': '1h', '1w': '1d' });

// ---- OANDA (forex, gold XAU_USD, silver XAG_USD, oil, indices) — needs your free OANDA demo/live API token
const OANDA_G = { '1m': 'M1', '5m': 'M5', '15m': 'M15', '30m': 'M30', '1h': 'H1', '2h': 'H2', '4h': 'H4', '1d': 'D', '1w': 'W' };
const Oanda = withAgg({
  id: 'OANDA', cat: 'fx', symbols: [], ok: false, acct: null,
  env: store.get('oaEnv', 'practice'), token: store.get('oaTok', ''),
  host() { return this.env === 'live' ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com'; },
  async api(path, method = 'GET', body) {
    const r = await fetch(this.host() + path, { method, headers: { Authorization: 'Bearer ' + this.token, 'Content-Type': 'application/json', 'Accept-Datetime-Format': 'UNIX' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.errorMessage || ('OANDA HTTP ' + r.status));
    return j;
  },
  async connect() {
    if (!this.token) throw new Error('Paste your OANDA API token first');
    const a = await this.api('/v3/accounts'); if (!a.accounts || !a.accounts.length) throw new Error('No OANDA account found for this token');
    this.acct = a.accounts[0].id;
    const ins = await this.api(`/v3/accounts/${this.acct}/instruments`);
    const kind = { CURRENCY: 'Forex', METAL: 'Metal', CFD: 'CFD' };
    this.symbols = ins.instruments.map(i => ({ t: i.name, name: i.name.replace('_', ''), type: i.type, desc: `${i.displayName} · ${kind[i.type] || i.type} · OANDA`, digits: i.displayPrecision, minUnits: +i.minimumTradeSize || 1 }))
      .sort((x, y) => x.name.localeCompare(y.name));
    this.ok = true; return this.symbols;
  },
  async loadSymbols() { return this.ok ? this.symbols : []; },
  async rawKlines(sym, tf, end) {
    if (!this.ok) throw new Error('Connect OANDA in ⚙ Settings');
    const j = await this.api(`/v3/instruments/${sym}/candles?price=M&granularity=${OANDA_G[tf]}&count=1500${end ? '&to=' + end : ''}`);
    return j.candles.map(c => ({ time: Math.floor(+c.time), open: +c.mid.o, high: +c.mid.h, low: +c.mid.l, close: +c.mid.c, volume: +c.volume }));
  },
  rawSub(sym, tf, onBar, onState) {
    let dead = false;
    const loop = async () => {
      if (dead) return;
      try { const j = await this.api(`/v3/instruments/${sym}/candles?price=M&granularity=${OANDA_G[tf]}&count=2`); j.candles.forEach(c => onBar({ time: Math.floor(+c.time), open: +c.mid.o, high: +c.mid.h, low: +c.mid.l, close: +c.mid.c, volume: +c.volume })); onState(true, 'OANDA'); }
      catch (e) { onState(false); }
      setTimeout(loop, 1200);
    };
    loop(); return () => { dead = true; };
  },
  async tickers(list) {
    if (!this.ok) return;
    const want = [...new Set(list.concat(src(S.symbol) === 'OANDA' ? [tick(S.symbol)] : []))]; if (!want.length) return;
    const j = await this.api(`/v3/accounts/${this.acct}/pricing?instruments=${want.join(',')}`);
    if (Date.now() - (this.dayT || 0) > 60000) {
      this.dayT = Date.now(); this.day = this.day || {};
      await Promise.all(want.map(async i => { try { const d = await this.api(`/v3/instruments/${i}/candles?price=M&granularity=D&count=2`); const c = d.candles; if (c.length) this.day[i] = { prev: c.length > 1 ? +c[0].mid.c : +c[0].mid.o, hi: +c[c.length - 1].mid.h, lo: +c[c.length - 1].mid.l }; } catch (e) {} }));
    }
    for (const p of j.prices) {
      const bid = +p.bids[0].price, ask = +p.asks[0].price, f = 'OANDA:' + p.instrument, px = (bid + ask) / 2, d = (this.day || {})[p.instrument];
      S.prices[f] = px; if (f === S.symbol) S.bidask = { bid, ask };
      if (d) { S.changes[f] = (px / d.prev - 1) * 100; S.info[f] = { hi: Math.max(d.hi, px), lo: Math.min(d.lo, px), qv: null }; }
    }
  }
}, { '3m': '1m' });

// ---- MT5 (XM etc.) through the local server
const MT5Feed = {
  id: 'MT5', cat: 'fx',
  get symbols() { return Bridge.ok ? Bridge.symbols.map(x => ({ t: x.name, name: x.name, desc: (x.desc || x.path || '') + ' · MT5', digits: x.digits })) : []; },
  async loadSymbols() { return this.symbols; },
  klines: (s, tf, e) => Bridge.klines(s, tf, e), subscribe: (s, tf, b, st) => Bridge.subscribe(s, tf, b, st)
};
Binance.id = 'BINANCE'; Binance.cat = 'crypto';
const FEEDS = { BINANCE: Binance, BYBIT: Bybit, OKX: OKX, COINBASE: Coinbase, OANDA: Oanda, MT5: MT5Feed };
const symMeta = full => { const f = FEEDS[src(full)]; return f && f.symbols ? f.symbols.find(x => x.t === tick(full)) : null; };

// poll prices for watchlist / alerts / positions on venues other than Binance (Binance streams everything)
async function pollOtherTickers() {
  const need = new Set([...S.wl, ...S.alerts.map(a => a.symbol), ...Paper.st.pos.map(p => p.symbol), ...Paper.st.ord.map(o => o.symbol), S.symbol]);
  const by = {}; for (const s of need) { const k = src(s); if (k === 'BINANCE' || k === 'MT5' || !FEEDS[k]) continue; (by[k] = by[k] || []).push(tick(s)); }
  if (Oanda.ok) by.OANDA = by.OANDA || [];
  for (const k in by) { try { await FEEDS[k].tickers(by[k]); for (const t of by[k]) { const f = k + ':' + t; if (f !== S.symbol && S.prices[f] != null) priceTick(f, S.prices[f]); } } catch (e) {} }
  updateWatchlist();
}

// ---- market categories (like TradingView's Crypto / Commodities / Forex / Indices tabs)
const CAT_ORDER = ['metals', 'energy', 'agri', 'crypto', 'forex', 'indices'];
const CAT_LABEL = { metals: 'Metals', energy: 'Energy', agri: 'Agriculture', crypto: 'Crypto', forex: 'Forex', indices: 'Indices & other' };
const COMMOD = {
  XAU: ['metals', 'Gold'], XAG: ['metals', 'Silver'], XPT: ['metals', 'Platinum'], XPD: ['metals', 'Palladium'], XCU: ['metals', 'Copper'],
  WTICO: ['energy', 'WTI Crude Oil'], BCO: ['energy', 'Brent Crude Oil'], NATGAS: ['energy', 'Natural Gas'],
  CORN: ['agri', 'Corn'], WHEAT: ['agri', 'Wheat'], SOYBN: ['agri', 'Soybeans'], SUGAR: ['agri', 'Sugar'],
};
function catOf(full) {
  const k = src(full), t = tick(full).toUpperCase();
  if (FEEDS[k] && FEEDS[k].cat === 'crypto') return 'crypto';
  const base = t.split(/[_\-]/)[0];
  if (COMMOD[base]) return COMMOD[base][0];
  if (k === 'OANDA') { const m = symMeta(full); return m && m.type === 'CURRENCY' ? 'forex' : m && m.type === 'METAL' ? 'metals' : /^[A-Z]{3}_[A-Z]{3}$/.test(t) ? 'forex' : 'indices'; }
  if (/GOLD|SILVER|XAU|XAG|XPT|XPD|COPPER/.test(t)) return 'metals';
  if (/OIL|BRENT|WTI|NGAS|NATGAS|GASOIL/.test(t)) return 'energy';
  if (/CORN|WHEAT|SOY|SUGAR|COFFEE|COCOA|COTTON/.test(t)) return 'agri';
  if (/BTC|ETH|LTC|XRP|SOL|DOGE/.test(t)) return 'crypto';
  return /^[A-Z]{6}$/.test(t) ? 'forex' : 'indices';
}
const niceName = full => { const c = COMMOD[tick(full).toUpperCase().split(/[_\-]/)[0]]; return c && tick(full).endsWith('USD') ? c[1] : null; };
