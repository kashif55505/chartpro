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
  const act = $('#updAct');
  if (act) { act.textContent = Upd.state === 'available' ? 'Download update' : Upd.state === 'ready' ? 'Restart & update' : 'Check for updates'; act.disabled = Upd.state === 'checking' || Upd.state === 'downloading'; }
}
function updAction() {
  const A = window.chartproApp; if (!A) return;
  if (Upd.state === 'available') { Upd.state = 'downloading'; Upd.percent = 0; renderUpd(); A.downloadUpdate(); }
  else if (Upd.state === 'ready') A.installUpdate();
  else if (Upd.state !== 'checking' && Upd.state !== 'downloading') { Upd.manual = true; A.checkUpdate(); }
}
function updSection(el) {
  if (!window.chartproApp) { el.innerHTML = '<p class="note">Updates are available in the installed desktop app.</p>'; return; }
  el.innerHTML = `<p class="note">Updates come from GitHub automatically. When a new version is published a green "Update" button appears at the top — no need to download or install again.</p><div class="note" id="updStat" style="margin:8px 0"></div><button class="btn" id="updAct">Check for updates</button>`;
  $('#updAct').onclick = updAction; renderUpd();
}
if (window.chartproApp) {
  const A = window.chartproApp;
  const b = document.createElement('button'); b.id = 'updBtn'; b.className = 'tbtn upd hidden'; b.onclick = updAction; $('#setBtn').before(b);
  A.onUpdate(d => {
    if (d.ev === 'checking') Upd.state = 'checking';
    if (d.ev === 'none') { Upd.state = 'none'; if (Upd.manual) toast('ChartPro is up to date', 's'); }
    if (d.ev === 'available') { Upd.state = 'available'; Upd.version = d.version; toast(`New ChartPro version ${d.version} is available — click the green "Update" button at the top`, 's'); }
    if (d.ev === 'progress') { Upd.state = 'downloading'; Upd.percent = d.percent || 0; }
    if (d.ev === 'ready') { Upd.state = 'ready'; Upd.version = d.version; toast('Update downloaded — click "Restart to update"', 's'); }
    if (d.ev === 'error') { const was = Upd.state; Upd.state = 'error'; Upd.msg = d.message; if (Upd.manual || was === 'downloading') toast('Update: ' + d.message, 'e'); }
    if (['none', 'error', 'available'].includes(d.ev)) Upd.manual = false;
    renderUpd();
  });
  setTimeout(() => A.checkUpdate(), 4000);
  setInterval(() => { if (['idle', 'none', 'error'].includes(Upd.state)) A.checkUpdate(); }, 3 * 3600 * 1000);
}
