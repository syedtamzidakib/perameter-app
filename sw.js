/* Makes the app work offline once it is hosted. Change VERSION with every release. */
const VERSION = 'perameter-11';
const FILES = ['./', 'css/app.css', 'js/logic.js', 'js/calc.js', 'js/catalog.js', 'js/tools-files.js', 'js/tools-study.js', 'js/tools-life.js', 'vendor/qrcode.js', 'js/art.js', 'js/store.js', 'js/files.js', 'js/app.js',
  'vendor/pdf-lib.min.js', 'fonts/gabarito.woff2', 'fonts/atkinson.woff2', 'icon.svg', 'icon-192.png', 'icon-512.png', 'privacy.html', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith('perameter-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' && !/\/privacy(\.html)?$/.test(new URL(e.request.url).pathname) ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
