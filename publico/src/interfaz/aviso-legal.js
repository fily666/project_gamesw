// © 2026 FilyRincon. Todos los derechos reservados.
// Los Términos y la Política de privacidad prometen avisar en el juego cuando cambia algo importante. Sale una sola vez en cada
// navegador, y no a quien los acaba de aceptar.
import { guarda, lee } from '../cuenta/almacen.js';
import { ventana } from './avisos.js';
import { legal, nodo } from './nodos.js';

const CLAVE = 'limon-y-mora:legal';
/** La fecha de legal/ con el último cambio importante. Al cambiarla vuelve a salir el aviso: hay que escribir de qué se trata. */
export const CAMBIO = '2026-12-25';

export const yaLosVio = () => guarda(CLAVE, CAMBIO);

export function avisaCambioLegal() {
  if (lee(CLAVE) === CAMBIO) return;
  yaLosVio();
  ventana({
    titulo: 'Cambiaron los Términos y la Privacidad',
    contenido: [
      nodo('p', {}, 'En el juego al azar, si no se junta gente a tiempo, el juego puede completar la partida con jugadores automáticos (bots). En la partida no se señala quién es un bot.'),
      nodo('p', {}, 'Puedes leer los ', legal('terminos.html#bots', 'Términos'), ' y la ', legal('privacidad.html#bots', 'Política de privacidad'), '.'),
    ],
    botones: [{ texto: 'Entendido' }],
  });
}
