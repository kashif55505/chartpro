// ------------------------------------------------------------------ loading symbols & live data
let loadToken = 0;
function setConn(state, how) { const c = $('#conn'); c.className = 'conn ' + (state === true ? 'ok' : state === false ? 'bad' : ''); c.textContent = state === true ? (how === 'delayed' ? '● Delayed data' : '● Live') : state === false ? '● Reconnecting…' : 'Loading…'; }
async function loadSymbol(sym, tf = S.tf, keepView) {
  const tok = ++loadToken;
  if (S.unsub) { S.unsub(); S.unsub = null; }
  if (!TF[tf]) tf = '1h';
  S.symbol = sym; S.tf = tf; store.set('symbol2', sym); store.set('tf', tf);
  S.noMore = false; setConn(null); renderTopbar();
  let bars = [];
  try { bars = await feedOf(sym).klines(tick(sym), tf); }
  catch (e) { if (tok !== loadToken) return; setConn(false); toast(`Could not load ${disp(sym)}: ${e.message}. Check your internet connection.`, 'e'); }
  if (tok !== loadToken) return;
  S.bars = bars.filter((b, i) => !i || b.time > bars[i - 1].time);
  S.dec = guessDec(S.bars);
  buildMain(); buildIndicators();
  const n = S.bars.length;
  if (!keepView && n) ts.setVisibleLogicalRange({ from: Math.max(0, n - 150), to: n + 12 });
  chart.priceScale('right').applyOptions({ autoScale: true }); $('#autoBtn').classList.add('on');
  loadDrawings(); renderLegends(); renderWatchlist(); renderDetails(); renderAlerts();
  if (n) S.prices[sym] = S.prices[sym] ?? S.bars[n - 1].close;
  document.title = `${disp(sym)} ${n ? fmt(S.bars[n - 1].close) : ''} · Gurleen Trader`;
  S.unsub = feedOf(sym).subscribe(tick(sym), tf, onBar, (ok, how) => setConn(ok, how));
  draw();
}
function onBar(b) {
  const B = S.bars, n = B.length; if (!n || !main) return;
  const last = B[n - 1];
  if (b.time === last.time) B[n - 1] = b; else if (b.time > last.time) B.push(b); else return;
  main.update(mainPoint(b)); vol.update(volPt(b));
  updateIndicatorsLast();
  if (src(S.symbol) !== 'YH') priceTick(S.symbol, b.close, true); else { S.prices[S.symbol] = S.prices[S.symbol] ?? b.close; priceTick(S.symbol, b.close, true); }
  if (!legendHover) renderLegends();
  document.title = `${disp(S.symbol)} ${fmt(b.close)} · Gurleen Trader`;
}
ts.subscribeVisibleLogicalRangeChange(r => { if (r && r.from < 25 && !S.loadingMore && !S.noMore && S.bars.length >= 50) loadMore(); });
async function loadMore() {
  S.loadingMore = true; const sym = S.symbol, tf = S.tf;
  try {
    const older = (await feedOf(sym).klines(tick(sym), tf, S.bars[0].time)).filter(b => b.time < S.bars[0].time);
    if (sym !== S.symbol || tf !== S.tf) return;
    if (!older.length) { S.noMore = true; return; }
    const r = ts.getVisibleLogicalRange();
    S.bars = older.concat(S.bars);
    main.setData(mainData()); vol.setData(S.bars.map(volPt)); refreshIndicatorData();
    if (r) ts.setVisibleLogicalRange({ from: r.from + older.length, to: r.to + older.length });
  } catch (e) { S.noMore = true; } finally { S.loadingMore = false; }
}

// ------------------------------------------------------------------ price alerts (no account needed)
S.alerts = store.get('alerts', []); S.alertLog = store.get('alertLog', []);
const saveAlerts = () => { store.set('alerts', S.alerts); store.set('alertLog', S.alertLog.slice(0, 100)); renderAlerts(); };
function addAlert(price, sym = S.symbol) { if (price == null) return; S.alerts.push({ id: uid(), symbol: sym, price: +(+price).toFixed(S.dec), last: S.prices[sym] }); saveAlerts(); draw(); toast(`Alert created: ${disp(sym)} crossing ${fmt(price)}`, 's'); }
$('#alertBtn').onclick = () => { const p = S.prices[S.symbol] ?? (S.bars.length ? S.bars[S.bars.length - 1].close : null); addAlert(p); };
$('#alAdd').onclick = () => $('#alertBtn').click();
const lastPx = {};
function priceTick(sym, px, isMain) {
  if (!isMain || src(sym) !== 'YH') S.prices[sym] = px;
  for (const a of [...S.alerts]) {
    if (a.symbol !== sym) continue;
    const prev = a.last ?? lastPx[sym];
    if (prev != null && ((prev < a.price && px >= a.price) || (prev > a.price && px <= a.price))) {
      S.alerts = S.alerts.filter(x => x !== a); S.alertLog.unshift({ ...a, hit: Date.now(), px });
      toast(`⏰ ${disp(sym)} crossed ${fmt(a.price)} (now ${fmtP(px)})`, 's'); beep(); saveAlerts();
      try { if (window.Notification && Notification.permission === 'granted') new Notification('Gurleen Trader alert', { body: `${disp(sym)} crossed ${fmtP(a.price)}` }); } catch (e) {}
    } else a.last = px;
  }
  lastPx[sym] = px;
}
let dragPreview = null;
drawExtra = () => {
  if (D.hidePos) return;
  for (const a of S.alerts) {
    if (a.symbol !== S.symbol) continue;
    const pr = dragPreview && dragPreview.a === a ? dragPreview.p : a.price, y = p2y(pr); if (y == null || y < 0 || y > G.PH) continue;
    ctx.save(); ctx.strokeStyle = '#ff9800'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(G.PW, y); ctx.stroke(); ctx.restore();
    box(G.PW - 4, y, '⏰ ' + fmt(pr), '#ff9800', '#fff', 'right');
  }
};
extraHit = (x, y) => {
  if (D.hidePos) return null;
  if (!isCursorTool()) return null;
  for (const a of S.alerts) {
    if (a.symbol !== S.symbol) continue; const ly = p2y(a.price); if (ly == null || Math.abs(ly - y) > 5) continue;
    return { move(p) { dragPreview = { a, p }; }, done() { if (dragPreview) { a.price = +(+dragPreview.p).toFixed(S.dec); a.last = S.prices[S.symbol]; dragPreview = null; saveAlerts(); } draw(); } };
  }
  return null;
};

// ------------------------------------------------------------------ top bar
S.tfFav = store.get('tfFav', ['1m', '5m', '15m', '1h', '4h', '1d']);
const CT = [['bars', 'Bars', '<path d="M8 5v18M5 9h3M8 19h3M18 7v16M15 12h3M18 20h3"/>'], ['candles', 'Candles', '<path d="M9 4v4M9 20v4M19 6v3M19 19v4"/><rect x="6" y="8" width="6" height="12" fill="currentColor"/><rect x="16" y="9" width="6" height="10"/>'],
  ['hollow', 'Hollow candles', '<path d="M9 4v4M9 20v4M19 6v3M19 19v4"/><rect x="6" y="8" width="6" height="12"/><rect x="16" y="9" width="6" height="10"/>'], ['line', 'Line', '<path d="M4 20l6-8 5 4 9-11"/>'],
  ['linemk', 'Line with markers', '<path d="M4 20l6-8 5 4 9-11"/><circle cx="10" cy="12" r="1.8" fill="currentColor"/><circle cx="15" cy="16" r="1.8" fill="currentColor"/>'], ['step', 'Step line', '<path d="M4 20h5v-7h6v4h5V6h4"/>'],
  ['area', 'Area', '<path d="M4 20l6-8 5 4 9-11v18H4z" fill="currentColor" fill-opacity=".2"/>'], ['baseline', 'Baseline', '<path d="M3 15h22" stroke-dasharray="2 2"/><path d="M4 18l5-7 5 3 5-9 5 4"/>'],
  ['heikin', 'Heikin Ashi', '<path d="M9 5v18M19 5v18"/><rect x="6" y="9" width="6" height="9" fill="currentColor"/><rect x="16" y="8" width="6" height="8"/>']];
function renderTopbar() {
  const m = symMeta(S.symbol);
  $('#symName').textContent = disp(S.symbol);
  $('#tfFav').innerHTML = S.tfFav.filter(k => TF[k]).map(k => `<button class="tbtn tf ${k === S.tf ? 'on' : ''}" data-tf="${k}" title="${TF_NAME[k]}">${TF_LABEL[k]}</button>`).join('');
  $('#tfBtn').textContent = S.tfFav.includes(S.tf) ? '' : TF_LABEL[S.tf]; $('#tfBtn').classList.toggle('on', !S.tfFav.includes(S.tf));
  const ct = CT.find(c => c[0] === S.ctype) || CT[1]; $('#ctBtn').innerHTML = `<svg viewBox="0 0 28 28" class="i">${ct[2]}</svg>`; $('#ctBtn').title = ct[1];
}
$('#tfFav').addEventListener('click', e => { const b = e.target.closest('[data-tf]'); if (b) loadSymbol(S.symbol, b.dataset.tf); });
$('#tfBtn').onclick = e => {
  const r = e.currentTarget.getBoundingClientRect(), sec = [['MINUTES', ['1m', '3m', '5m', '15m', '30m']], ['HOURS', ['1h', '2h', '4h']], ['DAYS', ['1d', '1w']]];
  openMenu(sec.map(([h, l]) => `<div class="mh">${h}</div>` + l.map(k => `<div class="mi ${k === S.tf ? 'act' : ''}" data-tf="${k}"><span>${TF_NAME[k]}</span><span class="star ${S.tfFav.includes(k) ? 'f' : ''}" data-fav="${k}">${S.tfFav.includes(k) ? '★' : '☆'}</span></div>`).join('')).join(''), r.left, r.bottom + 4, ev => {
    const f = ev.target.closest('[data-fav]'); if (f) { const k = f.dataset.fav; S.tfFav = S.tfFav.includes(k) ? S.tfFav.filter(x => x !== k) : Object.keys(TF).filter(x => x === k || S.tfFav.includes(x)); store.set('tfFav', S.tfFav); f.classList.toggle('f'); f.textContent = S.tfFav.includes(k) ? '★' : '☆'; renderTopbar(); return; }
    const it = ev.target.closest('[data-tf]'); if (it) { closeMenu(); loadSymbol(S.symbol, it.dataset.tf); }
  });
};
$('#ctBtn').onclick = e => {
  const r = e.currentTarget.getBoundingClientRect();
  openMenu(CT.map(([k, n, ic]) => `<div class="mi ${k === S.ctype ? 'act' : ''}" data-ct="${k}"><svg viewBox="0 0 28 28">${ic}</svg>${n}</div>`).join(''), r.left, r.bottom + 4, ev => {
    const it = ev.target.closest('[data-ct]'); if (!it) return; S.ctype = it.dataset.ct; store.set('ctype', S.ctype); closeMenu(); buildMain(); buildIndicators(); renderTopbar(); draw();
  });
};
$('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo;
$('#fsBtn').onclick = toggleFs;
function toggleFs() { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} }
$('#shotBtn').onclick = () => {
  try {
    const c = chart.takeScreenshot(), x = c.getContext('2d'), k = c.width / chartEl.clientWidth; x.drawImage(ov, 0, 0, G.W * k, G.H * k);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `${disp(S.symbol)}_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`; a.click(); toast('Snapshot saved', 's');
  } catch (e) { toast('Snapshot failed: ' + e.message, 'e'); }
};

// ------------------------------------------------------------------ legends (main + one per indicator pane)
let legendHover = false, legCollapsed = store.get('legCol', false);
const EYE = '<svg viewBox="0 0 28 28"><path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><circle cx="14" cy="14" r="3"/></svg>';
const EYEOFF = '<svg viewBox="0 0 28 28"><path d="M3 14s4-7 11-7 11 7 11 7-4 7-11 7S3 14 3 14z"/><path d="M5 23L23 5"/></svg>';
const GEAR = '<svg viewBox="0 0 28 28"><path d="M14 4l8.5 5v10L14 24l-8.5-5V9z"/><circle cx="14" cy="14" r="3"/></svg>';
const BIN = '<svg viewBox="0 0 28 28"><path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15"/></svg>';
function renderLegends(param) {
  const B = S.bars; let i = B.length - 1;
  if (param && param.logical != null && param.time != null) i = Math.max(0, Math.min(B.length - 1, Math.round(param.logical)));
  const s = S.symbol, m = S.meta[s] || {};
  let h = `<div class="leg" data-pane="0"><div class="row ttl"><b>${esc(descOf(s))} · ${TF_LEG[S.tf]}${exch(s) ? ' · ' + esc(exch(s)) : ''}</b>`;
  if (src(s) === 'YH') h += `<span class="tag ${m.open === false ? 'cl' : 'op'}">${m.open === false ? 'Closed' : 'Open'}</span><span class="tag dl">Delayed</span>`;
  if (B.length && S.cfg.legendVals) {
    const b = B[i], p = i ? B[i - 1].close : b.open, ch = b.close - p, cl = ch >= 0 ? 'u' : 'd';
    h += `<span class="v" style="margin-left:8px;font-size:13px">O<span class="${cl}">${fmt(b.open)}</span> H<span class="${cl}">${fmt(b.high)}</span> L<span class="${cl}">${fmt(b.low)}</span> C<span class="${cl}">${fmt(b.close)}</span> <span class="${cl}">${ch >= 0 ? '+' : ''}${fmt(ch)} (${ch >= 0 ? '+' : ''}${(ch / p * 100).toFixed(2)}%)</span></span>`;
  }
  h += '</div>';
  if (S.cfg.vol && B.length && !legCollapsed) { const b = B[i]; h += `<div class="row"><span class="lbl">Vol · ${esc(disp(s))}</span><span class="v ${b.close >= b.open ? 'u' : 'd'}">${fmtN(b.volume)}</span><span class="acts"><button data-vol title="Hide">${EYE}</button></span></div>`; }
  const paneRows = {};
  for (const ind of S.inds) {
    const o = indSeries[ind.id], def = IND_DEFS[ind.type]; if (!o) continue;
    const dec = def.dec ?? (def.pane ? 2 : S.dec);
    const vals = ind.hidden ? '' : o.list.map((se, k) => { if (ind.off && ind.off[k]) return ''; const d = param && param.seriesData ? param.seriesData.get(se) : null; let v = d ? d.value : null; if (v == null) { const pt = se.dataByIndex(i); v = pt ? pt.value : null; } const c = (ind.colors && ind.colors[k]) || def.plots[k][1]; return v == null ? '' : `<span class="v" style="color:${def.plots[k][2] === 'hist' ? (v >= 0 ? '#26a69a' : '#ff5252') : c}">${(+v).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })}</span>`; }).join(' ');
    const row = `<div class="row ${ind.hidden ? 'hid' : ''}" data-ind="${ind.id}"><span class="lbl">${esc(indLabel(ind))}</span>${vals}<span class="acts"><button data-a="eye" title="${ind.hidden ? 'Show' : 'Hide'}">${ind.hidden ? EYEOFF : EYE}</button><button data-a="set" title="Settings">${GEAR}</button><button data-a="rm" title="Remove">${BIN}</button></span></div>`;
    (paneRows[o.pane] = paneRows[o.pane] || []).push(row);
  }
  if (!legCollapsed) h += (paneRows[0] || []).join('');
  if ((paneRows[0] || []).length || S.cfg.vol) h += `<button class="collapse" data-col title="${legCollapsed ? 'Show' : 'Hide'} indicator legend"><svg viewBox="0 0 14 14"><path d="${legCollapsed ? 'M3 5l4 4 4-4' : 'M3 9l4-4 4 4'}" stroke-width="1.5"/></svg></button>`;
  h += '</div>';
  for (const p in paneRows) if (+p > 0) h += `<div class="leg" data-pane="${p}">${paneRows[p].join('')}</div>`;
  $('#legends').innerHTML = h; placeLegends();
}
function placeLegends() { geom(); $$('#legends .leg').forEach(el => { const p = +el.dataset.pane; el.style.top = ((G.P[p] ? G.P[p].top : 0) + (p ? 2 : 6)) + 'px'; }); }
chart.subscribeCrosshairMove(p => { legendHover = !!(p && p.time != null); renderLegends(p); });
$('#legends').addEventListener('click', e => {
  if (e.target.closest('[data-col]')) { legCollapsed = !legCollapsed; store.set('legCol', legCollapsed); renderLegends(); return; }
  if (e.target.closest('[data-vol]')) { S.cfg.vol = false; vol.applyOptions({ visible: false }); store.set('cfg', S.cfg); renderLegends(); return; }
  const b = e.target.closest('[data-a]'), row = e.target.closest('[data-ind]'); if (!b || !row) return;
  const ind = S.inds.find(x => x.id === row.dataset.ind); if (!ind) return;
  if (b.dataset.a === 'eye') { ind.hidden = !ind.hidden; buildIndicators(); }
  if (b.dataset.a === 'set') indicatorSettings(ind);
  if (b.dataset.a === 'rm') { if (D.lockInd) { toast('Indicators are locked', 'e'); return; } S.inds = S.inds.filter(x => x !== ind); buildIndicators(); }
});
$('#legends').addEventListener('dblclick', e => { const row = e.target.closest('[data-ind]'); if (row) indicatorSettings(S.inds.find(x => x.id === row.dataset.ind)); });

// ------------------------------------------------------------------ dialogs
function openModal(title, html, cls = '', foot = '') {
  $('#mTitle').textContent = title; const box = $('#modal .mbox'); box.className = 'mbox ' + cls;
  const root = document.createElement('div'); root.innerHTML = html; $('#mBody').replaceChildren(root);
  box.querySelector('.mfoot')?.remove(); if (foot) { const f = document.createElement('div'); f.className = 'mfoot'; f.innerHTML = foot; box.appendChild(f); }
  $('#modal').classList.remove('hidden'); return root;
}
function closeModal() { $('#modal').classList.add('hidden'); $('#mBody').replaceChildren(); $('#modal .mfoot')?.remove(); }
$('#mClose').onclick = () => { const c = $('#dsCancel'); c ? c.click() : closeModal(); };
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') $('#mClose').click(); });

// symbol search
let srchCat = 'all';
const symTried = {};
const SRCH_CATS = [['all', 'All'], ['metals', 'Metals'], ['energy', 'Energy'], ['forex', 'Forex'], ['indices', 'Indices'], ['crypto', 'Crypto'], ['stocks', 'Stocks'], ['fut', 'Futures']];
function allSymbols() {
  const out = [];
  for (const k in FEEDS) for (const x of (FEEDS[k].symbols || [])) { const full = k + ':' + x.t; out.push({ full, name: k === 'YH' ? x.name : disp(full), desc: k === 'YH' ? x.desc : (x.desc || ''), cat: catOf(full), ex: exch(full), src: k }); }
  return out;
}
// most-used symbols first in search: Gold (OANDA), Bitcoin, Ethereum, Oil (OANDA), Silver (OANDA), then the big coins
const TOP_SYMBOLS = [['MT', 'XAUUSD'], ['BINANCE', 'BTCUSDT'], ['BINANCE', 'ETHUSDT'], ['MT', 'USOIL'], ['MT', 'XAGUSD'], ['MT', 'UKOIL'], ['BINANCE', 'SOLUSDT'], ['BINANCE', 'XRPUSDT'], ['BINANCE', 'BNBUSDT'], ['BINANCE', 'DOGEUSDT'], ['MT', 'EURUSD'], ['MT', 'GBPUSD'], ['MT', 'USDJPY']];
const topRank = x => { const i = TOP_SYMBOLS.findIndex(([sr, n]) => x.src === sr && x.name === n); return i < 0 ? 999 : i; };
function symbolSearch(prefill = '', onPick = s => loadSymbol(s)) {
  const root = openModal('Symbol search', `<input class="srch" id="sq" placeholder="Search — e.g. XAUUSD, GOLD, OIL, BTC, EURUSD" autocomplete="off" value="${esc(prefill)}"><div class="chips">${SRCH_CATS.map(([k, n]) => `<button class="chip" data-c="${k}">${n}</button>`).join('')}</div><div id="sres" style="min-height:300px"></div>`);
  const q = root.querySelector('#sq'); let sel = 0, res = [];
  const run = () => {
    const v = q.value.trim().toUpperCase();
    root.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.c === srchCat));
    const order = Object.keys(FEEDS);
    res = allSymbols().filter(x => (srchCat === 'all' || (srchCat === 'fut' ? x.src === 'YH' && x.name.endsWith('1!') : x.cat === srchCat || (srchCat === 'metals' && x.cat === 'agri' && x.src === 'YH'))) && (!v || x.name.includes(v) || x.desc.toUpperCase().includes(v) || tick(x.full).toUpperCase().includes(v)));
    res.sort((a, b) => topRank(a) - topRank(b) || (v ? 0 : order.indexOf(a.src) - order.indexOf(b.src)));
    if (v) res.sort((a, b) => topRank(a) - topRank(b) || (b.name === v) - (a.name === v) || (b.name.startsWith(v) - a.name.startsWith(v)) || (b.desc.toUpperCase().startsWith(v) - a.desc.toUpperCase().startsWith(v)) || (b.name === v + 'USDT') - (a.name === v + 'USDT') || order.indexOf(a.src) - order.indexOf(b.src) || a.name.length - b.name.length);
    res = res.slice(0, 150); sel = 0;
    root.querySelector('#sres').innerHTML = res.length ? res.map((x, i) => `<div class="sr ${i === sel ? 'on' : ''}" data-s="${esc(x.full)}">${logo(x.full)}<div><b>${esc(x.name)}</b> <small>${esc(x.desc)}</small></div><span class="ex">${esc(x.src === 'MT' ? ({ forex: 'forex', metals: 'spot', energy: 'spot', indices: 'index cfd', stocks: 'stock cfd', crypto: 'crypto cfd', agri: 'cfd' }[x.cat] || '') : x.src === 'YH' ? (x.cat === 'forex' ? 'forex' : x.cat === 'indices' ? 'index' : 'futures · delayed') : x.desc.split(' · ')[0].toLowerCase())}</span><span class="ex"><b>${esc(x.ex)}</b></span></div>`).join('') : '<div class="empty">No symbols match your criteria</div>';
  };
  q.oninput = run; q.focus(); q.setSelectionRange(q.value.length, q.value.length); run();
  for (const k in FEEDS) if (!symTried[k] && k !== 'BINANCE' && k !== 'YH') { symTried[k] = true; FEEDS[k].loadSymbols().then(() => { if (root.isConnected) run(); }).catch(() => { symTried[k] = false; }); }
  q.onkeydown = e => {
    const rows = root.querySelectorAll('.sr');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(rows.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); rows.forEach((r, i) => r.classList.toggle('on', i === sel)); rows[sel]?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && res[sel]) { closeModal(); onPick(res[sel].full); }
  };
  root.addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { srchCat = c.dataset.c; run(); q.focus(); return; } const r = e.target.closest('[data-s]'); if (r) { closeModal(); onPick(r.dataset.s); } });
}
$('#symBtn').onclick = () => symbolSearch();

// indicators dialog
$('#indBtn').onclick = () => {
  const groups = [['Trend', ['MA', 'EMA', 'WMA', 'BB', 'KC', 'DC', 'VWAP', 'ST', 'SAR']], ['Oscillators', ['RSI', 'MACD', 'STOCH', 'SRSI', 'CCI', 'WR', 'MFI', 'ADX']], ['Volume & volatility', ['ATR', 'OBV']], ['Sessions', ['KZ']]];
  const root = openModal('Indicators', `<input class="srch" id="iq" placeholder="Search"><div class="icols" style="margin-top:10px"><div class="inav">${['All', ...groups.map(g => g[0])].map((g, i) => `<button data-g="${g}" class="${i ? '' : 'on'}">${g}</button>`).join('')}</div><div id="ires"></div></div>`, 'wide');
  let grp = 'All';
  const run = () => { const v = root.querySelector('#iq').value.toLowerCase();
    const keys = grp === 'All' ? Object.keys(IND_DEFS) : groups.find(g => g[0] === grp)[1];
    root.querySelector('#ires').innerHTML = keys.filter(k => !v || (k + IND_DEFS[k].name).toLowerCase().includes(v)).sort((a, b) => IND_DEFS[a].name.localeCompare(IND_DEFS[b].name)).map(k => `<div class="il" data-k="${k}"><span>${IND_DEFS[k].name}</span><small>${S.inds.filter(i => i.type === k).length ? '✓ on chart' : ''}</small></div>`).join('') +
      (grp === 'All' || grp === 'Volume & volatility' ? `<div class="il" data-k="VOL"><span>Volume</span><small>${S.cfg.vol ? '✓ on chart' : ''}</small></div>` : ''); };
  root.querySelector('#iq').oninput = run; run(); setTimeout(() => root.querySelector('#iq').focus(), 0);
  root.addEventListener('click', e => {
    const g = e.target.closest('[data-g]'); if (g) { grp = g.dataset.g; root.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === g)); run(); return; }
    const r = e.target.closest('[data-k]'); if (!r) return; const k = r.dataset.k;
    if (k === 'VOL') { S.cfg.vol = !S.cfg.vol; store.set('cfg', S.cfg); vol.applyOptions({ visible: S.cfg.vol }); renderLegends(); run(); return; }
    S.inds.push({ id: uid(), type: k, p: { ...IND_DEFS[k].p } }); buildIndicators(); run(); toast(IND_DEFS[k].name + ' added', 's');
  });
};
function indicatorSettings(ind) {
  if (!ind) return; if (ind.type === 'KZ') return kzSettings(ind); const def = IND_DEFS[ind.type], orig = JSON.stringify(ind);
  const nice = k => k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());
  const root = openModal(def.name, `<div class="tabs"><button data-tab="in" class="on">Inputs</button><button data-tab="st">Style</button></div><div id="isb"></div>`, '', '<button class="btn g" id="dsCancel">Cancel</button><button class="btn" id="iOk">Ok</button>');
  let tab = 'in';
  const body = () => {
    root.querySelector('#isb').innerHTML = tab === 'in' ? (Object.entries(ind.p).map(([k, v]) => k === 'source'
      ? `<div class="fr"><label>Source</label><div class="ctl"><select data-p="source">${['open', 'high', 'low', 'close', 'hl2', 'hlc3', 'ohlc4'].map(s => `<option ${s === v ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div>`
      : `<div class="fr"><label>${nice(k)}</label><div class="ctl"><input type="number" step="any" data-p="${k}" value="${esc(v)}"></div></div>`).join('') || '<p class="note">No inputs.</p>')
      : def.plots.map((pl, k) => `<div class="fr"><label class="chk"><input type="checkbox" data-on="${k}" ${!(ind.off && ind.off[k]) ? 'checked' : ''}>${pl[0]}</label><div class="ctl">${swatch('c' + k, (ind.colors && ind.colors[k]) || pl[1])}${pl[2] ? '' : `<select data-w="${k}">${[1, 2, 3, 4].map(w => `<option ${((ind.widths && ind.widths[k]) || 1) == w ? 'selected' : ''}>${w}</option>`).join('')}</select>`}</div></div>`).join('');
  };
  body();
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === t)); body(); return; }
    const sw = e.target.closest('[data-sw]'); if (!sw) return; const k = +sw.dataset.sw.slice(1), r = sw.getBoundingClientRect();
    colorMenu(r.left, r.bottom + 4, (ind.colors && ind.colors[k]) || def.plots[k][1], c => { ind.colors = ind.colors || []; ind.colors[k] = c; sw.querySelector('i').style.background = c; buildIndicators(); }, false);
  });
  root.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.p) ind.p[el.dataset.p] = el.dataset.p === 'source' ? el.value : (+el.value > 0 || el.dataset.p === 'mult' ? +el.value : ind.p[el.dataset.p]);
    if (el.dataset.on !== undefined) { ind.off = ind.off || []; ind.off[+el.dataset.on] = !el.checked; }
    if (el.dataset.w !== undefined) { ind.widths = ind.widths || []; ind.widths[+el.dataset.w] = +el.value; }
    buildIndicators();
  });
  $('#iOk').onclick = () => { closeModal(); buildIndicators(); };
  $('#dsCancel').onclick = () => { Object.assign(ind, JSON.parse(orig)); if (!JSON.parse(orig).off) delete ind.off; closeModal(); buildIndicators(); };
}
// chart settings
function chartSettings() {
  const orig = JSON.stringify(S.cfg);
  const root = openModal('Chart settings', `<div class="tabs"><button data-tab="sym" class="on">Symbol</button><button data-tab="stat">Status line</button><button data-tab="sc">Scales</button><button data-tab="cv">Canvas</button><button data-tab="dt">Data</button><button data-tab="ab">About</button></div><div id="csb"></div>`, 'wide', '<button class="btn g" id="dsCancel">Cancel</button><button class="btn" id="csOk">Ok</button>');
  let tab = 'sym';
  const chk = (k, n) => `<label class="chk"><input type="checkbox" data-b="${k}" ${S.cfg[k] ? 'checked' : ''}>${n}</label>`;
  const body = () => {
    root.querySelector('#csb').innerHTML = {
      sym: `<div class="fr"><label>Candles</label><div class="ctl">Up ${swatch('up', S.cfg.up)} Down ${swatch('dn', S.cfg.dn)}</div></div><div class="fr"><label>Volume</label><div class="ctl">${chk('vol', 'Show volume')}</div></div>`,
      stat: `<div class="fr"><label>Symbol</label><div class="ctl">${chk('legendVals', 'OHLC values')}</div></div>`,
      sc: `<div class="fr"><label>Price label</label><div class="ctl">${chk('countdown', 'Countdown to bar close')}</div></div><div class="fr"><label>Drawings</label><div class="ctl">${chk('axisLabels', 'Show drawing prices on the price scale')}</div></div>`,
      cv: `<div class="fr"><label>Chart theme</label><div class="ctl"><select data-theme>${[['light', 'Light (white)'], ['dark', 'Dark']].map(([v, n]) => `<option value="${v}" ${S.cfg.theme === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div><div class="fr"><label>Background</label><div class="ctl">${swatch('bg', S.cfg.bg)}</div></div><div class="fr"><label>Grid lines</label><div class="ctl">${chk('grid', 'Show')}${swatch('gridColor', S.cfg.gridColor)}</div></div><div class="fr"><label>Favorites toolbar</label><div class="ctl"><label class="chk"><input type="checkbox" data-fb ${store.get('favBar', true) ? 'checked' : ''}>Show favorite drawing tools</label></div></div>`,
      dt: `<p class="note">XAUUSD, XAGUSD, oil, forex and indices come from the broker account (XM demo) running in MetaTrader 5 on one always-on computer with ChartPro Agent. Crypto comes from Binance. Users install nothing else and never need the broker login.</p>
        <div class="fr"><label>Status</label><div class="ctl" id="mtStat">${MetaApiFeed.ok ? `<span style="color:#089981">● Connected — ${MetaApiFeed.symbols.length} symbols${MetaApiFeed.info && MetaApiFeed.info.server ? ' · ' + esc(MetaApiFeed.info.server) : ''}</span>` : MetaApiFeed.configured() ? `<span style="color:#f23645">● Not connected: ${esc(MetaApiFeed.err || 'connecting…')}</span>` : '<span style="color:#787b86">● Not set up</span>'}</div></div>
        <div class="fr"><label>Relay address</label><div class="ctl"><input type="text" id="mtPx" style="width:100%" placeholder="https://xxxx.bot-keep.xyz" value="${esc(MAPI.proxy)}"><button class="btn" id="mtConn" type="button">Connect</button></div></div>
        <p class="note">The relay address normally comes built into the app. Anything typed here is saved on this computer only.</p>`,
      ab: `<p>Gurleen Trader${typeof APP_VERSION !== 'undefined' ? ' version ' + esc(APP_VERSION) : ''}</p><p class="note">Charts: crypto from Binance, Bybit, OKX and Coinbase (live). Futures, forex and indices (Gold GC1!, Silver SI1!, Oil CL1! …) come delayed, like TradingView without a paid data plan.</p><div id="aboutUpd"></div>`,
    }[tab];
    if (tab === 'ab' && typeof updSection === 'function') updSection(root.querySelector('#aboutUpd'));
    if (tab === 'dt') root.querySelector('#mtConn').onclick = async () => {
      const v = { proxy: root.querySelector('#mtPx').value.trim() };
      store.set('relay', v); Object.assign(MAPI, v); MetaApiFeed.ok = false;
      root.querySelector('#mtStat').textContent = 'Connecting…';
      const ok = await MetaApiFeed.connect(); body();
      if (ok) { toast(`Broker charts connected: ${MetaApiFeed.symbols.length} symbols`, 's'); seedFromBroker(); renderWatchlist(); pollOtherTickers(); }
    };
  };
  body();
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === t)); body(); return; }
    const sw = e.target.closest('[data-sw]'); if (!sw) return; const k = sw.dataset.sw, r = sw.getBoundingClientRect();
    colorMenu(r.left, r.bottom + 4, S.cfg[k], c => { S.cfg[k] = toHex(c); sw.querySelector('i').style.background = c; applyCfg(); }, false);
  });
  root.addEventListener('input', e => { const el = e.target; if (el.dataset.b) { S.cfg[el.dataset.b] = el.checked; applyCfg(); renderLegends(); draw(); } if (el.dataset.fb !== undefined) { store.set('favBar', el.checked); renderFavBar(); } if (el.dataset.theme !== undefined) { setTheme(el.value); root.querySelectorAll('[data-sw=bg] i').forEach(i => i.style.background = S.cfg.bg); root.querySelectorAll('[data-sw=gridColor] i').forEach(i => i.style.background = S.cfg.gridColor); renderLegends(); draw(); } });
  $('#csOk').onclick = () => { closeModal(); store.set('cfg', S.cfg); };
  $('#dsCancel').onclick = () => { S.cfg = JSON.parse(orig); applyCfg(); renderLegends(); closeModal(); };
}
$('#setBtn').onclick = chartSettings;

// ------------------------------------------------------------------ bottom bar
const RANGES = [['1D', 86400, '1m'], ['5D', 5 * 86400, '5m'], ['1M', 30 * 86400, '30m'], ['3M', 91 * 86400, '1h'], ['6M', 182 * 86400, '2h'], ['YTD', 'ytd', '1d'], ['1Y', 365 * 86400, '1d'], ['5Y', 5 * 365 * 86400, '1w'], ['All', 'all', '1w']];
$('#ranges').innerHTML = RANGES.map(([n]) => `<button class="tbtn" data-r="${n}" title="${n === 'All' ? 'All data' : n}">${n}</button>`).join('');
$('#ranges').addEventListener('click', async e => {
  const b = e.target.closest('[data-r]'); if (!b) return; const [, span, tf] = RANGES.find(r => r[0] === b.dataset.r);
  if (S.tf !== tf) await loadSymbol(S.symbol, tf, true);
  const now = S.bars.length ? S.bars[S.bars.length - 1].time : Date.now() / 1000;
  const from = span === 'all' ? 0 : span === 'ytd' ? Date.UTC(new Date().getUTCFullYear(), 0, 1) / 1000 : now - span;
  const i = Math.max(0, S.bars.findIndex(x => x.time >= from)); ts.setVisibleLogicalRange({ from: i, to: S.bars.length + 5 });
});
$('#gotoBtn').onclick = () => {
  const root = openModal('Go to', `<div class="fr"><label>Date</label><div class="ctl"><input type="date" id="gd" value="${new Date().toISOString().slice(0, 10)}"></div></div>`, '', '<button class="btn g" id="dsCancel">Cancel</button><button class="btn" id="gOk">Go to</button>');
  $('#dsCancel').onclick = closeModal;
  $('#gOk').onclick = async () => {
    const t = Date.parse(root.querySelector('#gd').value) / 1000; closeModal(); if (!isFinite(t)) return;
    let guard = 0; while (S.bars.length && S.bars[0].time > t && !S.noMore && guard++ < 20) await loadMore();
    const i = S.bars.findIndex(x => x.time >= t); if (i < 0) return; ts.setVisibleLogicalRange({ from: Math.max(0, i - 60), to: i + 60 });
  };
};
setInterval(() => { const d = new Date(), p = n => String(n).padStart(2, '0'); $('#clock').textContent = `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} UTC`; }, 1000);
function scaleMode(m) { chart.priceScale('right').applyOptions({ mode: m }); $('#pctBtn').classList.toggle('on', m === LC.PriceScaleMode.Percentage); $('#logBtn').classList.toggle('on', m === LC.PriceScaleMode.Logarithmic); draw(); }
$('#pctBtn').onclick = () => scaleMode($('#pctBtn').classList.contains('on') ? LC.PriceScaleMode.Normal : LC.PriceScaleMode.Percentage);
$('#logBtn').onclick = () => scaleMode($('#logBtn').classList.contains('on') ? LC.PriceScaleMode.Normal : LC.PriceScaleMode.Logarithmic);
$('#autoBtn').onclick = () => { chart.priceScale('right').applyOptions({ autoScale: true }); $('#autoBtn').classList.add('on'); };
chartEl.addEventListener('mousedown', e => { geom(); const [x] = local(e); if (x > G.PW) $('#autoBtn').classList.remove('on'); });

// ------------------------------------------------------------------ right side: watchlist, details, alerts, object tree
const WL_DEFAULT = ['YH:GC=F', 'YH:SI=F', 'YH:HG=F', 'YH:PL=F', 'YH:CL=F', 'YH:BZ=F', 'YH:NG=F', 'YH:ZC=F', 'YH:ZW=F', 'YH:ZS=F', 'YH:SB=F', 'YH:KC=F',
  'BINANCE:BTCUSDT', 'BINANCE:ETHUSDT', 'BINANCE:SOLUSDT', 'BINANCE:BNBUSDT', 'BINANCE:XRPUSDT', 'BINANCE:DOGEUSDT', 'BINANCE:PAXGUSDT',
  'YH:EURUSD=X', 'YH:GBPUSD=X', 'YH:USDJPY=X', 'YH:DX-Y.NYB', 'YH:ES=F', 'YH:NQ=F'];
S.wl = store.get('wl3', WL_DEFAULT);
const saveWl = () => store.set('wl3', S.wl);
const wlCol = store.get('wlCol2', {});
function openPanel(id) {
  const cur = store.get('panel', 'pWatch'), next = id === undefined ? (cur || 'pWatch') : (cur === id ? '' : id);
  store.set('panel', next); $('#panel').classList.toggle('hidden', !next);
  $$('.pview').forEach(v => v.classList.toggle('hidden', v.id !== next)); $$('#side [data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === next));
  requestAnimationFrame(() => { draw(); placeLegends(); });
}
$('#side').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) openPanel(b.dataset.p); });
function renderWatchlist() {
  const groups = {}; for (const s of S.wl) (groups[catOf(s)] = groups[catOf(s)] || []).push(s);
  let h = '';
  for (const c of CAT_ORDER) {
    const list = groups[c]; if (!list) continue;
    h += `<div class="wlg" data-g="${c}">${wlCol[c] ? '▸' : '▾'} ${CAT_LABEL[c]}</div>`;
    if (wlCol[c]) continue;
    h += list.map(s => `<div class="wli ${s === S.symbol ? 'on' : ''}" data-s="${esc(s)}" title="${esc(descOf(s))}"><span class="s">${logo(s)}<b>${esc(disp(s))}</b>${src(s) === 'MT' ? '<i class="otag">OANDA</i>' : ''}</span><span class="n" data-p></span><span class="n" data-ch></span><span class="n" data-c></span><button class="x" data-rm title="Remove">✕</button></div>`).join('');
  }
  $('#wl').innerHTML = h || '<div class="empty">Your watchlist is empty — press ＋</div>';
  updateWatchlist();
}
function updateWatchlist() {
  for (const row of $$('#wl .wli')) {
    const s = row.dataset.s, p = S.prices[s], c = S.changes[s];
    row.querySelector('[data-p]').textContent = p != null ? fmtP(p) : '—';
    const abs = p != null && c != null ? p - p / (1 + c / 100) : null;
    const ch = row.querySelector('[data-ch]'), cp = row.querySelector('[data-c]');
    ch.textContent = abs != null ? (abs >= 0 ? '+' : '') + fmtP(abs) : ''; cp.textContent = c != null ? (c >= 0 ? '+' : '') + c.toFixed(2) + '%' : '';
    ch.style.color = cp.style.color = c == null ? '' : c >= 0 ? '#089981' : '#f23645';
  }
}
$('#wl').addEventListener('click', e => {
  const g = e.target.closest('.wlg'); if (g) { wlCol[g.dataset.g] = !wlCol[g.dataset.g]; store.set('wlCol2', wlCol); renderWatchlist(); return; }
  const r = e.target.closest('.wli'); if (!r) return;
  if (e.target.closest('[data-rm]')) { S.wl = S.wl.filter(x => x !== r.dataset.s); saveWl(); renderWatchlist(); return; }
  loadSymbol(r.dataset.s);
});
$('#wlAdd').onclick = () => symbolSearch('', s => { if (!S.wl.includes(s)) { S.wl.push(s); saveWl(); } renderWatchlist(); pollOtherTickers(); });
function renderDetails() {
  const s = S.symbol, p = S.prices[s] ?? (S.bars.length ? S.bars[S.bars.length - 1].close : null), c = S.changes[s], inf = S.info[s] || {}, m = S.meta[s] || {};
  const abs = p != null && c != null ? p - p / (1 + c / 100) : null, cl = c >= 0 ? 'u' : 'd', isY = src(s) === 'YH', isDay = isY || src(s) === 'MT';
  $('#details').innerHTML = `<div class="nm">${logo(s)}${esc(disp(s))}<span style="color:var(--mut);font-weight:400;font-size:12px">${esc(exch(s) || CAT_LABEL[catOf(s)] || '')}</span></div><div class="sub">${esc(descOf(s))}${isY ? ' · Delayed data' : ''}</div>
    <div class="big">${p != null ? esc(fmtP(p)) : '—'}<small style="color:${c >= 0 ? '#089981' : '#f23645'}">${abs != null ? (abs >= 0 ? '+' : '') + fmtP(abs) + ' ' : ''}${c != null ? (c >= 0 ? '+' : '') + c.toFixed(2) + '%' : ''}</small></div>
    ${isY && m.open != null ? `<div style="font-size:12px;margin-top:4px"><span class="dot" style="background:${m.open ? '#089981' : '#787b86'}"></span>${m.open ? 'Market open' : 'Market closed'}</div>` : ''}
    <div class="g"><span>${isDay ? "Day's high" : '24h high'}</span><b>${inf.hi != null ? esc(fmtP(inf.hi)) : '—'}</b><span>${isDay ? "Day's low" : '24h low'}</span><b>${inf.lo != null ? esc(fmtP(inf.lo)) : '—'}</b>${inf.qv ? `<span>24h volume</span><b>${fmtN(inf.qv)}</b>` : ''}</div>`;
}
function renderAlerts() {
  $('#alList').innerHTML = (S.alerts.length ? S.alerts.map(a => `<div class="tl"><span class="sw" style="background:#ff9800"></span><span class="nm" data-go="${esc(a.symbol)}">${esc(disp(a.symbol))} crossing ${esc(fmtP(a.price))}</span><button data-ra="${a.id}" title="Delete">${BIN}</button></div>`).join('') : '<div class="empty">No alerts. Press "Alert" in the top bar (Alt+A), then drag the orange line to your price.</div>') +
    (S.alertLog.length ? '<div class="mh">Triggered</div>' + S.alertLog.slice(0, 20).map(a => `<div class="tl"><span class="nm" style="color:var(--mut)">${esc(disp(a.symbol))} crossed ${esc(fmtP(a.price))} · ${new Date(a.hit).toLocaleString()}</span></div>`).join('') : '');
}
$('#alList').addEventListener('click', e => { const b = e.target.closest('[data-ra]'); if (b) { S.alerts = S.alerts.filter(a => a.id !== b.dataset.ra); saveAlerts(); draw(); } const g = e.target.closest('[data-go]'); if (g) loadSymbol(g.dataset.go); });
function renderTree() {
  const el = $('#treeList'); if (!el) return;
  const L = [...D.list].sort((a, b) => (b.z || 0) - (a.z || 0));
  el.innerHTML = `<div class="mh">${esc(disp(S.symbol))} · drawings</div>` + (L.length ? L.map(d => `<div class="tl ${D.sel === d ? 'on' : ''}" data-id="${d.id}"><span class="sw" style="background:${d.color}"></span><span class="nm" data-a="sel">${esc(drawingName(d))}</span><button data-a="eye" title="${d.hidden ? 'Show' : 'Hide'}">${d.hidden ? EYEOFF : EYE}</button><button data-a="lock" title="${d.locked ? 'Unlock' : 'Lock'}">${d.locked ? ICON.lockall : ICON.unlock}</button><button data-a="rm" title="Remove">${BIN}</button></div>`).join('') : '<div class="empty">No drawings on this symbol</div>') +
    `<div class="mh">Indicators</div>` + (S.inds.length ? S.inds.map(i => `<div class="tl" data-ind="${i.id}"><span class="nm" data-a="iset">${esc(IND_DEFS[i.type].name)} <small style="color:var(--mut)">${esc(Object.values(i.p).join(', '))}</small></span><button data-a="ieye">${i.hidden ? EYEOFF : EYE}</button><button data-a="iset">${GEAR}</button><button data-a="irm">${BIN}</button></div>`).join('') : '<div class="empty">No indicators</div>');
}
$('#treeList').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  const row = b.closest('[data-id]'), irow = b.closest('[data-ind]');
  if (row) { const d = D.list.find(x => x.id === row.dataset.id); if (!d) return;
    if (a === 'sel') { if (d.hidden) { d.hidden = false; saveDrawings(); } select(d); }
    if (a === 'eye') { pushUndo(); d.hidden = !d.hidden; if (d.hidden && D.sel === d) { D.sel = null; showDtb(); } saveDrawings(); draw(); }
    if (a === 'lock') { pushUndo(); d.locked = !d.locked; saveDrawings(); showDtb(); }
    if (a === 'rm') removeDrawing(d);
  }
  if (irow) { const ind = S.inds.find(x => x.id === irow.dataset.ind); if (!ind) return;
    if (a === 'ieye') { ind.hidden = !ind.hidden; buildIndicators(); } if (a === 'iset') indicatorSettings(ind); if (a === 'irm') { S.inds = S.inds.filter(x => x !== ind); buildIndicators(); }
  }
  renderTree();
});
let tickerStop = null, wlTimer = 0;
function startTickers() {
  if (tickerStop) tickerStop();
  tickerStop = Binance.tickers(arr => {
    for (const t of arr) { S.changes[t.s] = t.chg; S.info[t.s] = { hi: t.hi, lo: t.lo, qv: t.qv }; priceTick(t.s, t.last, false); }
    const now = Date.now(); if (now - wlTimer > 800) { wlTimer = now; updateWatchlist(); renderDetails(); }
  });
}

// ------------------------------------------------------------------ keyboard
$('#helpBtn').onclick = () => openModal('Keyboard shortcuts', `<div class="keys">${[
  ['Type any letter / Ctrl+K', 'Symbol search'], ['Type a number (e.g. 15, 1D)', 'Change interval'], ['/', 'Indicators'],
  ['Alt+T', 'Trendline'], ['Alt+H', 'Horizontal line'], ['Alt+J', 'Horizontal ray'], ['Alt+V', 'Vertical line'], ['Alt+C', 'Crossline'], ['Alt+F', 'Fib retracement'], ['Alt+Shift+R', 'Rectangle'],
  ['Shift + click', 'Quick measure'], ['Double-click / Enter', 'Finish a path or polyline'], ['Double-click a drawing', 'Settings'], ['Right-click', 'Menu'],
  ['Click / Ctrl + click', 'Select / add to selection'], ['Ctrl+A', 'Select all drawings'], ['Del / Backspace', 'Remove selected drawings'], ['Ctrl+C / Ctrl+X / Ctrl+V', 'Copy / cut / paste drawings'], ['Ctrl + drag a drawing', 'Clone it'], ['Ctrl+D', 'Clone selected drawing'], ['Arrow keys (drawing selected)', 'Move drawing'],
  ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['← / →', 'Scroll chart'], ['↑ / ↓, Ctrl+↑ / Ctrl+↓', 'Zoom in / out'], ['Home / End', 'Latest / first bar'],
  ['Alt+R', 'Reset chart'], ['Alt+L', 'Log scale'], ['Alt+P', 'Percent scale'], ['Alt+I', 'Invert scale'], ['Alt+G', 'Go to date'], ['Alt+A', 'Add alert'], ['Alt+W', 'Add to watchlist'], ['Alt+S', 'Snapshot'], ['Shift+F', 'Fullscreen'], ['Esc', 'Cancel / deselect']].map(([k, v]) => `<span><kbd>${k}</kbd></span><span>${v}</span>`).join('')}</div>`);
let tfType = '';
function tfPrompt(ch) {
  tfType += ch.toUpperCase(); const m = $('#menu'); m.className = 'menu'; m.innerHTML = `<div class="mh">Change interval</div><div style="font-size:22px;padding:4px 14px 10px;font-weight:600">${esc(tfType)}</div>`;
  m.style.left = (innerWidth / 2 - 100) + 'px'; m.style.top = (innerHeight / 3) + 'px';
}
function tfApply() {
  const v = tfType; tfType = ''; closeMenu();
  const map = { '1': '1m', '3': '3m', '5': '5m', '15': '15m', '30': '30m', '60': '1h', '1H': '1h', '120': '2h', '2H': '2h', '240': '4h', '4H': '4h', 'D': '1d', '1D': '1d', 'W': '1w', '1W': '1w' };
  if (map[v]) loadSymbol(S.symbol, map[v]); else if (v) toast('Interval ' + v + ' is not available', 'e');
}
// keyboard shortcuts — same keys as TradingView
function scrollBars(n) { const r = ts.getVisibleLogicalRange(); if (r) ts.setVisibleLogicalRange({ from: r.from + n, to: r.to + n }); }
function zoomBars(f) { const r = ts.getVisibleLogicalRange(); if (!r) return; const w = r.to - r.from, nw = Math.max(10, Math.min(5000, w * f)); ts.setVisibleLogicalRange({ from: r.to - nw, to: r.to }); }
function nudgeSelected(dx, dy) {
  const sel = selected().filter(d => !d.locked && !(EXT[d.type] && EXT[d.type].screen)); if (!sel.length || D.lockAll) return false;
  pushUndo();
  sel.forEach(d => withPane(dPane(d), () => { const step = dy ? (y2p(0) - y2p(1)) * dy * -1 : 0; d.pts = d.pts.map(p => ({ t: dx ? l2t(Math.round(t2l(p.t)) + dx) : p.t, p: p.p + step })); })); saveDrawings(); draw(); return true;
}
document.addEventListener('keydown', e => {
  const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || document.activeElement.isContentEditable, modalOpen = !$('#modal').classList.contains('hidden');
  if (e.key === 'Escape') {
    if (tfType) { tfType = ''; closeMenu(); return; }
    if (!$('#menu').classList.contains('hidden')) { closeMenu(); return; }
    if (modalOpen) { $('#mClose').click(); return; }
    D.creating = null; D.measure = null; D.zoomBox = null; D.sel = null; D.multi = []; showDtb(); setTool(D.cursor); chart.applyOptions({ handleScroll: true, handleScale: true }); draw(); renderTree(); return;
  }
  if (typing || modalOpen) return;
  if (D.creating && D.creating.n === -1 && e.key === 'Enter') { e.preventDefault(); finishVarTool(); return; }
  if (tfType) { if (e.key === 'Enter') { e.preventDefault(); tfApply(); return; } if (/^[0-9a-zA-Z]$/.test(e.key)) { e.preventDefault(); tfPrompt(e.key); return; } if (e.key === 'Backspace') { tfType = tfType.slice(0, -1); tfType ? tfPrompt('') : closeMenu(); return; } }
  const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
  // Delete / Backspace: remove the selected drawing(s)
  if ((e.key === 'Delete' || e.key === 'Backspace') && D.sel) { e.preventDefault(); removeSelected(); return; }
  if (ctrl && k === 'a') { e.preventDefault(); selectAll(); return; }
  if (ctrl && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (ctrl && k === 'y') { e.preventDefault(); redo(); return; }
  if (ctrl && k === 'c') { if (copySelected()) e.preventDefault(); return; }
  if (ctrl && k === 'x') { if (copySelected()) { e.preventDefault(); removeSelected(); } return; }
  if (ctrl && k === 'v' && D.clip) { e.preventDefault(); pasteDrawing(); return; }
  if (ctrl && k === 'd' && D.sel) { e.preventDefault(); cloneDrawing(D.sel); draw(); return; }
  if (ctrl && k === 'k') { e.preventDefault(); symbolSearch(''); return; }
  if (ctrl && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); zoomBars(e.key === 'ArrowUp' ? 0.8 : 1.25); return; }
  if (ctrl && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); scrollBars(e.key === 'ArrowLeft' ? -20 : 20); return; }
  if (e.key.startsWith('Arrow') && !e.altKey && !ctrl) {
    e.preventDefault();
    const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
    if (D.sel && nudgeSelected(dx, dy)) return;            // move selected drawings like TradingView
    if (dx) scrollBars(dx * (e.shiftKey ? 10 : 1)); else zoomBars(dy > 0 ? 0.9 : 1.1); return;
  }
  if (e.key === 'Home' && !ctrl) { e.preventDefault(); const n = S.bars.length, r = ts.getVisibleLogicalRange(); if (r && n) { const w = r.to - r.from; ts.setVisibleLogicalRange({ from: n - w + 5, to: n + 5 }); } return; }
  if (e.key === 'End' && !ctrl) { e.preventDefault(); const r = ts.getVisibleLogicalRange(); if (r) { const w = r.to - r.from; ts.setVisibleLogicalRange({ from: 0, to: w }); } return; }
  if (e.altKey) {
    const code = e.code.replace('Key', '').toLowerCase();
    const map = { t: 'trend', h: 'hline', j: 'hray', v: 'vline', c: 'crossl', f: 'fib' };
    if (code === 'r' && e.shiftKey) { e.preventDefault(); setTool('rect'); return; }
    if (code === 'r') { e.preventDefault(); resetView(); return; }
    if (code === 'a') { e.preventDefault(); $('#alertBtn').click(); return; }
    if (code === 'l') { e.preventDefault(); $('#logBtn').click(); return; }
    if (code === 'p') { e.preventDefault(); $('#pctBtn').click(); return; }
    if (code === 'i') { e.preventDefault(); const inv = !chart.priceScale('right').options().invertScale; chart.priceScale('right').applyOptions({ invertScale: inv }); toast(inv ? 'Scale inverted' : 'Scale normal'); draw(); return; }
    if (code === 'g') { e.preventDefault(); $('#gotoBtn') && $('#gotoBtn').click(); return; }
    if (code === 's') { e.preventDefault(); $('#shotBtn').click(); return; }
    if (code === 'w') { e.preventDefault(); if (!S.wl.includes(S.symbol)) { S.wl.push(S.symbol); saveWl(); renderWatchlist(); toast(disp(S.symbol) + ' added to watchlist', 's'); } return; }
    if (map[code]) { e.preventDefault(); setTool(map[code]); } return;
  }
  if (e.shiftKey && k === 'f' && !ctrl) { e.preventDefault(); toggleFs(); return; }
  if (e.key === '/' && !ctrl) { e.preventDefault(); $('#indBtn') && $('#indBtn').click(); return; }
  if (ctrl) return;
  if (/^[0-9]$/.test(e.key) || e.key === ',') { e.preventDefault(); tfPrompt(e.key === ',' ? '' : e.key); return; }
  if (/^[a-zA-Z]$/.test(e.key)) { e.preventDefault(); symbolSearch(e.key); }
});
window.addEventListener('resize', () => { draw(); placeLegends(); });

// ------------------------------------------------------------------ start
// put the broker's spot symbols (XAUUSD, XAGUSD, USOIL, EURUSD…) at the top of the watchlist the first time it connects
function seedFromBroker(atStart) {
  if (!MetaApiFeed.ok || store.get('mtSeed', false)) return;
  const want = { metals: ['XAUUSD', 'XAGUSD', 'XPTUSD', 'XPDUSD', 'COPPER'], energy: ['USOIL', 'UKOIL', 'NATGAS'], forex: ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF'], indices: ['US30', 'US500', 'US100', 'GER40'] };
  const add = [];
  for (const c in want) for (const n of want[c]) { const m = MetaApiFeed.symbols.filter(x => x.name === n).sort((a, b) => a.t.length - b.t.length)[0]; if (m) add.push('MT:' + m.t); }
  if (!add.length) return;
  const covered = new Set(add.map(catOf));
  S.wl = add.concat(S.wl.filter(s => !add.includes(s) && !(src(s) === 'YH' && covered.has(catOf(s))))); saveWl(); store.set('mtSeed', true);
  const gold = add.find(s => disp(s) === 'XAUUSD');
  if (gold && src(S.symbol) === 'YH' && covered.has(catOf(S.symbol))) { if (atStart) S.symbol = gold; else loadSymbol(gold); }
}
async function connectBroker(atStart) {
  if (!MetaApiFeed.configured()) return;
  try { await Promise.race([MetaApiFeed.connect(), new Promise(r => setTimeout(r, 9000))]); } catch (e) {}
  if (MetaApiFeed.ok) { seedFromBroker(atStart); renderWatchlist(); }
}
(async function init() {
  renderTools(); renderFavBar(); renderTopbar(); renderWatchlist(); renderAlerts(); openPanel(); setTool(D.cursor);
  await connectBroker(true);
  if (!FEEDS[src(S.symbol)] || (src(S.symbol) === 'MT' && !MetaApiFeed.ok)) S.symbol = 'YH:GC=F';
  setInterval(() => { if (MetaApiFeed.configured() && !MetaApiFeed.ok) connectBroker(false); }, 60000);
  Binance.loadSymbols().then(() => { updateWatchlist(); renderDetails(); startTickers(); }).catch(() => toast('Binance is not reachable from this network.', 'e'));
  await loadSymbol(S.symbol, S.tf);
  pollOtherTickers(); setInterval(pollOtherTickers, 15000);
})();
