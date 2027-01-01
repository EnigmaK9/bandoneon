const CACHE_NAME = 'doble-a-wasm-v33';
const ASSETS = [
  './tablet.html',
  './index.html',
  './style.css',
  './app.js',
  './layout.js',
  './tutorial.js',
  './worklet-processor.js',
  './tango_bandoneon_wasm.wasm',
  './manifest.webmanifest',
  './sounds/bandoneon_v2.sf2',
  './sounds/Bandoneon.sf2',
  './sounds/mi_troilo/1_bb2.wav',
  './sounds/mi_troilo/2_f2.wav',
  './sounds/mi_troilo/3_c3.wav',
  './sounds/mi_troilo/4_g3.wav',
  './sounds/mi_troilo/5_d4.wav',
  './sounds/mi_troilo/6_a4.wav',
  './sounds/mi_troilo/7_e5.wav',
  './sounds/mi_troilo/8_b5.wav',
  './sounds/mi_troilo/9_f6.wav',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.url.includes('/api/')) return;
  const parsedUrl = new URL(event.request.url);
  const pathname = parsedUrl.pathname;
  const isCodeOrHtml =
    pathname.endsWith('.js') ||
    pathname.endsWith('.html') ||
    pathname.endsWith('.css') ||
    pathname.endsWith('.wasm') ||
    pathname.endsWith('/');

  if (isCodeOrHtml) {
    // Network-first for code/HTML (even with ?v=... query strings!) so new songs appear immediately
    event.respondWith(
      fetch(event.request)
        .then((resp) => {
          if (resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return resp;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
    return;
  }

  // Cache-first for heavy WASM & audio banks
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || fetch(event.request))
  );
});
