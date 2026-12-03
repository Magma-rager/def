// Online launches read the published page. Offline launches use the last verified cache.
// Installation still checks the page hash before replacing that cache.
const BUILD = '013cfde083e2';
const PAGE_HASH = 'e026ddc3651f1a4a4468ac7d66199f1d4d77ed7becebd292d8c309eabe982dc2';
const LICENSE_HASH = '46310543d19dc8fdff5da20fc17365af635f64aeceeb94695a93e9d7d7506c9d';
const PREFIX = 'signalbreak:' + self.registration.scope + ':';
const CACHE = PREFIX + BUILD;
const CORE = ["./index.html","./manifest.webmanifest","./icon.svg","./icon-180.png","./icon-192.png","./icon-512.png","./FONT-LICENSES.txt"];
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
