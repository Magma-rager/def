// Test the packaged launch sequence, use normal battle inputs against a controlled
// encounter, and capture the studio cue through the production WebAudio mix.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { RU } from '../src/i18n/ru.js';
import { SCENES } from '../src/data/story.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const [url = 'http://localhost:8371/index.html', out = '/tmp/sb-creative-browser'] = process.argv.slice(2);
const name = (page, label) => page.getByRole('button', { name: label, exact: true });
const shot = (page, file) => page.screenshot({ path: path.join(out, file) });
const browser = await chromium.launch(process.env.SB_BROWSER_BIN ? { executablePath: process.env.SB_BROWSER_BIN } : {});
await fs.mkdir(out, { recursive: true });
const errors = [];
const check = (condition, label) => { assert.ok(condition, label); console.log('PASS', label); };

try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  const splash = page.locator('.startup-brand');
  await splash.waitFor();
  check(await splash.getByRole('img', { name: /Otherturn Games.*Familiar genres/ }).isVisible(),
    'Cold launch opens with the full studio lockup');
  check(!(await page.locator('.title-menu').isVisible()), 'The main menu waits for the title prompt');
  await page.locator('.startup-brand[data-phase="hold"]').waitFor();
  await shot(page, '01-studio.png');
  await name(page, 'Skip intro').click();
  await name(page, 'Press Start').waitFor();
  await page.waitForFunction(() => window.__sb.audio.ctx?.state === 'running' && window.__sb.audio.step > 0);
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.title-inner')).opacity) > 0.99);
  await page.evaluate(() => {
    const audio = window.__sb.audio;
    window.musicAtTitle = { bus: audio.songBus, step: audio.step };
  });
  await shot(page, '02-title.png');
  await page.waitForTimeout(1100);
  check(await name(page, 'Press Start').isVisible() && (await page.locator('.title-menu').count()) === 0,
    'Press Start stays visible and has no hidden menu shortcuts');
  await page.keyboard.press('KeyA');
  await page.locator('.title-menu').waitFor();
  check(await page.evaluate(() => {
    const audio = window.__sb.audio;
    return audio.track === 'title' && audio.songBus === window.musicAtTitle.bus && audio.step >= window.musicAtTitle.step;
  }), 'Keyboard entry continues the same title music');
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.title-menu')).opacity) > 0.99);
  await shot(page, '03-menu.png');
  await name(page, 'About').click();
  check(await page.locator('.about-panel .studio-full svg').isVisible(), 'About presents the studio and slogan');
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.about-panel')).opacity) > 0.99);
  await shot(page, '04-about.png');
  await name(page, 'Back').click();
  await name(page, 'Credits').click();
  check(await page.locator('.credits-roll .studio-vertical svg').count() === 1, 'Credits carry the vertical lockup');
  await name(page, 'Continue').click();
  check(await page.locator('.title-menu').isVisible() && (await splash.count()) === 0 &&
    !(await page.locator('.title-entry').isVisible()), 'Returning to menu bypasses both introductions');

  await page.evaluate(() => { const app = window.__sb; app.settings.hints = false; app.saveSettings(); });
  await name(page, 'New Run').click();
  await name(page, 'Begin').click();
  await page.locator('.dlg-skip').first().click();
  await page.locator('.map-node.avail').first().click();
  await name(page, 'Travel').click();
  await page.waitForFunction(() => window.__sb.battle?.combat);
  await page.waitForTimeout(800);
  check(await page.evaluate(() => window.__sb.battle.combat.t === 0), 'Ordinary encounter waits at protected preparation');
  await page.reload();
  await name(page, 'Press Start').click();
  await name(page, 'Continue').click();
  const ready = name(page, 'Ready to fight');
  await ready.waitFor();
  const combatState = () => page.evaluate(() => {
    const c = window.__sb.battle.combat;
    return { t: c.t, atb: c.enemies.map((e) => e.atb), hand: c.hand, queue: c.queue.length, reserve: c.reserve.length };
  });
  const checkpoint = await combatState();
  await page.keyboard.press('Digit1');
  await page.locator('.hand .card').first().click({ button: 'middle' });
  await page.waitForTimeout(700);
  assert.deepEqual(await combatState(), checkpoint);
  await shot(page, '08-restore-ready.png');
  const countdownAt = Date.now();
  await ready.click();
  const countdown = page.locator('.battle-phase[data-stage="countdown"]');
  for (const n of ['3', '2', '1']) {
    await countdown.filter({ hasText: new RegExp(`^${n}$`) }).waitFor();
    await page.keyboard.press('Digit1');
    assert.deepEqual(await combatState(), checkpoint);
    if (n === '2') await shot(page, '09-restore-countdown.png');
  }
  await page.locator('.battle-phase[data-stage="fight"]').waitFor();
  assert.ok(Date.now() - countdownAt >= 2940);
  const resumed = await combatState();
  assert.ok(resumed.t < .8);
  assert.deepEqual([resumed.hand, resumed.queue, resumed.reserve], [checkpoint.hand, 0, 0]);
  check(true, 'Cold restore waits for readiness, blocks input during 3–2–1, and enters active combat at FIGHT');
  // Keep the first encounter alive for a real two-hero chain. No proof is injected.
  await page.evaluate(() => {
    const c = window.__sb.battle.combat;
    for (const e of c.enemies) { e.hp = 500; e.atb = -60; }
  });
  const playBasic = async () => {
    const uid = await page.evaluate(() => {
      const c = window.__sb.battle.combat;
      return c.hand.find((id) => id && c.categoryOf(id) === 'basic' && c.check(id).ok);
    });
    assert.ok(uid, 'a legal basic in the starter hand');
    await page.locator(`.hand .card[data-uid="${uid}"]`).click();
    await page.waitForFunction(() => !window.__sb.battle.combat.executing);
  };
  await playBasic();
  await page.locator('.hero-btn[data-hero="C"]').click();
  await page.waitForFunction(() => window.__sb.battle.combat.combo?.hero === 'C');
  await playBasic();
  check(!await page.locator('.dialog-layer').count(), 'The played handoff does not stop combat');
  await page.locator('.ctl.cash').click();
  await page.waitForFunction(() => window.__sb.battle?.combat.progress.relayHomage === 1);
  check(!await page.locator('.dialog-layer').count(), 'A completed Relay Combo stays silent until the fight ends');
  await page.evaluate(() => {
    const c = window.__sb.battle.combat;
    for (const e of c.enemies) if (e.alive) { e.hp = 1; e.guard = 0; }
  });
  while (await page.evaluate(() => window.__sb.battle && !window.__sb.battle.ended)) {
    await page.waitForFunction(() => {
      const c = window.__sb.battle.combat;
      return c.result || c.hand.some((id) => id && c.categoryOf(id) === 'basic' && c.check(id).ok);
    });
    if (await page.evaluate(() => !window.__sb.battle?.combat.result)) await playBasic();
  }
  const dialogue = page.getByRole('button', { name: `Granraku. ${SCENES.first_relay[0].text}`, exact: true });
  await dialogue.waitFor();
  check(await page.evaluate(() => !window.__sb.battle && window.__sb.meta.relayHomageSeen),
    'Granraku speaks at the post-battle checkpoint and records it in the profile');
  await page.waitForTimeout(900);
  await shot(page, '05-relay-homage.png');
  await page.reload();
  await name(page, 'Press Start').waitFor();
  check(!(await splash.count()) && (await page.locator('.title-menu').count()) === 0,
    'A full reload requires Press Start even in the same tab');
  await name(page, 'Press Start').click();
  await name(page, 'Continue').click();
  await page.locator('.reward-cards').waitFor();
  check(!(await dialogue.count()) && await page.evaluate(() => window.__sb.meta.relayHomageSeen),
    'Reload and Continue retain the checkpoint without replaying the tribute');

  const touch = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, reducedMotion: 'reduce' });
  await touch.addInitScript(() => localStorage.setItem('signalbreak.settings.v1', JSON.stringify({ lang: 'ru', muted: true })));
  const phone = await touch.newPage();
  phone.on('pageerror', (error) => errors.push(error.message));
  await phone.goto(url);
  await name(phone, RU.ui['Press Start']).waitFor();
  check(await phone.evaluate(() => getComputedStyle(document.querySelector('.title-inner')).animationName === 'none'),
    'Reduced Motion suppresses the title animation');
  await shot(phone, '06-russian-phone-title.png');
  await name(phone, RU.ui['Press Start']).tap();
  await name(phone, RU.ui['About']).tap();
  check(await phone.locator('.about-panel .studio-full svg').isVisible(), 'Russian compact touch menu reaches About');
  check(await phone.evaluate(() => {
    const panel = document.querySelector('.about-panel');
    const mark = panel.querySelector('svg[role="img"]').getBoundingClientRect();
    const rect = panel.getBoundingClientRect();
    const wordmark = panel.querySelector('.logo').getBoundingClientRect();
    const version = panel.querySelector('.cr-version').getBoundingClientRect();
    return Number(getComputedStyle(panel).opacity) > 0.99 && mark.width > 140 &&
      mark.left >= rect.left && mark.right <= rect.right && mark.bottom <= rect.bottom && version.top >= wordmark.bottom;
  }), 'The full lockup fits the visible About panel at 667 × 375');
  await shot(phone, '07-russian-phone-about.png');
  check(await phone.evaluate(() => window.__sb.settings.muted && window.__sb.audio.master?.gain.value === 0),
    'Muted settings silence the audio after input');
  await touch.close();

  const audio = await page.evaluate(async () => {
    const probe = async (muted) => {
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const ctx = new Offline(2, 96000, 48000);
      const mixer = new window.__sb.audio.constructor({ ...window.__sb.settings, muted });
      mixer.connect(ctx);
      mixer.sfx('studio');
      const result = await ctx.startRendering();
      const left = result.getChannelData(0);
      const right = result.getChannelData(1);
      const samples = new Int16Array(left.length * 2);
      let peak = 0, clipped = 0;
      for (let i = 0; i < left.length; i++) {
        peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
        clipped += (Math.abs(left[i]) > 1 ? 1 : 0) + (Math.abs(right[i]) > 1 ? 1 : 0);
        samples[i * 2] = Math.round(Math.max(-1, Math.min(1, left[i])) * 32767);
        samples[i * 2 + 1] = Math.round(Math.max(-1, Math.min(1, right[i])) * 32767);
      }
      return { peak, clipped, samples: muted ? [] : Array.from(samples) };
    };
    const normal = await probe(false);
    const muted = await probe(true);
    return { ...normal, muted: muted.peak };
  });
  check(audio.peak > 0.01 && audio.clipped === 0 && audio.muted === 0, 'Studio cue has measurable output, no clipping and zero output when muted');
  const { samples, ...levels } = audio;
  await fs.writeFile(path.join(out, 'studio-cue.s16le'), Buffer.from(Int16Array.from(samples).buffer));
  await fs.writeFile(path.join(out, 'audio-levels.json'), JSON.stringify(levels, null, 2) + '\n');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
