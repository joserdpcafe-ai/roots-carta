/* Service worker de la carta. Lo genera armar_pwa.py: no se edita a mano. */
const VERSION = "20261213-brochure5";
const CACHE = 'carta-' + VERSION;
const ARCHIVOS = [
  "./",
  ".nojekyll",
  "fonts/dm-serif-text-latin-400-italic.woff2",
  "fonts/dm-serif-text-latin-400-normal.woff2",
  "fonts/figtree-latin-italic.woff2",
  "fonts/figtree-latin-normal.woff2",
  "fonts/gloock-latin-400-normal.woff2",
  "icons/apple-touch-180.png",
  "icons/favicon-32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "img/impresa-coldbrew.webp",
  "img/impresa-lago.webp",
  "img/impresa-matraz.webp",
  "img/impresa-mojito.webp",
  "img/impresa-montaditos.webp",
  "img/impresa-portada.webp",
  "img/impresa-v60.webp",
  "index.html",
  "manifest.webmanifest"
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('carta-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// La pagina pide primero la red (para no mostrar un precio viejo) y, si no hay
// señal en 4 segundos, abre la ultima copia guardada. Imagenes y fuentes salen
// de la copia guardada, que se renueva con cada version.
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (new URL(r.url).origin !== self.location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(redPrimero(r)); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then((c) => c || fetch(r)));
});

function redPrimero(r) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 4000);
  return fetch(r, { signal: ctrl.signal })
    .then((res) => {
      clearTimeout(t);
      const raiz = new URL('./', self.registration.scope).pathname;
      const ruta = new URL(r.url).pathname;
      if (res.ok && (ruta === raiz || ruta === raiz + 'index.html')) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put('./', copia)); }
      return res;
    })
    .catch(() => caches.match('./').then((c) => c || caches.match('index.html')));
}
