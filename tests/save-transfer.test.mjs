import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { createSave, defaultMeta } from '../src/engine/save.js';
import { makeTransfer, parseTransfer } from '../src/engine/saveTransfer.js';
import { Run } from '../src/engine/run.js';

function storage(initial = []) {
  const records = new Map(initial);
  return { getItem: (key) => records.get(key), setItem: (key, data) => records.set(key, data), removeItem: (key) => records.delete(key) };
}
const fixture = name => JSON.parse(fs.readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));
const source = {
  run: fixture('save-v6-0.2.8-act2'), meta: fixture('meta-v2-phase8'), settings: { lang: 'ru', muted: true },
};

test('a genuine browser run and Museum record round-trip without losing the original schemas', () => {
  const profile = parseTransfer(makeTransfer(source));
  assert.deepEqual(profile, source);
  const save = createSave(storage());
  assert.equal(save.importProfile(profile, save.transferSnapshot()), 'saved');
  assert.deepEqual(save.exportProfile(), source);
  const run = Run.load(save.loadRun());
  assert.equal(run.d.act, 2);
  assert.equal(run.d.seed, source.run.seed);
  assert.deepEqual(run.d.deck.map(({ uid }) => uid), source.run.deck.map(({ uid }) => uid));
  assert.equal(save.loadMeta().wins, source.meta.wins);
  assert.equal(save.loadSettings().lang, 'ru');
});

test('every supported historical run fixture can be restored from a transfer', () => {
  for (const name of ['save-v3-0.2.2-act1', 'save-v4-0.2.3-act2', 'save-v5-0.2.6-act1', 'save-v6-0.2.8-gameover']) {
    const run = fixture(name);
    assert.ok(parseTransfer(makeTransfer({ ...source, run })), name);
  }
});

test('foreign, newer, oversized and broken transfers do not reach persistence', () => {
  const good = JSON.parse(makeTransfer(source));
  for (const value of [
    null, '', '{}', '[{"run":{}}]', 'a'.repeat(2 * 1024 * 1024 + 1),
    JSON.stringify({ ...good, version: 2 }), JSON.stringify({ ...good, data: { meta: source.meta } }),
    makeTransfer({ ...source, run: { ...source.run, deck: [] } }),
    makeTransfer({ ...source, run: { ...source.run, map: null } }),
    makeTransfer({ ...source, run: { ...source.run, version: 99 } }),
    makeTransfer({ ...source, meta: { ...source.meta, version: 99 } }),
    makeTransfer({ ...source, settings: JSON.parse('{"__proto__":{"x":1}}') }),
  ]) assert.equal(parseTransfer(value), null);
});

test('a confirmed transfer cannot replace records changed while the prompt was open', () => {
  const store = storage();
  const save = createSave(store);
  const previous = save.transferSnapshot();
  const otherTab = createSave(store);
  assert.ok(otherTab.saveSettings({ lang: 'en' }));
  assert.equal(save.importProfile(source, previous), 'changed');
  assert.equal(save.loadSettings().lang, 'en');
  assert.equal(save.hasRun(), false);
});

test('a storage failure during transfer rolls forward before a reload can read mixed profiles', () => {
  const store = storage();
  const save = createSave(store);
  const old = defaultMeta();
  old.bestScore = 170;
  save.saveMeta(old);
  const setItem = store.setItem;
  store.setItem = (key, data) => {
    if (key === 'signalbreak.meta.v1') throw new Error('simulated interruption');
    setItem(key, data);
  };
  assert.equal(save.importProfile(source, save.transferSnapshot()), 'pending');
  assert.ok(store.getItem('signalbreak.transfer.v1'));
  const reloaded = createSave(store);
  assert.equal(reloaded.healthy(), false);
  assert.equal(reloaded.loadRun(), null);
  store.setItem = setItem;
  assert.deepEqual(reloaded.exportProfile(), source);
  assert.equal(store.getItem('signalbreak.transfer.v1'), undefined);
});

test('the current active checkpoint survives round trip and a run-less profile clears only the active slot', () => {
  const save = createSave(storage());
  const current = Run.create({ seed: 97 });
  assert.ok(save.checkpoint(current, defaultMeta()).ok);
  const snapshot = save.exportProfile();
  const fresh = createSave(storage());
  assert.equal(fresh.importProfile(parseTransfer(makeTransfer(snapshot)), fresh.transferSnapshot()), 'saved');
  assert.deepEqual(fresh.exportProfile(), snapshot);
  assert.equal(fresh.importProfile({ ...snapshot, run: null }, fresh.transferSnapshot()), 'saved');
  assert.equal(fresh.hasRun(), false);
  assert.deepEqual(fresh.exportProfile().meta, snapshot.meta);
});
