// Modo sin conexión de Ignis Glass (la app del puente): guarda las pantallas; los datos del PC nunca se guardan.
const CACHE = 'ignis-glass-202612262052', ARCHIVOS = ["./","app.webmanifest","fuentes/BarlowCondensed_700Bold.ttf","fuentes/Inter_400Regular.ttf","fuentes/Inter_700Bold.ttf","fuentes/Oswald_700Bold.ttf","fuentes/SpaceGrotesk_700Bold.ttf","icono-512.webp","icons.js","index.html","movil/alertas.js","movil/cabina.css","movil/cabina.js","movil/herramientas.js","movil/icono.png","movil/movil.css","movil/movil.js","movil/paneles.js","movil/panoramica.html","movil/panoramica.js","puente.js","tema/bastion-esq.webp","tema/bastion.webp","tema/colores.css","tema/forja-esq.webp","tema/forja.webp","tema/logo.webp","tema/nexo-esq.webp","tema/nexo.webp","tema/tema.css"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('ignis-glass-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // primero la red (así llegan las versiones nuevas); sin internet, lo guardado
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
