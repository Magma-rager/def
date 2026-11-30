import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const checkouts = process.argv.slice(2);
if (!checkouts.length) throw Error('Pass one or more checkout directories.');
for (const checkout of checkouts) {
  const { Combat } = await import(pathToFileURL(path.resolve(checkout, 'src/engine/combat.js')));
  for (const kind of ['cashout', 'perfect']) {
    const ids = ['scrapline', 'hotwire', 'piston_strike', 'scrapfall', 'mend_circuit', 'scrapline_b'];
    const deck = ids.map((id, i) => ({ id, uid: `c${i}` }));
    const battle = new Combat({
      deck, enemies: ['iron_maw'], party: ['V', 'C', 'S'].map((id) => ({ id })), hp: 130, maxHp: 130, seed: 33,
    });
    battle.hand = deck.map((card) => card.uid);
    battle.draw = [];
    battle.discard = [];
    const enemy = battle.enemies[0];
    enemy.hp = enemy.maxHp = 1000;
    enemy.atb = -20;
    const settle = () => {
      for (let i = 0; i < 180 && (battle.executing || battle.queue.length); i++) battle.update(1 / 60);
      assert.ok(battle.verifyZones().ok);
    };
    for (let i = 0; i < (kind === 'cashout' ? 3 : 4); i++) {
      assert.ok(battle.commit(deck[i].uid).ok);
      settle();
    }
    assert.ok(battle.commitFinish(kind).ok);
    settle();
    const events = battle.drainEvents();
    const damage = 1000 - enemy.hp;
    console.log(JSON.stringify({ checkout, kind, damage, seconds: +battle.t.toFixed(2), damagePerSecond: +(damage / battle.t).toFixed(1),
      momentum: battle.momentum, guard: Math.floor(battle.guard), payout: events.find((e) => e.type === 'cashout')?.amount,
      recipes: events.filter((e) => e.type === 'exCombo').map((e) => e.id) }));
  }
}
