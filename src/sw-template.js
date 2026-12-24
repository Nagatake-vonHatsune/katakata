/* Kata-Kata service worker. Generated at build time from src/sw-template.js. */
const VERSION = '__VERSION__';
const CACHE = 'katakata-' + VERSION;
const PRECACHE = __PRECACHE__;

/** One file, one copy, whatever headers it was asked for with (a server's `Vary` would otherwise hide the kept copy from the page). */
const SAME = { ignoreSearch: true, ignoreVary: true };

const absolute = (u, base = self.location.href) => new URL(u, base).href;

/** A script or style that is empty, or is really the page (some servers answer so for a missing file), is a wrong copy. */
const right = (res, url) => !/\.(?:css|js)$/.test(new URL(url).pathname) || !(res.headers.get('Content-Length') === '0' || /text\/html/.test(res.headers.get('Content-Type') || ''));

/**
 * Keeps every file of this version, or none: an update that is only half there (a file missing, or a page that still names the files of another
 * release) is not taken, the copy from before stays, and the browser tries again at a later visit.
 */
async function keepAll() {
  const cache = await caches.open(CACHE);
  try {
    await cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })));
    const names = new Set(PRECACHE.map((u) => absolute(u)));
    for (const url of names) {
      const res = await cache.match(url, SAME);
      if (!res || !right(res, url)) throw new Error('wrong copy: ' + url);
      if (!url.endsWith('/')) continue;
      for (const [, file] of (await res.text()).matchAll(/(?:src|href)="([^":]+\.(?:css|js))"/g)) {
        if (!names.has(absolute(file, url))) throw new Error('another release: ' + url);
      }
    }
  } catch (e) {
    await caches.delete(CACHE);
    throw e;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(keepAll().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('katakata-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** From the network; a good answer is kept in place of the copy there was. */
async function fetchAndKeep(req) {
  const res = await fetch(req);
  if (res.ok && res.type === 'basic' && !res.redirected && right(res, req.url)) {
    const copy = res.clone();
    try {
      const cache = await caches.open(CACHE);
      await cache.delete(req, SAME);
      await cache.put(req, copy);
    } catch {
      /* no room: the page still gets its file */
    }
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // page-guard.js asks for a file afresh after a wrong copy
  if (req.cache === 'reload' && req.mode !== 'navigate') return event.respondWith(fetchAndKeep(req));
  event.respondWith(
    caches.match(req, SAME).then((hit) => {
      if (hit && right(hit, req.url)) return hit;
      return fetchAndKeep(req).catch(() =>
        req.mode === 'navigate'
          ? caches.match(new URL(req.url).pathname.startsWith(new URL('./teacher/', self.registration.scope).pathname) ? './teacher/' : './', SAME)
          : Response.error(),
      );
    }),
  );
});
