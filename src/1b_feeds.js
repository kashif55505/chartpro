// ------------------------------------------------------------------ data sources (no account needed)
async function getJSON(url) { const r = await xfetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
const SRC_LABEL = { MT: 'Spot', BINANCE: 'Binance', BYBIT: 'Bybit', OKX: 'OKX', COINBASE: 'Coinbase', YH: 'Futures' };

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


// ---- Futures, forex and indices (Gold GC1!, Silver SI1!, Oil CL1! …) — free, ~10-15 min delayed like TradingView without a paid data plan
const YH_LIST = [
  // [yahoo ticker, TV-style symbol, description, exchange, category, decimals]
  ['GC=F', 'GC1!', 'Gold Futures', 'COMEX', 'metals', 1], ['SI=F', 'SI1!', 'Silver Futures', 'COMEX', 'metals', 3], ['HG=F', 'HG1!', 'Copper Futures', 'COMEX', 'metals', 4],
  ['PL=F', 'PL1!', 'Platinum Futures', 'NYMEX', 'metals', 1], ['PA=F', 'PA1!', 'Palladium Futures', 'NYMEX', 'metals', 1],
  ['CL=F', 'CL1!', 'Crude Oil Futures (WTI)', 'NYMEX', 'energy', 2], ['BZ=F', 'BZ1!', 'Brent Crude Oil Futures', 'NYMEX', 'energy', 2], ['NG=F', 'NG1!', 'Natural Gas Futures', 'NYMEX', 'energy', 3],
  ['RB=F', 'RB1!', 'RBOB Gasoline Futures', 'NYMEX', 'energy', 4], ['HO=F', 'HO1!', 'Heating Oil Futures', 'NYMEX', 'energy', 4],
  ['ZC=F', 'ZC1!', 'Corn Futures', 'CBOT', 'agri', 2], ['ZW=F', 'ZW1!', 'Wheat Futures', 'CBOT', 'agri', 2], ['ZS=F', 'ZS1!', 'Soybean Futures', 'CBOT', 'agri', 2],
  ['KC=F', 'KC1!', 'Coffee Futures', 'ICE', 'agri', 2], ['SB=F', 'SB1!', 'Sugar No. 11 Futures', 'ICE', 'agri', 2], ['CC=F', 'CC1!', 'Cocoa Futures', 'ICE', 'agri', 0], ['CT=F', 'CT1!', 'Cotton Futures', 'ICE', 'agri', 2],
  ['ES=F', 'ES1!', 'E-mini S&P 500 Futures', 'CME', 'indices', 2], ['NQ=F', 'NQ1!', 'E-mini Nasdaq 100 Futures', 'CME', 'indices', 2], ['YM=F', 'YM1!', 'E-mini Dow Futures', 'CBOT', 'indices', 0],
  ['^GSPC', 'SPX', 'S&P 500 Index', 'SP', 'indices', 2], ['^IXIC', 'IXIC', 'Nasdaq Composite', 'NASDAQ', 'indices', 2], ['^DJI', 'DJI', 'Dow Jones Industrial Average', 'DJ', 'indices', 2],
  ['DX-Y.NYB', 'DXY', 'U.S. Dollar Index', 'ICE', 'indices', 3],
  ['EURUSD=X', 'EURUSD', 'Euro / U.S. Dollar', 'FX', 'forex', 5], ['GBPUSD=X', 'GBPUSD', 'British Pound / U.S. Dollar', 'FX', 'forex', 5], ['USDJPY=X', 'USDJPY', 'U.S. Dollar / Japanese Yen', 'FX', 'forex', 3],
  ['AUDUSD=X', 'AUDUSD', 'Australian Dollar / U.S. Dollar', 'FX', 'forex', 5], ['USDCAD=X', 'USDCAD', 'U.S. Dollar / Canadian Dollar', 'FX', 'forex', 5], ['USDCHF=X', 'USDCHF', 'U.S. Dollar / Swiss Franc', 'FX', 'forex', 5],
  ['NZDUSD=X', 'NZDUSD', 'New Zealand Dollar / U.S. Dollar', 'FX', 'forex', 5], ['EURJPY=X', 'EURJPY', 'Euro / Japanese Yen', 'FX', 'forex', 3], ['GBPJPY=X', 'GBPJPY', 'British Pound / Japanese Yen', 'FX', 'forex', 3],
  ['USDPKR=X', 'USDPKR', 'U.S. Dollar / Pakistani Rupee', 'FX', 'forex', 2], ['USDAED=X', 'USDAED', 'U.S. Dollar / UAE Dirham', 'FX', 'forex', 4],
];
const YH_IV = { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '60m', '1d': '1d', '1w': '1wk' };
const YH_SPAN = { '1m': 6 * 86400, '5m': 55 * 86400, '15m': 55 * 86400, '30m': 55 * 86400, '1h': 360 * 86400, '1d': 20 * 365 * 86400, '1w': 40 * 365 * 86400 };
const YH_LIMIT = { '1m': 29 * 86400, '5m': 59 * 86400, '15m': 59 * 86400, '30m': 59 * 86400, '1h': 729 * 86400 }; // how far back Yahoo keeps intraday bars
const Yahoo = withAgg({
  id: 'YH', cat: 'mixed', hosts: ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'], hi: 0,
  symbols: YH_LIST.map(([t, name, desc, ex, cat, digits]) => ({ t, name, desc, ex, cat, digits })),
  async loadSymbols() { return this.symbols; },
  async chartReq(sym, q) {
    let err;
    for (let k = 0; k < 2; k++) {
      const h = this.hosts[(this.hi + k) % 2];
      try { const j = await getJSON(`${h}/v8/finance/chart/${encodeURIComponent(sym)}?${q}&includePrePost=false&events=`); this.hi = (this.hi + k) % 2;
        const r = j.chart && j.chart.result && j.chart.result[0]; if (!r) throw new Error((j.chart && j.chart.error && j.chart.error.description) || 'No data'); return r; }
      catch (e) { err = e; }
    }
    throw err;
  },
  parse(r) {
    const t = r.timestamp || [], q = (r.indicators && r.indicators.quote && r.indicators.quote[0]) || {}, out = [];
    for (let i = 0; i < t.length; i++) { if (q.open[i] == null || q.close[i] == null) continue; out.push({ time: t[i], open: q.open[i], high: q.high[i], low: q.low[i], close: q.close[i], volume: q.volume ? q.volume[i] || 0 : 0 }); }
    return out;
  },
  setMeta(sym, m) {
    if (!m) return; const f = 'YH:' + sym, px = m.regularMarketPrice, prev = m.chartPreviousClose ?? m.previousClose;
    if (px != null) { S.prices[f] = px; if (prev) { S.changes[f] = (px / prev - 1) * 100; S.chg[f] = px - prev; } }
    S.info[f] = { hi: m.regularMarketDayHigh, lo: m.regularMarketDayLow, qv: null };
    const tp = m.currentTradingPeriod && m.currentTradingPeriod.regular, now = Date.now() / 1000;
    S.meta[f] = { open: tp ? now >= tp.start && now < tp.end : null, delayed: true, tz: m.exchangeTimezoneName };
  },
  async rawKlines(sym, tf, end) {
    const now = Math.floor(Date.now() / 1000), to = end || now + 60, from = Math.max(to - YH_SPAN[tf], YH_LIMIT[tf] ? now - YH_LIMIT[tf] : 0);
    if (from >= to) return [];
    const r = await this.chartReq(sym, `interval=${YH_IV[tf]}&period1=${from}&period2=${to}`);
    if (!end) this.setMeta(sym, r.meta);
    const bars = this.parse(r); const seen = new Set();
    return bars.filter(b => b.time < to && !seen.has(b.time) && seen.add(b.time)).sort((a, b) => a.time - b.time);
  },
  rawSub(sym, tf, onBar, onState) {
    let dead = false;
    const loop = async () => {
      if (dead) return;
      try {
        const r = await this.chartReq(sym, `interval=${YH_IV[tf]}&range=${tf === '1w' ? '1mo' : tf === '1d' ? '5d' : '1d'}`);
        this.setMeta(sym, r.meta); this.parse(r).slice(-2).forEach(onBar); onState(true, 'delayed');
      } catch (e) { onState(false); }
      setTimeout(loop, 6000);
    };
    setTimeout(loop, 1500); return () => { dead = true; };
  },
  async tickers(list) {
    await Promise.all(list.slice(0, 40).map(async s => { try { const r = await this.chartReq(s, 'interval=1d&range=5d'); this.setMeta(s, r.meta); } catch (e) {} }));
  }
}, { '3m': '1m', '2h': '1h', '4h': '1h' });

// ---- Broker charts through MetaApi (XM demo kept logged-in in the cloud) — users install nothing else
// proxy = URL of the ChartPro data backend (holds the MetaApi token server-side). token/account = direct mode for one computer only.
const MAPI = (() => { const c = { proxy: typeof DATA_BACKEND !== 'undefined' ? DATA_BACKEND : '', token: '', account: '', region: '' }; const o = store.get('mapi', {}); for (const k in o) if (o[k]) c[k] = o[k]; return c; })();
const MT_TF = { '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1h', '2h': '2h', '4h': '4h', '1d': '1d', '1w': '1w' };
const FX_MAP = { GOLD: 'XAUUSD', SILVER: 'XAGUSD', PLATINUM: 'XPTUSD', PALLADIUM: 'XPDUSD', OIL: 'USOIL', WTI: 'USOIL', USOIL: 'USOIL', BRENT: 'UKOIL', UKOIL: 'UKOIL', NGAS: 'NATGAS', NATGAS: 'NATGAS', GSOIL: 'GASOIL', COPPER: 'COPPER' };
const CCY = { USD: 'U.S. Dollar', EUR: 'Euro', GBP: 'British Pound', JPY: 'Japanese Yen', AUD: 'Australian Dollar', NZD: 'New Zealand Dollar', CAD: 'Canadian Dollar', CHF: 'Swiss Franc', SGD: 'Singapore Dollar', HKD: 'Hong Kong Dollar', NOK: 'Norwegian Krone', SEK: 'Swedish Krona', DKK: 'Danish Krone', PLN: 'Polish Zloty', HUF: 'Hungarian Forint', CZK: 'Czech Koruna', TRY: 'Turkish Lira', ZAR: 'South African Rand', MXN: 'Mexican Peso', CNH: 'Chinese Yuan', RUB: 'Russian Ruble', XAU: 'Gold Spot', XAG: 'Silver Spot', XPT: 'Platinum Spot', XPD: 'Palladium Spot' };
const FX_DESC = { USOIL: 'Crude Oil (WTI)', UKOIL: 'Brent Crude Oil', NATGAS: 'Natural Gas', GASOIL: 'Gasoil', COPPER: 'Copper', US30: 'Dow Jones 30', US500: 'S&P 500', US100: 'Nasdaq 100', US2000: 'Russell 2000', GER40: 'DAX 40', UK100: 'FTSE 100', JP225: 'Nikkei 225', EU50: 'Euro Stoxx 50', FRA40: 'CAC 40', AUS200: 'ASX 200', HK50: 'Hang Seng 50', CHI50: 'China A50', SPAIN35: 'IBEX 35', NETH25: 'AEX 25', SWI20: 'SMI 20' };
const CRYPTO_BASES = ['BTC', 'ETH', 'LTC', 'XRP', 'BCH', 'SOL', 'ADA', 'DOGE', 'DOT', 'LINK', 'XLM', 'EOS', 'BNB', 'AVAX', 'MATIC', 'UNI', 'TRX', 'SHIB', 'TON'];
function fxName(n) { const u = n.toUpperCase().replace(/[#.]+[A-Z0-9]*$/, ''); const b = u.replace(/CASH$/, ''); return FX_MAP[b] || b; }
function fxCat(n) {
  const u = n.toUpperCase(), f = fxName(n);
  if (/^(XAU|XAG|XPT|XPD)/.test(f) || f === 'COPPER') return 'metals';
  if (['USOIL', 'UKOIL', 'NATGAS', 'GASOIL'].includes(f)) return 'energy';
  if (/CORN|WHEAT|SOYBEAN|COCOA|COFFEE|SUGAR|COTTON/.test(u)) return 'agri';
  if (CRYPTO_BASES.some(c => f.startsWith(c) && f.length <= c.length + 4)) return 'crypto';
  if (/^[A-Z]{6}$/.test(f) && CCY[f.slice(0, 3)] && CCY[f.slice(3)]) return 'forex';
  if (/CASH$/.test(u) || FX_DESC[f]) return 'indices';
  return 'stocks';
}
function fxDesc(n, spec) { const f = fxName(n); if (FX_DESC[f]) return FX_DESC[f]; if (/^[A-Z]{6}$/.test(f) && CCY[f.slice(0, 3)] && CCY[f.slice(3)]) return `${CCY[f.slice(0, 3)]} / ${CCY[f.slice(3)]}`; return (spec && spec.description) || f; }
const MetaApiFeed = {
  id: 'MT', cat: 'mixed', symbols: [], ok: false, err: '', region: MAPI.region || 'new-york', spec: {}, day: {}, dayT: {}, backoff: 0,
  configured: () => !!(MAPI.proxy || (MAPI.token && MAPI.account)),
  direct: () => !MAPI.proxy,
  url(kind, path) { return this.direct() ? `https://${kind === 'md' ? 'mt-market-data-client-api-v1' : 'mt-client-api-v1'}.${this.region}.agiliumtrade.ai/users/current/accounts/${MAPI.account}${path}` : MAPI.proxy.replace(/\/+$/, '') + path; },
  async api(kind, path) {
    if (Date.now() < this.backoff) throw new Error('Rate limited, retrying soon');
    const r = await fetch(this.url(kind, path), this.direct() ? { headers: { 'auth-token': MAPI.token } } : {});
    if (r.status === 429) { this.backoff = Date.now() + 15000; throw new Error('Too many requests (MetaApi free plan limit) — slowing down'); }
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw new Error((j && (j.message || j.error)) || ('MetaApi HTTP ' + r.status));
    return j;
  },
  async connect() {
    if (!this.configured()) { this.ok = false; this.err = 'not configured'; return false; }
    const regions = !this.direct() || MAPI.region ? [MAPI.region || this.region] : ['new-york', 'london', 'singapore'];
    let names = null, err;
    for (const r of regions) { this.region = r; try { names = await this.api('c', '/symbols'); break; } catch (e) { err = e; } }
    if (!names) { this.ok = false; this.err = err ? err.message : 'failed'; return false; }
    this.symbols = [...new Set(names)].map(n => ({ t: n, name: fxName(n), desc: fxDesc(n), cat: fxCat(n), ex: '' })).sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || a.name.localeCompare(b.name));
    this.ok = true; this.err = ''; return true;
  },
  async loadSymbols() { if (!this.ok) await this.connect(); return this.symbols; },
  async ensureSpec(sym) {
    if (this.spec[sym]) return this.spec[sym];
    try { const sp = await this.api('c', `/symbols/${encodeURIComponent(sym)}/specification`); this.spec[sym] = sp; const m = this.symbols.find(x => x.t === sym); if (m) { m.digits = sp.digits; if (!FX_DESC[m.name] && fxCat(sym) === 'stocks' && sp.description) m.desc = sp.description; } } catch (e) {}
    return this.spec[sym];
  },
  parse: arr => (arr || []).map(c => ({ time: Math.floor(Date.parse(c.time) / 1000), open: +c.open, high: +c.high, low: +c.low, close: +c.close, volume: +(c.tickVolume || c.volume || 0) })),
  async klines(sym, tf, end) {
    if (!this.ok) await this.connect();
    if (!this.ok) throw new Error('XM charts are not connected (' + this.err + ')');
    await this.ensureSpec(sym);
    const q = `?limit=1000${end ? '&startTime=' + encodeURIComponent(new Date((end - 1) * 1000).toISOString()) : ''}`;
    const bars = this.parse(await this.api('md', `/historical-market-data/symbols/${encodeURIComponent(sym)}/timeframes/${MT_TF[tf]}/candles${q}`));
    const seen = new Set(); return bars.filter(b => (!end || b.time < end) && !seen.has(b.time) && seen.add(b.time)).sort((a, b) => a.time - b.time);
  },
  subscribe(sym, tf, onBar, onState) {
    let dead = false;
    const loop = async () => {
      if (dead) return;
      try {
        const [c, p] = await Promise.all([this.api('c', `/symbols/${encodeURIComponent(sym)}/current-candles/${MT_TF[tf]}?keepSubscription=true`), this.api('c', `/symbols/${encodeURIComponent(sym)}/current-price`)]);
        const f = 'MT:' + sym; S.bidask = { bid: p.bid, ask: p.ask }; S.prices[f] = p.bid; if (c) this.parse([c]).forEach(onBar); onState(true, 'live');
      } catch (e) { onState(false); }
      setTimeout(loop, 2000);
    };
    loop(); return () => { dead = true; };
  },
  async tickers(list) {
    if (!this.ok) return;
    for (const sym of list.slice(0, 30)) {
      try {
        const f = 'MT:' + sym, p = await this.api('c', `/symbols/${encodeURIComponent(sym)}/current-price`), px = p.bid;
        if (!this.dayT[sym] || Date.now() - this.dayT[sym] > 10 * 60000) { this.dayT[sym] = Date.now(); try { const d = this.parse(await this.api('md', `/historical-market-data/symbols/${encodeURIComponent(sym)}/timeframes/1d/candles?limit=2`)).sort((a, b) => a.time - b.time); if (d.length) this.day[sym] = { prev: d.length > 1 ? d[d.length - 2].close : d[0].open, hi: d[d.length - 1].high, lo: d[d.length - 1].low }; } catch (e) {} }
        S.prices[f] = px; const dd = this.day[sym]; if (dd) { S.changes[f] = (px / dd.prev - 1) * 100; S.info[f] = { hi: Math.max(dd.hi, px), lo: Math.min(dd.lo, px), qv: null }; }
      } catch (e) { if (/Rate|Too many/.test(e.message)) break; }
    }
  }
};

Binance.id = 'BINANCE'; Binance.cat = 'crypto';
const FEEDS = { MT: MetaApiFeed, YH: Yahoo, BINANCE: Binance, BYBIT: Bybit, OKX: OKX, COINBASE: Coinbase };
const _symIdx = new WeakMap();
const symMeta = full => { const f = FEEDS[src(full)]; if (!f || !f.symbols) return null; let m = _symIdx.get(f.symbols); if (!m) { m = new Map(f.symbols.map(x => [x.t, x])); _symIdx.set(f.symbols, m); } return m.get(tick(full)) || null; };
const disp = s => { if (src(s) === 'MT') return fxName(tick(s)); if (src(s) === 'YH') { const m = symMeta(s); return m ? m.name : tick(s); } return tick(s).replace(/-SWAP$/, '.P').replace(/[-_]/g, ''); };
const exch = s => src(s) === 'MT' ? '' : src(s) === 'YH' ? ((symMeta(s) || {}).ex || '') : (SRC_LABEL[src(s)] || '').toUpperCase();
const CRYPTO_NAMES = { BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', BNB: 'BNB', XRP: 'XRP', DOGE: 'Dogecoin', ADA: 'Cardano', PEPE: 'Pepe', LINK: 'Chainlink', SUI: 'Sui', TRX: 'TRON', TON: 'Toncoin', AVAX: 'Avalanche', DOT: 'Polkadot', LTC: 'Litecoin', SHIB: 'Shiba Inu', BCH: 'Bitcoin Cash', NEAR: 'NEAR Protocol', APT: 'Aptos', ARB: 'Arbitrum', OP: 'Optimism', UNI: 'Uniswap', WIF: 'dogwifhat', PAXG: 'PAX Gold', XAUT: 'Tether Gold' };
const QUOTE_NAMES = { USDT: 'TetherUS', USDC: 'USD Coin', FDUSD: 'First Digital USD', USD: 'U.S. Dollar', BTC: 'Bitcoin', ETH: 'Ethereum', EUR: 'Euro', TRY: 'Turkish Lira', BNB: 'BNB' };
function descOf(s) {
  if (src(s) === 'MT') { const m = symMeta(s); return m ? m.desc : fxDesc(tick(s)); }
  if (src(s) === 'YH') return (symMeta(s) || {}).desc || tick(s);
  const d = disp(s), perp = d.endsWith('.P'), b = d.replace(/\.P$/, ''); const q = Object.keys(QUOTE_NAMES).find(x => b.endsWith(x) && b.length > x.length);
  if (!q) return d; const base = b.slice(0, -q.length);
  return `${CRYPTO_NAMES[base] || base} / ${QUOTE_NAMES[q]}${perp ? ' Perpetual' : ''}`;
}
const CAT_ORDER = ['metals', 'energy', 'agri', 'crypto', 'forex', 'indices', 'stocks'];
const CAT_LABEL = { metals: 'Metals', energy: 'Energy', agri: 'Agriculture', crypto: 'Crypto', forex: 'Forex', indices: 'Indices', stocks: 'Stocks' };
function catOf(full) { const f = FEEDS[src(full)]; if (!f) return 'crypto'; if (f.cat === 'crypto') return 'crypto'; if (src(full) === 'MT') return fxCat(tick(full)); const m = symMeta(full); return m ? m.cat : 'indices'; }
const LOGO_COL = { metals: '#f9a825', energy: '#37474f', agri: '#7cb342', crypto: '#f7931a', forex: '#2962ff', indices: '#5d4037', stocks: '#00897b' };
function logo(s) {
  const c = catOf(s), d = disp(s); let col = LOGO_COL[c], ch = d[0];
  if (c === 'crypto') { const b = d.replace(/(USDT|USDC|FDUSD|USD)(\.P)?$/, ''); ch = b.slice(0, b.length > 3 ? 1 : 3); col = { BTC: '#f7931a', ETH: '#627eea', SOL: '#14f195', BNB: '#f3ba2f', XRP: '#23292f', DOGE: '#c2a633', ADA: '#0033ad', PEPE: '#3d8130', LINK: '#2a5ada', SUI: '#4da2ff' }[b] || '#787b86'; ch = b[0]; }
  const dn = disp(s); if (s === 'YH:GC=F' || dn === 'XAUUSD') col = '#d4a017'; if (dn === 'XAGUSD') col = '#9e9e9e'; if (s === 'YH:SI=F') col = '#9e9e9e'; if (s === 'YH:HG=F') col = '#b87333';
  return `<span class="logo" style="background:${col}">${esc(ch)}</span>`;
}

// keep prices fresh for watchlist / alerts on non-streaming venues (Binance streams everything)
async function pollOtherTickers() {
  const need = new Set([...S.wl, ...S.alerts.map(a => a.symbol), S.symbol]);
  const by = {}; for (const s of need) { const k = src(s); if (k === 'BINANCE' || !FEEDS[k]) continue; (by[k] = by[k] || []).push(tick(s)); }
  for (const k in by) { try { await FEEDS[k].tickers(by[k]); for (const t of by[k]) { const f = k + ':' + t; if (S.prices[f] != null) priceTick(f, S.prices[f], f === S.symbol); } } catch (e) {} }
  updateWatchlist(); renderDetails();
}
