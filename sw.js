// Dawa Dost service worker: lets the app install on a phone and open
// without internet. Reading a prescription with Gemini still needs internet.

const VERSION = 'dawa-dost-v3';
const SHELL = [
  './', './index.html', './scan.html', './result.html', './safety.html', './history.html',
  './manifest.webmanifest', './css/style.css',
  './js/i18n.js', './js/guard.js', './js/gemini.js', './js/schedule.js', './js/interactions.js',
  './js/redact.js', './js/ui.js', './js/basicOcr.js', './js/pwa.js', './js/extras.js',
  './samples/grandma-bp-sugar.svg', './samples/fever-cold.svg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // Only handle this site's own files. Gemini, fonts and the OCR library go straight to the network.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Network first, so updates show up straight away; fall back to the saved copy when offline.
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
