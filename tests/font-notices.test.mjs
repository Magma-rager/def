import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { collectFontNotices, embeddedFontNotices, verifyFontNotices } from '../tools/font-notices.mjs';

test('every embedded font has its unabridged upstream license and copyright notice', () => {
  const notices = collectFontNotices();
  assert.equal((notices.match(/PERMISSION & CONDITIONS/g) || []).length, 5);
  assert.match(notices, /Digitized data copyright 2012-2016/);
  assert.match(notices, /The Big Shoulders Project Authors/);
  assert.doesNotThrow(() => verifyFontNotices(embeddedFontNotices(notices), notices));
  assert.throws(() => verifyFontNotices(embeddedFontNotices(notices.slice(0, -100)), notices), /complete font notices/);
  const css = readFileSync('public/fonts/fonts.css', 'utf8');
  assert.throws(() => collectFontNotices(css + '\n@font-face { src: url(missing.woff2) }'), /inventory/);
});
