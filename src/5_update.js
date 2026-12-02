// ------------------------------------------------------------------ desktop app: in-app updates (GitHub Releases)
const Upd = { state: 'idle', version: null, percent: 0, msg: '' };
function renderUpd() {
  const b = $('#updBtn'); if (!b) return;
  const s = Upd.state;
  b.classList.toggle('hidden', !['available', 'downloading', 'ready'].includes(s));
  b.textContent = s === 'available' ? `⬆ Update ${Upd.version}` : s === 'downloading' ? `Downloading ${Upd.percent.toFixed(0)}%` : s === 'ready' ? '↻ Restart to update' : '';
  const st = $('#updStat');
  if (st) st.innerHTML = {
    idle: '', checking: 'Checking for updates…', none: '<span class="u">✓ You have the latest version</span>',
    available: `<span class="u">New version ${esc(Upd.version)} is available</span>`, downloading: `Downloading update… ${Upd.percent.toFixed(0)}%`,
    ready: `<span class="u">Update ${esc(Upd.version)} downloaded — press Restart to update</span>`, error: `<span class="d">Update check failed: ${esc(Upd.msg)}</span>`
  }[s] || '';
  const act = $('#updAct');
  if (act) { act.textContent = s === 'available' ? 'Download update' : s === 'ready' ? 'Restart & update' : 'Check for updates'; act.disabled = s === 'checking' || s === 'downloading'; }
}
function updAction() {
  const A = window.chartproApp; if (!A) return;
  if (Upd.state === 'available') { Upd.state = 'downloading'; Upd.percent = 0; renderUpd(); A.downloadUpdate(); }
  else if (Upd.state === 'ready') A.installUpdate();
  else if (Upd.state !== 'checking' && Upd.state !== 'downloading') { Upd.manual = true; A.checkUpdate(); }
}
if (window.chartproApp) {
  const A = window.chartproApp;
  const top = $('#setBtn');
  const b = document.createElement('button'); b.id = 'updBtn'; b.className = 'tb upd hidden'; b.onclick = updAction; top.parentNode.insertBefore(b, top);
  A.onUpdate(d => {
    if (d.ev === 'checking') Upd.state = 'checking';
    if (d.ev === 'none') { Upd.state = 'none'; if (Upd.manual) toast('ChartPro is up to date (v' + APP_VERSION + ')', 's'); }
    if (d.ev === 'available') { Upd.state = 'available'; Upd.version = d.version; toast(`New ChartPro version ${d.version} is available — click "Update" at the top`, 's'); }
    if (d.ev === 'progress') { Upd.state = 'downloading'; Upd.percent = d.percent || 0; }
    if (d.ev === 'ready') { Upd.state = 'ready'; Upd.version = d.version; toast('Update downloaded — click "Restart to update"', 's'); }
    if (d.ev === 'error') { const was = Upd.state; Upd.state = 'error'; Upd.msg = d.message; if (Upd.manual || was === 'downloading') toast('Update: ' + d.message, 'e'); }
    Upd.manual = Upd.manual && d.ev !== 'none' && d.ev !== 'error' && d.ev !== 'available';
    renderUpd();
  });
  setTimeout(() => A.checkUpdate(), 4000);
  setInterval(() => { if (Upd.state === 'idle' || Upd.state === 'none' || Upd.state === 'error') A.checkUpdate(); }, 3 * 3600 * 1000);
  // add an "App & updates" section to Settings
  const _openSettings = openSettings;
  openSettings = function () {
    _openSettings();
    const box = document.createElement('div');
    box.innerHTML = `<hr style="border:0;border-top:1px solid var(--bd);margin:16px 0"><h4 style="margin:4px 0">ChartPro app · version ${esc(APP_VERSION)}</h4>
      <p class="note">Updates come from GitHub automatically. When a new version is published you'll see an "Update" button at the top — no need to download or install again.</p>
      <div class="note" id="updStat" style="margin:6px 0"></div><button class="btn" id="updAct">Check for updates</button>`;
    $('#mBody .mbody').appendChild(box); $('#updAct').onclick = updAction; renderUpd();
  };
  $('#setBtn').onclick = openSettings;
}
