// ------------------------------------------------------------------ desktop app: in-app updates from GitHub Releases
const Upd = { state: 'idle', version: null, percent: 0, msg: '' };
function renderUpd() {
  const b = $('#updBtn'); if (b) {
    const s = Upd.state; b.classList.toggle('hidden', !['available', 'downloading', 'ready'].includes(s));
    b.textContent = s === 'available' ? `⬆ Update ${Upd.version}` : s === 'downloading' ? `Downloading ${Upd.percent.toFixed(0)}%` : s === 'ready' ? '↻ Restart to update' : '';
  }
  const st = $('#updStat');
  if (st) st.innerHTML = { idle: '', checking: 'Checking for updates…', none: '<span style="color:#089981">✓ You have the latest version</span>', available: `<span style="color:#089981">New version ${esc(Upd.version)} is available</span>`,
    downloading: `Downloading update… ${Upd.percent.toFixed(0)}%`, ready: `<span style="color:#089981">Update ${esc(Upd.version)} downloaded — press Restart</span>`, error: `<span style="color:#f23645">Update check failed: ${esc(Upd.msg)}</span>` }[Upd.state] || '';
  const bar = $('#updBar'); if (bar) { bar.classList.toggle('hidden', !['downloading', 'ready'].includes(Upd.state)); bar.firstElementChild.style.width = (Upd.state === 'ready' ? 100 : Upd.percent) + '%'; }
  const act = $('#updAct');
  if (act) { act.textContent = Upd.state === 'available' ? `Download ${Upd.version}` : Upd.state === 'ready' ? 'Restart & install' : Upd.state === 'downloading' ? 'Downloading…' : Upd.state === 'checking' ? 'Checking…' : 'Check for updates'; act.disabled = Upd.state === 'checking' || Upd.state === 'downloading'; }
}
function updAction(fromBtn) {
  const A = window.chartproApp; if (!A) return;
  if (fromBtn === true && $('#modal').classList.contains('hidden')) openUpdDialog();
  if (Upd.state === 'available') { Upd.state = 'downloading'; Upd.percent = 0; renderUpd(); A.downloadUpdate(); }
  else if (Upd.state === 'ready') installNow();
  else if (Upd.state !== 'checking' && Upd.state !== 'downloading') { Upd.manual = true; A.checkUpdate(); }
}
function installNow() {
  const o = document.createElement('div'); o.className = 'updOverlay';
  o.innerHTML = `<div class="updCard"><img src="icon.png" alt=""><b>Installing Gurleen Trader ${esc(Upd.version || '')}</b><span>Gurleen Trader will restart in a few seconds…</span><div class="updBar"><i class="indet"></i></div></div>`;
  closeModal(); document.body.appendChild(o); setTimeout(() => window.chartproApp.installUpdate(), 900);
}
function openUpdDialog() { const root = openModal('Software update', '<div id="updBox"></div>'); updSection(root.querySelector('#updBox')); }
function updSection(el) {
  if (!window.chartproApp) { el.innerHTML = '<p class="note">Updates are available in the installed desktop app.</p>'; return; }
  el.innerHTML = `<div class="updPanel"><img src="icon.png" alt=""><div class="updInfo"><b>Gurleen Trader</b><span class="note">Installed version ${esc(window.chartproApp.version || APP_VERSION)}</span>
    <div id="updStat" class="updStat"></div><div class="updBar hidden" id="updBar"><i></i></div></div></div>
    <p class="note" style="margin-top:14px">Updates are downloaded from GitHub and installed in place — your drawings, watchlist and settings are kept.</p>
    <div style="margin-top:14px;display:flex;justify-content:flex-end"><button class="btn pri" id="updAct">Check for updates</button></div>`;
  $('#updAct').onclick = () => updAction(); renderUpd();
}
if (window.chartproApp) {
  const A = window.chartproApp;
  const b = document.createElement('button'); b.id = 'updBtn'; b.className = 'tbtn upd hidden'; b.onclick = () => updAction(true); $('#setBtn').before(b);
  A.onUpdate(d => {
    if (d.ev === 'checking') Upd.state = 'checking';
    if (d.ev === 'none') { Upd.state = 'none'; if (Upd.manual) toast('Gurleen Trader is up to date', 's'); }
    if (d.ev === 'available') { Upd.state = 'available'; Upd.version = d.version; toast(`New Gurleen Trader version ${d.version} is available — click the green "Update" button at the top`, 's'); }
    if (d.ev === 'progress') { Upd.state = 'downloading'; Upd.percent = d.percent || 0; }
    if (d.ev === 'ready') { Upd.state = 'ready'; Upd.version = d.version; toast('Update downloaded — click "Restart to update"', 's'); }
    if (d.ev === 'error') { const was = Upd.state; Upd.state = 'error'; Upd.msg = d.message; if (Upd.manual || was === 'downloading') toast('Update: ' + d.message, 'e'); }
    if (['none', 'error', 'available'].includes(d.ev)) Upd.manual = false;
    renderUpd();
  });
  setTimeout(() => A.checkUpdate(), 4000);
  setInterval(() => { if (['idle', 'none', 'error'].includes(Upd.state)) A.checkUpdate(); }, 3 * 3600 * 1000);
}
