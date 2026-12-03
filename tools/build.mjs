// Bundles the game into self-contained HTML files:
//   dist/index.html    — full document (PWA: manifest + service worker alongside)
//   dist/artifact.html — page fragment for hosting inside an artifact frame
import { build } from 'esbuild';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { collectFontNotices, embeddedFontNotices, FONT_NOTICE_FILE, verifyWebFontNotices } from './font-notices.mjs';

const outDir = process.env.SB_BUILD_DIR || 'dist';
const output = (file) => path.join(outDir, file);

// Build stamp shown on the title screen: build date plus the commit it was built from
// ("+" when built with uncommitted changes). Not a version number.
const git = (cmd) => { try { return execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { return ''; } };
const commit = git('rev-parse --short HEAD');
const dirty = commit && git('status --porcelain -- src') ? '+' : '';
const epoch = Number(process.env.SOURCE_DATE_EPOCH || git('show -s --format=%ct HEAD')) || Date.now() / 1000;
const BUILD = { date: new Date(epoch * 1000).toISOString().slice(0, 10), commit: commit ? commit + dirty : '' };

// Fonts are embedded as base64 so every build (file, PWA, iOS app) renders identically offline.
// Faces that share one variable-font file are merged into a single weight-range face.
const faces = new Map();
for (const block of fs.readFileSync('public/fonts/fonts.css', 'utf8').split('@font-face').slice(1)) {
  const file = block.match(/url\(([^)]+\.woff2)\)/)[1];
  const weight = +block.match(/font-weight: (\d+)/)[1];
  const f = faces.get(file);
  if (f) { f.min = Math.min(f.min, weight); f.max = Math.max(f.max, weight); } else faces.set(file, { block, min: weight, max: weight });
}
const fontCss = [...faces].map(([file, f]) => '@font-face' + f.block
  .replace(/font-weight: \d+/, `font-weight: ${f.min === f.max ? f.min : `${f.min} ${f.max}`}`)
  .replace(file, `data:font/woff2;base64,${fs.readFileSync('public/fonts/' + file).toString('base64')}`)).join('');
const FONTS = `<style>${fontCss}</style>`;
const notices = collectFontNotices();
const FONT_NOTICES = embeddedFontNotices(notices);

const res = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'], write: false, legalComments: 'none', charset: 'utf8', define: { __BUILD__: JSON.stringify(BUILD) } });
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync('src/styles.css', 'utf8');
fs.mkdirSync(outDir, { recursive: true });

const full = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<title>SIGNAL//BREAK</title>
<meta name="theme-color" content="#1c1018">
<meta name="description" content="A real-time party-based roguelite deckbuilding JRPG.">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="SignalBreak">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-180.png">
${FONTS}
<style>${css}</style>
</head>
<body>
<div id="app"></div>
${FONT_NOTICES}
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(output('index.html'), full);

const fragment = `<meta charset="utf-8">
<title>SIGNAL//BREAK</title>
${FONTS}
<style>${css}</style>
<div id="app"></div>
${FONT_NOTICES}
<script>${js}</script>
`;
fs.writeFileSync(output('artifact.html'), fragment);

// Page used inside native wrappers (iOS app): no manifest, icon or service worker links.
const app = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<title>SIGNAL//BREAK</title>
${FONTS}
<style>${css}</style>
</head>
<body>
<div id="app"></div>
${FONT_NOTICES}
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(output('app.html'), app);

// Web app files: the page is self-contained, so these are everything it needs offline. The
// storage mirror (.github/workflows/mirror.yml) uploads the same files.
const WEB = ['manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
for (const f of WEB) fs.copyFileSync(`public/${f}`, output(f));
fs.writeFileSync(output(FONT_NOTICE_FILE), notices);
WEB.push(FONT_NOTICE_FILE);
// The cache name is a hash of the cached files, so a new build replaces the cache and an
// unchanged one keeps it.
const hash = createHash('sha256').update(full);
for (const f of WEB) hash.update(fs.readFileSync(output(f)));
const version = hash.digest('hex').slice(0, 12);
const pageHash = createHash('sha256').update(full).digest('hex');
fs.writeFileSync(output('sw.js'), `// Online launches read the published page. Offline launches use the last verified cache.
// Installation still checks the page hash before replacing that cache.
const BUILD = '${version}';
const PAGE_HASH = '${pageHash}';
const LICENSE_HASH = '${createHash('sha256').update(notices).digest('hex')}';
const PREFIX = 'signalbreak:' + self.registration.scope + ':';
const CACHE = PREFIX + BUILD;
const CORE = ${JSON.stringify(['./index.html', ...WEB.map((f) => './' + f)])};
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const responses = await Promise.all(CORE.map((u) => fetch(u, { cache: 'reload' })));
    if (responses.some((r) => !r.ok)) throw Error('Incomplete offline build');
    const digest = await crypto.subtle.digest('SHA-256', await responses[0].clone().arrayBuffer());
    const actual = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (actual !== PAGE_HASH) throw Error('Offline page does not match the worker build');
    const licenseDigest = await crypto.subtle.digest('SHA-256', await responses.at(-1).clone().arrayBuffer());
    if ([...new Uint8Array(licenseDigest)].map((b) => b.toString(16).padStart(2, '0')).join('') !== LICENSE_HASH) throw Error('Offline font notices do not match the worker build');
    const cache = await caches.open(CACHE);
    try {
      await Promise.all(CORE.map((u, i) => cache.put(u, responses[i])));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(async (key) => {
      if (key === CACHE) return;
      if (key.startsWith(PREFIX) || (key.startsWith('signalbreak-') && await caches.match('./index.html', { cacheName: key }))) {
        await caches.delete(key);
      }
    }));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const page = new URL(req.url);
  page.search = '';
  page.hash = '';
  const scope = self.registration.scope;
  if (req.mode === 'navigate' && [scope, scope + 'index.html', scope + 'play.html'].includes(page.href)) {
    e.respondWith((async () => {
      const online = await fetch(req, { cache: 'no-store' }).catch(() => null);
      if (online?.ok) return online;
      const cache = await caches.open(CACHE);
      return await cache.match('./index.html') || online || Response.error();
    })());
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || fetch(req)));
});
`);
verifyWebFontNotices(outDir, notices);
const kb = (n) => (n / 1024).toFixed(0) + ' KB';
console.log('dist/index.html', kb(full.length), '| dist/artifact.html', kb(fragment.length));
