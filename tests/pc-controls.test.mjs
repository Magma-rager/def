import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { bindingLabel, bindingsWith, chordOf, DEFAULT_BINDINGS, keyAction, rebind } from '../src/ui/bindings.js';
const { normalizeDisplay, windowedBounds } = createRequire(import.meta.url)('../desktop/display.cjs');

test('every Reserve slot has a unique direct shortcut, independent of character layout', () => {
  for (const [i, code] of ['Digit7', 'Digit8', 'Digit9', 'Digit0'].entries()) {
    assert.equal(keyAction(DEFAULT_BINDINGS, { code, key: 'ґ' }), `reserve${i + 1}`);
  }
  assert.equal(bindingLabel('KeyQ', new Map([['KeyQ','й']])), 'Й');
  assert.equal(new Set(Object.values(DEFAULT_BINDINGS)).size, Object.keys(DEFAULT_BINDINGS).length);
});

test('bindings preserve safe chords and reject collisions, system combinations and autorepeat', () => {
  const rebound = rebind(DEFAULT_BINDINGS, 'finish', { code: 'KeyZ' });
  assert.equal(keyAction(bindingsWith(rebound.bindings), { code: 'KeyZ' }), 'finish');
  assert.equal(keyAction(rebound.bindings, { code: 'KeyZ', repeat: true }), null);
  assert.equal(keyAction(rebound.bindings, { code: 'KeyZ', defaultPrevented: true }), null);
  assert.equal(rebind(DEFAULT_BINDINGS, 'finish', { code: 'Digit0' }).conflict, 'reserve4');
  assert.equal(chordOf({ code: 'KeyF', ctrlKey: true }), null);
  assert.equal(chordOf({ code: 'KeyF', isComposing: true }), null);
  assert.deepEqual(bindingsWith({ finish: 'Digit0' }), DEFAULT_BINDINGS);
});

test('desktop preferences recover invalid fields and fit oversized window presets to the work area', () => {
  assert.deepEqual(normalizeDisplay({ mode: 'unknown', resolution: '99999x99', scale: 10 }), { mode: 'windowed', resolution: 'auto', scale: 1 });
  const display = normalizeDisplay({ mode: 'windowed', resolution: '3440x1440', scale: 1.15 });
  assert.equal(display.resolution, '3440x1440');
  assert.deepEqual(windowedBounds(display, { x: -1920, y: 40, width: 1920, height: 1040 }), { x: -1920, y: 40, width: 1920, height: 1040 });
});
