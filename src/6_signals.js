// ------------------------------------------------------------------ Signals: Ma'am's strategy, scanned 24/7 on the VPS relay
// The relay (relay/scanner.js) checks XM Gold and BTC every 5 seconds (1m, 3m and 5m rules) and sends Telegram messages.
// This panel shows the same signals, the pending setups and the win ratio of each asset separately.
const SG = { data: null, hist: [], histStats: {}, seen: new Set(store.get('sgSeen', [])), first: true };
const SG_STATUS = { open: ['Open', 'op'], tp1: ['TP1 ✓ chal rahi', 'w'], TP1: ['TP1 ✓', 'w'], TP2: ['TP2 ✓', 'w'], SL: ['SL ✗', 'l'], expired: ['Expired', 'op'] };
const sgUrl = () => MAPI.proxy ? MAPI.proxy.replace(/\/+$/, '') + '/api/signals' : null;
const sgSym = name => { const s = SG.data && (SG.data.symbols || []).find(x => x.name === name); return s ? s : { name, resolved: name, digits: 2, label: name }; };
const sgPx = (x, name) => (+x).toLocaleString('en-US', { minimumFractionDigits: sgSym(name).digits, maximumFractionDigits: sgSym(name).digits });
const sgTime = t => new Date(t * 1000).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

async function pollSignals() {
  const u = sgUrl();
  if (!u) SG.data = { ok: false, error: 'Data relay set nahi hai' };
  else {
    try { const r = await fetch(u); SG.data = await r.json(); }
    catch (e) { SG.data = { ok: false, error: 'Relay se rabta nahi ho raha' }; }
  }
  const list = (SG.data && SG.data.signals) || [];
  for (const x of list) {
    const k = x.id + ':' + x.status; if (SG.seen.has(k)) continue;
    SG.seen.add(k); if (!SG.first) notifySignal(x);
  }
  if (list.length) store.set('sgSeen', [...SG.seen].slice(-400));
  SG.first = false; renderSignals(); draw();
}
function notifySignal(x) {
  const head = x.status === 'open' ? `${x.dir} ${x.label} @ ${sgPx(x.entry, x.sym)}` : `${SG_STATUS[x.status] ? SG_STATUS[x.status][0] : x.status} · ${x.dir} ${x.label}`;
  const body = x.status === 'open' ? `SL ${sgPx(x.sl, x.sym)} · TP1 ${sgPx(x.tp1, x.sym)} · TP2 ${sgPx(x.tp2, x.sym)}` : `Entry ${sgPx(x.entry, x.sym)}`;
  toast('Signal: ' + head, x.status === 'SL' ? 'e' : 's'); beep();
  try { if (window.Notification && Notification.permission !== 'denied') new Notification('Gurleen Trader signal', { body: head + '\n' + body }); } catch (e) {}
}
// rules applied to the last 2-3 days of candles (setups that already happened), shown separately from live signals
function sgBack(name) {
  const o = (SG.histStats || {})[name]; if (!o) return '';
  return `<div class="sgbk" title="Pichle 2-3 din ke candles par yahi rules: kitne setups bane aur kitne TP / SL hue">Pichle setups: ${o.signals} · ${o.winRate == null ? '—' : o.winRate + '%'} win (${o.wins}✓ ${o.losses}✗)</div>`;
}
function renderSignals() {
  const d = SG.data || {}, el = $('#sgList'); if (!el) return;
  $('#sgState').innerHTML = d.ok ? `<span class="dot" style="background:${d.error ? '#ff9800' : '#089981'}"></span>${d.error ? 'Data ka masla' : 'Scanning ' + esc(d.tf || '')}` : `<span class="dot" style="background:#787b86"></span>Off`;
  if (!d.ok) { $('#sgStats').innerHTML = ''; el.innerHTML = `<div class="empty">${esc(d.error || 'Loading…')}</div>`; return; }
  $('#sgStats').innerHTML = (d.symbols || []).map(s => {
    const o = (d.stats || {})[s.name];
    const px = (d.prices || {})[s.name];
    return `<div class="sgc"><div class="sgcl">${esc(s.label)}${px ? ` <span class="sgpx">${esc(sgPx(px.bid, s.name))}</span>` : ''}</div>${o ? `<div class="sgwr">${o.winRate == null ? '—' : o.winRate + '%'}<small>win</small></div>
      <div class="sgcs">${o.wins}W · ${o.losses}L · ${o.open} open</div><div class="sgcs">${o.r >= 0 ? '+' : ''}${o.r}R · ${o.pips >= 0 ? '+' : ''}${o.pips} pips · TP2 ${o.tp2}</div>` : '<div class="sgcs">Abhi koi signal nahi</div>'}${sgBack(s.name)}</div>`;
  }).join('');
  const pend = (d.pending || []).map(p => `<div class="sgpend">⏳ <b>${esc(p.label)}</b> ${esc(p.tf || '')} ${esc(p.dir)} setup @ ${esc(sgPx(p.level, p.sym))} — ${p.touched ? 'pullback aa gaya, confirmation ka wait' : 'pullback ka wait'}</div>`).join('');
  const rows = (d.signals || []).map(x => {
    const [st, cl] = SG_STATUS[x.status] || [x.status, 'op'];
    return `<div class="sgi" data-sg="${esc(x.id)}"><div class="sgr"><span class="sgd ${x.dir === 'SELL' ? 's' : 'b'}">${esc(x.dir)}</span><b>${esc(x.label)}</b><span class="grow"></span><span class="sgs ${cl}">${esc(st)}</span></div>
      <div class="sgp">Entry <b>${esc(sgPx(x.entry, x.sym))}</b> · SL ${esc(sgPx(x.sl, x.sym))} <small>(${x.slPips} pips)</small><br>TP1 ${esc(sgPx(x.tp1, x.sym))} · TP2 ${esc(sgPx(x.tp2, x.sym))} <small>(1:${x.rr2})</small></div>
      <div class="sgm">${esc(x.tf)} · ${esc(x.setup)} · ${esc(x.session || '')} · ${esc(sgTime(x.time))}</div></div>`;
  }).join('');
  el.innerHTML = pend + (rows || '<div class="empty">Abhi koi signal nahi aaya. Setup bante hi yahan aur Telegram par aayega.</div>') +
    '<div class="sgnote">Strategy rules se auto signals. Financial advice nahi, trade ka faisla aapka. Win ratio: TP1 (1:1) = win, SL = loss.</div>';
}
async function showSignal(id) {
  const x = ((SG.data && SG.data.signals) || []).find(s => s.id === id); if (!x) return;
  const sym = 'MT:' + sgSym(x.sym).resolved;
  if (S.symbol !== sym || S.tf !== x.tf) await loadSymbol(sym, x.tf);
  if (S.bars.length) { const l = t2l(x.time); ts.setVisibleLogicalRange({ from: l - 80, to: l + 40 }); }
  draw();
}

// ---- the signals' trades on the chart, like TradingView's Long / Short position:
// green zone up to TP2 with the TP1 line, red zone down to SL. Running trades reach to the right edge.
const SG_DONE = { TP1: ['TP1 ✓', '#089981'], TP2: ['TP2 ✓', '#089981'], SL: ['SL ✗', '#f23645'], expired: ['Expired', '#787b86'] };
function drawSignalPositions() {
  const d = SG.data; if (!d || !d.signals || src(S.symbol) !== 'MT' || !S.bars.length) return;
  const sym = (d.symbols || []).find(x => x.resolved === tick(S.symbol) || x.name === tick(S.symbol)); if (!sym) return;
  const now = Date.now() / 1000, lastX = t2x(S.bars[S.bars.length - 1].time);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, G.PW, G.PH); ctx.clip();
  // setups that already happened: entry arrow, a line to where it closed, and ✓ TP / ✗ SL
  const liveIds = new Set(d.signals.map(x => x.id));
  for (const x of SG.hist || []) {
    if (x.sym !== sym.name || liveIds.has(x.id)) continue;
    const xs = t2x(x.time), ye = p2y(x.entry); if (xs == null || ye == null || xs < -40 || xs > G.PW + 40) continue;
    const sell = x.dir === 'SELL', won = ['tp1', 'TP1', 'TP2'].includes(x.status), lost = x.status === 'SL';
    const col = won ? '#089981' : lost ? '#f23645' : '#787b86';
    const exitPx = lost ? x.sl : x.status === 'TP2' ? x.tp2 : won ? x.tp1 : null;
    if (exitPx != null && x.statusAt) { const xe = t2x(x.statusAt), yx = p2y(exitPx); if (xe != null && yx != null) { ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); line([xs, ye, xe, yx]); ctx.setLineDash([]); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(xe, yx, 3, 0, 7); ctx.fill(); } }
    ctx.fillStyle = sell ? '#f23645' : '#089981'; ctx.beginPath();          // entry arrow
    if (sell) { ctx.moveTo(xs - 5, ye - 9); ctx.lineTo(xs + 5, ye - 9); ctx.lineTo(xs, ye - 2); } else { ctx.moveTo(xs - 5, ye + 9); ctx.lineTo(xs + 5, ye + 9); ctx.lineTo(xs, ye + 2); }
    ctx.fill();
    const tag = won ? `✓ ${x.status === 'TP2' ? 'TP2' : 'TP1'}` : lost ? '✗ SL' : x.status === 'expired' ? '– exp' : '⏳';
    box(xs, sell ? ye - 11 : ye + 11, `${tag} · ${x.tf}`, col, '#fff', 'center', sell ? 'bottom' : 'top', 4, 10);
  }
  for (const x of [...d.signals].reverse()) {
    if (x.sym !== sym.name) continue;
    const active = x.status === 'open' || x.status === 'tp1';
    if (!active && now - x.time > 3 * 86400) continue;            // closed trades stay visible for 3 days
    const xs = t2x(x.time); if (xs == null) continue;
    const xe = active ? Math.max(xs + 90, (lastX == null ? xs : lastX) + 110) : Math.max(xs + 40, t2x(x.statusAt || x.time) || xs + 40);
    if (xe < 0 || xs > G.PW) continue;
    const ye = p2y(x.entry), ys = p2y(x.sl), y1 = p2y(x.tp1), y2 = p2y(x.tp2); if ([ye, ys, y1, y2].some(v => v == null)) continue;
    const w = xe - xs, a = active ? 1 : .45;
    ctx.globalAlpha = a; ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(8,153,129,.16)'; ctx.fillRect(xs, Math.min(ye, y2), w, Math.abs(y2 - ye));
    ctx.fillStyle = 'rgba(8,153,129,.14)'; ctx.fillRect(xs, Math.min(ye, y1), w, Math.abs(y1 - ye));
    ctx.fillStyle = 'rgba(242,54,69,.18)'; ctx.fillRect(xs, Math.min(ye, ys), w, Math.abs(ys - ye));
    ctx.lineWidth = 1; ctx.strokeStyle = '#2962ff'; line([xs, ye, xe, ye]);
    ctx.strokeStyle = '#089981'; ctx.setLineDash([4, 3]); line([xs, y1, xe, y1]); ctx.setLineDash([]); line([xs, y2, xe, y2]);
    ctx.strokeStyle = '#f23645'; line([xs, ys, xe, ys]);
    const inside = xe + 95 > G.PW, lx = inside ? Math.min(xe, G.PW) - 4 : xe + 4, al = inside ? 'right' : 'left', f = v => sgPx(v, x.sym);   // labels inside the box when it reaches the price axis
    box(lx, y2, `TP2 ${f(x.tp2)}`, '#089981', '#fff', al, 'middle', 5, 11);
    box(lx, y1, `TP1 ${f(x.tp1)}`, '#089981', '#fff', al, 'middle', 5, 11);
    box(lx, ys, `SL ${f(x.sl)}`, '#f23645', '#fff', al, 'middle', 5, 11);
    box(xs + 3, ye, `${x.dir} ${f(x.entry)} · ${x.tf}`, x.dir === 'SELL' ? '#f23645' : '#089981', '#fff', 'left', x.dir === 'SELL' ? 'top' : 'bottom', 5, 11);
    const done = SG_DONE[x.status], run = x.status === 'tp1' ? ['TP1 ✓ chal rahi · SL entry pe', '#089981'] : x.status === 'open' ? ['Active', '#2962ff'] : null, tag = done || run;
    if (tag) box(xs + 3, Math.min(ye, ys, y1, y2) - (inside ? 13 : 3), tag[0], tag[1], '#fff', 'left', 'bottom', 5, 11);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
{ const prev = drawExtra; drawExtra = () => { prev(); if (!D.hidePos) drawSignalPositions(); }; }
$('#sgList').addEventListener('click', e => { const r = e.target.closest('[data-sg]'); if (r) showSignal(r.dataset.sg); });
async function pollHistory() {
  const u = sgUrl(); if (!u) return;
  try { const j = await (await fetch(u + '?history=1')).json(); if (j && j.history) { SG.hist = j.history; SG.histStats = j.historyStats || {}; renderSignals(); draw(); } } catch (e) {}
}
setTimeout(pollSignals, 2500); setInterval(pollSignals, 5000);
setTimeout(pollHistory, 4000); setInterval(pollHistory, 60000);
