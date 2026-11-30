import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat, RULES } from '../src/engine/combat.js';
import { Run, SAVE_VERSION } from '../src/engine/run.js';
import { BOSSES, ENEMIES } from '../src/data/enemies.js';
import { ADAPTATIONS } from '../src/data/adaptations.js';
import { adaptName, setLang, volName } from '../src/i18n/index.js';

const fixture = (enemy, options = {}) => new Combat({
  enemies: [enemy], party: ['V', 'C', 'S'].map((id) => ({ id })), hp: 1000, maxHp: 1000, seed: 20,
  deck: ['scrapline', 'rivet_jab', 'piston_strike', 'scrapfall', 'mend_circuit', 'scrapline_b'].map((id, i) => ({ uid: `c${i}`, id })),
  act: ENEMIES[enemy].act, ...options,
});

for (const boss of Object.values(BOSSES).flat()) {
  test(`${boss} uses fixed phase patterns with or without legacy build/adaptation values`, () => {
    const pattern = (c) => {
      const e = c.enemies[0];
      const result = [];
      for (let p = 1; p <= (ENEMIES[boss].phases?.length || 0) + 1; p++) {
        e.phase = p;
        const phase = [];
        for (let i = 0; i < 5; i++) {
          c.chooseIntent(e);
          phase.push(e.intent.key);
          c.enemyAct(e);
          assert.equal(c.hand.length, RULES.HAND);
          assert.ok(c.verifyZones().ok);
        }
        result.push(phase);
      }
      return result;
    };
    const plain = fixture(boss);
    const old = fixture(boss, { profileArch: 'cashout', adaptation: ADAPTATIONS.cashout });
    assert.equal(old.adapt, undefined);
    const expected = pattern(plain);
    assert.deepEqual(pattern(old), expected);
    assert.ok(new Set(expected.flat()).size >= 4);
  });
}

test('migrating a prepared legacy boss battle keeps map, encounter, gains and historical decisions', () => {
  const old = Run.create({ seed: 412, tutorial: false }).serialize();
  old.version = 8;
  const node = old.map.nodes.find((n) => n.type === 'boss');
  old.map.nodes[0].trait = 'BLACKOUT';
  old.position = node.id;
  const wildcard = { uid: 'old-reward', id: 'breach_payload', up: true, graft: 'breaker', rankMod: 1, variant: 'B' };
  old.deck.push(wildcard);
  old.hp = 91;
  old.pending = { type: 'battle', kind: 'boss', nodeId: node.id, bossId: old.bosses[1], enemies: [old.bosses[1]],
    arch: 'cashout', profile: [{ arch: 'cashout' }], adaptation: ADAPTATIONS.cashout,
    prep: { bossGuard: 30 }, choice: { kind: 'volatile', planId: 'wildcard', rareCard: wildcard.id } };
  old.bossDecisions = [{ boss: old.bosses[1], prep: 'volatile', planId: 'wildcard', rareCard: wildcard.id, adapt: 'cashout' }];
  const moved = Run.load(old);
  assert.equal(moved.d.version, SAVE_VERSION);
  assert.deepEqual(moved.d.map.nodes.map(({ id, type, edges }) => ({ id, type, edges })), old.map.nodes.map(({ id, type, edges }) => ({ id, type, edges })));
  assert.equal(moved.d.map.nodes[0].trait, null);
  assert.equal(moved.d.hp, 91);
  assert.deepEqual(moved.d.deck.at(-1), wildcard);
  assert.deepEqual(moved.d.bossDecisions, old.bossDecisions);
  const setup = moved.battleSetup();
  assert.equal(setup.adaptation, undefined);
  assert.equal(setup.prep.bossGuard, undefined);
  assert.deepEqual(setup.enemies, old.pending.enemies);
  const data = moved.serialize();
  assert.deepEqual(Run.load(data).serialize(), data);
});

test('legacy adaptation and preparation names remain available to history in both languages', () => {
  try {
    for (const lang of ['en', 'ru']) {
      setLang(lang);
      for (const [arch, item] of Object.entries(ADAPTATIONS)) {
        assert.ok(adaptName(arch));
        assert.equal(adaptName(item.id), adaptName(arch));
      }
      assert.ok(volName('wildcard'));
    }
  } finally { setLang('en'); }
});

test('Blackout cannot generate on a new map for any Act', () => {
  for (let seed = 1; seed <= 90; seed++) {
    const run = Run.create({ seed, tutorial: false });
    for (let act = 1; act <= 3; act++) {
      run.generateMap(act);
      assert.ok(run.d.map.nodes.every((n) => n.trait !== 'BLACKOUT'));
    }
  }
});
