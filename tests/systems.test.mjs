// Direct assertions for systems previously covered only indirectly (soak tests, simulations, screenshots).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat, RULES } from '../src/engine/combat.js';
import { Run } from '../src/engine/run.js';
import { STARTER_DECK } from '../src/data/cards.js';
import { defaultMeta } from '../src/engine/save.js';
import { canStartWith, settleRun } from '../src/engine/progression.js';
import { VERSION } from '../src/version.js';
import { EVENT_MAP } from '../src/data/events.js';
import fs from 'node:fs';

const PARTY = [{ id: 'V', hp: 300, maxHp: 300 }, { id: 'C', hp: 300, maxHp: 300 }, { id: 'S', hp: 300, maxHp: 300 }];
function mk(ids = STARTER_DECK, enemies = ['foundry_warden'], extra = {}) {
  const c = new Combat({ deck: ids.map((s, i) => (typeof s === 'string' ? { uid: `t${i}`, id: s } : { uid: `t${i}`, ...s })), party: PARTY.map((p) => ({ ...p })), enemies, seed: 9, act: 1, ...extra });
  for (const e of c.enemies) e.atb = -1000;
  return c;
}
const legal = (c, cat) => [...c.hand, ...c.reserve].find((u) => u && c.check(u).ok && (!cat || c.categoryOf(u) === cat));
// commands execute over time (Phase 5)
const settle = (c) => { for (let i = 0; i < 1200 && (c.executing || c.queue.length); i++) c.update(1 / 60); };

test('Momentum: 3 buys Flow (within cap) and 3 buys +8 Guard', () => {
  const c = mk();
  c.momentum = 6;
  c.playCard(legal(c, 'basic'));
  const d0 = c.combo.deadline;
  assert.ok(c.spendMomentumFlow().ok);
  assert.ok(Math.abs(c.combo.deadline - d0 - RULES.FLOW_SPEND) < 1e-9);
  const g0 = c.guard;
  assert.ok(c.spendMomentumGuard().ok);
  assert.equal(c.guard - g0, 8);
  assert.ok(c.momentum <= 2, `${c.momentum}`);
  assert.equal(c.spendMomentumGuard().ok, false, 'not enough Momentum');
});

test('No automatic Relay: a basic attack is performed by the combo\'s hero, whoever "owned" the old card', () => {
  const c = mk(['scrapline', 'hotwire', 'scrapfall']); // Scrapline was Pin's, Hotwire Corvin's in the old catalogue
  c.selectHero('V');
  const byId = (id) => c.hand.find((u) => u && c.def(u).id === id);
  c.playCard(byId('scrapline'));
  settle(c);
  const m0 = c.momentum;
  c.playCard(byId('hotwire'));
  settle(c);
  assert.equal(c.combo.relays, 0);
  assert.deepEqual(c.combo.owners, ['V']);
  assert.ok(c.combo.cards.every((e) => e.owner === 'V'));
  assert.ok(c.momentum >= m0 + 1);
});

test('Scramble flips suits, preserving ranks, the Reserve and Churn charges', () => {
  const c = mk();
  const e = c.enemies[0];
  const uids = c.hand.filter((u) => ['basic', 'arte'].includes(c.categoryOf(u)));
  c.stash(uids.pop());
  const ranks = uids.map((u) => c.effRank(u));
  const suits = uids.map((u) => c.effVariant(u));
  const reserve = c.reserve.slice();
  const ch = c.churn.charges;
  c.scrambleCards(e, 6);
  assert.deepEqual(uids.map((u) => c.effRank(u)), ranks);
  assert.deepEqual(uids.map((u) => c.effVariant(u)), suits.map((v) => v === 'EX' ? 'EX' : v === 'A' ? 'B' : 'A'));
  assert.deepEqual(c.reserve, reserve);
  assert.equal(c.churn.charges, ch);
  for (let i = 0; i < 104; i++) c.update(0.05);
  assert.deepEqual(uids.map((u) => c.effVariant(u)), suits);
  assert.deepEqual(c.verifyZones(), { ok: true });
});

test('Glitch cards: unplayable, Churned for free, removed from the game', () => {
  const c = mk(['scrapline', 'hotwire', 'salvage', 'rethread', 'scrapfall', 'first_rung'], ['the_corruptor']);
  c.addGlitch(c.enemies[0], 3);
  assert.ok(c.churnCard(c.hand.find(Boolean)).ok, 'the next draw comes from the contaminated deck');
  const charges = c.churn.charges;
  const g = c.hand.find((u) => u && c.categoryOf(u) === 'junk');
  assert.ok(g, 'a Glitch reached the hand');
  assert.equal(c.check(g).ok, false);
  assert.ok(c.churnCard(g).ok);
  assert.equal(c.churn.charges, charges, 'free');
  assert.ok(c.exhaust.includes(g));
  assert.deepEqual(c.verifyZones(), { ok: true });
});

test('Guard caps: party Guard stops at 80, enemy Guard at max(30, 50% HP)', () => {
  const c = mk();
  c.addGuard(500);
  assert.equal(c.guard, RULES.GUARD_CAP);
  const e = c.enemies[0];
  c.enemyGuard(e, 99999);
  assert.equal(e.guard, Math.max(30, Math.round(e.maxHp * 0.5)));
});

test('boss preparation refuses Volatile and keeps the chosen deliberate plan', () => {
  const run = Run.create({ seed: 31 });
  run.d.pending = null;
  const boss = run.d.map.nodes.find((n) => n.type === 'boss');
  run.d.position = run.d.map.nodes.find((n) => n.edges.includes(boss.id)).id;
  run.enterNode(boss.id);
  assert.equal(run.chooseBossPrep('volatile'), null);
  assert.equal(run.d.pending.type, 'bossprep');
  assert.ok(run.chooseBossPrep('prepared', 'scout'));
  const setup = run.battleSetup();
  assert.deepEqual(setup.prep, { bossDelay: 4, bossExposed: 6 });
  assert.equal(run.d.bossDecisions[0].planId, 'scout');
});

test('Rest, surgery and cache nodes change persistent run state', () => {
  const run = Run.create({ seed: 41 });
  run.d.hp = 10;
  run.d.pending = { type: 'rest', nodeId: 'x', done: false };
  run.restChoose('recover');
  assert.equal(run.d.hp, 10 + Math.round(run.d.maxHp * 0.3));
  run.d.pending = { type: 'rest', nodeId: 'y', done: false };
  run.restChoose('fortify');
  assert.deepEqual(run.d.prepToken, { startGuard: 12, startMomentum: 2 });
  run.d.pending = { type: 'surgery', nodeId: 'z', ops: 0, grafts: ['spark'] };
  const card = run.d.deck[0];
  assert.ok(run.surgeryApply(card.uid, 'graft:spark').ok);
  assert.equal(run.card(card.uid).graft, 'spark');
  const scrap = run.d.scrap;
  assert.ok(run.surgeryApply(card.uid, 'rankup').ok, 'second op');
  assert.equal(run.d.scrap, scrap - 40);
  assert.equal(run.surgeryApply(card.uid, 'recut').ok, false, 'max two operations');
  run.d.pending = { type: 'treasure', nodeId: 't', relics: ['ladder_rungs', 'twin_dials'], taken: false, scrap: 20 };
  assert.ok(run.treasureTake(1));
  assert.ok(run.d.relics.includes('twin_dials'));
});

test('Museum: an Act I boss kill unlocks a starter relic for later runs', () => {
  const meta = defaultMeta();
  assert.equal(canStartWith(meta, 'stopwatch_gear'), false);
  const run = Run.create({ seed: 51 });
  run.d.bossesDefeated.push('scrap_tyrant');
  settleRun(meta, run, 'defeat');
  assert.equal(canStartWith(meta, 'stopwatch_gear'), true);
  const next = Run.create({ seed: 52, starterRelic: 'stopwatch_gear' });
  assert.ok(next.d.relics.includes('stopwatch_gear'));
});

test('one version number everywhere: package.json, iOS project, in-game text', () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url))).version, VERSION);
  assert.match(fs.readFileSync(new URL('../ios/SignalBreak.swiftpm/Package.swift', import.meta.url), 'utf8'), new RegExp(`displayVersion: "${VERSION.replace(/\./g, '\\.')}"`));
  assert.equal(EVENT_MAP.patch_notes.title, `Patch Notes v${VERSION}`);
});
