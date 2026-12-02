import assert from 'node:assert/strict';
import test from 'node:test';
import { Combat } from '../src/engine/combat.js';
import { AFTERMATH } from '../src/engine/rhythm.js';

function battle(presentation = true, extra = {}) {
  const deck = ['scrapline', 'rivet_jab', 'piston_strike', 'scrapfall', 'scrapline_b', 'hotwire', 'bolt_volley', 'salvage']
    .map((id, i) => ({ id, uid: String(i) }));
  const c = new Combat({ deck, party: ['V', 'C', 'S'].map(id => ({ id })), enemies: ['scrap_tyrant'],
    seed: 4421, hp: 130, maxHp: 130, presentation, ...extra });
  c.hand = deck.slice(0, 6).map(i => i.uid);
  c.draw = deck.slice(6).map(i => i.uid);
  c.enemies[0].hp = c.enemies[0].maxHp = 9999;
  return c;
}

function advance(c, seconds, hz = 60) {
  for (let i = 0; i < Math.round(seconds * hz); i++) c.update(1 / hz);
}

test('opening preparation freezes enemy, status, lock and Churn clocks until a valid card commits', () => {
  const c = battle();
  const foe = c.enemies[0];
  foe.st.exposed = 6;
  c.lockCards(foe, 1, uid => uid === '3');
  assert.equal(c.commit('3').ok, false);
  assert.ok(c.stash('0').ok);
  assert.ok(c.churnCard('2').ok);
  const state = [c.t, foe.atb, foe.st.exposed, c.churn.charges, c.churn.regen, c.lockLeft('3')];
  advance(c, 32);
  assert.deepEqual([c.t, foe.atb, foe.st.exposed, c.churn.charges, c.churn.regen, c.lockLeft('3')], state);
  assert.equal(c.presentation.opening.toFixed(2), '32.00');
  assert.ok(c.commit('0').ok, 'a Basic from Reserve can start the encounter');
  advance(c, 0.2);
  assert.ok(c.t > 0 && foe.atb > state[1]);
});

test('the impact is authoritative, replacement appears through the follow-through, and committed Arts settle once', () => {
  const c = battle();
  c.momentum = 4;
  assert.ok(c.commit('0').ok);
  assert.ok(c.commit('1').ok);
  assert.ok(c.commit('3').ok);
  advance(c, 0.25);
  assert.equal(c.stats.cardsPlayed, 0);
  advance(c, 0.13);
  assert.equal(c.stats.cardsPlayed, 1);
  assert.ok(c.hand[0], 'the held slot refilled at impact');
  advance(c, 1.8);
  assert.equal(c.stats.cardsPlayed, 2);
  assert.equal(c.executing.cmd.uid, '3');
  assert.equal(c.executing.show.duration, 1.8);
  advance(c, .4);
  assert.equal(c.stats.cardsPlayed, 3);
  assert.ok(c.hand[3], 'the Arte slot refilled before the end of the animation');
  for (let i = 0; i < 60 && c.t < c.executing.endAt - 1e-9; i++) advance(c, 1 / 60);
  assert.ok(c.t >= c.executing.endAt - 1e-9 && c.executing.tail > .5);
  const state = [c.t, c.enemies[0].atb, c.churn.regen];
  advance(c, 0.5);
  assert.deepEqual([c.t, c.enemies[0].atb, c.churn.regen], state);
  assert.ok(c.finishOrCashOut().ok, 'ending can be committed during the tail');
  advance(c, 2);
  assert.equal(c.stats.cardsPlayed, 3);
  assert.equal(c.history.at(-1).type, 'perfect');
  assert.equal(c.stats.perfect, 1);
  assert.deepEqual(c.verifyZones(), { ok: true });
});

test('aftermath permits early play without advancing Recovery and releases all-busy parties', () => {
  const setup = () => {
    const c = battle();
    c.commit('0');
    c.commit('1');
    assert.ok(c.finishOrCashOut().ok);
    advance(c, 1.95);
    assert.equal(c.history.at(-1).type, 'cashout');
    return c;
  };
  const early = setup();
  const before = early.t;
  advance(early, .3);
  assert.equal(early.t, before);
  assert.ok(early.commit('2').ok, 'another Ready hero can open immediately');
  assert.equal(early.aftermath, 0);
  const wait = setup();
  for (const id of ['V', 'C', 'S']) wait.startRecovery(id, 1.2, 'test');
  const at = wait.t;
  advance(wait, AFTERMATH - .1);
  assert.equal(wait.t, at);
  assert.equal(wait.commit('2').ok, false);
  advance(wait, 1.5);
  assert.equal(wait.aftermath, 0);
  assert.ok(wait.commit('2').ok, 'Recovery resumed after the protected interval');
});

test('identical queued commands preserve gameplay results at 30, 60 and 144 frames per second', () => {
  const run = (hz) => {
    const c = battle();
    c.commit('0');
    c.commit('1');
    c.commitRelay('C');
    c.commit('4');
    advance(c, 5, hz);
    return [c.t, c.enemies[0].atb, c.hp, c.stats.damage, c.stats.cardsPlayed, c.stats.relays, c.momentum, c.reserved];
  };
  assert.deepEqual(run(30), run(60));
  assert.deepEqual(run(144), run(60));
});

test('a lethal basic settles only executed attacks and does not apply the cancelled queue', () => {
  const c = battle();
  c.enemies[0].hp = 1;
  c.commit('0');
  c.commit('1');
  advance(c, 2);
  assert.equal(c.stats.cardsPlayed, 1);
  assert.equal(c.history.at(-1).type, 'single');
  assert.equal(c.stats.cashouts, 0);
  assert.equal(c.reserved, 0);
  assert.ok(c.terminalTail > .5);
  assert.deepEqual(c.verifyZones(), { ok: true });
});
