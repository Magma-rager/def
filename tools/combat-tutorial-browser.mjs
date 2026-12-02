// Packaged first-battle onboarding. The starter hand order and durable foes are fixtures.
// Every action and confirmation is a real touchscreen input.
import assert from 'node:assert/strict';
import { chromium } from '../desktop/node_modules/playwright/index.mjs';
import { RU } from '../src/i18n/ru.js';

const url = process.argv[2] || 'http://127.0.0.1:8381/index.html';
const b = await chromium.launch(process.env.SB_BROWSER_BIN ? { executablePath: process.env.SB_BROWSER_BIN } : {});
try {
  for (const [lang, width, height] of [['en', 844, 390], ['ru', 667, 375]]) {
    const p = await b.newPage({ viewport: { width, height }, hasTouch: true });
    await p.addInitScript((lang) => localStorage.setItem('signalbreak.settings.v1', JSON.stringify({ lang })), lang);
    await p.goto(url);
    const text = (value) => lang === 'ru' ? RU.ui[value] || value : value;
    const button = (name) => p.getByRole('button', { name: text(name), exact: true });
    await p.locator('.title-entry').tap();
    await button('New Run').tap();
    await button('Begin').tap();
    await p.locator('.dlg-skip').first().tap();
    await p.locator('.map-node.avail').first().tap();
    await button('Travel').tap();
    const prompt = p.locator('.tut-layer:not([hidden])[data-lesson="attack"]');
    await prompt.waitFor();
    const moments = await p.evaluate(() => {
      const { battle } = window.__sb;
      const c = battle.combat;
      const ids = ['scrapline','rivet_jab','scrapfall','piston_strike','mend_circuit','salvage'];
      const all = [...c.cards.keys()];
      c.hand = ids.map((id) => all.find((uid) => c.def(uid).id === id));
      c.draw = all.filter((uid) => !c.hand.includes(uid));
      c.momentum = 4;
      for (const foe of c.enemies) { foe.hp = foe.maxHp = 1600; foe.atb = .12; }
      battle.updateHud(true);
      window.tutorialTimeline = [];
      function record() {
        if (window.__sb.battle !== battle) return;
        const key = battle.contextHint?.lesson.key || battle.lessonOpen;
        if (window.tutorialTimeline.at(-1)?.key !== key) window.tutorialTimeline.push({ key,
          cards: c.combo?.cards.length || 0, artes: c.stats.artes, game: c.t, paused: window.__sb.paused });
        requestAnimationFrame(record);
      }
      record();
      return c.hand.slice();
    });
    const waitFor = (key) => p.waitForFunction((wanted) => window.tutorialTimeline.some((x) => x.key === wanted), key, { timeout: 5000 });
    const play = (slot) => p.locator(`.hand .card:not(.leaving)[data-uid="${moments[slot]}"]`).tap();
    await p.waitForTimeout(500);
    await prompt.getByRole('button', { name: text('Got it'), exact: true }).tap();
    await play(0);
    await waitFor('ranks');
    await play(1);
    await waitFor('arte');
    await play(2);
    await waitFor('finish');
    const log = await p.evaluate(() => window.tutorialTimeline);
    assert.deepEqual(log.find((x) => x.key === 'attack'), { key: 'attack', cards: 0, artes: 0, game: 0, paused: true });
    assert.deepEqual(log.filter((x) => ['ranks', 'arte', 'finish'].includes(x.key)).map((x) => [x.key, x.cards, x.artes, x.paused]),
      [['ranks', 1, 0, false], ['arte', 2, 0, false], ['finish', 3, 1, false]]);
    assert.ok(log.find((x) => x.key === 'arte').game < 3, 'the expired rank hint does not delay the Arte lesson until the end of Flow');
    console.log(lang, `${width}x${height}`, JSON.stringify(log));
    await p.close();
  }
} finally {
  await b.close();
}
