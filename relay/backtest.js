// Compare scanner settings on the candles the VPS holds (run on the VPS: node backtest.js).
// Reads XM candles from the relay on this machine and replays Ma'am's rules with each setting.
'use strict';
const { replay, outcome, statsOf, DEFAULTS, SYMBOLS } = require('./scanner');
const base = process.env.RELAY || 'http://127.0.0.1';
const variants = [
  { name: 'old: pullback SL, 1m+3m+5m', slMode: 'pullback', tfs: ['1m', '3m', '5m'] },
  { name: 'new: swing SL, 1m+3m+5m', slMode: 'structure', tfs: ['1m', '3m', '5m'] },
  { name: 'new: swing SL, 3m+5m', slMode: 'structure', tfs: ['3m', '5m'] },
  { name: 'new: swing SL, 5m only', slMode: 'structure', tfs: ['5m'] },
];
(async () => {
  const sym = SYMBOLS[process.argv[2] || 'GOLD'], bars = {};
  for (const tf of ['1m', '3m', '5m']) {
    const j = await (await fetch(`${base}/api/candles?symbol=${sym.name}&tf=${tf}&count=${DEFAULTS.bars[tf]}`)).json();
    const sec = { '1m': 60, '3m': 180, '5m': 300 }[tf], now = Date.now() / 1000;
    bars[tf] = (j.candles || []).filter(b => b.time + sec <= now);
  }
  console.log(`${sym.label}: from ${new Date(bars['5m'][0].time * 1000).toISOString().slice(0, 16)} to now`);
  for (const v of variants) {
    let all = [];
    for (const tf of v.tfs) {
      const cfg = { ...DEFAULTS, ...v, tf }, res = replay(bars[tf], sym, cfg);
      all.push(...res.signals.map(x => ({ ...x, status: outcome(x, bars[tf], cfg).status })));
    }
    all.sort((a, b) => a.time - b.time);
    const one = []; for (const x of all) if (!one.some(y => y.dir === x.dir && Math.abs(y.time - x.time) < DEFAULTS.cooldownMin * 60)) one.push(x);
    const o = statsOf(one)[sym.name] || { signals: 0, wins: 0, losses: 0, r: 0, winRate: null, tp2: 0 };
    const sl = one.map(x => x.slPips).sort((a, b) => a - b), med = sl.length ? sl[sl.length >> 1] : 0;
    console.log(`${v.name.padEnd(30)} signals ${String(o.signals).padStart(3)} | win ${o.winRate == null ? '-' : o.winRate + '%'} (${o.wins}W/${o.losses}L) | ${o.r >= 0 ? '+' : ''}${o.r}R | TP2 ${o.tp2} | SL median ${med} pips (min ${sl[0] || 0}, max ${sl[sl.length - 1] || 0})`);
  }
})().catch(e => { console.log('ERROR', e.message); process.exit(1); });
