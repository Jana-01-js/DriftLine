/* Driftline — Service Worker
   Caches the app shell so the dashboard, analytics, and settings pages
   keep working offline. Data itself lives in localStorage, not the cache. */

const CACHE_NAME = 'driftline-v1';
const APP_SHELL = [
  'index.html',
  'dashboard.html',
  'analytics.html',
  'settings.html',
  'about.html',
  '404.html',
  'css/variables.css',
  'css/style.css',
  'css/animations.css',
  'css/responsive.css',
  'js/storage.js',
  'js/app.js',
  'js/ui.js',
  'js/animations.js',
  'js/charts.js',
  'manifest.json',
  'assets/icons/favicon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
