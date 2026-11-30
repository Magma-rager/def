import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const FONT_NOTICE_FILE = 'FONT-LICENSES.txt';
const fontsDir = fileURLToPath(new URL('../public/fonts/', import.meta.url));
const noticeDir = path.join(fontsDir, 'notices');
const sha = (text) => createHash('sha256').update(text).digest('hex');
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function collectFontNotices(css = fs.readFileSync(path.join(fontsDir, 'fonts.css'), 'utf8'), directory = noticeDir) {
  const records = JSON.parse(fs.readFileSync(path.join(directory, 'index.json'), 'utf8'));
  const source = [...new Set([...css.matchAll(/url\(([^)]+\.woff2)\)/g)].map((entry) => entry[1]))].sort();
  const licensed = records.flatMap(({ fonts }) => fonts).sort();
  if (!source.length || JSON.stringify(source) !== JSON.stringify(licensed)) throw Error('Font notice inventory does not match the embedded fonts');
  return records.map(({ family, file, source, sha256, embeddedCopyright, fonts }) => {
    const text = fs.readFileSync(path.join(directory, file), 'utf8').replaceAll('\r\n', '\n');
    if (sha(text) !== sha256 || !/SIL OPEN FONT LICENSE/i.test(text) || !/PERMISSION & CONDITIONS/i.test(text) || !/TERMINATION/i.test(text)) {
      throw Error(`Incomplete or changed font license for ${family}`);
    }
    return [family, `Files: ${fonts.join(', ')}`, `Upstream: ${source}`, embeddedCopyright, text.trimEnd()].filter(Boolean).join('\n');
  }).join('\n\n' + '='.repeat(72) + '\n\n') + '\n';
}

export function embeddedFontNotices(notices) {
  return `<template id="sb-font-notices">${escape(notices)}</template>`;
}

export function verifyFontNotices(html, notices = collectFontNotices()) {
  if (!html.includes(embeddedFontNotices(notices))) throw Error('The game HTML lacks its complete font notices');
}

export function verifyWebFontNotices(dir, notices = collectFontNotices()) {
  if (fs.readFileSync(path.join(dir, FONT_NOTICE_FILE), 'utf8').replaceAll('\r\n', '\n') !== notices) {
    throw Error('The distribution font notices do not match their verified sources');
  }
  for (const name of ['index.html', 'artifact.html', 'app.html']) verifyFontNotices(fs.readFileSync(path.join(dir, name), 'utf8'), notices);
  const worker = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  if (!worker.includes(`"./${FONT_NOTICE_FILE}"`) || !worker.includes(sha(notices))) throw Error('The PWA worker lacks the verified offline font notices');
}
