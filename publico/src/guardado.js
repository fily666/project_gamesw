// La mejor partida de cada nivel de quien juega sin cuenta, en su navegador: { n: vasos, t: segundos }.
import { guarda, lee } from './cuenta/almacen.js';
import { NIVELES } from './niveles/index.js';

const clave = id => `limon-y-mora:${id}`;

/** Primero cuentan los vasos y luego el tiempo. */
export const supera = (nueva, antes) => !antes || nueva.n > antes.n || (nueva.n === antes.n && nueva.t < antes.t);

export function leeMejor(id) {
  const mejor = lee(clave(id));
  return mejor?.n > 0 ? { n: Number(mejor.n), t: Number(mejor.t) || 0 } : null;
}
export const leeMejores = () => Object.fromEntries(NIVELES.map(n => [n.id, leeMejor(n.id)]).filter(([, mejor]) => mejor));
export const guardaMejor = (id, vasos, segundos) => guarda(clave(id), { n: vasos, t: segundos });
export const borraMejores = () => NIVELES.forEach(n => guarda(clave(n.id), null));
