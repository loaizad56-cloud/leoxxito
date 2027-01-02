// Guarda la app completa en el iPad para que abra sin internet.
// Al publicar cambios hay que subir el número de VERSION.
const VERSION = 'leoxxito-13';
const ARCHIVOS = ['./', 'css/app.css', 'js/logo.js', 'js/core.js', 'js/db.js', 'js/ejemplo.js', 'js/dibujos.js', 'js/graficas.js', 'js/candado.js', 'js/cuentas.js', 'js/caja.js', 'js/sincro.js', 'js/app.js', 'fonts/outfit.woff2', 'manifest.webmanifest', 'icons/leon-180.png', 'icons/leon-192.png', 'icons/leon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' }))))
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('leoxxito-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const pide = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(VERSION).then(c => c.match(pide, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    if (cs[0]) { cs[0].postMessage('avisos'); return cs[0].focus(); }
    return self.clients.openWindow('./#avisos');
  }));
});
