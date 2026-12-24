// © 2026 FilyRincon. Todos los derechos reservados.
import { crearMundo, paso } from '../../publico/src/fisica/mundo.js';
import { DT } from '../../publico/src/fisica/constantes.js';
import nivel1 from '../../publico/src/niveles/cuartos/cuarto-1.js';

export const QUIETA = {}, DER = { der: true }, IZQ = { izq: true }, SALTA = { salta: true };

/** Juega `segundos` de un nivel (el 1 si no se dice otro). `mandos` puede ser fijo o una función (mundo, n) => mandos. */
export function simula({ nivel = nivel1, prepara, mandos = [QUIETA, QUIETA], segundos, cadaPaso }) {
  const mundo = crearMundo(nivel);
  mundo.estado.fase = 'juega';
  prepara?.(mundo.estado);
  for (let n = 0; n < segundos / DT; n++) {
    paso(mundo, typeof mandos === 'function' ? mandos(mundo, n) : mandos);
    cadaPaso?.(mundo);
  }
  return mundo.estado;
}
export const pon = (objeto, x, y) => Object.assign(objeto, { x, y, px: x, py: y });
