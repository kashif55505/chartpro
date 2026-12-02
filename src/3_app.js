// ------------------------------------------------------------------ loading symbols & realtime
let loadToken = 0;
function setConn(state, txt) { const c = $('#conn'); c.className = 'conn ' + (state === true ? 'ok' : state === false ? 'bad' : ''); c.textContent = txt || (state === true ? '● live' : state === false ? '● reconnecting…' : 'loading…'); }
async function loadSymbol(sym, tf = S.tf) {
  const tok = ++loadToken;
  if (S.unsub) { S.unsub(); S.unsub = null; }
  S.symbol = sym; S.tf = tf; store.set('symbol', sym); store.set('tf', tf);
  S.noMore = false; setConn(null);
  $('#symName').textContent = disp(sym); $('#symSrc').textContent = src(sym) === 'MT5' ? 'MT5 · ' + (Bridge.status?.server || 'broker') : src(sym); S.bidask = null;
  renderTFs();
  let bars = [];
  try { bars = await feedOf(sym).klines(tick(sym), tf); }
  catch (e) { if (tok !== loadToken) return; setConn(false, '● no data'); toast(`Could not load ${disp(sym)}: ${e.message}. Check internet / VPN${src(sym) === 'OANDA' ? ', or connect OANDA in ⚙ Settings' : src(sym) === 'MT5' ? ', or the MT5 server' : ''}.`, 'e'); }
  if (tok !== loadToken) return;
  S.bars = bars.filter((b, i) => !i || b.time > bars[i - 1].time);
  S.dec = guessDec(S.bars);
  buildMain(); buildIndicators();
  const n = S.bars.length; if (n) ts.setVisibleLogicalRange({ from: Math.max(0, n - 160), to: n + 12 });
  chart.priceScale('right').applyOptions({ autoScale: true });
  $('#oSL').value = ''; $('#oTP').value = ''; $('#oRisk').value = '';
  loadDrawings(); renderLegend(); renderWatchlist(); renderDetails(); fillTicketPrice();
  if (n) S.prices[sym] = S.bars[n - 1].close;
  document.title = `${disp(sym)} ${n ? fmt(S.bars[n - 1].close) : ''} · ChartPro`;
  S.unsub = feedOf(sym).subscribe(tick(sym), tf, onBar, (ok, how) => setConn(ok, ok ? '● live' + (how && how !== 'MT5' ? ' (' + how + ')' : how === 'MT5' ? ' (MT5)' : '') : null));
  draw();
}
function onBar(b) {
  const B = S.bars, n = B.length; if (!n || !main) return;
  const last = B[n - 1];
  if (b.time === last.time) B[n - 1] = b; else if (b.time > last.time) B.push(b); else return;
  if (S.ctype === 'heikin') main.update(heikin(B.slice(-300)).pop());
  else if (S.ctype === 'line' || S.ctype === 'area') main.update({ time: b.time, value: b.close });
  else main.update({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close });
  vol.update(volPt(b));
  updateIndicatorsLast();
  priceTick(S.symbol, b.close);
  if (!legendHover) renderLegend();
  document.title = `${disp(S.symbol)} ${fmt(b.close)} · ChartPro`;
}
ts.subscribeVisibleLogicalRangeChange(r => { if (r && r.from < 25 && !S.loadingMore && !S.noMore && S.bars.length >= 200) loadMore(); });
async function loadMore() {
  S.loadingMore = true; const sym = S.symbol, tf = S.tf;
  try {
    const older = (await feedOf(sym).klines(tick(sym), tf, S.bars[0].time)).filter(b => b.time < S.bars[0].time);
    if (sym !== S.symbol || tf !== S.tf) return;
    if (!older.length) { S.noMore = true; return; }
    const r = ts.getVisibleLogicalRange();
    S.bars = older.concat(S.bars);
    main.setData(mainData()); vol.setData(S.bars.map(volPt));
    for (const ind of S.inds) { const list = indSeries[ind.id]; if (list) calc(ind).forEach((d, k) => list[k] && list[k].setData(d)); }
    if (r) ts.setVisibleLogicalRange({ from: r.from + older.length, to: r.to + older.length });
  } catch (e) { S.noMore = true; } finally { S.loadingMore = false; }
}

// ------------------------------------------------------------------ header
function renderTFs() { $('#tfs').innerHTML = Object.keys(TF).map(k => `<button class="tf ${k === S.tf ? 'on' : ''}" data-tf="${k}">${TF_LABEL[k]}</button>`).join(''); }
$('#tfs').addEventListener('click', e => { const b = e.target.closest('[data-tf]'); if (b) loadSymbol(S.symbol, b.dataset.tf); });
$('#ctype').value = S.ctype;
$('#ctype').addEventListener('change', e => { S.ctype = e.target.value; store.set('ctype', S.ctype); buildMain(); buildIndicators(); });
$('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo;
$('#fsBtn').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
$('#wlToggle').onclick = () => { $('#app').classList.toggle('nowl'); };
$('#botToggle').onclick = () => { $('#bottom').classList.toggle('min'); $('#botToggle').textContent = $('#bottom').classList.contains('min') ? '▴' : '▾'; };
$('#shotBtn').onclick = () => {
  try {
    const c = chart.takeScreenshot(); const x = c.getContext('2d'); x.drawImage(ov, 0, 0, OW * (c.width / ($('#chart').clientWidth || c.width)), OH * (c.width / ($('#chart').clientWidth || c.width)));
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `${disp(S.symbol)}_${S.tf}_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`; a.click();
    toast('Chart image saved', 's');
  } catch (e) { toast('Screenshot failed: ' + e.message, 'e'); }
};

// ------------------------------------------------------------------ legend
let legendHover = false, legendParam = null;
function renderLegend(param) {
  const B = S.bars; if (!B.length) { $('#legL1').innerHTML = `<div class="l1"><b>${esc(disp(S.symbol))} · ${TF_LABEL[S.tf]}</b></div>`; $('#legInds').innerHTML = ''; return; }
  let i = B.length - 1;
  if (param && param.time != null) { const l = param.logical; if (l != null && l >= 0 && l < B.length) i = Math.round(l); }
  const b = B[i], p = i ? B[i - 1].close : b.open, ch = b.close - p, cl = ch >= 0 ? 'u' : 'd';
  let h = `<div class="l1"><b>${esc(disp(S.symbol))} · ${TF_LABEL[S.tf]} · ${src(S.symbol)}</b> O<span class="${cl}">${fmt(b.open)}</span> H<span class="${cl}">${fmt(b.high)}</span> L<span class="${cl}">${fmt(b.low)}</span> C<span class="${cl}">${fmt(b.close)}</span> <span class="${cl}">${ch >= 0 ? '+' : ''}${fmt(ch)} (${(ch / p * 100).toFixed(2)}%)</span></div>`;
  $('#legL1').innerHTML = h; h = '';
  h += `<div class="ind">Vol <span class="${cl}">${fmtN(b.volume)}</span><span class="e" data-vol title="Show / hide volume">${S.volOn ? '👁' : '⊘'}</span></div>`;
  for (const ind of S.inds) {
    const list = indSeries[ind.id] || [];
    const vals = list.map((s, k) => { const d = param && param.seriesData ? param.seriesData.get(s) : null; let v = d ? d.value : null; if (v == null) { const pt = s.dataByIndex(i); v = pt ? pt.value : null; } const c = (ind.colors && ind.colors[k]) || IND_DEFS[ind.type].colors[k]; return v == null ? '' : `<span style="color:${c}">${(+v).toFixed(IND_DEFS[ind.type].pane ? 2 : S.dec)}</span>`; }).join(' ');
    h += `<div class="ind" data-id="${ind.id}">${esc(indLabel(ind))} ${vals}<span class="e" data-edit="${ind.id}" title="Settings">⚙</span><span class="x" data-rm="${ind.id}" title="Remove">✕</span></div>`;
  }
  $('#legInds').innerHTML = h;
}
chart.subscribeCrosshairMove(p => { legendHover = !!(p && p.time != null); renderLegend(p); });
$('#legInds').addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.rm) { S.inds = S.inds.filter(x => x.id !== t.dataset.rm); buildIndicators(); }
  else if (t.dataset.edit) editIndicator(S.inds.find(x => x.id === t.dataset.edit));
  else if (t.dataset.vol !== undefined) { S.volOn = !S.volOn; store.set('volOn', S.volOn); vol.applyOptions({ visible: S.volOn }); renderLegend(); }
});

// ------------------------------------------------------------------ modal helpers
function openModal(title, html) { $('#mTitle').textContent = title; $('#mBody').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); $('#mBody').innerHTML = ''; }
$('#mClose').onclick = closeModal;
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });

// ------------------------------------------------------------------ symbol search
let srchCat = 'all', srchSrc = 'all';
const symTried = {};
function allSymbols() {
  const out = [];
  for (const k in FEEDS) { const f = FEEDS[k]; for (const x of (f.symbols || [])) out.push({ full: k + ':' + x.t, name: x.name || x.t, desc: x.desc || ('Crypto · ' + SRC_LABEL[k]), cat: catOf(k + ':' + x.t), src: k }); }
  return out;
}
function symbolSearch(prefill = '', onPick = s => loadSymbol(s)) {
  const srcChips = Object.keys(FEEDS).map(k => `<button class="chip" data-src="${k}">${SRC_LABEL[k]}${(k === 'OANDA' && !Oanda.ok) || (k === 'MT5' && !Bridge.ok) ? ' ⚠' : ''}</button>`).join('');
  openModal('Symbol search', `<input class="srch" id="sq" placeholder="Search e.g. BTC, ETH, PEPE, EURUSD, XAUUSD, GOLD" autocomplete="off" value="${esc(prefill)}">
    <div class="chips"><button class="chip" data-c="all">All</button>${CAT_ORDER.map(c => `<button class="chip" data-c="${c}">${CAT_LABEL[c]}</button>`).join('')}</div>
    <div class="chips"><button class="chip" data-src="all">All sources</button>${srcChips}</div><div id="sres"></div>`);
  const q = $('#sq'); let sel = 0, res = [];
  const run = () => {
    const v = q.value.trim().toUpperCase().replace(/[^A-Z0-9.#_]/g, '');
    $$('.chip[data-c]').forEach(c => c.classList.toggle('on', c.dataset.c === srchCat));
    $$('.chip[data-src]').forEach(c => c.classList.toggle('on', c.dataset.src === srchSrc));
    const order = Object.keys(FEEDS);
    res = allSymbols().filter(x => (srchCat === 'all' || x.cat === srchCat) && (srchSrc === 'all' || x.src === srchSrc) && (!v || x.name.includes(v) || x.desc.toUpperCase().includes(v) || (niceName(x.full) || '').toUpperCase().includes(v)));
    if (v) res.sort((a, b) => (b.name === v) - (a.name === v) || (b.name.startsWith(v) - a.name.startsWith(v)) || (b.name === v + 'USDT') - (a.name === v + 'USDT') || a.name.length - b.name.length || order.indexOf(a.src) - order.indexOf(b.src));
    res = res.slice(0, 150); sel = 0;
    const hint = srchSrc === 'OANDA' && !Oanda.ok ? 'OANDA is not connected — open ⚙ Settings and paste your free OANDA API token.' : srchSrc === 'MT5' && !Bridge.ok ? 'MT5 is not connected — run chartpro_server.py with MetaTrader 5 open (see guide).' : 'No match';
    $('#sres').innerHTML = res.length ? res.map((x, i) => { const pr = S.prices[x.full], ch = S.changes[x.full];
      return `<div class="sr ${i === sel ? 'on' : ''}" data-s="${esc(x.full)}"><div><b>${esc(x.name)}</b> <small class="badge">${esc(SRC_LABEL[x.src])}</small><br><small>${esc(x.desc)}</small></div><span>${pr != null ? esc(fmtP(pr)) : ''}</span><span class="${ch >= 0 ? 'u' : 'd'}">${ch != null ? (ch >= 0 ? '+' : '') + ch.toFixed(2) + '%' : ''}</span></div>`; }).join('')
      : `<div class="empty">${esc(hint)}</div>`;
  };
  q.oninput = run; q.focus(); q.setSelectionRange(q.value.length, q.value.length); run();
  // load symbol lists of the other venues the first time search is opened
  for (const k in FEEDS) if (!symTried[k] && k !== 'BINANCE' && k !== 'MT5') { symTried[k] = true; FEEDS[k].loadSymbols().then(() => { if ($('#sq')) run(); }).catch(() => { symTried[k] = false; }); }
  q.onkeydown = e => {
    const rows = $$('#sres .sr');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(rows.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); rows.forEach((r, i) => r.classList.toggle('on', i === sel)); rows[sel]?.scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && res[sel]) { closeModal(); onPick(res[sel].full); }
  };
  $('#mBody').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; if (c.dataset.c) srchCat = c.dataset.c; if (c.dataset.src) srchSrc = c.dataset.src; run(); q.focus(); });
  $('#sres').onclick = e => { const r = e.target.closest('[data-s]'); if (r) { closeModal(); onPick(r.dataset.s); } };
}
const fmtP = p => { const a = Math.abs(p); return p.toFixed(a < 0.0001 ? 8 : a < 0.01 ? 6 : a < 1 ? 5 : a < 10 ? 4 : a < 1000 ? 3 : 2); };
$('#symBtn').onclick = () => symbolSearch();

// ------------------------------------------------------------------ indicators UI
$('#indBtn').onclick = () => {
  openModal('Indicators', `<input class="srch" id="iq" placeholder="Search indicators"><div id="ires" style="margin-top:8px"></div>`);
  const run = () => { const v = $('#iq').value.toLowerCase();
    $('#ires').innerHTML = Object.entries(IND_DEFS).filter(([k, d]) => !v || (k + d.name).toLowerCase().includes(v)).map(([k, d]) => `<div class="il" data-k="${k}"><span><b>${k}</b> — ${d.name}</span><small>${d.pane ? 'separate pane' : 'on chart'}</small></div>`).join('') +
      `<div class="il" data-k="VOL"><span><b>Volume</b> — show / hide</span><small>${S.volOn ? 'on' : 'off'}</small></div>`; };
  $('#iq').oninput = run; run(); $('#iq').focus();
  $('#ires').onclick = e => { const r = e.target.closest('[data-k]'); if (!r) return; const k = r.dataset.k;
    if (k === 'VOL') { S.volOn = !S.volOn; store.set('volOn', S.volOn); vol.applyOptions({ visible: S.volOn }); renderLegend(); run(); return; }
    const d = IND_DEFS[k]; S.inds.push({ id: uid(), type: k, p: { ...d.p }, colors: [...d.colors] }); buildIndicators(); toast(d.name + ' added', 's'); };
};
function editIndicator(ind) {
  if (!ind) return; const d = IND_DEFS[ind.type];
  openModal(d.name + ' settings', `<div class="mbody">${Object.entries(ind.p).map(([k, v]) => k === 'src'
    ? `<div class="row"><label>Source</label><select data-p="src">${['close', 'open', 'high', 'low', 'hl2', 'hlc3'].map(s => `<option ${s === v ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`
    : `<div class="row"><label>${k}</label><input data-p="${k}" type="number" step="any" min="1" value="${esc(v)}"></div>`).join('')}
    ${d.colors.map((c, i) => `<div class="row"><label>Color ${i + 1}</label><input data-c="${i}" type="color" value="${(ind.colors && ind.colors[i]) || c}"></div>`).join('')}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn g" id="iCancel">Cancel</button><button class="btn" id="iOk">OK</button></div></div>`);
  $('#iCancel').onclick = closeModal;
  $('#iOk').onclick = () => {
    $$('#mBody [data-p]').forEach(el => { ind.p[el.dataset.p] = el.dataset.p === 'src' ? el.value : Math.max(+el.value || 1, 0.1); });
    ind.colors = $$('#mBody [data-c]').map(el => el.value); closeModal(); buildIndicators();
  };
}

// ------------------------------------------------------------------ watchlist & details
const WL_DEFAULT = ['OANDA:XAU_USD', 'OANDA:XAG_USD', 'OANDA:XPT_USD', 'OANDA:XPD_USD', 'OANDA:XCU_USD', 'OANDA:WTICO_USD', 'OANDA:BCO_USD', 'OANDA:NATGAS_USD',
  'OANDA:CORN_USD', 'OANDA:WHEAT_USD', 'OANDA:SOYBN_USD', 'OANDA:SUGAR_USD',
  'BINANCE:BTCUSDT', 'BINANCE:ETHUSDT', 'BINANCE:SOLUSDT', 'BINANCE:BNBUSDT', 'BINANCE:XRPUSDT', 'BINANCE:DOGEUSDT', 'BINANCE:ADAUSDT', 'BINANCE:PEPEUSDT', 'BINANCE:LINKUSDT', 'BINANCE:SUIUSDT'];
S.wl = store.get('wl2', WL_DEFAULT);
const saveWl = () => store.set('wl2', S.wl);
const wlCollapsed = store.get('wlCol', {});
function renderWatchlist() {
  const groups = {}; for (const s of S.wl) (groups[catOf(s)] = groups[catOf(s)] || []).push(s);
  let h = '';
  for (const c of CAT_ORDER) {
    const list = groups[c]; if (!list) continue;
    const needOanda = list.some(s => src(s) === 'OANDA') && !Oanda.ok;
    h += `<div class="wlg" data-g="${c}"><span>${wlCollapsed[c] ? '▸' : '▾'} ${CAT_LABEL[c]}</span>${needOanda ? '<a href="#" data-oa>Connect OANDA</a>' : ''}</div>`;
    if (wlCollapsed[c]) continue;
    h += list.map(s => `<div class="wli ${s === S.symbol ? 'on' : ''}" data-s="${esc(s)}"><b title="${esc(s)}">${esc(disp(s))}<small class="src">${esc([niceName(s), SRC_LABEL[src(s)]].filter(Boolean).join(' · '))}</small></b><span data-p></span><span data-c></span><span class="x" data-rm title="Remove">✕</span></div>`).join('');
  }
  $('#wl').innerHTML = h || '<div class="empty">Watchlist is empty — press ＋</div>';
  updateWatchlist();
}
function updateWatchlist() {
  for (const row of $$('#wl .wli')) {
    const s = row.dataset.s, p = S.prices[s], c = S.changes[s];
    row.querySelector('[data-p]').textContent = p != null ? fmtP(p) : '—';
    const ce = row.querySelector('[data-c]'); ce.textContent = c != null ? (c >= 0 ? '+' : '') + c.toFixed(2) + '%' : ''; ce.className = c >= 0 ? 'u' : 'd';
  }
}
$('#wl').addEventListener('click', e => {
  if (e.target.dataset.oa !== undefined) { e.preventDefault(); openSettings(); return; }
  const g = e.target.closest('.wlg'); if (g) { wlCollapsed[g.dataset.g] = !wlCollapsed[g.dataset.g]; store.set('wlCol', wlCollapsed); renderWatchlist(); return; }
  const r = e.target.closest('.wli'); if (!r) return;
  if (e.target.dataset.rm !== undefined) { S.wl = S.wl.filter(x => x !== r.dataset.s); saveWl(); renderWatchlist(); return; }
  if (src(r.dataset.s) === 'OANDA' && !Oanda.ok) { toast('Gold, oil, silver etc. come from OANDA — paste your free OANDA token in Settings', ''); openSettings(); return; }
  loadSymbol(r.dataset.s); });
$('#wlAdd').onclick = () => symbolSearch('', s => { if (!S.wl.includes(s)) { S.wl.push(s); saveWl(); } renderWatchlist(); });
function renderDetails() {
  const s = S.symbol, p = S.prices[s] ?? (S.bars.length ? S.bars[S.bars.length - 1].close : null), c = S.changes[s], inf = S.info[s] || {};
  $('#details').innerHTML = `<h3>${esc(disp(s))}${niceName(s) ? ` <small style="font-weight:400;color:var(--mut)">${esc(niceName(s))}</small>` : ''}</h3><div class="note">${src(s) === 'MT5' ? 'MetaTrader 5 · ' + esc(Bridge.status?.server || '') : esc((symMeta(s) || {}).desc || SRC_LABEL[src(s)] || '')}</div>
    <div class="big">${p != null ? esc(fmtP(p)) : '—'} <small class="${c >= 0 ? 'u' : 'd'}" style="font-size:13px">${c != null ? (c >= 0 ? '+' : '') + c.toFixed(2) + '%' : ''}</small></div>
    <div class="g"><span>${src(s) === 'OANDA' ? 'Day high' : '24h high'}</span><b>${inf.hi != null ? esc(fmtP(inf.hi)) : '—'}</b><span>${src(s) === 'OANDA' ? 'Day low' : '24h low'}</span><b>${inf.lo != null ? esc(fmtP(inf.lo)) : '—'}</b>${inf.qv != null ? `<span>24h volume</span><b>${fmtN(inf.qv)}</b>` : ''}</div>`;
}
let tickerStop = null, wlTimer = 0;
setInterval(pollOtherTickers, 4000);
function startTickers() {
  if (tickerStop) tickerStop();
  tickerStop = Binance.tickers(arr => {
    for (const t of arr) { S.prices[t.s] = t.last; S.changes[t.s] = t.chg; S.info[t.s] = { hi: t.hi, lo: t.lo, qv: t.qv }; if (t.s !== S.symbol) priceTick(t.s, t.last); }
    const now = Date.now(); if (now - wlTimer > 800) { wlTimer = now; updateWatchlist(); renderDetails(); }
  });
}
