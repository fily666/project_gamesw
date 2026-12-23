// Las dos frutas en este dispositivo.
import { mandos } from '../entrada/mandos.js';
import { DT } from '../fisica/constantes.js';
import { crearMundo, paso } from '../fisica/mundo.js';

/** `avisa('juega' | 'pausa')` cuenta cuándo cambia la partida. En línea funciona igual: ver en-linea.js. */
export function partidaLocal({ nivel, avisa }) {
  let mundo = crearMundo(nivel);
  let sobra = 0;                                  // tiempo real que aún no se ha simulado

  function juega() { mundo.estado.fase = 'juega'; avisa('juega'); }
  return {
    enLinea: false,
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
    seguir() {
      if (mundo.estado.fase === 'pierde' || mundo.estado.fase === 'gana') mundo = crearMundo(nivel);
      juega();
    },
    reiniciar() { mundo = crearMundo(nivel); juega(); },
    elige(otro) { nivel = otro; mundo = crearMundo(nivel); juega(); },
    pausa() { if (mundo.estado.fase === 'juega') { mundo.estado.fase = 'pausa'; avisa('pausa'); } },
  };
}
