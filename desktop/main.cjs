const { app, BrowserWindow, dialog, ipcMain, powerMonitor, protocol, screen, session } = require('electron');
const fs = require('node:fs/promises');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { normalizeDisplay, windowedBounds } = require('./display.cjs');
const { steamBridge } = require('./steam.cjs');
const achievements = new Set(require('./steam-achievements.json'));

const GAME_URL = 'signalbreak://game/index.html';
const MAX_SAVE_BYTES = 2 * 1024 * 1024;
const filters = [{ name: 'SignalBreak save', extensions: ['json'] }];
app.setName('SignalBreak');
app.setAppUserModelId('io.github.magma-rager.signalbreak');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
protocol.registerSchemesAsPrivileged([
  { scheme: 'signalbreak', privileges: { standard: true, secure: true } },
]);

let steamApp;
let steamSdk;
try {
  const config = JSON.parse(readFileSync(path.join(process.resourcesPath, 'steam.json'), 'utf8'));
  if (process.platform === 'win32' && Number.isSafeInteger(config.appId) && config.appId > 0 && config.appId <= 0xffffffff) {
    steamSdk = require(path.join(process.resourcesPath, 'steamworks', 'index.js'));
    steamApp = config.appId;
    if (config.overlay === true) steamSdk.electronEnableSteamOverlay(true);
  }
} catch { /* Optional storefront integration. */ }

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.whenReady().then(start).catch((error) => {
    dialog.showErrorBox('SIGNAL//BREAK', `The local game could not start.\n${error.message}`);
    app.exit(1);
  });
}

async function start() {
  let client;
  try { if (steamApp) client = steamSdk.init(steamApp); } catch { /* Standalone progression works offline. */ }
  const steam = steamBridge(client, achievements);
  const html = await fs.readFile(path.join(__dirname, 'game.html'));
  const storage = session.defaultSession;
  protocol.handle('signalbreak', (request) => request.url === GAME_URL && request.method === 'GET'
    ? new Response(html, { headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    } })
    : new Response(null, { status: 404 }));
  storage.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (_details, respond) => respond({ cancel: true }));
  storage.setPermissionRequestHandler((_sender, _permission, reply) => reply(false));
  storage.setPermissionCheckHandler(() => false);

  const window = new BrowserWindow({
    title: 'SIGNAL//BREAK', width: 1200, height: 820, minWidth: 640, minHeight: 400, frame: false,
    backgroundColor: '#1c1018', autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true, contextIsolation: true, nodeIntegration: false,
    },
  });
  window.removeMenu();
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => { if (url !== GAME_URL) event.preventDefault(); });
  window.webContents.on('will-attach-webview', (event) => event.preventDefault());

  let closing = false;
  let usable = false;
  let closePrompt = false;
  const fromGame = (event) => event.sender === window.webContents && event.senderFrame === window.webContents.mainFrame &&
    event.senderFrame.url === GAME_URL;
  ipcMain.handle('signalbreak:steam-status', (event) => fromGame(event) && steam.available);
  ipcMain.handle('signalbreak:steam-achievements', (event, ids) => fromGame(event) && steam.sync(ids));
  ipcMain.handle('signalbreak:steam-load', (event) => fromGame(event) ? steam.read() : { status: 'unavailable' });
  ipcMain.handle('signalbreak:steam-write', (event, text, token) => fromGame(event) ? steam.write(text, token) : 'unavailable');
  const displayFile = path.join(app.getPath('userData'), 'display.json');
  let display = normalizeDisplay();
  try { display = normalizeDisplay(JSON.parse(await fs.readFile(displayFile, 'utf8'))); } catch { /* defaults */ }
  let sleeping = false;
  let transitioning = false;
  const active = () => !sleeping && !transitioning && !window.isMinimized() && window.isFocused();
  const lifecycle = () => {
    if (usable && !window.isDestroyed()) window.webContents.send('signalbreak:active', active());
  };
  function applyDisplay() {
    const monitor = screen.getDisplayMatching(window.getBounds());
    if (window.isFullScreen() && display.mode !== 'fullscreen') window.setFullScreen(false);
    if (window.isMaximized()) window.unmaximize();
    window.setResizable(display.mode === 'windowed');
    window.setMinimumSize(display.mode === 'windowed' ? Math.min(640, monitor.workArea.width) : 1,
      display.mode === 'windowed' ? Math.min(400, monitor.workArea.height) : 1);
    if (display.mode === 'fullscreen') window.setFullScreen(true);
    else window.setBounds(display.mode === 'borderless' ? monitor.bounds : windowedBounds(display, monitor.workArea));
    window.webContents.setZoomFactor(display.scale);
  }
  applyDisplay();
  for (const event of ['blur', 'focus', 'minimize', 'restore', 'hide', 'show', 'enter-full-screen', 'leave-full-screen']) window.on(event, lifecycle);
  powerMonitor.on('suspend', () => { sleeping = true; lifecycle(); });
  powerMonitor.on('resume', () => { sleeping = false; lifecycle(); });
  screen.on('display-removed', () => { if (!window.isDestroyed()) applyDisplay(); });
  ipcMain.handle('signalbreak:get-display', (event) => fromGame(event) ? display : null);
  ipcMain.handle('signalbreak:set-display', async (event, input) => {
    if (!fromGame(event) || transitioning) return { ok: false };
    transitioning = true;
    lifecycle();
    const previous = display;
    const temporary = `${displayFile}.tmp`;
    try {
      const next = normalizeDisplay(input);
      await fs.writeFile(temporary, JSON.stringify(next), { flush: true });
      display = next;
      applyDisplay();
      await fs.rename(temporary, displayFile);
      return { ok: true, settings: display };
    } catch {
      display = previous;
      applyDisplay();
      return { ok: false };
    } finally { transitioning = false; lifecycle(); }
  });
  ipcMain.on('signalbreak:window-action', (event, action) => {
    if (!fromGame(event)) return;
    if (action === 'minimize') window.minimize();
    if (action === 'maximize' && display.mode === 'windowed') window.isMaximized() ? window.unmaximize() : window.maximize();
    if (action === 'close') window.close();
  });
  function finishClose() {
    storage.flushStorageData();
    closing = true;
    app.quit();
  }
  ipcMain.on('signalbreak:ready', (event) => { if (fromGame(event)) { usable = true; lifecycle(); } });
  ipcMain.on('signalbreak:quit', (event) => { if (fromGame(event)) finishClose(); });
  window.webContents.on('render-process-gone', () => { usable = false; });
  window.on('unresponsive', () => { usable = false; });
  window.on('responsive', () => { usable = true; });
  window.on('close', (event) => {
    if (closing) return;
    event.preventDefault();
    if (usable) {
      window.webContents.send('signalbreak:close-requested');
    } else if (!closePrompt) {
      closePrompt = true;
      dialog.showMessageBox(window, {
        type: 'warning', buttons: ['Keep open', 'Close'], defaultId: 0, cancelId: 0,
        message: 'The game window is unavailable. Close and keep the last saved checkpoint?',
      }).then(({ response }) => { if (response === 1) finishClose(); }).finally(() => { closePrompt = false; });
    }
  });
  ipcMain.handle('signalbreak:read-save', async (event) => {
    if (!fromGame(event)) return { error: true };
    const { canceled, filePaths } = await dialog.showOpenDialog(window, { filters, properties: ['openFile'] });
    if (canceled) return {};
    try {
      const file = await fs.open(filePaths[0], 'r');
      try {
        const stat = await file.stat();
        if (!stat.isFile() || stat.size > MAX_SAVE_BYTES) return { error: true };
        const buffer = Buffer.alloc(MAX_SAVE_BYTES + 1);
        let offset = 0;
        while (offset < buffer.length) {
          const { bytesRead } = await file.read(buffer, offset, buffer.length - offset);
          if (!bytesRead) break;
          offset += bytesRead;
        }
        return offset > MAX_SAVE_BYTES ? { error: true } : { text: buffer.toString('utf8', 0, offset) };
      } finally { await file.close(); }
    } catch { return { error: true }; }
  });
  ipcMain.handle('signalbreak:write-save', async (event, text) => {
    if (!fromGame(event) || typeof text !== 'string' || Buffer.byteLength(text) > MAX_SAVE_BYTES) return { error: true };
    const { canceled, filePath } = await dialog.showSaveDialog(window, { filters, defaultPath: 'SignalBreak-save.json' });
    if (canceled) return {};
    // Write next to the target, so cancellation, errors or interruption leave an earlier export intact.
    let temporary;
    try {
      temporary = await fs.mkdtemp(path.join(path.dirname(filePath), '.signalbreak-export-'));
      const staged = path.join(temporary, 'save.json');
      await fs.writeFile(staged, text, { flush: true });
      await fs.rename(staged, filePath);
      return { saved: true };
    } catch { return { error: true }; }
    finally { if (temporary) await fs.rm(temporary, { recursive: true, force: true }).catch(() => {}); }
  });
  await window.loadURL(GAME_URL);
}

app.on('window-all-closed', () => app.quit());
