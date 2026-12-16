// Gurleen Trader signal scanner — runs inside the relay on the VPS, 24/7.
//
// Every 5 seconds it checks the live price, and at every 1m / 3m / 5m candle close it checks Ma'am's rules on
// XM candles (through ChartPro Agent). When a setup completes it sends a Telegram message and lists it under GET /api/signals for the apps.
//
// Rules (from the course):
//   • Breakdown / breakout: a strong candle BODY closes beyond a swing low / high  → wait for the pullback
//   • Fakeout (liquidity grab): body closes beyond a swing, then a candle body closes beyond the
//     breakout candle's other end                                                  → wait for the pullback
//   • Entry only on the pullback to the broken level, when a candle closes back in the trade's direction
//   • SL = last swing high / low (the pullback's extreme) + a small buffer, never more than maxSlPips (Gold 140)
//   • TP1 = 1:1, TP2 = next swing low / high, 30 pips before it
//   • No trade when unswept major liquidity (PDH/PDL, Asia/London/NY high/low) sits between TP1 and SL
//   • No signals in the Sydney / rollover hours
// Body closes everywhere, wicks never confirm anything.
//
// Settings: scanner.json next to this file (see DEFAULTS below). Signals are kept in signals.json.
'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  enabled: true,
  tfs: ['3m', '5m'],         // timeframes scanned (1m left out: too much noise for swing-based SLs)
  bars: { '1m': 3000, '3m': 1200, '5m': 800 },   // 1m is used only if added to tfs   // candles read per timeframe (enough for yesterday's high/low)
  pollSec: 5,                // live price check every 5 seconds (TP/SL hits, price entering a setup zone)
  pivot: 3,                  // a swing high/low is the extreme of 3 candles on each side
  strongBody: 1.0,           // breakout candle body ≥ this × average body of the last 20 candles
  armMin: 120,               // how long to wait for the pullback, in minutes
  fakeoutBars: 6,            // fakeout must be confirmed within 6 candles of the breakout
  slMode: 'swing',           // SL beyond the last swing high (sell) / swing low (buy), i.e. the latest lower high / higher low
                             // 'pullback':  SL beyond the pullback's own small high/low (old way, gives tiny SLs)
  structureMin: 120,         // a structure swing is the highest/lowest point of 2 hours on each side
  maxChaseAtr: 1.5,          // the trigger candle may close at most 1.5 × ATR past the level (no chasing)
  cooldownMin: 30,           // no second signal in the same direction for 30 minutes
  expireMin: 1440,           // a signal that reaches neither TP1 nor SL in 24 hours is marked expired
  skipHoursUTC: [21, 22, 23],// Sydney session / daily rollover
  sessions: [                // UTC hours, used for session liquidity
    { name: 'Asia', from: 0, to: 7 },
    { name: 'London', from: 7, to: 13 },
    { name: 'New York', from: 13, to: 21 },
  ],
  liquidityFilter: true,
  notifySetups: ['5m'],      // "setup ban raha hai, pullback ka wait" messages for these timeframes ([] = off)
  notifyZone: false,         // extra message the moment price reaches a waiting setup's level (off: one message per zone is enough)
  notifyCancel: false,       // message when a setup will not become a trade (off by default; /zones shows what is waiting)
  oneTrade: true,            // no new signal while a trade on the same symbol is still running before TP1
  zonePips: 30,              // setups within 30 pips of an announced zone count as the same zone (no second message)
  displayTz: 'Asia/Dubai',
  // Gold only. To scan BTC as well, put both entries of SYMBOLS below in scanner.json → "symbols".
  symbols: [
    { name: 'GOLD', aliases: ['XAUUSD', 'GOLD#', 'XAUUSD#', 'GOLDm#'], label: 'Gold', pip: 0.1, digits: 2, maxSlPips: 160, minSlPips: 60, tp2BufPips: 30, slBufPips: 3 },
  ],
  telegram: { token: '', chats: [], code: '' },
};
const TF_SEC = { '1m': 60, '3m': 180, '5m': 300, '15m': 900 };
const SYMBOLS = {   // ready-made entries for scanner.json
  GOLD: { name: 'GOLD', aliases: ['XAUUSD', 'GOLD#', 'XAUUSD#', 'GOLDm#'], label: 'Gold', pip: 0.1, digits: 2, maxSlPips: 160, minSlPips: 60, tp2BufPips: 30, slBufPips: 3 },
  BTCUSD: { name: 'BTCUSD', aliases: ['BTCUSD#', 'BTCUSDm'], label: 'BTC', pip: 1, digits: 2, maxSlPips: 900, minSlPips: 50, tp2BufPips: 30, slBufPips: 10 },
};

// ------------------------------------------------------------------ strategy (pure, no I/O)
function series(bars) {
  const n = bars.length, H = [], L = [], O = [], C = [], T = [], atr = new Array(n).fill(0), bodyAvg = new Array(n).fill(0);
  for (const b of bars) { H.push(b.high); L.push(b.low); O.push(b.open); C.push(b.close); T.push(b.time); }
  let trSum = 0, bSum = 0; const tr = [];
  for (let i = 0; i < n; i++) {
    tr[i] = i ? Math.max(H[i] - L[i], Math.abs(H[i] - C[i - 1]), Math.abs(L[i] - C[i - 1])) : H[i] - L[i];
    trSum += tr[i]; if (i >= 14) trSum -= tr[i - 14];
    atr[i] = trSum / Math.min(i + 1, 14);
    bodyAvg[i] = i ? bSum / Math.min(i, 20) : Math.abs(C[0] - O[0]);   // average of the 20 candles BEFORE i
    bSum += Math.abs(C[i] - O[i]); if (i >= 20) bSum -= Math.abs(C[i - 20] - O[i - 20]);
  }
  return { n, H, L, O, C, T, atr, bodyAvg };
}

// unswept major liquidity known at candle k: previous day high/low and finished session highs/lows
function liquidityLevels(s, k, cfg) {
  const day = t => Math.floor(t / 86400), today = day(s.T[k]), out = [];
  let prev = null; for (let j = k; j >= 0; j--) if (day(s.T[j]) < today) { prev = day(s.T[j]); break; }
  const lb = t => { let a = 0, b = k + 1; while (a < b) { const m = (a + b) >> 1; if (s.T[m] < t) a = m + 1; else b = m; } return a; };   // first candle at/after t
  const range = (from, to) => { let hi = -Infinity, lo = Infinity; for (let j = lb(from); j <= k && s.T[j] < to; j++) { hi = Math.max(hi, s.H[j]); lo = Math.min(lo, s.L[j]); } return isFinite(hi) ? { hi, lo } : null; };
  if (prev != null) { const r = range(prev * 86400, (prev + 1) * 86400); if (r) out.push({ name: 'PDH', price: r.hi, end: (prev + 1) * 86400, up: true }, { name: 'PDL', price: r.lo, end: (prev + 1) * 86400, up: false }); }
  for (const d of [prev, today]) {
    if (d == null) continue;
    for (const ss of cfg.sessions) {
      const from = d * 86400 + ss.from * 3600, to = d * 86400 + ss.to * 3600;
      if (to > s.T[k] + 1) continue;                       // session not finished yet
      const r = range(from, to); if (r) out.push({ name: ss.name + ' High', price: r.hi, end: to, up: true }, { name: ss.name + ' Low', price: r.lo, end: to, up: false });
    }
  }
  return out.filter(lv => { for (let j = lb(lv.end); j <= k; j++) if (lv.up ? s.H[j] > lv.price : s.L[j] < lv.price) return false; return true; });
}

function trendOf(highs, lows) {
  const h = highs.slice(-2), l = lows.slice(-2);
  if (h.length < 2 || l.length < 2) return 'Range';
  if (h[1].price > h[0].price && l[1].price > l[0].price) return 'Up';
  if (h[1].price < h[0].price && l[1].price < l[0].price) return 'Down';
  return 'Range';
}

// Walks the candles from left to right exactly as they happened (no look-ahead) and returns
// every signal, setup and skipped trigger that Ma'am's rules give.
function replay(bars, sc, cfg) {
  const s = series(bars), { n, H, L, O, C, T } = s, p = cfg.pivot, pip = sc.pip, tfSec = TF_SEC[cfg.tf] || 300, armBars = Math.max(6, Math.round(cfg.armMin * 60 / tfSec));
  const highs = [], lows = [], arms = [], breakouts = [], signals = [], setups = [], skipped = [], dropped = [];
  const mp = Math.max(p + 1, Math.round((cfg.structureMin || 120) * 60 / tfSec)), majorHighs = [], majorLows = [];   // structure swings
  const lastSig = { BUY: -Infinity, SELL: -Infinity };
  const r = x => +x.toFixed(sc.digits);
  const start = Math.max(30, 2 * p + 1);
  const newArm = (k, dir, type, level, extra = {}) => {
    const a = s.atr[k] || pip * 10, arm = { id: `${sc.name}-${cfg.tf}-${T[k]}-${dir}-${type}`, k, time: T[k] + tfSec, dir, type, level, tol: Math.max(a * 0.25, pip * 5), touched: false, trough: dir === 'SELL' ? L[k] : H[k], ext: dir === 'SELL' ? -Infinity : Infinity, ...extra };
    // which named liquidity sits at the broken swing (PDH/PDL, Asia/London/NY high/low)
    const sw = extra.swingPrice != null ? extra.swingPrice : level, liqTol = Math.max(a * 0.5, pip * 15);
    const liq = liquidityLevels(s, Math.max(0, (extra.swingI != null ? extra.swingI : k) - 1), cfg).concat(liquidityLevels(s, k, cfg))
      .filter(lv => Math.abs(lv.price - sw) <= liqTol).map(lv => `${lv.name} ${r(lv.price)}`);
    arm.liq = [...new Set(liq)];
    for (const x of [...arms]) if (x.dir === dir) { arms.splice(arms.indexOf(x), 1); dropped.push({ id: x.id, sym: sc.name, dir: x.dir, time: T[k] + tfSec, reason: 'Nayi setup ne jagah le li' , quiet: true }); }
    arms.push(arm);
    setups.push({ id: arm.id, sym: sc.name, label: sc.label, tf: cfg.tf, dir, type, level: r(level), lo: r(level - arm.tol), hi: r(level + arm.tol), time: arm.time,
      swing: extra.swingPrice != null ? r(extra.swingPrice) : null, swingTime: extra.swingI != null ? T[extra.swingI] : null, breakTime: T[k], breakClose: r(C[k]),
      breakHigh: r(H[k]), breakLow: r(L[k]), liq: arm.liq, expires: T[k] + tfSec + armBars * tfSec, trend: trendOf(highs, lows),
      plan: (() => { const pl = plan(k, dir === 'SELL', level, dir === 'SELL' ? H[k] : L[k]); return pl.err ? { err: pl.err } : { entry: r(pl.entry), sl: r(pl.sl), slPips: Math.round(pl.slPips), tp1: r(pl.tp1), tp2: r(pl.tp2), tp2From: pl.tp2From, slFrom: pl.pick.from, rr2: +(Math.abs(pl.tp2 - pl.entry) / pl.risk).toFixed(1) }; })() });
    arm.plan = setups[setups.length - 1].plan;
  };
  // SL / TP for a trade entered at `entry` on candle k:
  // SL beyond the last swing high (sell) / low (buy) — the pullback's lower high / higher low first, then the swings
  // before it — the first one that gives minSlPips..maxSlPips (Gold 60-160). TP1 = 1:1, TP2 = next swing low / high (30 pips before), else 1:2.
  function plan(k, sell, entry, ext) {
    const buf = sc.slBufPips * pip;
    const conf = (sell ? highs : lows).filter(x => x.i + p <= k && (sell ? x.price > entry : x.price < entry));
    let pick = null, tooBig = null, q = conf.length, ext2 = sell ? -Infinity : Infinity, from = k, usedExt = false;
    const nextSwing = () => {   // newest first: the pullback's own extreme, then each confirmed swing before it (with anything beyond it since)
      if (isFinite(ext) && !usedExt) { usedExt = true; return { px: ext, at: null, name: sell ? 'lower high' : 'higher low' }; }
      if (--q < 0) return null;
      for (let j = from; j >= conf[q].i; j--) ext2 = sell ? Math.max(ext2, H[j]) : Math.min(ext2, L[j]);
      from = conf[q].i - 1;
      return { px: sell ? Math.max(ext2, conf[q].price) : Math.min(ext2, conf[q].price), at: T[conf[q].i], name: sell ? 'swing high' : 'swing low' };
    };
    for (let w = nextSwing(); w; w = nextSwing()) {
      const sl0 = sell ? w.px + buf : w.px - buf, pp = Math.abs(sl0 - entry) / pip;
      if (!(sell ? sl0 > entry : sl0 < entry) || pp < sc.minSlPips) continue;   // too close: the swing before it
      if (pp <= sc.maxSlPips) pick = { sl: sl0, from: `last ${w.name} ${r(w.px)}`, at: w.at }; else tooBig = Math.round(pp);
      break;
    }
    if (!pick) return { err: tooBig ? `Last swing ${sell ? 'high' : 'low'} pe SL ${tooBig} pips banta hai — limit ${sc.maxSlPips} se bara` : `SL ke liye ${sc.minSlPips}-${sc.maxSlPips} pips mein koi swing ${sell ? 'high' : 'low'} nahi mila` };
    const sl = pick.sl, risk = Math.abs(sl - entry), slPips = risk / pip, tp1 = sell ? entry - risk : entry + risk;
    const cand = (sell ? lows : highs).filter(x => !x.swept && x.i + p <= k && (sell ? x.price < tp1 : x.price > tp1));
    const next = cand.length ? cand.reduce((a, b) => (sell ? b.price > a.price : b.price < a.price) ? b : a) : null;
    let tp2 = next ? (sell ? next.price + sc.tp2BufPips * pip : next.price - sc.tp2BufPips * pip) : null, tp2From = next ? 'agla swing ' + (sell ? 'low ' : 'high ') + r(next.price) : '1:2';
    if (tp2 == null || (sell ? tp2 >= tp1 : tp2 <= tp1)) { tp2 = sell ? entry - 2 * risk : entry + 2 * risk; tp2From = '1:2'; }
    return { entry, sl, risk, slPips, tp1, tp2, tp2From, pick };
  }
  for (let k = 0; k < n; k++) {
    // a swing at i is only known p candles later
    const i = k - p;
    if (i >= p) {
      let isH = true, isL = true;
      for (let j = i - p; j <= i + p; j++) {
        if (j === i) continue;
        if (j < i ? H[j] >= H[i] : H[j] > H[i]) isH = false;
        if (j < i ? L[j] <= L[i] : L[j] < L[i]) isL = false;
      }
      if (isH) highs.push({ i, price: H[i], broken: false, swept: false });
      if (isL) lows.push({ i, price: L[i], broken: false, swept: false });
    }
    const im = k - mp;
    if (im >= mp) {
      let isH = true, isL = true;
      for (let j = im - mp; j <= im + mp && (isH || isL); j++) {
        if (j === im) continue;
        if (j < im ? H[j] >= H[im] : H[j] > H[im]) isH = false;
        if (j < im ? L[j] <= L[im] : L[j] < L[im]) isL = false;
      }
      if (isH) majorHighs.push(im);
      if (isL) majorLows.push(im);
    }
    for (const x of lows) if (!x.swept && k > x.i + p && L[k] < x.price) x.swept = true;
    for (const x of highs) if (!x.swept && k > x.i + p && H[k] > x.price) x.swept = true;
    if (k < start) continue;
    const atr = s.atr[k] || pip * 10, body = Math.abs(C[k] - O[k]), strong = body > 0 && body >= cfg.strongBody * s.bodyAvg[k];

    // 1) setups waiting for their pullback
    for (const arm of [...arms]) {
      const sell = arm.dir === 'SELL', drop = () => arms.splice(arms.indexOf(arm), 1);
      if (k - arm.k > armBars) { drop(); dropped.push({ id: arm.id, sym: sc.name, dir: arm.dir, time: T[k] + tfSec, reason: `${Math.round(cfg.armMin / 60 * 10) / 10} ghante mein pullback nahi aaya — setup khatam` }); continue; }
      // the pullback's extreme counts from the lowest point after the break (sell) / highest (buy)
      if (sell) { if (L[k] < arm.trough) { arm.trough = L[k]; arm.ext = H[k]; } else arm.ext = Math.max(arm.ext, H[k]); }
      else { if (H[k] > arm.trough) { arm.trough = H[k]; arm.ext = L[k]; } else arm.ext = Math.min(arm.ext, L[k]); }
      if (sell ? C[k] > arm.level + arm.tol : C[k] < arm.level - arm.tol) { drop(); dropped.push({ id: arm.id, sym: sc.name, dir: arm.dir, time: T[k] + tfSec, reason: `Candle ${r(C[k])} pe level ke ${sell ? 'upar' : 'neeche'} band hui — setup fail` }); continue; }   // closed back through the level: setup failed
      if (!arm.touched && (sell ? H[k] >= arm.level - arm.tol : L[k] <= arm.level + arm.tol)) arm.touched = true;
      if (!arm.touched) continue;
      const trig = sell ? C[k] < O[k] && C[k] < L[k - 1] : C[k] > O[k] && C[k] > H[k - 1];
      if (!trig) continue;
      drop();
      const why = msg => skipped.push({ id: arm.id, sym: sc.name, dir: arm.dir, time: T[k] + tfSec, level: r(arm.level), price: r(C[k]), reason: msg });
      if (sell ? C[k] < arm.level - cfg.maxChaseAtr * atr : C[k] > arm.level + cfg.maxChaseAtr * atr) { why('Price level se door nikal gayi (peechha nahi karna)'); continue; }
      const hour = Math.floor(T[k] / 3600) % 24;
      if (cfg.skipHoursUTC.includes(hour)) { why('Sydney / rollover ka waqt'); continue; }
      if (T[k] - lastSig[arm.dir] < cfg.cooldownMin * 60) { why('Abhi abhi isi taraf signal diya tha'); continue; }
      const pl = plan(k, sell, C[k], arm.ext);
      if (pl.err) { why(pl.err); continue; }
      const { entry, sl, risk, slPips, tp1, tp2, tp2From, pick } = pl;
      if (cfg.liquidityFilter) {
        const lo = Math.min(tp1, sl), hi = Math.max(tp1, sl);
        const near = liquidityLevels(s, k, cfg).find(lv => lv.price > lo && lv.price < hi);
        if (near) { why(`${near.name} ${r(near.price)} ki liquidity TP1 aur SL ke beech hai — pehle sweep ka wait`); continue; }
      }
      lastSig[arm.dir] = T[k];
      const sess = cfg.sessions.find(x => hour >= x.from && hour < x.to);
      signals.push({
        id: arm.id, sym: sc.name, label: sc.label, dir: arm.dir, tf: cfg.tf,
        setup: arm.type === 'FO' ? 'Fakeout (liquidity grab) + pullback' : sell ? 'Breakdown + pullback' : 'Breakout + pullback',
        time: T[k] + tfSec, barTime: T[k], level: r(arm.level),
        entry: r(entry), sl: r(sl), tp1: r(tp1), tp2: r(tp2), tp2From, slPips: Math.round(slPips), rr2: +(Math.abs(tp2 - entry) / risk).toFixed(1),
        session: sess ? sess.name : '', trend: trendOf(highs, lows), slFrom: pick.from, slAt: pick.at,
        swing: arm.swingPrice != null ? r(arm.swingPrice) : null, swingTime: arm.swingI != null ? T[arm.swingI] : null, breakTime: T[arm.k], liq: arm.liq,
      });
    }

    // 2) fakeout: breakout candle body beyond a swing, then a body close beyond that candle's other end
    for (const bo of [...breakouts]) {
      if (k - bo.k > cfg.fakeoutBars) { breakouts.splice(breakouts.indexOf(bo), 1); continue; }
      if (bo.up ? C[k] < bo.low : C[k] > bo.high) {
        breakouts.splice(breakouts.indexOf(bo), 1);
        for (const x of [...arms]) if (x.from === bo.k) arms.splice(arms.indexOf(x), 1);   // the breakout setup is dead
        newArm(k, bo.up ? 'SELL' : 'BUY', 'FO', bo.up ? bo.low : bo.high, { swing: bo.level, swingPrice: bo.level, swingI: bo.swingI, foFrom: bo.k });
      }
    }

    // 3) new breaks of swing lows / highs (body close)
    const brokeLow = lows.filter(x => !x.broken && x.i + p <= k && k - x.i < 200 && C[k] < x.price);
    brokeLow.forEach(x => { x.broken = true; });
    if (brokeLow.length && strong && C[k] < O[k]) {
      const sw = brokeLow.reduce((a, b) => b.price > a.price ? b : a), lvl = sw.price;
      newArm(k, 'SELL', 'BD', lvl, { from: k, swingPrice: lvl, swingI: sw.i });
      breakouts.push({ k, up: false, high: H[k], low: L[k], level: lvl, swingI: sw.i });
    }
    const brokeHigh = highs.filter(x => !x.broken && x.i + p <= k && k - x.i < 200 && C[k] > x.price);
    brokeHigh.forEach(x => { x.broken = true; });
    if (brokeHigh.length && strong && C[k] > O[k]) {
      const sw = brokeHigh.reduce((a, b) => b.price < a.price ? b : a), lvl = sw.price;
      newArm(k, 'BUY', 'BD', lvl, { from: k, swingPrice: lvl, swingI: sw.i });
      breakouts.push({ k, up: true, high: H[k], low: L[k], level: lvl, swingI: sw.i });
    }
  }
  return { signals, setups, skipped, dropped, pending: arms.map(a => ({ id: a.id, sym: sc.name, label: sc.label, tf: cfg.tf, dir: a.dir, type: a.type, level: r(a.level), lo: r(a.level - a.tol), hi: r(a.level + a.tol), time: a.time, touched: a.touched, liq: a.liq, expires: a.time + armBars * tfSec, plan: a.plan })) };
}

// what happened to a signal after it was given: open → tp1 (running) → TP2 / TP1 (back to entry) | SL | expired
function outcome(sig, bars, cfg) {
  const sell = sig.dir === 'SELL', after = bars.filter(b => b.time > sig.barTime);
  let status = 'open', at = null;
  for (const b of after) {
    if (status === 'open') {
      const hitSl = sell ? b.high >= sig.sl : b.low <= sig.sl, hitTp1 = sell ? b.low <= sig.tp1 : b.high >= sig.tp1;
      if (hitSl) { status = 'SL'; at = b.time; break; }             // both in one candle: count the loss
      if (hitTp1) { status = 'tp1'; at = b.time; if (sell ? b.low <= sig.tp2 : b.high >= sig.tp2) { status = 'TP2'; break; } continue; }
      if (b.time - sig.barTime >= cfg.expireMin * 60) { status = 'expired'; at = b.time; break; }
    } else if (status === 'tp1') {
      if (sell ? b.low <= sig.tp2 : b.high >= sig.tp2) { status = 'TP2'; at = b.time; break; }
      if (sell ? b.high >= sig.entry : b.low <= sig.entry) { status = 'TP1'; at = b.time; break; }   // SL moved to entry (CTC)
    }
  }
  return { status, at };
}
const FINAL = new Set(['TP1', 'TP2', 'SL', 'expired']);
const RANK = { open: 0, tp1: 1, TP1: 2, TP2: 2, SL: 2, expired: 2 };

function statsOf(list) {
  const out = {};
  for (const x of list) {
    const o = out[x.sym] = out[x.sym] || { label: x.label, signals: 0, open: 0, wins: 0, losses: 0, tp2: 0, expired: 0, r: 0, pips: 0 };
    o.signals++;
    if (x.status === 'open') o.open++;
    else if (x.status === 'SL') { o.losses++; o.r -= 1; o.pips -= x.slPips; }
    else if (x.status === 'expired') o.expired++;
    else { o.wins++; o.r += 1; o.pips += x.slPips; if (x.status === 'TP2') o.tp2++; }   // full booking at TP1 = 1:1
  }
  for (const k in out) { const o = out[k]; o.winRate = o.wins + o.losses ? Math.round(o.wins / (o.wins + o.losses) * 100) : null; }
  return out;
}

// ------------------------------------------------------------------ messages
const fmtPx = (x, d) => (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
function when(t, tz) { try { return new Date(t * 1000).toLocaleString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }); } catch (e) { return new Date(t * 1000).toISOString(); } }
const hhmm = (t, tz) => { try { return new Date(t * 1000).toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }); } catch (e) { return new Date(t * 1000).toISOString().slice(11, 16); } };
const SESS_OF = (t, cfg) => { const h = Math.floor(t / 3600) % 24, x = cfg.sessions.find(q => h >= q.from && h < q.to); return x ? x.name : 'Sydney'; };
// "what happened" — the reason behind a setup, in plain words
function basisText(x, sc, cfg) {
  const d = sc.digits, tz = cfg.displayTz, sell = x.dir === 'SELL', P = v => fmtPx(v, d);
  const swingWhen = x.swingTime ? ` (${hhmm(x.swingTime, tz)} ka, ${SESS_OF(x.swingTime, cfg)} session)` : '';
  if (x.type === 'FO') return `${x.tf} candle ne swing ${sell ? 'high' : 'low'} ${P(x.swing)}${swingWhen} ke ${sell ? 'upar' : 'neeche'} break kiya, phir candle body wapas ${P(x.level)} ke ${sell ? 'neeche' : 'upar'} band hui → <b>fakeout / liquidity grab</b>.`;
  return `${hhmm(x.breakTime, tz)} ki ${x.tf} candle ne body close ${x.breakClose != null ? P(x.breakClose) + ' ' : ''}se swing ${sell ? 'low' : 'high'} ${P(x.swing != null ? x.swing : x.level)}${swingWhen} toda → <b>${sell ? 'support toota (breakdown)' : 'resistance toota (breakout)'}</b>.`;
}
const planLines = (pl, sc) => { const d = sc.digits, F = v => fmtPx(v, d); if (!pl) return []; if (pl.err) return [`Plan: ${pl.err} — pullback ke baad dobara dekha jayega`];
  return [`Plan (andaza, entry ${F(pl.entry)} pe):`, `  SL: ${F(pl.sl)} (${pl.slPips} pips, ${pl.slFrom})`, `  TP1: ${F(pl.tp1)} (1:1)`, `  TP2: ${F(pl.tp2)} (1:${pl.rr2}${pl.tp2From === '1:2' ? '' : ', ' + pl.tp2From})`, `  <i>Asal SL/TP confirmation candle pe signal mein aayenge.</i>`]; };
function setupText(x, sc, cfg) {
  const d = sc.digits, tz = cfg.displayTz, sell = x.dir === 'SELL', P = v => fmtPx(v, d), mins = Math.round((x.expires - x.time) / 60);
  return [
    `⏳ <b>${x.label}</b> (${x.tf}) — <b>${x.dir}</b> setup ban raha hai. Entry abhi NAHI.`,
    ``,
    `Kya hua: ${basisText(x, sc, cfg)}`,
    `Liquidity: ${x.liq && x.liq.length ? x.liq.join(', ') + (x.type === 'FO' ? ' — yeh liquidity le li gayi' : ' — yeh level toota') : 'is level pe koi session / PDH-PDL liquidity nahi'}`,
    `Zone: <b>${P(x.lo)} – ${P(x.hi)}</b> (level ${P(x.level)})`,
    ...planLines(x.plan, sc),
    `Wait: price wapas zone tak aaye, phir ${x.tf} candle ${sell ? 'neeche (bearish, pichhli candle ke low ke neeche)' : 'upar (bullish, pichhli candle ke high ke upar)'} band ho — tab signal aayega.`,
    `Valid: ${hhmm(x.expires, tz)} tak (${mins >= 60 ? Math.round(mins / 6) / 10 + ' ghante' : mins + ' min'}) · Trend: ${x.trend} · ${SESS_OF(x.breakTime, cfg)} session · ${when(x.time, tz)}`,
  ].join('\n');
}
function signalText(x, sc, cfg) {
  const d = sc.digits, sell = x.dir === 'SELL';
  return [
    `${sell ? '🔴' : '🟢'} <b>TRADE ACTIVE${x.no ? ' #' + x.no : ''} — ${x.dir} ${x.label}</b> (${x.tf}, ${x.setup})`,
    ``,
    `Entry: <b>${fmtPx(x.entry, d)}</b>`,
    `SL: ${fmtPx(x.sl, d)} (${x.slPips} pips)`,
    `TP1: ${fmtPx(x.tp1, d)} (1:1)`,
    `TP2: ${fmtPx(x.tp2, d)} (1:${x.rr2}${x.tp2From === '1:2' ? '' : ', ' + x.tp2From})`,
    ``,
    `Kyun: ${x.breakTime ? basisText(x, sc, cfg) + ' Pullback level ' + fmtPx(x.level, d) + ' tak aaya aur confirmation candle band hui.' : 'Level ' + fmtPx(x.level, d)}`,
    x.liq && x.liq.length ? `Liquidity: ${x.liq.join(', ')}` : '',
    x.slFrom ? `SL: ${x.slFrom}${x.slAt ? ' (' + hhmm(x.slAt, cfg.displayTz) + ')' : ''} ke ${sell ? 'upar' : 'neeche'} + ${sc.slBufPips} pips` : '',
    `Trend: ${x.trend} · ${x.session || 'Session'} · ${when(x.time, cfg.displayTz)}`,
    `<i>Strategy rules se auto signal hai, financial advice nahi. Trade ka faisla aapka.</i>`,
  ].filter((l, i, a) => l !== '' || (a[i - 1] !== '' && i)).join('\n');
}
// status of a running trade, sent as a reply to that trade's own message
function statusText(sig, status, sc) {
  const d = sc.digits, F = v => fmtPx(v, d), sell = sig.dir === 'SELL', no = sig.no ? `#${sig.no} ` : '', head = `${no}${sig.dir} ${sig.label} @ ${F(sig.entry)}`;
  const pips = px => Math.round((sell ? sig.entry - px : px - sig.entry) / sc.pip);
  const sp = v => (v > 0 ? '+' : '') + v + ' pips';
  if (status === 'tp1') return `✅ <b>${head}</b>\nTP1 ${F(sig.tp1)} hit (${sp(pips(sig.tp1))}).\nAb SL entry ${F(sig.entry)} pe le jayein — trade TP2 ${F(sig.tp2)} ke liye chal raha hai.`;
  if (status === 'TP2') return `🎯 <b>${head}</b>\nTP2 ${F(sig.tp2)} hit (${sp(pips(sig.tp2))}). <b>Trade band.</b>`;
  if (status === 'TP1') return `☑️ <b>${head}</b>\nTP1 ke baad price entry pe wapas aayi — entry pe band (TP1 pe ${sp(pips(sig.tp1))} mil chuke). <b>Trade band.</b>`;
  if (status === 'SL') return `❌ <b>${head}</b>\nSL ${F(sig.sl)} hit (${sp(pips(sig.sl))}). <b>Trade band.</b>`;
  if (status === 'expired') return `⌛ <b>${head}</b>\n24 ghante mein na TP1 na SL. <b>Trade khatam.</b>`;
  return `${head}: ${status}`;
}

// ------------------------------------------------------------------ runner (inside the relay)
function start({ ask, online, dir }) {
  const cfgFile = path.join(dir, 'scanner.json'), stateFile = path.join(dir, 'signals.json');
  let user = {};
  try { if (fs.existsSync(cfgFile)) user = JSON.parse(fs.readFileSync(cfgFile, 'utf8')); } catch (e) { console.log('scanner.json is not valid JSON:', e.message); }
  const cfg = { ...DEFAULTS, ...user, bars: { ...DEFAULTS.bars, ...(user.bars || {}) }, telegram: { ...DEFAULTS.telegram, ...(user.telegram || {}) }, symbols: user.symbols || DEFAULTS.symbols };
  cfg.tfs = (Array.isArray(cfg.tfs) ? cfg.tfs : [cfg.tfs]).filter(t => TF_SEC[t]);
  cfg.telegram.token = process.env.TELEGRAM_TOKEN || cfg.telegram.token;
  let st = { since: Math.floor(Date.now() / 1000), chats: [], signals: [], seen: [], tgOffset: 0 };
  try { if (fs.existsSync(stateFile)) st = { ...st, ...JSON.parse(fs.readFileSync(stateFile, 'utf8')) }; } catch (e) {}
  const save = () => { try { fs.writeFileSync(stateFile + '.tmp', JSON.stringify(st)); fs.renameSync(stateFile + '.tmp', stateFile); } catch (e) { console.log('scanner: could not save', e.message); } };
  const live = { pending: {}, history: {}, updated: 0, error: '', prices: {} };
  const chats = () => [...new Set([...(cfg.telegram.chats || []).map(String), ...st.chats.map(String)])];
  const scOf = name => cfg.symbols.find(x => x.name === name);
  const seen = id => st.seen.includes(id), mark = id => { st.seen.push(id); if (st.seen.length > 800) st.seen = st.seen.slice(-800); };

  async function tg(method, params) {
    if (!cfg.telegram.token) return null;
    const r = await fetch(`https://api.telegram.org/bot${cfg.telegram.token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params) });
    return r.json();
  }
  async function broadcast(text, replyTo) {
    const ids = {};
    for (const c of chats()) {
      try {
        const params = { chat_id: c, text, parse_mode: 'HTML', disable_web_page_preview: true };
        if (replyTo && replyTo[c]) params.reply_parameters = { message_id: replyTo[c], allow_sending_without_reply: true };
        const j = await tg('sendMessage', params); if (j && j.result) ids[c] = j.result.message_id;
      } catch (e) { console.log('telegram:', e.message); }
    }
    return ids;
  }
  const activeTrades = sym => st.signals.filter(x => (!sym || x.sym === sym) && (x.status === 'open' || x.status === 'tp1'));

  function statsText() {
    const S = statsOf(st.signals); const lines = ['📊 <b>Signals ka record</b>'];
    for (const sc of cfg.symbols) { const o = S[sc.name]; lines.push(o ? `${sc.label}: ${o.signals} signals · Win ${o.winRate == null ? '—' : o.winRate + '%'} (${o.wins}W/${o.losses}L) · ${o.r >= 0 ? '+' : ''}${o.r}R · ${o.pips >= 0 ? '+' : ''}${o.pips} pips · TP2: ${o.tp2}` : `${sc.label}: abhi koi signal nahi`); }
    return lines.join('\n');
  }

  async function telegramLoop() {
    while (true) {
      if (!cfg.telegram.token) { await sleep(60e3); continue; }
      try {
        const j = await tg('getUpdates', { offset: st.tgOffset, timeout: 25, allowed_updates: ['message'] });
        for (const u of (j && j.result) || []) {
          st.tgOffset = u.update_id + 1;
          const m = u.message; if (!m || !m.text) continue;
          const chat = String(m.chat.id), [cmd, arg] = m.text.trim().split(/\s+/), known = chats().includes(chat);
          if (/^\/start/.test(cmd)) {
            const ok = known || !chats().length || !cfg.telegram.code || arg === cfg.telegram.code;
            if (ok && !known) { st.chats.push(chat); save(); }
            await tg('sendMessage', { chat_id: chat, text: ok ? '✅ Gurleen Trader signals ON. Gold ke signals yahan aayenge.\n/active — chal rahe trades\n/zones — kis zone ka wait hai\n/stats — win ratio\n/stop — band karein' : 'Code ghalat hai. /start CODE bhejein.' });
          } else if (/^\/stop/.test(cmd) && known) { st.chats = st.chats.filter(c => String(c) !== chat); save(); await tg('sendMessage', { chat_id: chat, text: 'Signals band. Dobara: /start' }); }
          else if (/^\/stats/.test(cmd) && known) await tg('sendMessage', { chat_id: chat, text: statsText(), parse_mode: 'HTML' });
          else if (/^\/active/.test(cmd) && known) await tg('sendMessage', { chat_id: chat, parse_mode: 'HTML', text: activeTrades().length ? '📌 <b>Active trades</b>\n' + activeTrades().map(x => { const d = (scOf(x.sym) || { digits: 2 }).digits, F = v => fmtPx(v, d); return `#${x.no || '-'} ${x.dir} ${x.label} @ ${F(x.entry)} · SL ${x.status === 'tp1' ? F(x.entry) + ' (entry)' : F(x.sl)} · TP1 ${F(x.tp1)}${x.status === 'tp1' ? ' ✅' : ''} · TP2 ${F(x.tp2)}`; }).join('\n') : 'Abhi koi trade active nahi.' });
          else if (/^\/zones/.test(cmd) && known) { const P = Object.values(live.pending).flat(); await tg('sendMessage', { chat_id: chat, parse_mode: 'HTML', text: P.length ? '⏳ <b>Zones jahan setup ka wait hai</b>\n' + P.map(x => { const d = (scOf(x.sym) || { digits: 2 }).digits; return `${x.dir} ${x.label} (${x.tf}) zone ${fmtPx(x.lo, d)} – ${fmtPx(x.hi, d)}${x.expires ? ' · ' + hhmm(x.expires, cfg.displayTz) + ' tak' : ''}`; }).join('\n') : 'Abhi koi zone nahi.' }); }
        }
        save();
      } catch (e) { await sleep(10e3); }
    }
  }

  async function candles(sc, tf) {
    const names = [sc.resolved || sc.name, ...(sc.aliases || [])].filter((v, i, a) => a.indexOf(v) === i);
    let last = '';
    for (const name of names) {
      const res = await ask(`/api/candles?count=${cfg.bars[tf] || 1000}&symbol=${encodeURIComponent(name)}&tf=${tf}`);
      if (res.status === 200) { const j = JSON.parse(res.body); if (j.candles && j.candles.length) { sc.resolved = name; return j.candles; } }
      last = res.body;
      if (sc.resolved) break;
    }
    throw new Error(`${sc.name}: ${String(last).slice(0, 120)}`);
  }

  async function setStatus(sig, status, at, how) {
    if (RANK[status] <= RANK[sig.status] || FINAL.has(sig.status)) return;
    const was = sig.status; sig.status = status; sig.statusAt = at;
    const sc = scOf(sig.sym) || { digits: 2 };
    await broadcast(statusText(sig, status, { pip: 0.1, ...sc }), sig.msg);
    save();
  }

  // ---- every candle close of every timeframe: full rules on closed candles
  const lastClose = {};
  async function scanCandles(now) {
    const errors = [];
    for (const sc of cfg.symbols) for (const tf of cfg.tfs) {
      const tfSec = TF_SEC[tf], close = Math.floor((now - 2) / tfSec) * tfSec, key = sc.name + tf;
      if (lastClose[key] === close) continue;
      let bars;
      try { bars = await candles(sc, tf); } catch (e) { errors.push(`${sc.label} ${tf}: ${e.message}`); continue; }
      bars = bars.filter((b, i) => b.time + tfSec <= now && (!i || b.time > bars[i - 1].time));   // closed candles only
      if (bars.length < 100) continue;
      const tcfg = { ...cfg, tf }, res = replay(bars, sc, tcfg);
      live.pending[key] = res.pending;
      // every setup the rules found in the candles we hold (≈2-3 days), with its result: shown on the charts as ✓ / ✗
      live.history[key] = res.signals.map(x => { const o = outcome(x, bars, tcfg); return { ...x, status: o.status, statusAt: o.at }; });
      const fresh = x => x.time >= now - 3 * tfSec && x.time >= st.since;
      for (const su of res.setups) if ((cfg.notifySetups || []).includes(tf) && fresh(su) && !seen(su.id)) {
        mark(su.id);
        const zoneKey = `z-${su.sym}-${su.dir}-${Math.round(su.level / (sc.pip * (cfg.zonePips || 30)))}`;
        if (seen(zoneKey) || (su.plan && su.plan.err) || activeTrades(su.sym).length) continue;   // same zone already told / no valid SL / a trade is running
        mark(zoneKey);
        await broadcast(setupText(su, sc, cfg));
      }
      // a setup we told about that will not become a signal: say why, so nobody waits for nothing
      if (cfg.notifyCancel) for (const x of [...(res.skipped || []), ...(res.dropped || [])]) if (!x.quiet && fresh(x) && seen(x.id) && !seen('end-' + x.id)) {
        mark('end-' + x.id);
        const su = res.setups.find(q => q.id === x.id) || {};
        await broadcast(`❌ <b>${sc.label}</b> (${tf}) ${x.dir} setup${su.level != null ? ' @ ' + fmtPx(su.level, sc.digits) : ''} — <b>signal nahi</b>.\nWajah: ${x.reason}${x.price != null ? `\nPrice: ${fmtPx(x.price, sc.digits)}` : ''}`);
      }
      for (const x of res.signals) if (fresh(x) && !st.signals.some(y => y.id === x.id)) {
        // one move, one signal: skip if the same symbol/direction was signalled on another timeframe a moment ago
        if (st.signals.some(y => y.sym === x.sym && y.dir === x.dir && Math.abs(y.time - x.time) < cfg.cooldownMin * 60)) continue;
        // one trade at a time: no new signal while another is running and not yet at TP1 (after TP1 its SL is at entry)
        if (cfg.oneTrade !== false && st.signals.some(y => y.sym === x.sym && y.status === 'open')) continue;
        st.tradeNo = (st.tradeNo || 0) + 1;
        const sig = { ...x, no: st.tradeNo, status: 'open', statusAt: null };
        st.signals.push(sig); save(); console.log('SIGNAL', x.tf, x.dir, x.sym, x.entry, 'SL', x.sl, 'TP1', x.tp1, 'TP2', x.tp2);
        sig.msg = await broadcast(signalText(sig, sc, cfg)); save();
      }
      for (const sig of st.signals) {
        if (sig.sym !== sc.name || sig.tf !== tf || FINAL.has(sig.status) || bars[0].time > sig.barTime) continue;
        const o = outcome(sig, bars, tcfg);
        await setStatus(sig, o.status, o.at);
      }
      lastClose[key] = close;
    }
    if (errors.length) throw new Error(errors.join(' | '));
  }

  // ---- every few seconds: live price → TP/SL the moment they are hit, and "price setup zone mein" alerts
  async function scanPrices(now) {
    const names = cfg.symbols.map(x => x.resolved || x.name);
    const res = await ask('/api/ticks?symbols=' + encodeURIComponent(names.join(',')));
    if (res.status !== 200) return;
    const ticks = JSON.parse(res.body).ticks || {};
    for (const sc of cfg.symbols) {
      const t = ticks[sc.resolved || sc.name]; if (!t || !t.bid) continue;
      live.prices[sc.name] = { bid: t.bid, ask: t.ask, at: now };
      for (const sig of st.signals) {
        if (sig.sym !== sc.name || FINAL.has(sig.status) || sig.time > now) continue;
        const sell = sig.dir === 'SELL', px = sell ? t.ask : t.bid;   // a sell is closed at the ask, a buy at the bid
        if (sig.status === 'open') {
          if (sell ? px >= sig.sl : px <= sig.sl) await setStatus(sig, 'SL', now, 'live price');
          else if (sell ? px <= sig.tp1 : px >= sig.tp1) await setStatus(sig, 'tp1', now, 'live price');
        } else if (sig.status === 'tp1') {
          if (sell ? px <= sig.tp2 : px >= sig.tp2) await setStatus(sig, 'TP2', now, 'live price');
          else if (sell ? px >= sig.entry : px <= sig.entry) await setStatus(sig, 'TP1', now, 'live price');
        }
      }
      if (!cfg.notifyZone) continue;
      for (const tf of cfg.tfs) for (const p of live.pending[sc.name + tf] || []) {
        const zoneKey = `zone-${p.sym}-${p.dir}-${Math.round(p.level / (sc.pip * 20))}`;
        if (p.touched || seen(zoneKey) || t.bid < p.lo || t.bid > p.hi) continue;
        mark(zoneKey); save();
        await broadcast(`⚡ <b>${p.label}</b> price ${fmtPx(t.bid, sc.digits)} ab <b>${p.dir}</b> setup ke zone mein hai.\nZone: <b>${fmtPx(p.lo, sc.digits)} – ${fmtPx(p.hi, sc.digits)}</b> (level ${fmtPx(p.level, sc.digits)}, ${p.tf})${p.liq && p.liq.length ? '\nLiquidity: ' + p.liq.join(', ') : ''}${p.plan && !p.plan.err ? `\nPlan: SL ${fmtPx(p.plan.sl, sc.digits)} (${p.plan.slPips} pips) · TP1 ${fmtPx(p.plan.tp1, sc.digits)} · TP2 ${fmtPx(p.plan.tp2, sc.digits)}` : ''}\nAb ${p.tf} candle ${p.dir === 'SELL' ? 'neeche' : 'upar'} band hone ka wait — signal candle band hote hi aayega${p.expires ? ` (setup ${hhmm(p.expires, cfg.displayTz)} tak valid)` : ''}.`);
      }
    }
  }

  let busy = false;
  async function loop() {
    if (busy || !cfg.enabled || !online()) return; busy = true;
    const now = Math.floor(Date.now() / 1000);
    let err = '';
    try { await scanPrices(now); } catch (e) { err = 'price: ' + (e.message || e); }
    try { await scanCandles(now); } catch (e) { err = (err ? err + ' | ' : '') + (e.message || e); }
    live.updated = now; live.error = err; save(); busy = false;
  }

  if (!cfg.telegram.token) console.log('scanner: no Telegram token yet (scanner.json → telegram.token) — signals only in the apps');
  setInterval(loop, cfg.pollSec * 1000); setTimeout(loop, 3000);
  telegramLoop();
  // past setups of all timeframes, one per move (same symbol and direction within the cooldown counts once)
  function history() {
    const all = Object.values(live.history).flat().sort((a, b) => a.time - b.time), out = [];
    for (const x of all) if (!out.some(y => y.sym === x.sym && y.dir === x.dir && Math.abs(y.time - x.time) < cfg.cooldownMin * 60)) out.push(x);
    return out;
  }
  return {
    publicState: (withHistory) => ({
      ...(withHistory ? (() => { const h = history(); return { history: h, historyStats: statsOf(h) }; })() : {}),
      ok: true, enabled: cfg.enabled, telegram: !!cfg.telegram.token, subscribers: chats().length, updated: live.updated, error: live.error, since: st.since,
      tf: cfg.tfs.join(' · '), prices: live.prices, symbols: cfg.symbols.map(x => ({ name: x.name, resolved: x.resolved || x.name, label: x.label, digits: x.digits })),
      stats: statsOf(st.signals), pending: Object.values(live.pending).flat(), signals: st.signals.slice(-60).reverse(),
    }),
  };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = { start, replay, outcome, statsOf, liquidityLevels, signalText, setupText, DEFAULTS, SYMBOLS };
