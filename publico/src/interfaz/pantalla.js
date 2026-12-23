// En el celular el juego va siempre acostado. Donde el navegador lo permite (Android) se pone a pantalla completa y
// se fija horizontal. Donde no (iPhone), estilos/celular.css gira la página y basta con girar el celular.
const celular = matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 520px)');

/** Solo funciona justo después de tocar algo. Si el navegador no quiere, el juego sigue igual. */
export async function ponHorizontal() {
  if (!celular.matches || document.fullscreenElement || !document.fullscreenEnabled) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape');
  } catch { /* sigue con la página girada */ }
}

let quiere = false, candado = null;
async function enciende() {
  if (!quiere || candado || document.hidden) return;
  try {
    candado = await navigator.wakeLock?.request('screen');
    candado?.addEventListener('release', () => { candado = null; });
    if (!quiere) candado?.release();
  } catch { /* batería baja o navegador viejo */ }
}
document.addEventListener('visibilitychange', enciende);     // al salir de la página se suelta solo

/** Evita que la pantalla se apague mientras se espera a la otra persona o se juega en línea. */
export function mantenEncendida(si) {
  quiere = si;
  if (si) enciende(); else candado?.release();
}
