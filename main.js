// ChartPro desktop app (Electron main process)
const { app, BrowserWindow, ipcMain, shell, session } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

// Market-data hosts that don't send CORS headers for desktop pages.
// The app adds them so charts load directly — no local server needed for crypto.
const MARKET_HOSTS = ['api.binance.com', 'data-api.binance.vision', 'api1.binance.com', 'api3.binance.com',
  'api.bybit.com', 'www.okx.com', 'api.exchange.coinbase.com', 'query1.finance.yahoo.com', 'query2.finance.yahoo.com'];

let win = null;
// look like a normal Chrome browser to data providers
app.userAgentFallback = app.userAgentFallback.replace(/ Electron\/\S+/, '').replace(/ chartpro\/\S+/i, '');

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 600,
    backgroundColor: '#131722', title: 'ChartPro', autoHideMenuBar: true, show: false,
    icon: path.join(__dirname, 'app', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.removeMenu();
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadFile(path.join(__dirname, 'app', 'ChartPro.html'));
  // links open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  // F12 developer tools, F5 reload
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F12') win.webContents.toggleDevTools();
    if (i.key === 'F5') win.webContents.reload();
  });
}

app.whenReady().then(() => {
  session.defaultSession.webRequest.onHeadersReceived({ urls: MARKET_HOSTS.map(h => `https://${h}/*`) }, (d, cb) => {
    const h = d.responseHeaders || {};
    for (const k of Object.keys(h)) if (k.toLowerCase().startsWith('access-control-allow-')) delete h[k];
    h['Access-Control-Allow-Origin'] = ['*'];
    cb({ responseHeaders: h });
  });
  // MetaApi (broker charts): make sure the desktop page may call it
  session.defaultSession.webRequest.onHeadersReceived({ urls: ['https://*.agiliumtrade.ai/*'] }, (d, cb) => {
    const h = d.responseHeaders || {};
    for (const k of Object.keys(h)) if (k.toLowerCase().startsWith('access-control-allow-')) delete h[k];
    h['Access-Control-Allow-Origin'] = ['*']; h['Access-Control-Allow-Headers'] = ['auth-token, content-type']; h['Access-Control-Allow-Methods'] = ['GET, POST, OPTIONS'];
    cb({ responseHeaders: h, statusLine: d.method === 'OPTIONS' ? 'HTTP/1.1 204 No Content' : d.statusLine });
  });
  createWindow();
  setupUpdater();
});
app.on('window-all-closed', () => app.quit());

// ------------------------------------------------------------ in-app updates from GitHub Releases
function send(ev, data) { if (win && !win.isDestroyed()) win.webContents.send('update', { ev, ...data }); }
function setupUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => send('checking'));
  autoUpdater.on('update-available', i => send('available', { version: i.version, notes: typeof i.releaseNotes === 'string' ? i.releaseNotes : '' }));
  autoUpdater.on('update-not-available', i => send('none', { version: i.version }));
  autoUpdater.on('download-progress', p => send('progress', { percent: p.percent, speed: p.bytesPerSecond }));
  autoUpdater.on('update-downloaded', i => send('ready', { version: i.version }));
  autoUpdater.on('error', e => send('error', { message: String(e && e.message || e).split('\n')[0] }));
}
ipcMain.handle('app-version', () => app.getVersion());
ipcMain.handle('update-check', async () => {
  if (!app.isPackaged) { send('error', { message: 'Updates work only in the installed app' }); return; }
  try { await autoUpdater.checkForUpdates(); } catch (e) { send('error', { message: String(e.message || e).split('\n')[0] }); }
});
ipcMain.handle('update-download', async () => { try { await autoUpdater.downloadUpdate(); } catch (e) { send('error', { message: String(e.message || e).split('\n')[0] }); } });
ipcMain.handle('update-install', () => { setImmediate(() => autoUpdater.quitAndInstall(false, true)); });
ipcMain.handle('open-folder', () => shell.openPath(process.resourcesPath));
