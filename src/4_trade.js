// ------------------------------------------------------------------ trading accounts
const Paper = {
  name: 'paper',
  st: store.get('paper', { start: 10000, bal: 10000, pos: [], ord: [], his: [], n: 1 }),
  save() { store.set('paper', this.st); },
  view() {
    let upnl = 0;
    const pos = this.st.pos.map(p => { const px = S.prices[p.symbol] ?? p.entry; const pnl = (px - p.entry) * p.qty * (p.side === 'buy' ? 1 : -1); upnl += pnl; return { ...p, price: px, pnl }; });
    return { cur: 'USD', bal: this.st.bal, eq: this.st.bal + upnl, pos, ord: this.st.ord, his: this.st.his };
  },
  async place(o) {
    const px = S.prices[o.symbol];
    if (!px) throw new Error('No live price yet');
    if (!(o.qty > 0)) throw new Error('Enter a quantity');
    checkSLTP(o, o.type === 'market' ? px : o.price);
    if (o.type === 'market') this.open(o, px);
    else { if (!(o.price > 0)) throw new Error('Enter a price'); this.st.ord.push({ id: this.st.n++, ...o, time: Date.now() }); toast(`${o.side.toUpperCase()} ${o.type.toUpperCase()} order placed @ ${fmtP(o.price)}`, 's'); }
    this.save();
  },
  open(o, px) {
    this.st.pos.push({ id: this.st.n++, symbol: o.symbol, side: o.side, qty: o.qty, entry: px, sl: o.sl || null, tp: o.tp || null, time: Date.now() });
    toast(`${o.side === 'buy' ? 'Bought' : 'Sold'} ${o.qty} ${disp(o.symbol)} @ ${fmtP(px)}`, 's'); this.save();
  },
  async close(id, px, reason = 'Manual') {
    const i = this.st.pos.findIndex(p => p.id === id); if (i < 0) return;
    const p = this.st.pos[i]; px = px ?? S.prices[p.symbol] ?? p.entry;
    const pnl = (px - p.entry) * p.qty * (p.side === 'buy' ? 1 : -1);
    this.st.bal += pnl; this.st.pos.splice(i, 1);
    this.st.his.unshift({ ...p, exit: px, pnl, closed: Date.now(), reason }); this.st.his = this.st.his.slice(0, 300);
    toast(`${reason}: closed ${disp(p.symbol)} ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} USD`, pnl >= 0 ? 's' : 'e'); this.save();
  },
  async modify(id, ch) { const p = this.st.pos.find(x => x.id === id) || this.st.ord.find(x => x.id === id); if (p) { Object.assign(p, ch); this.save(); } },
  async cancel(id) { this.st.ord = this.st.ord.filter(o => o.id !== id); this.save(); },
  reset(amount) { this.st = { start: amount, bal: amount, pos: [], ord: [], his: [], n: 1 }; this.save(); },
  onPrice(sym, px) {
    let changed = false;
    for (const o of [...this.st.ord]) {
      if (o.symbol !== sym) continue;
      const hit = o.type === 'limit' ? (o.side === 'buy' ? px <= o.price : px >= o.price) : (o.side === 'buy' ? px >= o.price : px <= o.price);
      if (hit) { this.st.ord = this.st.ord.filter(x => x !== o); this.open(o, o.price); changed = true; }
    }
    for (const p of [...this.st.pos]) {
      if (p.symbol !== sym) continue;
      const L = p.side === 'buy';
      if (p.sl && (L ? px <= p.sl : px >= p.sl)) { this.close(p.id, p.sl, 'Stop loss'); changed = true; }
      else if (p.tp && (L ? px >= p.tp : px <= p.tp)) { this.close(p.id, p.tp, 'Take profit'); changed = true; }
    }
    return changed;
  }
};
function checkSLTP(o, px) {
  const L = o.side === 'buy';
  if (o.sl && (L ? o.sl >= px : o.sl <= px)) throw new Error(`Stop loss must be ${L ? 'below' : 'above'} the entry price`);
  if (o.tp && (L ? o.tp <= px : o.tp >= px)) throw new Error(`Take profit must be ${L ? 'above' : 'below'} the entry price`);
}

const MT5 = {
  name: 'mt5', st: { acc: null, pos: [], ord: [], his: [] }, timer: null,
  view() {
    const a = this.st.acc || {};
    return { cur: a.currency || '', bal: a.balance, eq: a.equity, margin: a.margin, free: a.margin_free, pos: this.st.pos.map(p => ({ ...p, symbol: 'MT5:' + p.symbol, pnl: p.profit, price: p.price_current })),
      ord: this.st.ord.map(o => ({ ...o, symbol: 'MT5:' + o.symbol })), his: this.st.his.map(h => ({ ...h, symbol: 'MT5:' + h.symbol })) };
  },
  async refresh() {
    try {
      const [a, p] = await Promise.all([Bridge.call('/account'), Bridge.call('/positions')]);
      this.st.acc = a; this.st.pos = p.positions; this.st.ord = p.orders;
      if (src(S.symbol) === 'MT5') { const t = await Bridge.call('/tick?symbol=' + encodeURIComponent(tick(S.symbol))); S.bidask = t; }
    } catch (e) { this.st.acc = null; }
    renderTrade();
  },
  async history() { try { this.st.his = (await Bridge.call('/history?days=30')).deals; } catch (e) {} renderTrade(); },
  start() { this.stop(); this.refresh(); this.history(); this.timer = setInterval(() => this.refresh(), 1500); },
  stop() { clearInterval(this.timer); this.timer = null; },
  async place(o) {
    if (src(o.symbol) !== 'MT5') throw new Error('Open an XM / MT5 symbol first (search → XM / MT5). Crypto from Binance cannot be traded on your XM account.');
    if (!(o.qty > 0)) throw new Error('Enter lot size');
    const r = await Bridge.call('/order', { symbol: tick(o.symbol), side: o.side, type: o.type, volume: o.qty, price: o.price || 0, sl: o.sl || 0, tp: o.tp || 0 });
    toast(`MT5: ${r.comment || 'order sent'} #${r.order || r.deal || ''}`, 's'); this.refresh();
  },
  async close(id) { const r = await Bridge.call('/close', { ticket: id }); toast('MT5: ' + (r.comment || 'closed'), 's'); this.refresh(); this.history(); },
  async modify(id, ch) { const cur = this.st.pos.find(p => p.id === id) || this.st.ord.find(p => p.id === id) || {}; await Bridge.call('/modify', { ticket: id, sl: ch.sl ?? cur.sl ?? 0, tp: ch.tp ?? cur.tp ?? 0, price: ch.price ?? cur.price ?? 0 }); this.refresh(); },
  async cancel(id) { await Bridge.call('/cancel', { ticket: id }); this.refresh(); }
};

const OandaBroker = {
  name: 'oanda', st: { acc: null, pos: [], ord: [], his: [] }, timer: null,
  view() {
    const a = this.st.acc || {};
    return { cur: a.currency || '', bal: a.balance != null ? +a.balance : null, eq: a.NAV != null ? +a.NAV : null, free: a.marginAvailable != null ? +a.marginAvailable : null,
      pos: this.st.pos.map(t => ({ id: t.id, symbol: 'OANDA:' + t.instrument, side: +t.currentUnits > 0 ? 'buy' : 'sell', qty: Math.abs(+t.currentUnits), entry: +t.price, price: S.prices['OANDA:' + t.instrument],
        sl: t.stopLossOrder ? +t.stopLossOrder.price : null, tp: t.takeProfitOrder ? +t.takeProfitOrder.price : null, pnl: +t.unrealizedPL })),
      ord: this.st.ord.filter(o => /^(LIMIT|STOP|MARKET_IF_TOUCHED)$/.test(o.type)).map(o => ({ id: o.id, symbol: 'OANDA:' + o.instrument, side: +o.units > 0 ? 'buy' : 'sell', type: o.type.toLowerCase(), qty: Math.abs(+o.units), price: +o.price,
        sl: o.stopLossOnFill ? +o.stopLossOnFill.price : null, tp: o.takeProfitOnFill ? +o.takeProfitOnFill.price : null, raw: o })),
      his: this.st.his };
  },
  async refresh() {
    try {
      const id = Oanda.acct;
      const [a, t, o] = await Promise.all([Oanda.api(`/v3/accounts/${id}/summary`), Oanda.api(`/v3/accounts/${id}/openTrades`), Oanda.api(`/v3/accounts/${id}/pendingOrders`)]);
      this.st.acc = a.account; this.st.pos = t.trades; this.st.ord = o.orders;
    } catch (e) { this.st.acc = null; }
    renderTrade();
  },
  async history() {
    try { const j = await Oanda.api(`/v3/accounts/${Oanda.acct}/trades?state=CLOSED&count=100`);
      this.st.his = j.trades.map(t => ({ id: t.id, symbol: 'OANDA:' + t.instrument, side: +t.initialUnits > 0 ? 'buy' : 'sell', qty: Math.abs(+t.initialUnits), entry: +t.price, exit: +t.averageClosePrice, pnl: +t.realizedPL, closed: +t.closeTime * 1000, reason: '' }));
    } catch (e) {}
    renderTrade();
  },
  start() { this.stop(); this.refresh(); this.history(); this.timer = setInterval(() => this.refresh(), 2000); },
  stop() { clearInterval(this.timer); this.timer = null; },
  px(sym, v) { const m = symMeta(sym); return (+v).toFixed(m ? m.digits : 5); },
  async send(path, method, body) {
    const r = await Oanda.api(path, method, body);
    const c = r.orderCancelTransaction || r.orderRejectTransaction; if (c) throw new Error('OANDA: ' + (c.reason || c.rejectReason || 'rejected').replace(/_/g, ' ').toLowerCase());
    return r;
  },
  async place(o) {
    if (src(o.symbol) !== 'OANDA') throw new Error('Open an OANDA symbol first (search → OANDA), e.g. EURUSD or XAUUSD.');
    const units = Math.round(o.qty); if (!(units >= 1)) throw new Error('Enter units (whole number, e.g. 1000 = 0.01 lot of EURUSD)');
    const ord = { type: o.type.toUpperCase(), instrument: tick(o.symbol), units: String(o.side === 'buy' ? units : -units), timeInForce: o.type === 'market' ? 'FOK' : 'GTC', positionFill: 'DEFAULT' };
    if (o.type !== 'market') { if (!(o.price > 0)) throw new Error('Enter a price'); ord.price = this.px(o.symbol, o.price); }
    if (o.sl) ord.stopLossOnFill = { price: this.px(o.symbol, o.sl), timeInForce: 'GTC' };
    if (o.tp) ord.takeProfitOnFill = { price: this.px(o.symbol, o.tp), timeInForce: 'GTC' };
    await this.send(`/v3/accounts/${Oanda.acct}/orders`, 'POST', { order: ord });
    toast(`OANDA: ${o.side.toUpperCase()} ${units} ${disp(o.symbol)} ${o.type === 'market' ? 'filled' : 'order placed'}`, 's'); this.refresh();
  },
  async close(id) { await this.send(`/v3/accounts/${Oanda.acct}/trades/${id}/close`, 'PUT', {}); toast('OANDA: trade closed', 's'); this.refresh(); this.history(); },
  async modify(id, ch) {
    id = String(id); const t = this.st.pos.find(x => x.id === id);
    if (t) {
      const body = {}; const sym = 'OANDA:' + t.instrument;
      if ('sl' in ch) body.stopLoss = ch.sl ? { price: this.px(sym, ch.sl), timeInForce: 'GTC' } : null;
      if ('tp' in ch) body.takeProfit = ch.tp ? { price: this.px(sym, ch.tp), timeInForce: 'GTC' } : null;
      await this.send(`/v3/accounts/${Oanda.acct}/trades/${id}/orders`, 'PUT', body);
    } else {
      const o = this.st.ord.find(x => x.id === id); if (!o) return;
      const sym = 'OANDA:' + o.instrument;
      const ord = { type: o.type, instrument: o.instrument, units: o.units, price: this.px(sym, ch.price ?? o.price), timeInForce: 'GTC', positionFill: 'DEFAULT' };
      const sl = ch.sl ?? (o.stopLossOnFill && o.stopLossOnFill.price), tp = ch.tp ?? (o.takeProfitOnFill && o.takeProfitOnFill.price);
      if (sl) ord.stopLossOnFill = { price: this.px(sym, sl), timeInForce: 'GTC' }; if (tp) ord.takeProfitOnFill = { price: this.px(sym, tp), timeInForce: 'GTC' };
      await this.send(`/v3/accounts/${Oanda.acct}/orders/${id}`, 'PUT', { order: ord });
    }
    this.refresh();
  },
  async cancel(id) { await this.send(`/v3/accounts/${Oanda.acct}/orders/${id}/cancel`, 'PUT', {}); this.refresh(); }
};
const ACCTS = { paper: Paper, mt5: MT5, oanda: OandaBroker };
let acct = ACCTS[store.get('acct', 'paper')] || Paper;
const broker = () => acct;

// ------------------------------------------------------------------ alerts
S.alerts = store.get('alerts', []); S.alertLog = store.get('alertLog', []);
const saveAlerts = () => { store.set('alerts', S.alerts); store.set('alertLog', S.alertLog.slice(0, 100)); };
function refreshAlertLines() { draw(); }
function addAlert(price, sym = S.symbol) { S.alerts.push({ id: uid(), symbol: sym, price, last: S.prices[sym] }); saveAlerts(); renderTrade(); draw(); toast(`Alert set: ${disp(sym)} crossing ${fmtP(price)}`, 's'); }
$('#alertBtn').onclick = () => { const p = S.prices[S.symbol]; if (p) addAlert(+fmt(p)); };

let lastPrice = {};
function priceTick(sym, px) {
  S.prices[sym] = px;
  for (const a of [...S.alerts]) {
    if (a.symbol !== sym) continue;
    const prev = a.last ?? lastPrice[sym];
    if (prev != null && ((prev < a.price && px >= a.price) || (prev > a.price && px <= a.price))) {
      S.alerts = S.alerts.filter(x => x !== a); S.alertLog.unshift({ ...a, hit: Date.now(), px });
      toast(`⏰ ALERT: ${disp(sym)} crossed ${fmtP(a.price)} (now ${fmtP(px)})`, 's'); beep(); saveAlerts();
      try { if (window.Notification && Notification.permission === 'granted') new Notification('ChartPro alert', { body: `${disp(sym)} crossed ${fmtP(a.price)}` }); } catch (e) {}
    } else a.last = px;
  }
  lastPrice[sym] = px;
  if (Paper.onPrice(sym, px)) renderTrade();
  if (sym === S.symbol) { $('#qBid').textContent = fmtP(S.bidask?.bid ?? px); $('#qAsk').textContent = fmtP(S.bidask?.ask ?? px); throttledTrade(); }
}
let tradeT = 0; function throttledTrade() { const n = Date.now(); if (n - tradeT > 500) { tradeT = n; renderTrade(); ticketInfo(); renderDetails(); } }

// ------------------------------------------------------------------ position / order / alert lines on chart
function lineItems() {
  const v = broker().view(), out = [];
  for (const p of v.pos) {
    if (p.symbol !== S.symbol) continue;
    const L = p.side === 'buy';
    out.push({ kind: 'entry', p, price: p.entry, color: L ? '#2962ff' : '#f23645', text: `${L ? 'BUY' : 'SELL'} ${p.qty}  ${p.pnl >= 0 ? '+' : ''}${(+p.pnl).toFixed(2)} ${v.cur}`, pnl: p.pnl });
    if (p.sl) out.push({ kind: 'sl', p, price: p.sl, color: '#f23645', text: `SL ${fmt(p.sl)}  ${moneyAt(p, p.sl)}` });
    if (p.tp) out.push({ kind: 'tp', p, price: p.tp, color: '#089981', text: `TP ${fmt(p.tp)}  ${moneyAt(p, p.tp)}` });
  }
  for (const o of v.ord) if (o.symbol === S.symbol) out.push({ kind: 'ord', p: o, price: o.price, color: '#ff9800', text: `${o.side.toUpperCase()} ${(o.type || '').toUpperCase()} ${o.qty}` });
  for (const a of S.alerts) if (a.symbol === S.symbol) out.push({ kind: 'alert', p: a, price: a.price, color: '#f7a600', text: `⏰ ${fmt(a.price)}` });
  return out;
}
function moneyAt(p, price) { if (acct !== Paper) return ''; const v = (price - p.entry) * p.qty * (p.side === 'buy' ? 1 : -1); return (v >= 0 ? '+' : '') + v.toFixed(2) + ' USD'; }
let dragPreview = null;
drawExtra = () => {
  for (const it of lineItems()) {
    let price = it.price;
    const dragging = dragPreview && dragPreview.it.kind === it.kind && dragPreview.it.p.id === it.p.id;
    if (dragging) price = dragPreview.price;
    const y = p2y(price); if (y == null || y < -20 || y > OH + 20) continue;
    ctx.strokeStyle = it.color; ctx.lineWidth = 1; ctx.setLineDash(it.kind === 'entry' ? [] : [6, 4]);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(OW, y); ctx.stroke(); ctx.setLineDash([]);
    const txt = dragging ? `${it.kind === 'alert' ? '⏰' : it.kind.toUpperCase()} ${fmt(price)}` : it.text;
    label(OW - 90, y, txt, it.kind === 'entry' ? (it.pnl >= 0 ? '#089981' : '#f23645') : it.color, '#fff', 'right');
  }
  if (dragPreview && dragPreview.create) {
    const y = p2y(dragPreview.price); const c = dragPreview.create === 'sl' ? '#f23645' : '#089981';
    ctx.strokeStyle = c; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(OW, y); ctx.stroke(); ctx.setLineDash([]);
    label(OW - 90, y, `${dragPreview.create.toUpperCase()} ${fmt(dragPreview.price)}`, c, '#fff', 'right');
  }
};
extraHit = (x, y) => {
  if (D.tool !== 'cursor') return null;
  for (const it of lineItems()) {
    const ly = p2y(it.price); if (ly == null || Math.abs(ly - y) > 5) continue;
    return {
      move(p) { if (it.kind === 'entry') { const L = it.p.side === 'buy'; dragPreview = { it: { kind: 'none', p: {} }, price: p, create: (p < it.price) === L ? 'sl' : 'tp', pos: it.p }; } else dragPreview = { it, price: p }; },
      async done() {
        const dp = dragPreview; dragPreview = null; if (!dp) return;
        const pr = +(+dp.price).toFixed(S.dec);
        try {
          if (dp.create) { checkSLTP({ side: dp.pos.side, [dp.create]: pr }, dp.pos.entry); await broker().modify(dp.pos.id, { [dp.create]: pr }); }
          else if (it.kind === 'sl' || it.kind === 'tp') { checkSLTP({ side: it.p.side, [it.kind]: pr }, it.p.entry); await broker().modify(it.p.id, { [it.kind]: pr }); }
          else if (it.kind === 'ord') await broker().modify(it.p.id, { price: pr });
          else if (it.kind === 'alert') { it.p.price = pr; it.p.last = S.prices[S.symbol]; saveAlerts(); }
        } catch (e) { toast(e.message, 'e'); }
        renderTrade(); draw();
      }
    };
  }
  return null;
};

// ------------------------------------------------------------------ order ticket
let side = 'buy';
const num = id => { const v = parseFloat($(id).value); return isFinite(v) ? v : null; };
$('#ticket .sides').onclick = e => { const b = e.target.closest('[data-side]'); if (!b) return; side = b.dataset.side; $$('.side').forEach(x => x.classList.toggle('on', x === b)); const s = $('#oSubmit'); s.className = 'submit ' + side; s.textContent = side === 'buy' ? 'Buy' : 'Sell'; ticketInfo(); };
$('#oType').onchange = () => { $('#oPriceRow').style.visibility = $('#oType').value === 'market' ? 'hidden' : ''; fillTicketPrice(); };
$('#oPriceRow').style.visibility = 'hidden';
['#oQty', '#oSL', '#oTP', '#oPrice'].forEach(id => $(id).addEventListener('input', ticketInfo));
$('#oRisk').addEventListener('input', () => { sizeFromRisk(); ticketInfo(); });
$('#oSL').addEventListener('input', () => { if (num('#oRisk')) sizeFromRisk(); });
function fillTicketPrice() { const p = S.prices[S.symbol]; if (p && $('#oType').value !== 'market') $('#oPrice').value = fmt(p); $('#qtyLbl').textContent = acct === MT5 ? 'Lots' : acct === OandaBroker ? 'Units' : 'Qty (' + disp(S.symbol).replace(/USDT(\.P)?$|FDUSD$|USDC$|USD$/, '') + ')'; }
function entryPx() { return $('#oType').value === 'market' ? S.prices[S.symbol] : num('#oPrice'); }
function contractSize() { const m = Bridge.symbols.find(x => x.name === tick(S.symbol)); return acct === MT5 ? (m ? m.contract || 100000 : 100000) : 1; }
function sizeFromRisk() {
  const r = num('#oRisk'), sl = num('#oSL'), e = entryPx(); const v = broker().view();
  if (!r || !sl || !e || !v.bal || e === sl) return;
  let q = v.bal * r / 100 / Math.abs(e - sl) / contractSize();
  q = acct === OandaBroker ? Math.max(1, Math.floor(q)) : acct === MT5 ? Math.max(0.01, Math.floor(q * 100) / 100) : +q.toPrecision(4);
  $('#oQty').value = q;
}
function ticketInfo() {
  const q = num('#oQty'), e = entryPx(), sl = num('#oSL'), tp = num('#oTP'), cs = contractSize();
  if (!q || !e) { $('#oInfo').textContent = acct === MT5 ? 'Lot size e.g. 0.01' : 'Enter quantity'; return; }
  const s = side === 'buy' ? 1 : -1; const parts = [`Value ≈ ${fmtN(q * e * cs)}`];
  if (sl) parts.push(`Risk ${(Math.abs(e - sl) * q * cs).toFixed(2)}`); if (tp) parts.push(`Reward ${(Math.abs(tp - e) * q * cs).toFixed(2)}`);
  if (sl && tp) parts.push(`R:R ${(Math.abs(tp - e) / Math.abs(e - sl)).toFixed(2)}`);
  $('#oInfo').textContent = parts.join(' · ') + (acct === MT5 ? ' (approx., quote ccy)' : '');
}
async function submitOrder(o) {
  try { await broker().place(o); renderTrade(); draw(); }
  catch (e) { toast(e.message, 'e'); }
}
$('#ticket').onsubmit = e => {
  e.preventDefault(); const type = $('#oType').value;
  submitOrder({ symbol: S.symbol, side, type, qty: num('#oQty'), price: type === 'market' ? null : num('#oPrice'), sl: num('#oSL'), tp: num('#oTP') });
};
$('#qQty').onchange = () => store.set('qQty_' + acct.name, num('#qQty'));
$('#qBuy').onclick = () => submitOrder({ symbol: S.symbol, side: 'buy', type: 'market', qty: num('#qQty') });
$('#qSell').onclick = () => submitOrder({ symbol: S.symbol, side: 'sell', type: 'market', qty: num('#qQty') });

// ------------------------------------------------------------------ positions / orders / history / alerts tabs
let tab = 'pos';
$('.btabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; $$('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); if (tab === 'his' && acct.history) acct.history(); renderTrade(); });
const dt = t => { const d = new Date(t); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); };
const pn = v => `<span class="${v >= 0 ? 'u' : 'd'}">${v >= 0 ? '+' : ''}${(+v).toFixed(2)}</span>`;
function renderTrade() {
  const v = broker().view();
  const tot = v.pos.reduce((s, p) => s + (+p.pnl || 0), 0);
  $('#acctInfo').innerHTML = (acct === MT5 && !MT5.st.acc) || (acct === OandaBroker && !OandaBroker.st.acc) ? `<span class="d">${acct === MT5 ? 'MT5' : 'OANDA'} not connected — open ⚙ Settings</span>`
    : `Balance <b>${v.bal != null ? (+v.bal).toFixed(2) : '—'}</b> · Equity <b>${v.eq != null ? (+v.eq).toFixed(2) : '—'}</b> · P&L ${pn(tot)} ${esc(v.cur)}` + (v.free != null ? ` · Free margin <b>${(+v.free).toFixed(2)}</b>` : '') + (acct === MT5 && MT5.st.acc ? ` · <b>${esc(MT5.st.acc.login)}</b> ${esc(MT5.st.acc.server)}` : '') + (acct === OandaBroker && OandaBroker.st.acc ? ` · OANDA <b>${esc(Oanda.acct)}</b> ${Oanda.env === 'live' ? '<span class="d">LIVE</span>' : '(practice)'}` : '');
  let h = '';
  if (tab === 'pos') h = v.pos.length ? `<table class="t"><tr><th>Symbol</th><th>Side</th><th>Qty</th><th>Entry</th><th>Price</th><th>SL</th><th>TP</th><th>P&L</th><th></th></tr>${v.pos.map(p => `<tr><td><a href="#" data-go="${esc(p.symbol)}" style="color:inherit">${esc(disp(p.symbol))}</a></td><td class="${p.side === 'buy' ? 'u' : 'd'}">${p.side.toUpperCase()}</td><td class="n">${p.qty}</td><td class="n">${fmtP(+p.entry)}</td><td class="n">${p.price != null ? fmtP(+p.price) : ''}</td><td class="n">${p.sl ? fmtP(+p.sl) : '—'}</td><td class="n">${p.tp ? fmtP(+p.tp) : '—'}</td><td class="n">${pn(p.pnl)}</td><td><button class="mini" data-close="${p.id}">Close</button></td></tr>`).join('')}</table>` : `<div class="empty">No open positions. Use the ticket on the left or the BUY / SELL buttons on the chart.<br>Tip: drag a position's line on the chart to set its stop loss or take profit.</div>`;
  if (tab === 'ord') h = v.ord.length ? `<table class="t"><tr><th>Symbol</th><th>Side</th><th>Type</th><th>Qty</th><th>Price</th><th>SL</th><th>TP</th><th></th></tr>${v.ord.map(o => `<tr><td>${esc(disp(o.symbol))}</td><td class="${o.side === 'buy' ? 'u' : 'd'}">${o.side.toUpperCase()}</td><td>${esc(o.type)}</td><td class="n">${o.qty}</td><td class="n">${fmtP(+o.price)}</td><td class="n">${o.sl ? fmtP(+o.sl) : '—'}</td><td class="n">${o.tp ? fmtP(+o.tp) : '—'}</td><td><button class="mini" data-cancel="${o.id}">Cancel</button></td></tr>`).join('')}</table>` : '<div class="empty">No pending orders</div>';
  if (tab === 'his') {
    const wins = v.his.filter(x => x.pnl > 0).length, sum = v.his.reduce((s, x) => s + (+x.pnl || 0), 0);
    h = v.his.length ? `<div class="note" style="padding:6px 8px">Trades ${v.his.length} · Win rate ${(wins / v.his.length * 100).toFixed(0)}% · Net ${pn(sum)} ${esc(v.cur)}${acct === Paper ? ' · <a href="#" id="resetPaper" style="color:#5b8cff">Reset demo account</a>' : ''}</div><table class="t"><tr><th>Closed</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Entry</th><th>Exit</th><th>P&L</th><th>Reason</th></tr>${v.his.map(x => `<tr><td>${dt(x.closed)}</td><td>${esc(disp(x.symbol))}</td><td class="${x.side === 'buy' ? 'u' : 'd'}">${esc(x.side.toUpperCase())}</td><td class="n">${x.qty}</td><td class="n">${x.entry != null ? fmtP(+x.entry) : ''}</td><td class="n">${fmtP(+x.exit)}</td><td class="n">${pn(x.pnl)}</td><td>${esc(x.reason || '')}</td></tr>`).join('')}</table>` : `<div class="empty">No closed trades yet${acct === Paper ? ` · <a href="#" id="resetPaper" style="color:#5b8cff">Reset demo account</a>` : ''}</div>`;
  }
  if (tab === 'alr') h = `<div class="note" style="padding:6px 8px">Click ⏰ Alert (or Alt+A) to add an alert at the current price, then drag its orange line on the chart. <a href="#" id="notifOn" style="color:#5b8cff">Enable desktop notifications</a></div>` +
    (S.alerts.length ? `<table class="t"><tr><th>Symbol</th><th>Crossing</th><th>Now</th><th></th></tr>${S.alerts.map(a => `<tr><td>${esc(disp(a.symbol))}</td><td class="n">${fmtP(a.price)}</td><td class="n">${S.prices[a.symbol] != null ? fmtP(S.prices[a.symbol]) : ''}</td><td><button class="mini" data-ra="${a.id}">Delete</button></td></tr>`).join('')}</table>` : '') +
    (S.alertLog.length ? `<table class="t"><tr><th>Triggered</th><th>Symbol</th><th>Level</th><th>Price</th></tr>${S.alertLog.slice(0, 30).map(a => `<tr><td>${dt(a.hit)}</td><td>${esc(disp(a.symbol))}</td><td class="n">${fmtP(a.price)}</td><td class="n">${fmtP(a.px)}</td></tr>`).join('')}</table>` : '');
  $('#tabView').innerHTML = h;
  draw();
}
$('#tabView').addEventListener('click', async e => {
  const t = e.target;
  try {
    if (t.dataset.close) await broker().close(+t.dataset.close);
    else if (t.dataset.cancel) await broker().cancel(+t.dataset.cancel);
    else if (t.dataset.ra) { S.alerts = S.alerts.filter(a => a.id !== t.dataset.ra); saveAlerts(); }
    else if (t.dataset.go) { e.preventDefault(); loadSymbol(t.dataset.go); }
    else if (t.id === 'resetPaper') { e.preventDefault(); openSettings(); }
    else if (t.id === 'notifOn') { e.preventDefault(); if (window.Notification) Notification.requestPermission(); }
    else return;
  } catch (er) { toast(er.message, 'e'); }
  renderTrade();
});
$('#acctSel').value = acct.name;
$('#acctSel').onchange = e => { useAcct(e.target.value); };
function useAcct(name) {
  acct = ACCTS[name] || Paper; store.set('acct', acct.name); $('#acctSel').value = acct.name;
  MT5.stop(); OandaBroker.stop();
  $('#qQty').value = store.get('qQty_' + acct.name, acct === OandaBroker ? 1000 : 0.01);
  if (acct === MT5) { if (!Bridge.ok) openSettings(); else MT5.start(); }
  if (acct === OandaBroker) { if (!Oanda.ok) openSettings(); else OandaBroker.start(); }
  fillTicketPrice(); renderTrade();
};

// ------------------------------------------------------------------ settings (bridge + demo account)
function openSettings() {
  const st = Bridge.status;
  openModal('Settings · data sources & accounts', `<div class="mbody">
    <h4 style="margin:4px 0">OANDA — Forex, Gold, Silver, Oil, Indices</h4>
    <p class="note">Gold, Silver, Platinum, Copper, Oil, Natural Gas, Corn, Wheat and more come from OANDA. Free: open an OANDA demo (practice) account, then in OANDA's account portal choose <b>Manage API Access</b> and generate a token. Paste it here. The same token lets you trade that OANDA account from ChartPro. Which commodities you see depends on your OANDA region.</p>
    <div class="row"><label>Account type</label><select id="oaEnv"><option value="practice">Practice / demo</option><option value="live">Live (real money)</option></select></div>
    <div class="row"><label>API token</label><input id="oaTok" type="password" value="${esc(Oanda.token)}" placeholder="paste token"></div>
    <div class="note" id="oaStat" style="margin:6px 0">${Oanda.ok ? `<span class="u">● Connected</span> — account ${esc(Oanda.acct)} · ${Oanda.symbols.length} instruments` : '<span class="d">● Not connected</span>'}</div>
    <div style="display:flex;gap:8px"><button class="btn" id="oaConn">Connect OANDA</button>${Oanda.ok ? '<button class="btn g" id="oaOff">Disconnect</button>' : ''}</div>
    <hr style="border:0;border-top:1px solid var(--bd);margin:16px 0">
    <h4 style="margin:4px 0">Local server — XM / MetaTrader 5 and blocked exchanges</h4>
    <p class="note">Run <code>python chartpro_server.py</code> on your PC (see guide). With MetaTrader 5 open and logged in to XM MT5 you get XM symbols and trading. It also passes through exchange data your browser blocks.</p>
    <div class="row"><label>Server address</label><input id="bUrl" value="${esc(Bridge.url)}"></div>
    <div class="note" id="bStat" style="margin:6px 0">${Bridge.up ? '<span class="u">● Server running</span>' + (Bridge.ok ? ` — MT5 ${esc(st.login)} · ${esc(st.server)} · ${Bridge.symbols.length} symbols` : ' — MT5 not connected') : '<span class="d">● Not connected</span>'}</div>
    <div style="display:flex;gap:8px"><button class="btn" id="bConn">Connect</button>${Bridge.up ? '<button class="btn g" id="bOff">Disconnect</button>' : ''}</div>
    <hr style="border:0;border-top:1px solid var(--bd);margin:16px 0">
    <h4 style="margin:4px 0">Paper trading (demo money)</h4>
    <p class="note">Balance now: ${Paper.st.bal.toFixed(2)} USD. Reset clears demo positions, orders and history.</p>
    <div class="row"><label>Starting balance</label><input id="pStart" type="number" value="${Paper.st.start}"></div>
    <button class="btn g" id="pReset">Reset demo account</button>
  </div>`);
  $('#oaEnv').value = Oanda.env;
  $('#oaConn').onclick = async () => {
    Oanda.env = $('#oaEnv').value; Oanda.token = $('#oaTok').value.trim(); store.set('oaEnv', Oanda.env); store.set('oaTok', Oanda.token);
    $('#oaStat').textContent = 'Connecting…';
    try { await Oanda.connect(); toast(`OANDA connected: ${Oanda.symbols.length} instruments`, 's'); closeModal(); useAcct('oanda'); renderWatchlist(); Oanda.dayT = 0; pollOtherTickers();
      const g = Oanda.symbols.find(x => x.t === 'XAU_USD'); if (g) loadSymbol('OANDA:XAU_USD'); else { toast('Gold (XAU_USD) is not offered on this OANDA account region', 'e'); srchSrc = 'OANDA'; symbolSearch(''); } }
    catch (e) { Oanda.ok = false; $('#oaStat').innerHTML = `<span class="d">● ${esc(e.message)}</span><br>Check the token and that "Practice" / "Live" matches your account.`; }
  };
  if ($('#oaOff')) $('#oaOff').onclick = () => { Oanda.ok = false; Oanda.token = ''; store.set('oaTok', ''); closeModal(); if (acct === OandaBroker) useAcct('paper'); if (src(S.symbol) === 'OANDA') loadSymbol('BINANCE:BTCUSDT'); };
  $('#bConn').onclick = async () => {
    Bridge.url = $('#bUrl').value.trim().replace(/\/$/, ''); store.set('bridgeUrl', Bridge.url);
    $('#bStat').textContent = 'Connecting…';
    try { const s = await Bridge.connect(); store.set('bridgeAuto', true);
      if (!s.connected) { $('#bStat').innerHTML = `<span class="u">● Server running</span> — MT5 not connected: ${esc(s.error || 'open MetaTrader 5 and log in')}`; return; }
      toast(`Connected to MT5: ${s.login} @ ${s.server}`, 's'); closeModal(); useAcct('mt5'); fillTicketPrice(); srchSrc = 'MT5'; symbolSearch('', s2 => loadSymbol(s2));
    } catch (e) { Bridge.ok = Bridge.up = false; $('#bStat').innerHTML = `<span class="d">● Could not connect: ${esc(e.message)}</span><br>Is the chartpro_server.py window running?`; }
  };
  if ($('#bOff')) $('#bOff').onclick = () => { Bridge.ok = Bridge.up = false; store.set('bridgeAuto', false); closeModal(); if (acct === MT5) useAcct('paper'); renderTrade(); if (src(S.symbol) === 'MT5') loadSymbol('BINANCE:BTCUSDT'); };
  $('#pReset').onclick = () => { Paper.reset(Math.max(+$('#pStart').value || 10000, 1)); closeModal(); renderTrade(); toast('Demo account reset', 's'); };
}
$('#setBtn').onclick = openSettings;

// ------------------------------------------------------------------ keyboard
document.addEventListener('keydown', e => {
  const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
  if (e.key === 'Escape') { if (!$('#modal').classList.contains('hidden')) { closeModal(); return; } D.creating = null; D.sel = null; showProps(); setTool('cursor'); chart.applyOptions({ handleScroll: true, handleScale: true }); draw(); return; }
  if (typing || !$('#modal').classList.contains('hidden')) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && D.sel) { e.preventDefault(); deleteSel(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (e.altKey) { const k = e.key.toLowerCase(); const t = TOOLS.find(x => x.key === k); if (t) { e.preventDefault(); setTool(t.id); } if (k === 'a') { e.preventDefault(); $('#alertBtn').click(); } return; }
  if (!e.ctrlKey && !e.metaKey && /^[a-zA-Z0-9]$/.test(e.key)) { e.preventDefault(); symbolSearch(e.key); }
});
window.addEventListener('resize', () => draw());

// ------------------------------------------------------------------ start
(async function init() {
  renderTools(); renderTFs(); renderWatchlist(); renderTrade(); fillTicketPrice();
  if (store.get('bridgeAuto', false) || (location.protocol.startsWith('http') && location.port === '8765')) {
    try { await Bridge.connect(); } catch (e) {}
  }
  if (Oanda.token) { try { await Oanda.connect(); } catch (e) { toast('OANDA: ' + e.message, 'e'); } }
  renderWatchlist();
  if ((src(S.symbol) === 'MT5' && !Bridge.ok) || (src(S.symbol) === 'OANDA' && !Oanda.ok)) S.symbol = 'BINANCE:BTCUSDT';
  const want = store.get('acct', 'paper');
  useAcct((want === 'mt5' && !Bridge.ok) || (want === 'oanda' && !Oanda.ok) ? 'paper' : want);
  Binance.loadSymbols().then(() => { updateWatchlist(); renderDetails(); startTickers(); }).catch(() => toast('Binance not reachable from this network. Try a VPN, or another exchange from symbol search.', 'e'));
  await loadSymbol(S.symbol, S.tf);
  pollOtherTickers();
})();
