// Offline cache. Bump CACHE whenever you change any file, so devices pick up the new version.
const CACHE = 'pass-and-roll-v24';
const FILES = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'src/ui/app.js',
  'src/ui/sound.js',
  'src/ui/music.js',
  'src/ui/dice3d.js',
  'src/ui/physics.js',
  'src/ui/cups.js',
  'src/ui/cupshape.js',
  'src/ui/cupstore.js',
  'src/ui/cupeditor.js',
  'src/ui/stickers.js',
  'src/ui/shake.js',
  'src/engine/game.js',
  'src/engine/scoring.js',
  'src/engine/coach.js',
  'src/engine/records.js',
  'src/engine/bot.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first (so updates arrive when online), cache when offline.
// On a weak connection (trains!) we don't wait more than 3 seconds before using the cached copy.
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  const fromCache = () => caches.match(e.request, { ignoreSearch: true });
  // no-cache: always check with the server for a newer copy, so updates arrive straight away.
  const fromNetwork = fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
    }
    return res;
  });
  const slow = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS)).then(fromCache);
  e.respondWith(
    Promise.race([fromNetwork, slow.then((hit) => hit || fromNetwork)])
      .catch(() => fromCache())
      .then((res) => res || fromNetwork),
  );
});
