// © 2026 FilyRincon. Todos los derechos reservados.
import { mandos } from './mandos.js';

const MOVER = {
  KeyA: [0, 'izq'], KeyD: [0, 'der'], KeyW: [0, 'salta'],
  ArrowLeft: [1, 'izq'], ArrowRight: [1, 'der'], ArrowUp: [1, 'salta'],
  KeyJ: [2, 'izq'], KeyL: [2, 'der'], KeyI: [2, 'salta'],
  KeyF: [3, 'izq'], KeyH: [3, 'der'], KeyT: [3, 'salta'],
};
/** Las teclas de cada fruta, como se muestran sobre ella al empezar: izquierda, saltar y derecha. */
export const TECLAS = [['A', 'W', 'D'], ['←', '↑', '→'], ['J', 'I', 'L'], ['F', 'T', 'H']];

/** acciones = { jugando(), enCartel(), enAyuda(), principal(), pausa(), reiniciar(), sonido(), frase(n) } */
export function escuchaTeclado(acciones) {
  const ATAJO = {
    KeyP: acciones.pausa, Escape: acciones.pausa,
    KeyR: acciones.reiniciar, KeyM: acciones.sonido,
  };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (acciones.enAyuda()) return;                  // Escape y Enter son de la ventana, no del juego
    if (e.target.tagName === 'INPUT') return;        // está escribiendo
    const mover = MOVER[e.code];
    if (mover && acciones.jugando()) {
      e.preventDefault();
      mandos[mover[0]][mover[1]] = true;
      return;
    }
    if (e.repeat) return;
    const confirma = e.code === 'Enter' || e.code === 'Space';
    if (confirma && acciones.enCartel() && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      acciones.principal();
    } else {
      ATAJO[e.code]?.();
      if (/^Digit[1-9]$/.test(e.code)) acciones.frase(e.code.slice(-1) - 1);
    }
  });
  addEventListener('keyup', e => {
    const mover = MOVER[e.code];
    if (mover) mandos[mover[0]][mover[1]] = false;
  });
}
