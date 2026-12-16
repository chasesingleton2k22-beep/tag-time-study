const CACHE_NAME = 'tag-time-study-v189';

// v119 = the One App; v120 adds Video Review (review.html): index.html is the outer page, timestudy.html the Time Study app inside it,
// ExcelJS is built into timestudy.html (no CDN). history.js (the Excel history, with operator names) is NOT on the
// public site: the laptop loads it into the OneDrive database file from the local build instead (Chase 12/2).
const CORE_ASSETS = ['./', './index.html', './timestudy.html', './review.html', './logo.png', './icon.svg', './manifest.json'];

self.addEventListener('install', e => {
  // Take over as soon as the new copy is saved: an installed app on a tablet may never fully close, so waiting kept old versions on screen
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const isHTML = url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  const isData = url.pathname.endsWith('/history.js');

  if (isHTML || isData) {
    // Network-first: always try for the newest copy (past the browser's HTTP cache), fall back to the saved one offline.
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(response => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return response;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // Cache-first for everything else (logo, icon, manifest)
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(response => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return response;
      });
    })
  );
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
