/* بصمة — Service Worker: يخزّن ملفات الواجهة فقط، ولا يخزّن أي بيانات من الخادم */
const C = 'basma-v1.8.8';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'config.js', 'vendor/jszip.min.js', 'vendor/qrgen.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/cd-logo.png', 'icons/icon-32.png', 'icons/icon-180.png', 'favicon.ico', 'go/index.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
});
