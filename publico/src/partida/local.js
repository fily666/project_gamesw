// © 2026 FilyRincon. Todos los derechos reservados.
// Todas las frutas en este dispositivo: dos, o hasta cuatro con teclado.
import { mandos } from '../entrada/mandos.js';
import { DT } from '../fisica/constantes.js';
import { crearMundo, paso, reiniciaTramo } from '../fisica/mundo.js';

/** `avisa('juega' | 'pausa')` cuenta cuándo cambia la partida. En línea funciona igual: ver en-linea.js. */
export function partidaLocal({ nivel, avisa, cuantos = 2 }) {
  let mundo = crearMundo(nivel, { cuantos });
  let sobra = 0;                                  // tiempo real que aún no se ha simulado

  function juega() { mundo.estado.fase = 'juega'; avisa('juega'); }
  return {
    enLinea: false, yo: null, cuantos,
    get mundo() { return mundo; },
    get jugando() { return mundo.estado.fase === 'juega'; },
    get esperando() { return false; },
    get alfa() { return mundo.estado.fase === 'juega' ? sobra / DT : 1; },
    vista: () => mundo,

    /** La física avanza siempre en pasos iguales, sin importar los cuadros por segundo de la pantalla. */
    avanza(dt) {
      const eventos = [];
      for (sobra += dt; sobra >= DT; sobra -= DT) eventos.push(...paso(mundo, mandos));
      return eventos;
    },
    seguir() { if (mundo.estado.fase === 'gana') this.reiniciar(); else juega(); },
    reiniciar() { this.elige(nivel); },
    /** Vuelve al inicio del tramo, por si una caja quedó donde no era. */
    otraVezElTramo() { if (!(mundo.estado.viaje > 0)) reiniciaTramo(mundo); juega(); },       // por el pitillo ya van para el siguiente
    /** `desde` es { tramo, t, calcos, caidas } para seguir una partida que quedó a medias. */
    elige(otro, desde = null) {
      nivel = otro;
      mundo = crearMundo(nivel, { cuantos, tramo: desde?.tramo });
      if (desde) Object.assign(mundo.estado, { t: desde.t, calcos: [...desde.calcos], caidas: desde.caidas });
      juega();
    },
    pausa() { if (mundo.estado.fase === 'juega') { mundo.estado.fase = 'pausa'; avisa('pausa'); } },
  };
}
