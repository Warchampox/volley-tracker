/* ============================ VB Prep — Service Worker =============================
   IMPORTANTE PARA FUTUROS DEPLOYS:
   Sube el número de CACHE_NAME ("vbprep-v44", "vbprep-v45", ...) en CADA entrega
   (como dice CLAUDE.md). Si no lo subes, los usuarios con la app instalada seguirán
   viendo la versión vieja indefinidamente, porque el app shell se sirve cache-first.
   No hay build tools: solo edita esta constante.
======================================================================================= */

const CACHE_NAME = "vbprep-v49";
// Chart.js y SortableJS (CDN) en una caché de nombre FIJO que `activate` no borra:
// si se actualiza la app sin señal, siguen estando los gráficos y el arrastre.
const CDN_CACHE = "vbprep-cdn";
const CDN_URLS = [
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js",
  "https://cdn.jsdelivr.net/npm/sortablejs@1.15.2/Sortable.min.js",
];

// App shell propio (mismo origen). "./" cubre la navegación a la raíz de la app.
const APP_SHELL = [
  "./",
  "index.html",
  "estilos.css",
  "app.js",
  "bodymap.js", // dibujos del mapa muscular (solo datos)
  "inicio.js", // animación al abrir
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-512-maskable.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/vbprep-logo.png",
  "icons/vbprep-player.png",
];

self.addEventListener("install", (e) => {
  // Sin skipWaiting() acá: el worker nuevo queda en "waiting" hasta que
  // app.js pida activarlo (mensaje SKIP_WAITING), después de que el usuario
  // confirme "Recargar" en el aviso de actualización disponible.
  e.waitUntil(
    caches.open(CACHE_NAME)
      // cache: "reload": cada archivo se pide a la red, nunca a la caché HTTP
      // del navegador (GitHub Pages la deja 10 min); si no, una versión nueva
      // podía instalarse con un app.js o estilos.css viejos.
      .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: "reload" }))))
      // Las librerías del CDN, sin bloquear la instalación si no hay red.
      .then(() => caches.open(CDN_CACHE)).then((cdn) => Promise.all(CDN_URLS.map((u) =>
        cdn.match(u).then((hit) => hit || fetch(u, { mode: "no-cors" }).then((res) => cdn.put(u, res)).catch(() => {})))))
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      // Cualquier caché de una versión anterior (incluidas las "pesitas-*" y
      // "goat-*" de los nombres anteriores) se borra — este origen solo cachea esta app.
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== CDN_CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  if (url.origin === self.location.origin) {
    // Assets propios: cache-first (rápido y funciona offline).
    e.respondWith(
      caches.match(e.request, { ignoreSearch: true }).then((hit) =>
        hit ||
        fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(() => {});
          }
          return res;
        }).catch(() =>
          // Navegación offline a una ruta no cacheada: entrega el shell.
          e.request.mode === "navigate" ? caches.match("./") : Response.error()
        )
      )
    );
  } else {
    // Otros orígenes (Chart.js y SortableJS por CDN): network-first, guardando en la caché fija del CDN.
    e.respondWith(
      fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CDN_CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() =>
        caches.match(e.request).then((hit) => hit || Response.error())
      )
    );
  }
});
