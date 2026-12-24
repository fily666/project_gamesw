// © 2026 FilyRincon. Todos los derechos reservados.
// Botones grandes para escoger entre pocas cosas: el modo de juego o cuántas frutas.
import { dibujoModo } from '../dibujo/modos.js';
import { nodo } from './nodos.js';

/** `modos` es { modo: [nombre, detalle] }. El primero queda para Enter. */
export const opcionesDeModo = (modos, al) => nodo('div.modos', {}, Object.entries(modos).map(([modo, [nombre, detalle]], i) =>
  nodo('button', { al: () => al(modo), 'data-primero': i === 0, 'data-modo': modo }, dibujoModo(modo), nodo('span', {}, nodo('b', {}, nombre), nodo('small', {}, detalle)))));

/** Varias opciones cortas de las que siempre hay una puesta. `opciones` es [[valor, texto]]. */
export function selector(titulo, opciones, valor, al) {
  const botones = opciones.map(([v, texto]) => nodo('button', { 'aria-pressed': String(v === valor), al() {
    for (const [i, b] of botones.entries()) b.setAttribute('aria-pressed', String(opciones[i][0] === v));
    al(v);
  } }, texto));
  return nodo('div.selector', { role: 'group', 'aria-label': titulo }, nodo('span', {}, titulo), botones);
}
