import { crearMundo, paso } from '../../publico/src/fisica/mundo.js';
import { DT } from '../../publico/src/fisica/constantes.js';
import nivel1 from '../../publico/src/niveles/nivel-1.js';

export const QUIETA = {}, DER = { der: true }, IZQ = { izq: true }, SALTA = { salta: true };

/** Juega `segundos` del nivel 1. `mandos` puede ser fijo o una función (mundo, n) => mandos. */
export function simula({ prepara, mandos = [QUIETA, QUIETA], segundos, cadaPaso }) {
  const mundo = crearMundo(nivel1);
  mundo.estado.fase = 'juega';
  prepara?.(mundo.estado);
  for (let n = 0; n < segundos / DT; n++) {
    paso(mundo, typeof mandos === 'function' ? mandos(mundo, n) : mandos);
    cadaPaso?.(mundo);
  }
  return mundo.estado;
}
export const pon = (objeto, x, y) => Object.assign(objeto, { x, y, px: x, py: y });
