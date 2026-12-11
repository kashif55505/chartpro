// Gurleen Trader signal scanner — runs inside the relay on the VPS, 24/7.
//
// Every few seconds it reads closed 5m candles (XM, through ChartPro Agent), checks Ma'am's rules and,
// when a setup completes, sends a Telegram message and lists it under GET /api/signals for the apps.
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
  tf: '5m',
  bars: 800,                 // candles read per scan (800 × 5m ≈ 2.8 days)
  pollSec: 15,               // how often to check whether a new candle has closed (data is read once per candle)
  pivot: 3,                  // a swing high/low is the extreme of 3 candles on each side
  strongBody: 1.0,           // breakout candle body ≥ this × average body of the last 20 candles
  armBars: 24,               // how long to wait for the pullback (24 × 5m = 2 hours)
  fakeoutBars: 6,            // fakeout must be confirmed within 6 candles of the breakout
  maxChaseAtr: 1.5,          // the trigger candle may close at most 1.5 × ATR past the level (no chasing)
  cooldownMin: 30,           // no second signal in the same direction for 30 minutes
  expireBars: 288,           // a signal that reaches neither TP1 nor SL in 24h is marked expired
  skipHoursUTC: [21, 22, 23],// Sydney session / daily rollover
  sessions: [                // UTC hours, used for session liquidity
    { name: 'Asia', from: 0, to: 7 },
    { name: 'London', from: 7, to: 13 },
    { name: 'New York', from: 13, to: 21 },
  ],
  liquidityFilter: true,
  notifySetups: true,        // also send "setup ban raha hai, pullback ka wait" messages
  displayTz: 'Asia/Dubai',
  symbols: [
    { name: 'GOLD', aliases: ['XAUUSD', 'GOLD#', 'XAUUSD#', 'GOLDm#'], label: 'Gold', pip: 0.1, digits: 2, maxSlPips: 140, minSlPips: 15, tp2BufPips: 30, slBufPips: 3 },
    { name: 'BTCUSD', aliases: ['BTCUSD#', 'BTCUSDm'], label: 'BTC', pip: 1, digits: 2, maxSlPips: 900, minSlPips: 50, tp2BufPips: 30, slBufPips: 10 },
  ],
  telegram: { token: '', chats: [], code: '' },
};
const TF_SEC = { '1m': 60, '3m': 180, '5m': 300, '15m': 900 };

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
  const range = (from, to) => { let hi = -Infinity, lo = Infinity; for (let j = 0; j <= k; j++) if (s.T[j] >= from && s.T[j] < to) { hi = Math.max(hi, s.H[j]); lo = Math.min(lo, s.L[j]); } return isFinite(hi) ? { hi, lo } : null; };
  if (prev != null) { const r = range(prev * 86400, (prev + 1) * 86400); if (r) out.push({ name: 'PDH', price: r.hi, end: (prev + 1) * 86400, up: true }, { name: 'PDL', price: r.lo, end: (prev + 1) * 86400, up: false }); }
  for (const d of [prev, today]) {
    if (d == null) continue;
    for (const ss of cfg.sessions) {
      const from = d * 86400 + ss.from * 3600, to = d * 86400 + ss.to * 3600;
      if (to > s.T[k] + 1) continue;                       // session not finished yet
      const r = range(from, to); if (r) out.push({ name: ss.name + ' High', price: r.hi, end: to, up: true }, { name: ss.name + ' Low', price: r.lo, end: to, up: false });
    }
  }
  return out.filter(lv => { for (let j = 0; j <= k; j++) if (s.T[j] >= lv.end && (lv.up ? s.H[j] > lv.price : s.L[j] < lv.price)) return false; return true; });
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
  const s = series(bars), { n, H, L, O, C, T } = s, p = cfg.pivot, pip = sc.pip, tfSec = TF_SEC[cfg.tf] || 300;
  const highs = [], lows = [], arms = [], breakouts = [], signals = [], setups = [], skipped = [];
  const lastSig = { BUY: -Infinity, SELL: -Infinity };
  const r = x => +x.toFixed(sc.digits);
  const start = Math.max(30, 2 * p + 1);
  const newArm = (k, dir, type, level, extra = {}) => {
    const a = s.atr[k] || pip * 10, arm = { id: `${sc.name}-${T[k]}-${dir}-${type}`, k, time: T[k] + tfSec, dir, type, level, tol: Math.max(a * 0.25, pip * 5), touched: false, trough: dir === 'SELL' ? L[k] : H[k], ext: dir === 'SELL' ? -Infinity : Infinity, ...extra };
    for (const x of [...arms]) if (x.dir === dir) arms.splice(arms.indexOf(x), 1);   // newest setup per direction wins
    arms.push(arm); setups.push({ id: arm.id, sym: sc.name, label: sc.label, dir, type, level: r(level), time: arm.time });
  };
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
    for (const x of lows) if (!x.swept && k > x.i + p && L[k] < x.price) x.swept = true;
    for (const x of highs) if (!x.swept && k > x.i + p && H[k] > x.price) x.swept = true;
    if (k < start) continue;
    const atr = s.atr[k] || pip * 10, body = Math.abs(C[k] - O[k]), strong = body > 0 && body >= cfg.strongBody * s.bodyAvg[k];

    // 1) setups waiting for their pullback
    for (const arm of [...arms]) {
      const sell = arm.dir === 'SELL', drop = () => arms.splice(arms.indexOf(arm), 1);
      if (k - arm.k > cfg.armBars) { drop(); continue; }
      // the pullback's extreme counts from the lowest point after the break (sell) / highest (buy)
      if (sell) { if (L[k] < arm.trough) { arm.trough = L[k]; arm.ext = H[k]; } else arm.ext = Math.max(arm.ext, H[k]); }
      else { if (H[k] > arm.trough) { arm.trough = H[k]; arm.ext = L[k]; } else arm.ext = Math.min(arm.ext, L[k]); }
      if (sell ? C[k] > arm.level + arm.tol : C[k] < arm.level - arm.tol) { drop(); continue; }   // closed back through the level: setup failed
      if (!arm.touched && (sell ? H[k] >= arm.level - arm.tol : L[k] <= arm.level + arm.tol)) arm.touched = true;
      if (!arm.touched) continue;
      const trig = sell ? C[k] < O[k] && C[k] < L[k - 1] : C[k] > O[k] && C[k] > H[k - 1];
      if (!trig) continue;
      drop();
      const why = msg => skipped.push({ id: arm.id, sym: sc.name, dir: arm.dir, time: T[k] + tfSec, reason: msg });
      if (sell ? C[k] < arm.level - cfg.maxChaseAtr * atr : C[k] > arm.level + cfg.maxChaseAtr * atr) { why('Price level se door nikal gayi (peechha nahi karna)'); continue; }
      const hour = Math.floor(T[k] / 3600) % 24;
      if (cfg.skipHoursUTC.includes(hour)) { why('Sydney / rollover ka waqt'); continue; }
      if (T[k] - lastSig[arm.dir] < cfg.cooldownMin * 60) { why('Abhi abhi isi taraf signal diya tha'); continue; }
      const entry = C[k], buf = sc.slBufPips * pip, sl = sell ? arm.ext + buf : arm.ext - buf, risk = Math.abs(sl - entry), slPips = risk / pip;
      if (!(risk > 0)) continue;
      if (slPips > sc.maxSlPips) { why(`SL ${Math.round(slPips)} pips, ${sc.maxSlPips} se bara`); continue; }
      if (slPips < sc.minSlPips) { why(`SL ${Math.round(slPips)} pips, bohat chhota`); continue; }
      const tp1 = sell ? entry - risk : entry + risk;
      const cand = (sell ? lows : highs).filter(x => !x.swept && x.i + p <= k && (sell ? x.price < tp1 : x.price > tp1));
      const next = cand.length ? cand.reduce((a, b) => (sell ? b.price > a.price : b.price < a.price) ? b : a) : null;
      let tp2 = next ? (sell ? next.price + sc.tp2BufPips * pip : next.price - sc.tp2BufPips * pip) : null, tp2From = next ? 'agla swing ' + (sell ? 'low ' : 'high ') + r(next.price) : '1:2';
      if (tp2 == null || (sell ? tp2 >= tp1 : tp2 <= tp1)) { tp2 = sell ? entry - 2 * risk : entry + 2 * risk; tp2From = '1:2'; }
      if (cfg.liquidityFilter) {
        const lo = Math.min(tp1, sl), hi = Math.max(tp1, sl);
        const near = liquidityLevels(s, k, cfg).find(lv => lv.price > lo && lv.price < hi);
        if (near) { why(`${near.name} ${r(near.price)} ki liquidity qareeb hai, pehle sweep ka wait`); continue; }
      }
      lastSig[arm.dir] = T[k];
      const sess = cfg.sessions.find(x => hour >= x.from && hour < x.to);
      signals.push({
        id: arm.id, sym: sc.name, label: sc.label, dir: arm.dir, tf: cfg.tf,
        setup: arm.type === 'FO' ? 'Fakeout (liquidity grab) + pullback' : sell ? 'Breakdown + pullback' : 'Breakout + pullback',
        time: T[k] + tfSec, barTime: T[k], level: r(arm.level),
        entry: r(entry), sl: r(sl), tp1: r(tp1), tp2: r(tp2), tp2From, slPips: Math.round(slPips), rr2: +(Math.abs(tp2 - entry) / risk).toFixed(1),
        session: sess ? sess.name : '', trend: trendOf(highs, lows),
      });
    }

    // 2) fakeout: breakout candle body beyond a swing, then a body close beyond that candle's other end
    for (const bo of [...breakouts]) {
      if (k - bo.k > cfg.fakeoutBars) { breakouts.splice(breakouts.indexOf(bo), 1); continue; }
      if (bo.up ? C[k] < bo.low : C[k] > bo.high) {
        breakouts.splice(breakouts.indexOf(bo), 1);
        for (const x of [...arms]) if (x.from === bo.k) arms.splice(arms.indexOf(x), 1);   // the breakout setup is dead
        newArm(k, bo.up ? 'SELL' : 'BUY', 'FO', bo.up ? bo.low : bo.high, { swing: bo.level });
      }
    }

    // 3) new breaks of swing lows / highs (body close)
    const brokeLow = lows.filter(x => !x.broken && x.i + p <= k && k - x.i < 200 && C[k] < x.price);
    brokeLow.forEach(x => { x.broken = true; });
    if (brokeLow.length && strong && C[k] < O[k]) {
      const lvl = Math.max(...brokeLow.map(x => x.price));
      newArm(k, 'SELL', 'BD', lvl, { from: k });
      breakouts.push({ k, up: false, high: H[k], low: L[k], level: lvl });
    }
    const brokeHigh = highs.filter(x => !x.broken && x.i + p <= k && k - x.i < 200 && C[k] > x.price);
    brokeHigh.forEach(x => { x.broken = true; });
    if (brokeHigh.length && strong && C[k] > O[k]) {
      const lvl = Math.min(...brokeHigh.map(x => x.price));
      newArm(k, 'BUY', 'BD', lvl, { from: k });
      breakouts.push({ k, up: true, high: H[k], low: L[k], level: lvl });
    }
  }
  return { signals, setups, skipped, pending: arms.map(a => ({ id: a.id, sym: sc.name, label: sc.label, dir: a.dir, type: a.type, level: r(a.level), time: a.time, touched: a.touched })) };
}

// what happened to a signal after it was given: open → tp1 (running) → TP2 / TP1 (back to entry) | SL | expired
function outcome(sig, bars, cfg) {
  const sell = sig.dir === 'SELL', after = bars.filter(b => b.time > sig.barTime);
  let status = 'open', at = null, j = 0;
  for (const b of after) {
    j++;
    if (status === 'open') {
      const hitSl = sell ? b.high >= sig.sl : b.low <= sig.sl, hitTp1 = sell ? b.low <= sig.tp1 : b.high >= sig.tp1;
      if (hitSl) { status = 'SL'; at = b.time; break; }             // both in one candle: count the loss
      if (hitTp1) { status = 'tp1'; at = b.time; if (sell ? b.low <= sig.tp2 : b.high >= sig.tp2) { status = 'TP2'; break; } continue; }
      if (j >= cfg.expireBars) { status = 'expired'; at = b.time; break; }
    } else if (status === 'tp1') {
      if (sell ? b.low <= sig.tp2 : b.high >= sig.tp2) { status = 'TP2'; at = b.time; break; }
      if (sell ? b.high >= sig.entry : b.low <= sig.entry) { status = 'TP1'; at = b.time; break; }   // SL moved to entry (CTC)
    }
  }
  return { status, at };
}
const FINAL = new Set(['TP1', 'TP2', 'SL', 'expired']);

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
function signalText(x, sc, cfg) {
  const d = sc.digits, sell = x.dir === 'SELL';
  return [
    `${sell ? '🔴 SELL' : '🟢 BUY'} <b>${x.label}</b> (${x.sym}, ${x.tf}) — ${x.setup}`,
    ``,
    `Entry: <b>${fmtPx(x.entry, d)}</b>`,
    `SL: ${fmtPx(x.sl, d)} (${x.slPips} pips)`,
    `TP1: ${fmtPx(x.tp1, d)} (1:1)`,
    `TP2: ${fmtPx(x.tp2, d)} (1:${x.rr2}, ${x.tp2From})`,
    ``,
    `Level: ${fmtPx(x.level, d)} · Trend: ${x.trend} · ${x.session || 'Session'} · ${when(x.time, cfg.displayTz)}`,
    `<i>Strategy rules se auto signal hai, financial advice nahi. Trade ka faisla aapka.</i>`,
  ].join('\n');
}
const STATUS_TEXT = { tp1: '✅ TP1 hit — SL entry pe le jayein (CTC)', TP2: '🎯 TP2 hit', TP1: '✅ TP1 ke baad entry pe band (CTC)', SL: '❌ SL hit', expired: '⌛ 24 ghante mein na TP1 na SL — signal khatam' };

// ------------------------------------------------------------------ runner (inside the relay)
function start({ ask, online, dir }) {
  const cfgFile = path.join(dir, 'scanner.json'), stateFile = path.join(dir, 'signals.json');
  let user = {};
  try { if (fs.existsSync(cfgFile)) user = JSON.parse(fs.readFileSync(cfgFile, 'utf8')); } catch (e) { console.log('scanner.json is not valid JSON:', e.message); }
  const cfg = { ...DEFAULTS, ...user, telegram: { ...DEFAULTS.telegram, ...(user.telegram || {}) }, symbols: user.symbols || DEFAULTS.symbols };
  cfg.telegram.token = process.env.TELEGRAM_TOKEN || cfg.telegram.token;
  let st = { since: Math.floor(Date.now() / 1000), chats: [], signals: [], seen: [], tgOffset: 0 };
  try { if (fs.existsSync(stateFile)) st = { ...st, ...JSON.parse(fs.readFileSync(stateFile, 'utf8')) }; } catch (e) {}
  const save = () => { try { fs.writeFileSync(stateFile + '.tmp', JSON.stringify(st)); fs.renameSync(stateFile + '.tmp', stateFile); } catch (e) { console.log('scanner: could not save', e.message); } };
  const live = { pending: [], updated: 0, error: '', resolved: {} };
  const chats = () => [...new Set([...(cfg.telegram.chats || []).map(String), ...st.chats.map(String)])];

  async function tg(method, params) {
    if (!cfg.telegram.token) return null;
    const r = await fetch(`https://api.telegram.org/bot${cfg.telegram.token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params) });
    return r.json();
  }
  async function broadcast(text) { for (const c of chats()) { try { await tg('sendMessage', { chat_id: c, text, parse_mode: 'HTML', disable_web_page_preview: true }); } catch (e) { console.log('telegram:', e.message); } } }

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
            await tg('sendMessage', { chat_id: chat, text: ok ? '✅ Gurleen Trader signals ON. Gold aur BTC ke signals yahan aayenge.\n/stats — win ratio\n/stop — band karein' : 'Code ghalat hai. /start CODE bhejein.' });
          } else if (/^\/stop/.test(cmd) && known) { st.chats = st.chats.filter(c => String(c) !== chat); save(); await tg('sendMessage', { chat_id: chat, text: 'Signals band. Dobara: /start' }); }
          else if (/^\/stats/.test(cmd) && known) await tg('sendMessage', { chat_id: chat, text: statsText(), parse_mode: 'HTML' });
        }
        save();
      } catch (e) { await sleep(10e3); }
    }
  }

  async function candles(sc) {
    const names = [sc.resolved || sc.name, ...(sc.aliases || [])].filter((v, i, a) => a.indexOf(v) === i);
    let last = '';
    for (const name of names) {
      const res = await ask(`/api/candles?count=${cfg.bars}&symbol=${encodeURIComponent(name)}&tf=${cfg.tf}`);
      if (res.status === 200) { const j = JSON.parse(res.body); if (j.candles && j.candles.length) { sc.resolved = name; return j.candles; } }
      last = res.body;
      if (sc.resolved) break;
    }
    throw new Error(`${sc.name}: ${String(last).slice(0, 120)}`);
  }

  // Light on MT5 / XM: candles are read only once per closed candle (2 small reads every 5 minutes),
  // a few seconds after the close. Read-only: the agent never trades and never shares the login.
  let busy = false, lastClose = 0;
  async function scan() {
    const tfSec = TF_SEC[cfg.tf] || 300, close = Math.floor((Date.now() / 1000 - 5) / tfSec) * tfSec;
    if (busy || !cfg.enabled || !online() || close === lastClose) return; busy = true;
    try {
      const now = Math.floor(Date.now() / 1000), pending = [];
      for (const sc of cfg.symbols) {
        let bars = await candles(sc);
        bars = bars.filter((b, i) => b.time + tfSec <= now && (!i || b.time > bars[i - 1].time));   // closed candles only
        if (bars.length < 100) continue;
        const res = replay(bars, sc, cfg);
        pending.push(...res.pending);
        const fresh = x => x.time >= now - 3 * tfSec && x.time >= st.since;
        for (const su of res.setups) if (cfg.notifySetups && fresh(su) && !st.seen.includes(su.id)) {
          st.seen.push(su.id);
          await broadcast(`⏳ <b>${su.label}</b> setup ban raha hai: ${su.type === 'FO' ? 'fakeout' : su.dir === 'SELL' ? 'support toota' : 'resistance toota'} @ ${fmtPx(su.level, sc.digits)}. ${su.dir} ke liye pullback ka wait. Entry abhi NAHI.`);
        }
        for (const x of res.signals) if (fresh(x) && !st.signals.some(y => y.id === x.id)) {
          const sig = { ...x, status: 'open', statusAt: null };
          st.signals.push(sig); console.log('SIGNAL', x.dir, x.sym, x.entry, 'SL', x.sl, 'TP1', x.tp1, 'TP2', x.tp2);
          await broadcast(signalText(sig, sc, cfg));
        }
        for (const sig of st.signals) {
          if (sig.sym !== sc.name || FINAL.has(sig.status) || !bars.length || bars[0].time > sig.barTime) continue;
          const o = outcome(sig, bars, cfg);
          if (o.status !== sig.status) {
            const was = sig.status; sig.status = o.status; sig.statusAt = o.at;
            if (!(was === 'tp1' && o.status === 'TP1')) await broadcast(`${STATUS_TEXT[o.status]} · ${sig.dir} ${sig.label} @ ${fmtPx(sig.entry, sc.digits)}`);
          }
        }
      }
      st.seen = st.seen.slice(-500); st.signals = st.signals.slice(-1000);
      live.pending = pending; live.updated = now; live.error = ''; lastClose = close; save();
    } catch (e) { live.error = String(e.message || e); }
    finally { busy = false; }
  }

  if (!cfg.telegram.token) console.log('scanner: no Telegram token yet (scanner.json → telegram.token) — signals only in the apps');
  setInterval(scan, cfg.pollSec * 1000); setTimeout(scan, 3000);
  telegramLoop();
  return {
    publicState: () => ({
      ok: true, enabled: cfg.enabled, telegram: !!cfg.telegram.token, subscribers: chats().length, updated: live.updated, error: live.error, since: st.since,
      tf: cfg.tf, symbols: cfg.symbols.map(x => ({ name: x.name, resolved: x.resolved || x.name, label: x.label, digits: x.digits })),
      stats: statsOf(st.signals), pending: live.pending, signals: st.signals.slice(-60).reverse(),
    }),
  };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = { start, replay, outcome, statsOf, liquidityLevels, signalText, DEFAULTS };
