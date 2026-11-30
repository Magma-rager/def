import test from 'node:test';
import assert from 'node:assert/strict';
import bridge from '../desktop/steam.cjs';
import { ACHIEVEMENTS } from '../src/data/achievements.js';
import { makeTransfer, parseTransfer } from '../src/engine/saveTransfer.js';

const allowed = new Set(ACHIEVEMENTS.map(({id}) => id));
const transfer = (settings) => makeTransfer({ run: null, meta: null, settings });

test('Steam support is optional and historical achievements sync once per testing client', () => {
  assert.equal(bridge.steamBridge(null, allowed).available, false);
  const activated = [];
  let online = false;
  const local = bridge.steamBridge({achievement: {
    isActivated: id => id === 'SB_ACT_ONE',
    activate: id => { if (online) activated.push(id); return online; },
  }}, allowed);
  assert.equal(local.sync(['victory']), false);
  online = true;
  assert.equal(local.sync(['act_one', 'victory', 'unknown']), true);
  assert.equal(local.sync(['victory', 'act_one']), true);
  assert.deepEqual(activated, ['SB_VICTORY']);
});

test('manual Steam Cloud uses a revision token and preserves an unexpected remote copy', () => {
  let stored;
  let writes = 0;
  let enabled = true;
  const local = bridge.steamBridge({cloud:{
    isEnabledForAccount: () => enabled,
    isEnabledForApp: () => true,
    listFiles: () => stored === undefined ? [] : [{name:'signalbreak-profile-v1.json'}],
    readFile: () => stored,
    writeFile: (_name, text) => { stored = text; writes++; return true; },
  }}, allowed);
  assert.deepEqual(local.read(), { status: 'empty', token: null });
  assert.equal(local.write(transfer({lang:'ru'}), null), 'saved');
  const previous = local.read();
  assert.equal(parseTransfer(previous.text).settings.lang,'ru');
  assert.equal(local.write(previous.text, previous.token), 'saved');
  assert.equal(writes, 1);
  stored = transfer({lang:'en'});
  assert.equal(local.write(previous.text, previous.token), 'changed');
  assert.equal(parseTransfer(stored).settings.lang,'en');
  assert.equal(local.write('x'.repeat(2 ** 21 + 1), local.read().token), 'error');
  enabled = false;
  assert.equal(local.read().status, 'unavailable');
  assert.equal(local.write(previous.text, null), 'unavailable');
});
