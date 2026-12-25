// Lightweight PWA Service Worker — enables "Add to Home Screen" & caches vendor libs
const CACHE_NAME = 'svm-static-v2';
const PRECACHE = [
  './manifest.json',
  './assets/icon.svg',
  './js/vendor/lucide.min.js',
  './js/vendor/chart.umd.min.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(PRECACHE)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = e.request.url;
  if (e.request.method !== 'GET' || url.includes('script.google.com') || url.includes('googleusercontent.com')) return;
  if (url.includes('/js/vendor/') || url.includes('/assets/')) {
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        return resp;
      }))
    );
  }
});
