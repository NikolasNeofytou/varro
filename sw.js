/* Varro's offline app (Dec 2026). On install it saves every page and file of the site (assets/precache.js, built by
   tools/site_index.mjs) plus KaTeX, so the labs work with no connection once the site has been opened.
   Pages: network first, the saved copy when offline (so an online visit always shows the latest).
   Files: the saved copy first. KaTeX and fonts: saved copy, refreshed in the background.
   Anything else (the C++ compiler, usage counts) goes straight to the network. A new site version replaces the
   saved copy as soon as it installs. */
importScripts('assets/precache.js');
const PAGES = 'varro-' + self.VERSION, EXT = 'varro-ext';
const KATEX = ['katex.min.css', 'katex.min.js', 'contrib/auto-render.min.js'].map((f) => 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/' + f);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(PAGES);
    // one by one, so a single missing file never stops the rest from saving
    await Promise.all(self.PRECACHE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    const x = await caches.open(EXT);
    await Promise.all(KATEX.map((u) => x.match(u).then((hit) => hit || x.add(u)).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('varro-') && k !== PAGES && k !== EXT) await caches.delete(k);
    await self.clients.claim();
    for (const c of await self.clients.matchAll()) c.postMessage({ varro: 'offline-ready', files: self.PRECACHE.length });
  })());
});

const EXT_HOSTS = /^https:\/\/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (r.mode === 'navigate') {
      e.respondWith(fetch(r).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(PAGES).then((c) => c.put(new Request(u.origin + u.pathname), copy)); }
        return res;
      }).catch(async () => (await caches.match(r, { ignoreSearch: true })) || (await caches.match(new URL('./', location).href)) || Response.error()));
      return;
    }
    e.respondWith(caches.match(r, { ignoreSearch: true }).then((hit) => hit || fetch(r).then((res) => {
      if (res.ok && !u.pathname.endsWith('/sw.js')) { const copy = res.clone(); caches.open(PAGES).then((c) => c.put(new Request(u.origin + u.pathname), copy)); }
      return res;
    })));
    return;
  }
  if (EXT_HOSTS.test(r.url)) {
    e.respondWith(caches.open(EXT).then(async (c) => {
      const hit = await c.match(r);
      const net = fetch(r).then((res) => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
