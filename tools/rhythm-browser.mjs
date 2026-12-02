// Timed evidence from the packaged web games. The hand, enemy stamina and Recovery
// assignments are controlled fixtures; all cards and Relays are committed by click.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { enterMenu } from './lib/enter-menu.mjs';
import { chromium } from '../desktop/node_modules/playwright/index.mjs';

const [previous, candidate, out] = process.argv.slice(2);
if (!out) throw Error('Usage: node tools/rhythm-browser.mjs <0.2.21 URL> <0.2.22 URL> <output directory>');
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.SB_BROWSER_BIN ? { executablePath: process.env.SB_BROWSER_BIN } : {});
const rows = [];
try {
  for (const [label, url] of [['baseline', previous], ['candidate', candidate]]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(url);
    await enterMenu(page);
    const button = (name) => page.getByRole('button', { name, exact: true });
    await page.evaluate(() => { window.__sb.settings.hints = false; window.__sb.saveSettings(); });
    await button('New Run').click();
    await button('Begin').click();
    await page.locator('.dlg-skip').first().click();
    await page.locator('.map-node.avail').first().click();
    await button('Travel').click();
    await page.waitForFunction(() => window.__sb.battle?.combat);
    const ids = await page.evaluate((label) => {
      const { combat: c, view } = window.__sb.battle;
      const order = ['scrapline', 'rivet_jab', 'piston_strike', 'scrapfall', 'scrapline_b', 'thermal_lance'];
      const cards = [...c.cards.keys()];
      c.hand = order.map((id) => cards.find((uid) => c.def(uid).id === id));
      c.draw = cards.filter((uid) => !c.hand.includes(uid));
      c.momentum = 4;
      for (const foe of c.enemies) {
        foe.hp = foe.maxHp = 1200;
        foe.atb = .68;
      }
      window.timing = [];
      const start = performance.now();
      const log = (type, extra = {}) => window.timing.push({ type, wallMs: Math.round(performance.now() - start),
        gameMs: Math.round(c.t * 1000), ...extra });
      const emit = c.emit.bind(c);
      c.emit = (event) => {
        if (['act','commit','execResolve','hit','draw','execEnd','enemyAct','partyHit','relayStart','relay','comboEnd'].includes(event.type)) {
          log(event.type, { id: event.id, uid: event.uid, contact: event.at, duration: event.dur, kind: event.kind,
            mode: event.mode, automatic: event.automatic, actor: event.who, roots: Object.fromEntries(Object.entries(view.actors).map(([id, actor]) => [id, actor.rootFrac])) });
        }
        return emit(event);
      };
      window.markTiming = (type) => log(type, { atb: c.enemies[0].atb, hand: c.hand.slice(), opening: c.opening, aftermath: c.aftermath });
      window.markTiming(`${label}-started`);
      return c.hand.slice();
    }, label);
    await page.waitForTimeout(600);
    await page.evaluate(() => window.markTiming('prepared'));
    await page.screenshot({ path: path.join(out, `${label}-prepared.png`) });
    const play = async (slot) => {
      const card = page.locator(`.hand .card[data-uid="${ids[slot]}"]`);
      await card.waitFor();
      const box = await card.boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    };
    for (const slot of [0, 1, 2]) await play(slot);
    await page.waitForFunction(() => window.__sb.battle.combat.stats.cardsPlayed >= 2);
    await play(3);
    await page.waitForFunction(() => window.__sb.battle.combat.executing?.cmd.category === 'arte');
    await page.screenshot({ path: path.join(out, `${label}-arte-windup.png`) });
    await page.waitForFunction(() => window.__sb.battle.combat.stats.cardsPlayed >= 4);
    await page.evaluate(() => window.markTiming('arte-effect-landed'));
    await page.screenshot({ path: path.join(out, `${label}-arte-contact.png`) });
    await page.locator('.hero-btn[data-hero="C"]').click();
    await play(4);
    await page.waitForFunction(() => window.__sb.battle.combat.stats.cardsPlayed >= 5);
    const trace = await page.evaluate(() => window.timing.slice());
    assert.ok(trace.some((item) => item.type === 'enemyAct'));
    assert.ok(trace.some((item) => item.type === 'partyHit' && trace.some((e) => e.type === 'enemyAct' && e.gameMs === item.gameMs)));
    assert.ok(trace.some((item) => item.type === 'relay'));
    const arts = trace.find((item) => item.type === 'act' && item.actor === 'V' && item.duration > (label === 'candidate' ? 1.14 : .6));
    if (label === 'candidate') assert.equal(arts.duration, 1.8);
    const prep = trace.find((e) => e.type === 'prepared');
    if (label === 'candidate') {
      assert.equal(prep.gameMs, 0);
      assert.equal(prep.atb, trace[0].atb);
      assert.ok(trace.filter((e) => e.type === 'execResolve').every((e) => Math.abs(e.roots.V) < .001));
    }
    rows.push({ label, viewport: '1280x720', trace });
    await page.close();
  }
  await fs.writeFile(path.join(out, 'timing.json'), JSON.stringify(rows, null, 2));
  console.log('Packaged baseline and candidate traces captured through contact, replacement and Relay.');
} finally {
  await browser.close();
}
