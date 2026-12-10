/* Service worker: makes the app work offline.
   - App files + Quran data: saved at install (precache), refreshed when a new version is deployed.
   - Translations and reciter timings: saved the first time they are used.
   - Audio: only surahs the user saves explicitly (cache "quran-audio-v1"); range requests are served from it. */
const VERSION = '__VERSION__';
const CORE = 'quran-core-' + VERSION, DATA = 'quran-data-v1', AUDIO = 'quran-audio-v1';
const PRECACHE = __PRECACHE__;

self.addEventListener('install', e => {
  // cache:'reload' skips the browser's HTTP cache so a new version never stores stale files
  e.waitUntil(caches.open(CORE).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('quran-core-') && k !== CORE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function fromAudioCache(req) {
  const cache = await caches.open(AUDIO);
  const hit = await cache.match(req.url);
  if (!hit) return null;
  const range = req.headers.get('range');
  if (!range) return hit;
  const buf = await hit.arrayBuffer(); const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range); let start = m && m[1] ? +m[1] : 0, end = m && m[2] ? +m[2] : size - 1;
  if (!m[1] && m[2]) { start = size - +m[2]; end = size - 1; }
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${size}`,
    'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), path = url.pathname, local = url.origin === location.origin;
  if (/\.mp3$/.test(path) && (!local || /\/audio\/./.test(path))) {   // audio (on this host or a reciter's site): saved surahs offline, otherwise network
    e.respondWith(fromAudioCache(req).then(r => r || fetch(req)));
    return;
  }
  if (!local) return;
  if (req.mode === 'navigate') {                              // the page: network first (past the browser's HTTP cache), offline fallback
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const c = r.clone(); caches.open(CORE).then(x => x.put('./', c)); return r; })
      .catch(() => caches.match('./', { ignoreSearch: true }).then(r => r || caches.match('index.php'))));
    return;
  }
  if (/\/data\/(translations|audio)\//.test(path)) {         // translations & timings: cache on first use
    e.respondWith(caches.open(DATA).then(async c => { const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req); if (r.ok) { c.put(req, r.clone());   // drop older versions of the same file
        for (const k of await c.keys()) if (new URL(k.url).pathname === url.pathname && k.url !== req.url) c.delete(k); }
      return r; }));
    return;
  }
  // app files: exact version from the cache, else the network; an older version (other ?v=) only when offline
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || Response.error()))));
});
