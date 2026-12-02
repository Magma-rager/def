import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { _electron } from 'playwright';
import { enterMenu } from '../tools/lib/enter-menu.mjs';

const [executable, dirname = 'desktop/out/pc-verification'] = process.argv.slice(2);
if (!executable) throw Error('Pass the packaged executable');
const out = path.resolve(dirname);
await fs.mkdir(out, { recursive: true });
const userData = await fs.mkdtemp(path.join(os.tmpdir(), 'sb-pc-'));
await fs.writeFile(path.join(userData, 'display.json'), '{"mode":"bad","resolution":"40x20","scale":20}');
const launch = () => _electron.launch({ executablePath: path.resolve(executable), args: [`--user-data-dir=${userData}`] });
let app = await launch();
const errors = [];
const report = [];
let failure = null;
const step = (label) => { console.log('PASS', label); report.push(label); };
const byText = (page, name) => page.getByRole('button', { name, exact: true });
try {
  let p = await app.firstWindow();
  p.on('pageerror', e => errors.push(e.message));
  const skipIntro = p.getByRole('button', { name: 'Skip intro', exact: true });
  await skipIntro.waitFor();
  await p.screenshot({ path: path.join(out, 'startup.png') });
  if (await skipIntro.isVisible()) await p.keyboard.press('Escape');
  await p.locator('.startup-brand').waitFor({ state: 'detached' });
  const entry = p.getByRole('button', { name: 'Press Start', exact: true });
  await entry.waitFor();
  assert.equal(await p.locator('.title-menu').isVisible(), false);
  await p.keyboard.press('KeyA');
  await p.locator('.title-menu').waitFor();
  assert.equal(await p.locator('html').getAttribute('lang'), 'en');
  for (const [width, height] of [[1280,720],[1366,768],[1920,1080],[2560,1440],[3440,1440]]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => document.fonts.ready);
    const fits = await p.locator('.title-inner').evaluate((panel) => {
      const area = panel.getBoundingClientRect();
      return Array.from(panel.querySelectorAll('.logo span')).every((segment) => {
        const word = segment.getBoundingClientRect();
        return word.left >= area.left && word.right <= area.right;
      });
    });
    assert.ok(fits, `title contained at ${width} × ${height}`);
  }
  await p.setViewportSize({ width: 1180, height: 780 });
  step('Startup skip, English default and title containment through ultrawide');

  assert.deepEqual(await p.evaluate(() => window.signalBreakDesktop.getDisplay()), { mode: 'windowed', resolution: 'auto', scale: 1 });
  step('Invalid persistent display preferences recover to safe defaults');
  await byText(p, 'Settings').click();
  await byText(p, 'Keyboard controls').click();
  const binding = p.locator('[data-bind="heroC"]');
  await binding.click();
  await p.keyboard.press('KeyQ');
  await p.getByRole('status').filter({ hasText: 'Already bound' }).waitFor();
  await p.keyboard.press('KeyZ');
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('signalbreak.settings.v1')).bindings.heroC), 'KeyZ');
  await p.locator('.pc-settings').getByRole('button', { name:'Done', exact:true }).click();
  await byText(p, 'Display').click();
  for (const mode of ['borderless','fullscreen','windowed']) {
    await p.locator('#pc-mode').selectOption(mode);
    if (mode === 'windowed') await p.locator('#pc-resolution').selectOption('1280x720');
    await p.locator('#pc-scale').selectOption('1.15');
    await byText(p, 'Apply display settings').click();
    await p.getByText('Display settings saved.', { exact: true }).waitFor();
    assert.equal((await p.evaluate(() => window.signalBreakDesktop.getDisplay())).mode, mode);
    assert.equal(await p.evaluate(() => document.documentElement.classList.contains('pc-windowed')), mode === 'windowed');
    assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.getZoomFactor()), 1.15);
  }
  step('Windowed, borderless, fullscreen and interface scale apply through visible controls');
  await p.locator('.pc-settings').getByRole('button', { name:'Done', exact:true }).click();
  await byText(p, 'Done').click();
  await p.evaluate(() => { window.__sb.settings.hints = false; window.__sb.saveSettings(); });
  await byText(p, 'New Run').click(); await byText(p, 'Begin').click();
  await p.locator('.dlg-skip').first().click();
  await p.locator('.map-node.avail').first().click(); await byText(p, 'Travel').click();
  await p.locator('.battle .hand .card:not(.leaving)').first().waitFor();
  await p.waitForFunction(() => window.__sb.desktopInactive === false, null, { timeout: 6000 });
  const starter = () => p.evaluate(() => window.__sb.battle.combat.starter());
  await p.keyboard.press('KeyZ'); assert.equal(await starter(), 'C');
  const firstSlot = p.locator('.battle .hand .slot').filter({ has: p.locator('.card:not(.leaving)') }).first();
  assert.equal(await p.locator('.hand-store, .ctl.cash').count(), 0);
  const toStore = await firstSlot.locator('.card:not(.leaving)').boundingBox();
  await p.mouse.click(toStore.x + toStore.width / 2, toStore.y + toStore.height / 2, { button: 'middle' });
  assert.equal(await p.evaluate(() => window.__sb.battle.combat.reserve.length), 1);
  assert.deepEqual(await p.evaluate(() => {
    const c = window.__sb.battle.combat;
    return [c.t, c.stats.churns, c.queue.length];
  }), [0, 0, 0]);
  const churnCount = () => p.evaluate(() => window.__sb.battle.combat.stats.churns);
  const preChurn = await churnCount();
  const card = firstSlot.locator('.card:not(.leaving)').first();
  const bounds = await card.boundingBox();
  assert.ok(bounds);
  await p.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, { button: 'right' });
  assert.equal(await churnCount(), preChurn + 1);
  assert.equal(await p.locator('.card-actions, .card-detail').count(), 0);
  await p.keyboard.press('KeyI');
  await p.locator('.enemy-detail').waitFor();
  await p.keyboard.press('KeyE'); assert.equal(await starter(), 'C');
  await p.locator('.enemy-detail .btn.primary').click();
  step('Remapped hero selection, modal shortcut guard, middle-click Reserve and right-click Churn');
  // Fixture opens all four Reserve slots and fills them with actual card instances for each direct-key check.
  for (const [i, key] of [[2, 'Digit9'], [3, 'Digit0']]) {
    const uid = await p.evaluate((i) => {
      const b = window.__sb.battle, c = b.combat;
      if (c.combo) c.finishCombo('forced');
      c.phase = 'PRE';
      for (const hero of Object.values(c.heroes)) hero.recoverUntil = 0;
      c.relics.add('spare_pockets'); c.mutations.add('deep_pockets');
      const cards = [...c.cards].filter(([, inst]) => c.def(inst.uid)?.id === 'scrapline' || c.categoryOf(inst.uid) === 'basic').slice(0, 4).map(([id]) => id);
      c.reserve = cards;
      c.hand = c.hand.map(id => cards.includes(id) ? null : id);
      c.draw = c.draw.filter(id => !cards.includes(id));
      c.discard = c.discard.filter(id => !cards.includes(id));
      if (!c.check(cards[i]).ok) throw Error(JSON.stringify(c.check(cards[i])));
      b.updateHud(true);
      return cards[i];
    }, i);
    assert.ok(uid);
    await p.keyboard.press(key);
    await p.waitForFunction((id) => !window.__sb.battle.combat.reserve.includes(id), uid);
    await p.evaluate(() => { const c = window.__sb.battle.combat; for (let i=0;i<12 && c.executing;i++) c.update(.1); });
  }
  step('Reserve slots three and four execute their directly bound cards');
  const t = await p.evaluate(() => window.__sb.battle.combat.t);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].minimize());
  await p.waitForFunction(() => window.__sb.desktopInactive);
  await p.waitForTimeout(350);
  assert.ok((await p.evaluate(() => window.__sb.battle.combat.t)) - t < .20);
  await app.evaluate(({ BrowserWindow }) => { const win = BrowserWindow.getAllWindows()[0]; win.restore(); win.focus(); });
  await p.waitForFunction(() => !window.__sb.desktopInactive);
  assert.equal(await p.evaluate(() => window.__sb.paused), true);
  step('Native minimize freezes combat and restore requires explicit resume');
  await byText(p, 'Resume').click();
  await p.reload();
  await enterMenu(p);
  await byText(p, 'Continue').click();
  const ready = byText(p, 'Ready to fight');
  await ready.waitFor();
  await p.waitForFunction(() => !window.__sb.desktopInactive);
  await ready.click();
  const countdownState = () => p.evaluate(() => {
    const b = window.__sb.battle;
    return [b.resumeStage, b.countdown, b.combat.t, b.combat.stats.cardsPlayed];
  });
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].minimize());
  await p.waitForFunction(() => window.__sb.desktopInactive);
  const frozen = await countdownState();
  assert.equal(frozen[0], 'countdown');
  await p.waitForTimeout(500);
  assert.deepEqual(await countdownState(), frozen);
  await app.evaluate(({ BrowserWindow }) => { const win = BrowserWindow.getAllWindows()[0]; win.restore(); win.focus(); });
  await p.waitForFunction(() => !window.__sb.desktopInactive);
  await byText(p, 'Resume').click();
  await p.locator('.battle-phase[data-stage="fight"]').waitFor();
  assert.equal((await countdownState())[3], 0);
  step('Restoring an encounter starts a protected countdown that pauses across native minimize');
  for (const [width,height,scale] of [[1280,720,1],[1366,768,1],[1920,1080,1],[2560,1440,1],[3440,1440,1],[1366,768,2]]) {
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Emulation.setDeviceMetricsOverride',{ width,height,deviceScaleFactor:scale,mobile:false });
    await p.waitForTimeout(130);
    assert.ok(await p.locator('.battle .hand .card').first().isVisible());
    await p.screenshot({ path: path.join(out, `pc-${width}x${height}@${scale}.jpg`), quality: 75 });
    await cdp.detach();
  }
  step('Renderer exercised six PC viewport/DPI profiles');
  await byText(p, 'Pause').click(); await byText(p, 'Settings').click(); await byText(p, 'Keyboard controls').click();
  await byText(p, 'Reset shortcuts').click();
  assert.equal(await p.evaluate(() => window.__sb.keys.heroC), 'KeyW');
  const closed = app.waitForEvent('close');
  await app.evaluate(({ app }) => app.exit(0)).catch(() => {});
  await closed;
  app = await launch(); p = await app.firstWindow(); await enterMenu(p);
  assert.deepEqual(await p.evaluate(() => window.signalBreakDesktop.getDisplay()), { mode: 'windowed', resolution: '1280x720', scale: 1.15 });
  assert.equal(await p.evaluate(() => window.__sb.keys.heroC), 'KeyW');
  assert.deepEqual(errors, []);
  step('Display preferences and reset bindings survive process relaunch');
} catch (error) {
  failure = error.stack || error.message;
  throw error;
} finally {
  await app.evaluate(({ app }) => app.exit(0)).catch(() => {});
  await fs.writeFile(path.join(out,'checks.json'), JSON.stringify({ report, errors, failure },null,2));
  await fs.rm(userData, { recursive:true, force:true, maxRetries:5, retryDelay:200 });
}
