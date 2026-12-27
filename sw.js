/* Makes the app work offline once it is hosted. Change VERSION with every release. */
const VERSION = 'perameter-10';
const FILES = ['./', 'css/app.css', 'js/logic.js', 'js/calc.js', 'js/catalog.js', 'js/tools-files.js', 'js/tools-study.js', 'js/tools-life.js', 'vendor/qrcode.js', 'js/art.js', 'js/store.js', 'js/files.js', 'js/sharpen.js', 'js/app.js',
  'vendor/pdf-lib.min.js', 'fonts/gabarito.woff2', 'fonts/atkinson.woff2', 'icon.svg', 'icon-192.png', 'icon-512.png', 'privacy.html', 'manifest.webmanifest'];
// Large helpers only one tool needs. They're kept after their first use, and stay through updates. Change the number if a file changes.
const BIG = 'perameter-extra-1', BIG_FILES = /\/vendor\/(tf-core\.min|tf-backend-webgl\.min|photo-model)\.js$/;
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith('perameter-') && n !== VERSION && n !== BIG).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (BIG_FILES.test(new URL(e.request.url).pathname)) return e.respondWith(caches.open(BIG).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; }))));
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' && !/\/privacy(\.html)?$/.test(new URL(e.request.url).pathname) ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
