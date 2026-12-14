/* sw.js — Service Worker للنسخة التجريبية: يخزّن الأصول الأساسية (ومكتبات CDN بعد أول تحميل) ليفتح الموقع بلا إنترنت. */
const CACHE = 'hrm-demo-v3';
const CORE = [
  './',
  './index.html',
  './css/app.css',
  './js/data.js',
  './js/store.js',
  './js/relief-app.js',
  './js/views-crud.js',
  './js/views-ops.js',
  './manifest.webmanifest',
  './icons/favicon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(CORE.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function cacheFirst(request) {
  return caches.match(request).then((hit) => {
    if (hit) return hit;
    return fetch(request).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
      }
      return res;
    });
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // التنقل: عند انقطاع الشبكة أعطِ index.html المخزّن
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./'))));
    return;
  }
  // نفس الأصل: من الكاش أولًا
  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(req).catch(() => caches.match('./index.html')));
    return;
  }
  // مكتبات CDN: من الكاش بعد أول تحميل
  if (/unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/.test(url.hostname)) {
    event.respondWith(cacheFirst(req));
  }
});
