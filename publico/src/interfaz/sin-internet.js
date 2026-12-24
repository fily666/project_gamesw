// © 2026 FilyRincon. Todos los derechos reservados.
// Para abrir el juego sin internet: cuando ya cargó bien, sw.js guarda una copia de todo lo que se usó.

const LEGAL = ['terminos.html', 'privacidad.html', 'derechos.html', 'legal.css'];

/** Lo que se descargó de este sitio para llegar hasta aquí, sin las preguntas a la cuenta, y las páginas legales. */
function loCargado() {
  const aqui = new URL('./', location.href).href;
  const nombres = performance.getEntriesByType('resource').map(r => r.name.split('#')[0]).filter(n => n.startsWith(aqui) && !n.includes('/rest/v1/') && !n.endsWith('/sw.js'));
  return [...new Set([aqui, ...nombres, ...LEGAL.map(a => `${aqui}legal/${a}`)])];
}

/** Si el navegador no puede, el juego sigue igual pero necesita internet para abrir. */
export async function guardaJuego() {
  try {
    await navigator.serviceWorker.register('sw.js');
    const { active } = await navigator.serviceWorker.ready;
    active.postMessage({ guarda: loCargado() });
  } catch { /* modo privado o navegador viejo */ }
}

/** Solo publicado: en http://localhost estorbaría a otros proyectos que usen el mismo puerto. */
export function escuchaSinInternet() {
  if (location.protocol !== 'https:' || !navigator.serviceWorker) return;
  // Un momento después de cargar, para no quitarle velocidad al inicio.
  const luego = () => setTimeout(guardaJuego, 3000);
  if (document.readyState === 'complete') luego(); else addEventListener('load', luego, { once: true });
}
