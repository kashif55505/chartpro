// ------------------------------------------------------------------ indicators (TradingView names, defaults and colours)
const IND_DEFS = {
  MA: { name: 'Moving Average', short: 'MA', pane: 0, p: { length: 9, source: 'close' }, plots: [['MA', '#2962ff']] },
  EMA: { name: 'Moving Average Exponential', short: 'EMA', pane: 0, p: { length: 9, source: 'close' }, plots: [['EMA', '#2962ff']] },
  WMA: { name: 'Moving Average Weighted', short: 'WMA', pane: 0, p: { length: 9, source: 'close' }, plots: [['WMA', '#2962ff']] },
  BB: { name: 'Bollinger Bands', short: 'BB', pane: 0, p: { length: 20, mult: 2, source: 'close' }, plots: [['Basis', '#ff6d00'], ['Upper', '#2962ff'], ['Lower', '#2962ff']], fill: [1, 2, 'rgba(33,150,243,0.06)'] },
  KC: { name: 'Keltner Channels', short: 'KC', pane: 0, p: { length: 20, mult: 2 }, plots: [['Basis', '#2962ff'], ['Upper', '#2962ff'], ['Lower', '#2962ff']], fill: [1, 2, 'rgba(33,150,243,0.06)'] },
  DC: { name: 'Donchian Channels', short: 'DC', pane: 0, p: { length: 20 }, plots: [['Basis', '#ff6d00'], ['Upper', '#2962ff'], ['Lower', '#2962ff']], fill: [1, 2, 'rgba(33,150,243,0.06)'] },
  VWAP: { name: 'Volume Weighted Average Price', short: 'VWAP', pane: 0, p: {}, plots: [['VWAP', '#2962ff']] },
  ST: { name: 'Supertrend', short: 'Supertrend', pane: 0, p: { atrLength: 10, factor: 3 }, plots: [['Up trend', '#089981'], ['Down trend', '#f23645']] },
  SAR: { name: 'Parabolic SAR', short: 'SAR', pane: 0, p: { start: 0.02, increment: 0.02, max: 0.2 }, plots: [['SAR', '#2962ff', 'dots']] },
  RSI: { name: 'Relative Strength Index', short: 'RSI', pane: 1, p: { length: 14, source: 'close', maLength: 14 }, plots: [['RSI', '#7e57c2'], ['RSI-based MA', '#fdd835']], levels: [70, 50, 30], band: [70, 30, 'rgba(126,87,194,0.1)'], dec: 2 },
  MACD: { name: 'MACD', short: 'MACD', pane: 1, p: { fast: 12, slow: 26, signal: 9, source: 'close' }, plots: [['Histogram', '#26a69a', 'hist'], ['MACD', '#2962ff'], ['Signal', '#ff6d00']], levels: [0], dec: 2 },
  STOCH: { name: 'Stochastic', short: 'Stoch', pane: 1, p: { kLength: 14, kSmoothing: 1, dSmoothing: 3 }, plots: [['%K', '#2962ff'], ['%D', '#ff6d00']], levels: [80, 50, 20], band: [80, 20, 'rgba(33,150,243,0.1)'], dec: 2 },
  SRSI: { name: 'Stochastic RSI', short: 'Stoch RSI', pane: 1, p: { k: 3, d: 3, rsiLength: 14, stochLength: 14 }, plots: [['K', '#2962ff'], ['D', '#ff6d00']], levels: [80, 50, 20], band: [80, 20, 'rgba(33,150,243,0.1)'], dec: 2 },
  CCI: { name: 'Commodity Channel Index', short: 'CCI', pane: 1, p: { length: 20 }, plots: [['CCI', '#2962ff']], levels: [100, 0, -100], band: [100, -100, 'rgba(33,150,243,0.1)'], dec: 2 },
  WR: { name: 'Williams %R', short: '%R', pane: 1, p: { length: 14 }, plots: [['%R', '#7e57c2']], levels: [-20, -50, -80], band: [-20, -80, 'rgba(126,87,194,0.1)'], dec: 2 },
  MFI: { name: 'Money Flow Index', short: 'MFI', pane: 1, p: { length: 14 }, plots: [['MF', '#7e57c2']], levels: [80, 50, 20], band: [80, 20, 'rgba(126,87,194,0.1)'], dec: 2 },
  ADX: { name: 'Directional Movement Index', short: 'DMI', pane: 1, p: { diLength: 14, adxSmoothing: 14 }, plots: [['ADX', '#f50057'], ['+DI', '#2962ff'], ['-DI', '#ff6d00']], dec: 2 },
  ATR: { name: 'Average True Range', short: 'ATR', pane: 1, p: { length: 14 }, plots: [['ATR', '#b71c1c']] },
  OBV: { name: 'On Balance Volume', short: 'OBV', pane: 1, p: {}, plots: [['OBV', '#2962ff']], dec: 0 },
};
S.inds = store.get('inds3', []);

const pick = (b, s) => s === 'open' ? b.open : s === 'high' ? b.high : s === 'low' ? b.low : s === 'hl2' ? (b.high + b.low) / 2 : s === 'hlc3' ? (b.high + b.low + b.close) / 3 : s === 'ohlc4' ? (b.open + b.high + b.low + b.close) / 4 : b.close;
function sma(a, n) { const o = Array(a.length).fill(null); let s = 0, c = 0, q = []; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v == null) continue; q.push(v); s += v; if (q.length > n) s -= q.shift(); if (q.length === n) o[i] = s / n; } return o; }
function ema(a, n) { const o = Array(a.length).fill(null); const k = 2 / (n + 1); let p = null, c = 0, s = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v == null) continue; if (p == null) { s += v; c++; if (c === n) { p = s / n; o[i] = p; } } else { p = v * k + p * (1 - k); o[i] = p; } } return o; }
function rma(a, n) { const o = Array(a.length).fill(null); let p = null, c = 0, s = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v == null) continue; if (p == null) { s += v; c++; if (c === n) { p = s / n; o[i] = p; } } else { p = (p * (n - 1) + v) / n; o[i] = p; } } return o; }
function wma(a, n) { const o = Array(a.length).fill(null); const d = n * (n + 1) / 2; for (let i = n - 1; i < a.length; i++) { let s = 0, ok = true; for (let j = 0; j < n; j++) { if (a[i - j] == null) { ok = false; break; } s += a[i - j] * (n - j); } if (ok) o[i] = s / d; } return o; }
function stdev(a, n, m) { const o = Array(a.length).fill(null); for (let i = n - 1; i < a.length; i++) { if (m[i] == null) continue; let s = 0; for (let j = 0; j < n; j++) s += (a[i - j] - m[i]) ** 2; o[i] = Math.sqrt(s / n); } return o; }
function hiLo(b, n, i) { let h = -Infinity, l = Infinity; for (let j = Math.max(0, i - n + 1); j <= i; j++) { h = Math.max(h, b[j].high); l = Math.min(l, b[j].low); } return [h, l]; }
function trueRange(b) { return b.map((x, i) => i ? Math.max(x.high - x.low, Math.abs(x.high - b[i - 1].close), Math.abs(x.low - b[i - 1].close)) : x.high - x.low); }
function rsiOf(a, n) { const g = a.map((v, i) => i && v != null && a[i - 1] != null ? Math.max(v - a[i - 1], 0) : null), l = a.map((v, i) => i && v != null && a[i - 1] != null ? Math.max(a[i - 1] - v, 0) : null); const ag = rma(g, n), al = rma(l, n); return ag.map((v, i) => v == null || al[i] == null ? null : al[i] === 0 ? 100 : 100 - 100 / (1 + v / al[i])); }
function stochOf(a, n) { return a.map((v, i) => { if (i < n - 1 || v == null) return null; let h = -Infinity, l = Infinity; for (let j = 0; j < n; j++) { const x = a[i - j]; if (x == null) return null; h = Math.max(h, x); l = Math.min(l, x); } return h === l ? 50 : (v - l) / (h - l) * 100; }); }

function calcInd(ind) {
  const b = S.bars, p = ind.p, cl = b.map(x => x.close);
  const src = k => b.map(x => pick(x, p[k] || 'close'));
  switch (ind.type) {
    case 'MA': return [sma(src('source'), +p.length)];
    case 'EMA': return [ema(src('source'), +p.length)];
    case 'WMA': return [wma(src('source'), +p.length)];
    case 'BB': { const s = src('source'), m = sma(s, +p.length), sd = stdev(s, +p.length, m); return [m, m.map((v, i) => v == null ? null : v + p.mult * sd[i]), m.map((v, i) => v == null ? null : v - p.mult * sd[i])]; }
    case 'KC': { const m = ema(cl, +p.length), r = ema(trueRange(b), 10); return [m, m.map((v, i) => v == null || r[i] == null ? null : v + p.mult * r[i]), m.map((v, i) => v == null || r[i] == null ? null : v - p.mult * r[i])]; }
    case 'DC': { const u = [], l = []; b.forEach((x, i) => { if (i < p.length - 1) { u.push(null); l.push(null); return; } const [h, lo] = hiLo(b, +p.length, i); u.push(h); l.push(lo); }); return [u.map((v, i) => v == null ? null : (v + l[i]) / 2), u, l]; }
    case 'VWAP': { let pv = 0, vv = 0, day = -1; return [b.map(x => { const d = Math.floor(x.time / 86400); if (d !== day) { day = d; pv = 0; vv = 0; } const tp = (x.high + x.low + x.close) / 3; pv += tp * x.volume; vv += x.volume; return vv ? pv / vv : tp; })]; }
    case 'ST': {
      const atr = rma(trueRange(b), +p.atrLength); const up = [], dn = []; let fu = null, fl = null, dir = 1;
      b.forEach((x, i) => {
        if (atr[i] == null) { up.push(null); dn.push(null); return; }
        const hl = (x.high + x.low) / 2, bu = hl + p.factor * atr[i], bl = hl - p.factor * atr[i], pc = i ? b[i - 1].close : x.close;
        fu = fu == null || bu < fu || pc > fu ? bu : fu; fl = fl == null || bl > fl || pc < fl ? bl : fl;
        if (dir === 1 && x.close < fl) dir = -1; else if (dir === -1 && x.close > fu) dir = 1;
        up.push(dir === 1 ? fl : null); dn.push(dir === -1 ? fu : null);
      });
      return [up, dn];
    }
    case 'SAR': {
      const o = []; if (b.length < 2) return [o]; let up = b[1].close >= b[0].close, af = +p.start, ep = up ? b[0].high : b[0].low, sar = up ? b[0].low : b[0].high; o.push(null);
      for (let i = 1; i < b.length; i++) {
        sar = sar + af * (ep - sar);
        if (up) { sar = Math.min(sar, b[i - 1].low, b[Math.max(0, i - 2)].low); if (b[i].low < sar) { up = false; sar = ep; ep = b[i].low; af = +p.start; } else if (b[i].high > ep) { ep = b[i].high; af = Math.min(af + +p.increment, +p.max); } }
        else { sar = Math.max(sar, b[i - 1].high, b[Math.max(0, i - 2)].high); if (b[i].high > sar) { up = true; sar = ep; ep = b[i].high; af = +p.start; } else if (b[i].low < ep) { ep = b[i].low; af = Math.min(af + +p.increment, +p.max); } }
        o.push(sar);
      }
      return [o];
    }
    case 'RSI': { const r = rsiOf(src('source'), +p.length); return [r, sma(r, +p.maLength)]; }
    case 'MACD': { const s = src('source'), f = ema(s, +p.fast), sl = ema(s, +p.slow); const m = f.map((v, i) => v == null || sl[i] == null ? null : v - sl[i]); const sg = ema(m, +p.signal); return [m.map((v, i) => v == null || sg[i] == null ? null : v - sg[i]), m, sg]; }
    case 'STOCH': { const k = b.map((x, i) => { if (i < p.kLength - 1) return null; const [h, l] = hiLo(b, +p.kLength, i); return h === l ? 50 : (x.close - l) / (h - l) * 100; }); const ks = sma(k, +p.kSmoothing); return [ks, sma(ks, +p.dSmoothing)]; }
    case 'SRSI': { const r = rsiOf(cl, +p.rsiLength); const k = sma(stochOf(r, +p.stochLength), +p.k); return [k, sma(k, +p.d)]; }
    case 'CCI': { const tp = b.map(x => (x.high + x.low + x.close) / 3), m = sma(tp, +p.length); return [tp.map((v, i) => { if (m[i] == null) return null; let md = 0; for (let j = 0; j < p.length; j++) md += Math.abs(tp[i - j] - m[i]); md /= p.length; return md ? (v - m[i]) / (0.015 * md) : 0; })]; }
    case 'WR': return [b.map((x, i) => { if (i < p.length - 1) return null; const [h, l] = hiLo(b, +p.length, i); return h === l ? -50 : (h - x.close) / (h - l) * -100; })];
    case 'MFI': { const tp = b.map(x => (x.high + x.low + x.close) / 3); return [tp.map((v, i) => { if (i < p.length) return null; let pos = 0, neg = 0; for (let j = i - p.length + 1; j <= i; j++) { const f = tp[j] * b[j].volume; if (tp[j] > tp[j - 1]) pos += f; else if (tp[j] < tp[j - 1]) neg += f; } return neg === 0 ? 100 : 100 - 100 / (1 + pos / neg); })]; }
    case 'ADX': {
      const n = +p.diLength, tr = rma(trueRange(b), n);
      const pdm = b.map((x, i) => { if (!i) return 0; const u = x.high - b[i - 1].high, d = b[i - 1].low - x.low; return u > d && u > 0 ? u : 0; });
      const mdm = b.map((x, i) => { if (!i) return 0; const u = x.high - b[i - 1].high, d = b[i - 1].low - x.low; return d > u && d > 0 ? d : 0; });
      const sp = rma(pdm, n), sm = rma(mdm, n), pdi = sp.map((v, i) => v == null || !tr[i] ? null : 100 * v / tr[i]), mdi = sm.map((v, i) => v == null || !tr[i] ? null : 100 * v / tr[i]);
      const dx = pdi.map((v, i) => v == null || mdi[i] == null ? null : (v + mdi[i]) ? 100 * Math.abs(v - mdi[i]) / (v + mdi[i]) : 0);
      return [rma(dx, +p.adxSmoothing), pdi, mdi];
    }
    case 'ATR': return [rma(trueRange(b), +p.length)];
    case 'OBV': { let o = 0; return [b.map((x, i) => { if (i) o += x.close > b[i - 1].close ? x.volume : x.close < b[i - 1].close ? -x.volume : 0; return o; })]; }
  }
  return [];
}
function toSeries(ind, k, arr) {
  const t = S.bars.map(x => x.time), def = IND_DEFS[ind.type];
  if (def.plots[k][2] === 'hist') return arr.map((v, i) => v == null ? { time: t[i] } : { time: t[i], value: v, color: v >= 0 ? (i && arr[i - 1] > v ? '#b2dfdb' : '#26a69a') : (i && arr[i - 1] < v ? '#ffcdd2' : '#ff5252') });
  return arr.map((v, i) => v == null || !isFinite(v) ? { time: t[i] } : { time: t[i], value: v });
}

// fills: horizontal band (RSI 70-30) or area between two plots (Bollinger) — drawn inside the pane like TradingView
class FillPrim {
  constructor(o) { this.o = o; this._v = { zOrder: () => 'bottom', renderer: () => this }; }
  attached(p) { this.series = p.series; }
  detached() {}
  updateAllViews() {}
  paneViews() { return [this._v]; }
  draw(target) {
    target.useBitmapCoordinateSpace(sc => {
      const c = sc.context, vr = sc.verticalPixelRatio, hr = sc.horizontalPixelRatio, o = this.o;
      c.fillStyle = o.color;
      if (o.levels) { const y1 = this.series.priceToCoordinate(o.levels[0]), y2 = this.series.priceToCoordinate(o.levels[1]); if (y1 == null || y2 == null) return; c.fillRect(0, Math.min(y1, y2) * vr, sc.bitmapSize.width, Math.abs(y2 - y1) * vr); return; }
      const r = ts.getVisibleLogicalRange(); if (!r) return;
      const a = o.up(), bb = o.lo(); const from = Math.max(0, Math.floor(r.from) - 1), to = Math.min(a.length - 1, Math.ceil(r.to) + 1);
      const top = [], bot = [];
      for (let i = from; i <= to; i++) { if (a[i] == null || bb[i] == null) continue; const x = ts.logicalToCoordinate(i); const y1 = this.series.priceToCoordinate(a[i]), y2 = this.series.priceToCoordinate(bb[i]); if (x == null || y1 == null || y2 == null) continue; top.push([x * hr, y1 * vr]); bot.push([x * hr, y2 * vr]); }
      if (top.length < 2) return;
      c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); for (let i = bot.length - 1; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath(); c.fill();
    });
  }
}

const indSeries = {}; // id -> {list:[series], pane, data:[arrays]}
const LBL_HIDE = ['maLength'];
const indLabel = ind => { const d = IND_DEFS[ind.type]; const v = Object.entries(ind.p).filter(([k]) => !LBL_HIDE.includes(k)).map(([, v]) => v); return d.short + (v.length ? ' ' + v.join(' ') : ''); };
function buildIndicators() {
  for (const id in indSeries) { indSeries[id].list.forEach(s => { try { chart.removeSeries(s); } catch (e) {} }); delete indSeries[id]; }
  for (let i = chart.panes().length - 1; i > 0; i--) { try { if (!chart.panes()[i].getSeries().length) chart.removePane(i); } catch (e) {} }
  let pane = 0;
  for (const ind of S.inds) {
    const def = IND_DEFS[ind.type]; if (!def) continue;
    const pi = def.pane ? ++pane : 0, data = calcInd(ind), list = [];
    const dec = def.dec ?? (def.pane ? 2 : S.dec);
    data.forEach((arr, k) => {
      const pl = def.plots[k], color = (ind.colors && ind.colors[k]) || pl[1], width = (ind.widths && ind.widths[k]) || (ind.type === 'BB' || ind.type === 'KC' || ind.type === 'DC' ? 1 : pl[2] === 'dots' ? 2 : ind.type === 'RSI' && k ? 1 : 1);
      const off = ind.off && ind.off[k];
      const common = { lastValueVisible: !ind.hidden && !off, priceLineVisible: false, crosshairMarkerVisible: false, visible: !ind.hidden && !off, title: '', priceFormat: { type: 'price', precision: dec, minMove: 1 / 10 ** dec } };
      const s = pl[2] === 'hist' ? chart.addSeries(LC.HistogramSeries, { ...common, lastValueVisible: false }, pi)
        : chart.addSeries(LC.LineSeries, { ...common, color, lineWidth: width, lineVisible: pl[2] !== 'dots', pointMarkersVisible: pl[2] === 'dots', pointMarkersRadius: 1.5 }, pi);
      s.setData(toSeries(ind, k, arr)); list.push(s);
    });
    const first = list[def.plots[0] && def.plots[0][2] === 'hist' ? 1 : 0] || list[0];
    if (def.levels && !ind.hidden) def.levels.forEach(lv => first.createPriceLine({ price: lv, color: lv === def.levels[1] && def.levels.length === 3 ? 'rgba(120,123,134,.5)' : '#787b86', lineStyle: 2, lineWidth: 1, axisLabelVisible: false }));
    if (def.band && !ind.hidden) first.attachPrimitive(new FillPrim({ levels: [def.band[0], def.band[1]], color: def.band[2] }));
    if (def.fill && !ind.hidden) { const r = { a: data[def.fill[0]], b: data[def.fill[1]] }; indSeries[ind.id] = { fillRef: r }; list[0].attachPrimitive(new FillPrim({ color: def.fill[2], up: () => r.a, lo: () => r.b })); }
    indSeries[ind.id] = Object.assign(indSeries[ind.id] || {}, { list, pane: pi, data });
  }
  chart.panes().forEach((p, i) => { try { p.setStretchFactor(i ? 0.3 : 1); } catch (e) {} });
  store.set('inds3', S.inds);
  if (typeof attachSessionPrim === 'function') attachSessionPrim();
  if (typeof renderLegends === 'function') { renderLegends(); requestAnimationFrame(() => { sizeOverlay(); draw(); renderLegends(); }); }
  if (typeof renderTree === 'function') renderTree();
}
function updateIndicatorsLast() {
  for (const ind of S.inds) {
    const o = indSeries[ind.id]; if (!o) continue;
    const data = calcInd(ind); o.data = data; if (o.fillRef) { const def = IND_DEFS[ind.type]; o.fillRef.a = data[def.fill[0]]; o.fillRef.b = data[def.fill[1]]; }
    data.forEach((arr, k) => { const s = toSeries(ind, k, arr.slice(-2)); const pt = s[s.length - 1]; pt.time = S.bars[S.bars.length - 1].time; if (o.list[k]) { try { o.list[k].update(pt); } catch (e) {} } });
  }
}
function refreshIndicatorData() {
  for (const ind of S.inds) { const o = indSeries[ind.id]; if (!o) continue; const data = calcInd(ind); o.data = data; if (o.fillRef) { const def = IND_DEFS[ind.type]; o.fillRef.a = data[def.fill[0]]; o.fillRef.b = data[def.fill[1]]; } data.forEach((arr, k) => o.list[k] && o.list[k].setData(toSeries(ind, k, arr))); }
}
