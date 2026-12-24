// © 2026 FilyRincon. Todos los derechos reservados.
// Deja una copia del juego en el dispositivo para poder abrirlo sin internet. Con internet siempre manda lo publicado:
// la copia solo se usa cuando no hay conexión, así que nadie se queda en una versión vieja.
const NOMBRE = 'limon-y-mora-';

addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));

addEventListener('fetch', e => {
  const { request: pedido } = e;
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== location.origin) return;
  // La página del juego es la misma con cualquier enlace: ?sala=…, ?amigo=…
  e.respondWith(fetch(pedido).catch(async () => await caches.match(pedido.mode === 'navigate' && !pedido.url.includes('/legal/') ? './' : pedido) ?? Response.error()));
});

/** El juego manda la lista de lo que cargó: ver src/interfaz/sin-internet.js. */
addEventListener('message', e => { if (Array.isArray(e.data?.guarda)) e.waitUntil(guarda(e.data.guarda)); });

/** Guarda todo o nada, en una copia nueva: mezclar archivos de dos versiones dejaría el juego sin abrir. */
async function guarda(archivos) {
  const nueva = NOMBRE + Date.now(), copia = await caches.open(nueva);
  try {
    // Se acaban de descargar, así que salen de la memoria del navegador. Las páginas no: quien entró por un enlace (?sala=…) puede
    // tener ahí la portada de otra versión.
    await Promise.all(archivos.map(async a => {
      const r = await fetch(a, { cache: /(\/|\.html)$/.test(a) ? 'no-cache' : 'force-cache' });
      if (!r.ok) throw new Error(a);
      await copia.put(a, r);
    }));
  } catch { return caches.delete(nueva); }
  for (const vieja of await caches.keys()) if (vieja.startsWith(NOMBRE) && vieja < nueva) await caches.delete(vieja);   // con dos pestañas, no la que acaba de hacer la otra
}
