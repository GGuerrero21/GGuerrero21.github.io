const V = 'despensa-v3';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))));
  self.clients.claim();
});
const put = (r, x) => { if (x.ok) { const y = x.clone(); caches.open(V).then(c => c.put(r, y)); } return x; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // La app: primero red (siempre la versión nueva), caché si no hay internet.
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(x => put(r, x)).catch(() => caches.match(r)));
    return;
  }
  // Librerías y fuentes: caché con actualización en segundo plano.
  if (/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(x => put(r, x))));
  }
});
