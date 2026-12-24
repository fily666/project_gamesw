// © 2026 FilyRincon. Todos los derechos reservados.
// La mejor partida de cada nivel de quien juega sin cuenta, en su navegador: { n: vasos, t: segundos }.
import { guarda, lee } from './cuenta/almacen.js';
import { NIVELES, PISTAS } from './niveles/index.js';

const clave = id => `limon-y-mora:${id}`;

/** Primero cuentan los vasos y luego el tiempo. */
export const supera = (nueva, antes) => !antes || nueva.n > antes.n || (nueva.n === antes.n && nueva.t < antes.t);

export function leeMejor(id) {
  const mejor = lee(clave(id));
  return mejor?.n > 0 ? { n: Number(mejor.n), t: Number(mejor.t) || 0 } : null;
}
/** Los niveles cortos de antes eran del 1 al 30. Ya no se juegan, pero sus vasos dan monedas al inscribirse. */
const TODOS = [...Array.from({ length: 30 }, (_, i) => i + 1), ...[...NIVELES, ...PISTAS].map(n => n.id)];
export const leeMejores = () => Object.fromEntries(TODOS.map(id => [id, leeMejor(id)]).filter(([, mejor]) => mejor));
export const guardaMejor = (id, vasos, segundos) => guarda(clave(id), { n: vasos, t: segundos });
/** Borra de este navegador las que ya están en la cuenta. */
export const borraMejores = enCuenta => TODOS.forEach(id => { if (enCuenta[id]) guarda(clave(id), null); });
