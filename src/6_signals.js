// ------------------------------------------------------------------ Signals: Ma'am's strategy, scanned 24/7 on the VPS relay
// The relay (relay/scanner.js) checks XM Gold and BTC every 5 seconds (1m, 3m and 5m rules) and sends Telegram messages.
// This panel shows the same signals, the pending setups and the win ratio of each asset separately.
const SG = { data: null, seen: new Set(store.get('sgSeen', [])), first: true };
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
  SG.first = false; renderSignals();
}
function notifySignal(x) {
  const head = x.status === 'open' ? `${x.dir} ${x.label} @ ${sgPx(x.entry, x.sym)}` : `${SG_STATUS[x.status] ? SG_STATUS[x.status][0] : x.status} · ${x.dir} ${x.label}`;
  const body = x.status === 'open' ? `SL ${sgPx(x.sl, x.sym)} · TP1 ${sgPx(x.tp1, x.sym)} · TP2 ${sgPx(x.tp2, x.sym)}` : `Entry ${sgPx(x.entry, x.sym)}`;
  toast('Signal: ' + head, x.status === 'SL' ? 'e' : 's'); beep();
  try { if (window.Notification && Notification.permission !== 'denied') new Notification('Gurleen Trader signal', { body: head + '\n' + body }); } catch (e) {}
}
function renderSignals() {
  const d = SG.data || {}, el = $('#sgList'); if (!el) return;
  $('#sgState').innerHTML = d.ok ? `<span class="dot" style="background:${d.error ? '#ff9800' : '#089981'}"></span>${d.error ? 'Data ka masla' : 'Scanning ' + esc(d.tf || '')}` : `<span class="dot" style="background:#787b86"></span>Off`;
  if (!d.ok) { $('#sgStats').innerHTML = ''; el.innerHTML = `<div class="empty">${esc(d.error || 'Loading…')}</div>`; return; }
  $('#sgStats').innerHTML = (d.symbols || []).map(s => {
    const o = (d.stats || {})[s.name];
    const px = (d.prices || {})[s.name];
    return `<div class="sgc"><div class="sgcl">${esc(s.label)}${px ? ` <span class="sgpx">${esc(sgPx(px.bid, s.name))}</span>` : ''}</div>${o ? `<div class="sgwr">${o.winRate == null ? '—' : o.winRate + '%'}<small>win</small></div>
      <div class="sgcs">${o.wins}W · ${o.losses}L · ${o.open} open</div><div class="sgcs">${o.r >= 0 ? '+' : ''}${o.r}R · ${o.pips >= 0 ? '+' : ''}${o.pips} pips · TP2 ${o.tp2}</div>` : '<div class="sgcs">Abhi koi signal nahi</div>'}</div>`;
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
  await loadSymbol('MT:' + sgSym(x.sym).resolved, x.tf);
  if (!main || S.symbol !== 'MT:' + sgSym(x.sym).resolved) return;
  const line = (price, color, title, style = 2) => main.createPriceLine({ price, color, lineWidth: 1, lineStyle: style, axisLabelVisible: true, title });
  line(x.entry, '#2962ff', 'Entry', 0); line(x.sl, '#f23645', 'SL'); line(x.tp1, '#089981', 'TP1'); line(x.tp2, '#089981', 'TP2');
}
$('#sgList').addEventListener('click', e => { const r = e.target.closest('[data-sg]'); if (r) showSignal(r.dataset.sg); });
setTimeout(pollSignals, 2500); setInterval(pollSignals, 5000);
