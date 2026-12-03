// Offline support for the web version of Lev.
// It caches only the app's own files (code, fonts, icons). Journal data never passes through here:
// it lives encrypted in the browser's storage on the device.
const CACHE = 'lev-app-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // Only same-origin GET requests (the app itself). API calls (e.g. AI suggestions) go straight to the network.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  // Network first, so updates arrive quickly; fall back to the cached copy when offline.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html'))),
  );
});
