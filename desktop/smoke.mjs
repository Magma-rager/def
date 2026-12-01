// Packaged desktop and browser acceptance. A historic profile and the file chooser are
// deterministic fixtures. The export, import, close and resume actions use visible controls.
import { enterMenu } from '../tools/lib/enter-menu.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { _electron, chromium } from 'playwright';
import { RU } from '../src/i18n/ru.js';

const [exe, destination = 'desktop/out/smoke'] = process.argv.slice(2);
if (!exe) throw new Error('Pass the path to the packaged executable.');
const out = path.resolve(destination);
await fs.mkdir(out, { recursive: true });
const data = await fs.mkdtemp(path.join(os.tmpdir(), 'signalbreak-smoke-'));
const fromBrowser = path.join(out, 'browser-save.json');
const fromDesktop = path.join(out, 'desktop-save.json');
const malformed = path.join(out, 'unreadable.json');
const reports = [];
const check = (message, value) => { assert.ok(value, message); reports.push(message); console.log(`PASS ${message}`); };
const button = (page, name, lang = 'en') => page.getByRole('button', { name: lang === 'ru' ? (RU.ui[name] || name) : name, exact: true });
const game = new URL('../dist/index.html', import.meta.url);
const version = await fs.readFile(game, 'utf8');
const fixture = async (name) => JSON.parse(await fs.readFile(new URL(`../tests/fixtures/${name}.json`, import.meta.url), 'utf8'));
const run = await fixture('save-v6-0.2.8-act2');
const meta = await fixture('meta-v2-phase8');
const server = http.createServer((req, res) => {
  if (req.url === '/index.html') res.writeHead(200, { 'Content-Type': 'text/html' }).end(version);
  else res.writeHead(404).end();
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
try {
  const browser = await chromium.launch(process.env.SB_BROWSER_BIN ? { executablePath: process.env.SB_BROWSER_BIN } : {});
  try {
    const page = await browser.newPage();
    await page.addInitScript(({ run, meta }) => {
      localStorage.setItem('signalbreak.run.v3', JSON.stringify(run));
      localStorage.setItem('signalbreak.meta.v1', JSON.stringify(meta));
      localStorage.setItem('signalbreak.settings.v1', JSON.stringify({ lang: 'en', muted: true }));
    }, { run, meta });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await enterMenu(page);
    await button(page, 'Settings').click();
    const downloaded = page.waitForEvent('download');
    await button(page, 'Export save').click();
    await (await downloaded).saveAs(fromBrowser);
    const browserExport = JSON.parse(await fs.readFile(fromBrowser, 'utf8'));
    check('Real browser export contains the historical checkpoint, Museum and settings',
      browserExport.data.run.seed === run.seed && browserExport.data.meta.wins === meta.wins && browserExport.data.settings.muted);
    check('Browser retains its own title and menu', (await button(page, 'Quit to Desktop').count()) === 0);
  } finally { await browser.close(); }
} finally { await new Promise((resolve) => server.close(resolve)); }

await fs.writeFile(malformed, '{"format":"other-game"}');
const launch = () => _electron.launch({ executablePath: path.resolve(exe), cwd: os.tmpdir(), args: [`--user-data-dir=${data}`] });
let app = await launch();
try {
  const errors = [];
  let page = await app.firstWindow();
  page.on('pageerror', (error) => errors.push(error.message));
  await enterMenu(page);
  await page.context().setOffline(true);
  await page.reload();
  await enterMenu(page);
  check('Bundled app runs with network offline and a sandboxed game origin', await page.evaluate(() =>
    !navigator.onLine && location.origin === 'signalbreak://game' && typeof require === 'undefined' &&
    !!window.signalBreakDesktop && !!document.querySelector('canvas')?.getContext('2d')));
  check('Process uses its dedicated profile directory', await app.evaluate(({ app }, target) =>
    app.getName() === 'SignalBreak' && app.getPath('userData') === target, data));
  check('Fresh desktop did not inherit the browser profile', await button(page, 'Continue').count() === 0);
  await button(page, 'Settings').click();
  await app.evaluate(({ dialog }, file) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] });
  }, malformed);
  await button(page, 'Import save').click();
  await page.getByText('This file is not a supported SIGNAL//BREAK save.', { exact: true }).waitFor();
  check('Foreign save is rejected without replacing the profile', await page.evaluate(() => !window.__sb.hasSave()));
  await app.evaluate(({ dialog }, file) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] });
  }, fromBrowser);
  await button(page, 'Import save').click();
  await button(page, 'Cancel').click();
  check('Cancelling import leaves the desktop profile intact', await page.evaluate(() => !window.__sb.hasSave()));
  await button(page, 'Import save').click();
  await Promise.all([page.waitForEvent('load'), button(page, 'Replace save').click()]);
  await enterMenu(page);
  await button(page, 'Continue').waitFor();
  check('Browser import restores the genuine Museum, checkpoint and settings', await page.evaluate(({ run, meta }) =>
    window.__sb.meta.wins === meta.wins && window.__sb.settings.muted &&
    JSON.parse(localStorage.getItem('signalbreak.run.v3')).seed === run.seed, { run, meta }));
  await button(page, 'Settings').click();
  await app.evaluate(({ dialog }, file) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: file });
  }, fromDesktop);
  await button(page, 'Export save').click();
  await page.getByText('Save exported.', { exact: true }).waitFor();
  const saved = JSON.parse(await fs.readFile(fromDesktop, 'utf8'));
  check('Native export writes a transferable file outside the app profile', saved.data.run.seed === run.seed && saved.data.meta.wins === meta.wins);
  await button(page, 'Done').click();
  await button(page, 'Continue').click();
  await page.waitForFunction(() => window.__sb.run?.d.act === 2);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await page.getByRole('heading', { name: 'Quit to Desktop?' }).waitFor();
  await page.screenshot({ path: path.join(out, 'quit-confirmation.png') });
  await button(page, 'Cancel').click();
  check('Cancelled native close keeps the live run open', await page.evaluate((seed) => window.__sb.run?.d.seed === seed, run.seed));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  const closed = app.waitForEvent('close');
  await button(page, 'Save & quit').click();
  await closed;
  app = await launch();
  page = await app.firstWindow();
  await enterMenu(page);
  await page.context().setOffline(true);
  await page.reload();
  await enterMenu(page);
  await button(page, 'Continue').waitFor();
  check('Fresh process loads the saved profile and checkpoint offline', await page.evaluate(({ seed, wins }) =>
    !navigator.onLine && window.__sb.meta.wins === wins && JSON.parse(localStorage.getItem('signalbreak.run.v3')).seed === seed,
    { seed: run.seed, wins: meta.wins }));
  // Verify a change of language and the close entry point on the shipped title screen.
  await page.locator('.lang-switch:not(.inline) [lang="ru"]').click();
  await page.screenshot({ path: path.join(out, 'desktop-title-ru.png') });
  await button(page, 'Quit to Desktop', 'ru').click();
  const quits = app.waitForEvent('close');
  await button(page, 'Save & quit', 'ru').click();
  await quits;
  check('Title Quit to Desktop works in Russian, with no renderer errors', errors.length === 0);
} finally {
  await app.evaluate(({ app }) => app.exit(0)).catch(() => {});
  await fs.rm(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
  await fs.writeFile(path.join(out, 'checks.json'), JSON.stringify(reports, null, 2));
}
