import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat, RULES } from '../src/engine/combat.js';

// Control the draw order and enemy ATB. All actions use the game's ordinary commands.
function battle(held, drawn = [], options = {}) {
  const deck = [...held, ...drawn].map((id, i) => ({ id, uid: `c${i}` }));
  const c = new Combat({ deck, party: ['V', 'C', 'S'].map((id) => ({ id })), enemies: ['scrap_tyrant'],
    seed: 93, hp: 100, maxHp: 130, ...options });
  c.hand = Array.from({ length: RULES.HAND }, (_, i) => i < held.length ? deck[i].uid : null);
  c.draw = deck.slice(held.length).map((card) => card.uid);
  c.enemies[0].atb = -50;
  c.momentum = 4;
  return c;
}

const spend = (c, slot, o) => assert.ok(c.commit(c.hand[slot], o).ok);
function settle(c) {
  for (let i = 0; i < 180 && (c.executing || c.queue.length); i++) c.update(1 / 60);
  assert.ok(c.verifyZones().ok);
}

function rest(c, ...ids) {
  for (const id of ids) c.startRecovery(id, 12, 'fixture');
}

test('no executable follow-up closes a lone basic with Recovery and no payout or loss', () => {
  const c = battle(['piston_strike', 'mend_circuit']);
  rest(c, 'C', 'S');
  spend(c, 0);
  assert.equal(c.history.length, 0);
  settle(c);
  assert.equal(c.history.at(-1).type, 'single');
  assert.equal(c.stats.autoSingles, 1);
  assert.equal(c.stats.cashouts, 0);
  assert.equal(c.momentum, 6);
  assert.ok(c.recoverLeft('V') > 0);
});

test('a queued second attack refills first, then automatically pays once without granting Guard', () => {
  const c = battle(['rivet_jab', 'piston_strike', 'mend_circuit']);
  rest(c, 'C', 'S');
  spend(c, 0);
  spend(c, 1);
  c.update(0.25);
  assert.equal(c.stats.autoCashouts, 0);
  settle(c);
  assert.equal(c.stats.autoCashouts, 1);
  assert.equal(c.stats.cashouts, 1);
  assert.equal(c.progress.cashouts, 1);
  assert.equal(c.guard, 0);
  assert.equal(c.drainEvents().filter((e) => e.type === 'cashout').length, 1);
  assert.equal(c.cashOut().ok, false);
});

test('a legal post-impact draw, Reserve attack and real Relay keep an exhausted-looking chain open', () => {
  const draw = battle(['piston_strike'], ['scrapfall']);
  rest(draw, 'C', 'S');
  spend(draw, 0);
  settle(draw);
  assert.equal(draw.check('c1').ok, true);
  assert.equal(draw.history.length, 0);

  const reserve = battle(['scrapfall', 'piston_strike', 'mend_circuit']);
  assert.ok(reserve.stash('c0').ok);
  rest(reserve, 'C', 'S');
  spend(reserve, 1);
  settle(reserve);
  assert.equal(reserve.check('c0').zone, 'reserve');

  const relay = battle(['piston_strike']);
  spend(relay, 0);
  settle(relay);
  assert.equal(relay.relayStillPossible(), true);
  assert.ok(relay.commitRelay('C').ok);
  settle(relay);
  spend(relay, 0);
  settle(relay);
  assert.equal(relay.history.length, 0, 'third hero still Ready with a legal opener');
});

test('the Relay tribute requires two attacking heroes and a completed chain', () => {
  const c = battle(['scrapline', 'rivet_jab', 'piston_strike']);
  spend(c, 0);
  settle(c);
  assert.ok(c.commitRelay('C').ok);
  settle(c);
  assert.equal(c.outcome().progress.relayHomage, undefined);
  spend(c, 1);
  assert.equal(c.outcome().progress.relayHomage, undefined);
  settle(c);
  assert.equal(c.outcome().progress.relayHomage, undefined, 'landing attacks is not yet a completed combo');
  assert.ok(c.cashOut().ok);
  settle(c);
  assert.equal(c.outcome().progress.relayHomage, 1);

  const dropped = battle(['scrapline', 'rivet_jab', 'piston_strike']);
  spend(dropped, 0);
  settle(dropped);
  assert.ok(dropped.commitRelay('C').ok);
  settle(dropped);
  spend(dropped, 1);
  settle(dropped);
  dropped.finishCombo('forced');
  assert.equal(dropped.outcome().progress.relayHomage, undefined);
});

test('an affordable legal rewind preserves an Arte chain only if it enables a legal attack', () => {
  const c = battle(['piston_strike', 'scrapfall', 'rethread']);
  rest(c, 'S');
  spend(c, 0);
  settle(c);
  spend(c, 1);
  c.heroes.C.recoverUntil = 0;
  // Keep the redrawn basic temporarily locked so the unused ally has no Relay opener.
  c.lockCards(c.enemies[0], 1, (uid) => uid === 'c0');
  settle(c);
  assert.equal(c.techniqueAvailable(), true);
  assert.equal(c.stats.autoPerfects, 0);

  const no = battle(['piston_strike', 'scrapfall', 'mend_circuit']);
  rest(no, 'C', 'S');
  spend(no, 0);
  spend(no, 1);
  settle(no);
  assert.equal(no.stats.autoPerfects, 1);
  assert.equal(no.history.at(-1).type, 'perfect');
});

test('an unused Ready hero with only locked basic openers cannot keep a chain alive', () => {
  const c = battle(['piston_strike', 'scrapfall', 'rivet_jab']);
  spend(c, 0);
  spend(c, 1);
  for (let i = 0; i < 40 && !c.combo?.artes; i++) c.update(1 / 60);
  c.lockCards(c.enemies[0], 2, (uid) => c.categoryOf(uid) === 'basic');
  settle(c);
  assert.equal(c.stats.autoPerfects, 1);
  assert.equal(c.history.at(-1).type, 'perfect');
});

test('a Churn during a valid combo changes neither Flow nor enemy ATB', () => {
  const c = battle(['scrapline', 'rivet_jab', 'mend_circuit'], ['piston_strike']);
  spend(c, 0);
  settle(c);
  const state = [c.combo.deadline, c.enemies[0].atb, c.churn.charges];
  assert.ok(c.churnCard('c2').ok);
  assert.deepEqual([c.combo.deadline, c.enemies[0].atb, c.churn.charges], [state[0], state[1], state[2] - 1]);
});
