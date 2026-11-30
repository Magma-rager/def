import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVENTS } from '../src/data/events.js';
import { illustratedEvents } from '../src/render/eventArt.js';
import { scoreFor } from '../src/audio/audio.js';

test('each authored event has its own procedural illustration and each gameplay state has a local score', () => {
  assert.deepEqual([...illustratedEvents].sort(), EVENTS.map(({id}) => id).sort());
  const scores = ['title','map','event','reward','victory','defeat','battle1','battle2','battle3','boss'].map(scoreFor);
  assert.equal(new Set(scores.map(score => `${score.bpm}|${score.root}|${score.prog.join()}`)).size, 10);
  for (const score of scores) { assert.ok(score.bpm > 50); assert.equal(score.arp.length, 8); }
});
