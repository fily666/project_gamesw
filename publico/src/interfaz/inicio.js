// La pantalla de inicio: los tipos de juego y el panel de quien juega, que parece un recibo del puesto.
import { dibujoModo } from '../dibujo/modos.js';
import { nivelDe } from '../niveles/index.js';
import { cuantoTiempo } from './textos.js';

function crea(etiqueta, clase, ...dentro) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  e.append(...dentro);
  return e;
}
function boton(clase, al, ...dentro) {
  const b = crea('button', clase, ...dentro);
  b.type = 'button';
  b.addEventListener('click', al);
  return b;
}

/** `modos` es [{ dibujo, nombre, detalle, al }]. El primero es el que abre Enter. */
export function pantallaInicio({ perfil, modos, alNombre }) {
  const tarjetas = modos.map(({ dibujo, nombre, detalle, al }) =>
    boton('modo', al, dibujoModo(dibujo), crea('b', '', nombre), crea('span', '', detalle)));
  tarjetas[0].dataset.primero = '';
  return [crea('div', 'modos', ...tarjetas), panel(perfil, alNombre)];
}

function panel({ nombre, segundos, ganadas, perdidas, maximo }, alNombre) {
  const lista = crea('dl', '');
  for (const [que, cuanto, nota] of [
    ['Tiempo en juego', cuantoTiempo(segundos)],
    ['Partidas ganadas', ganadas],
    ['Partidas perdidas', perdidas],
    ['Nivel más alto', maximo || 'Ninguno', nivelDe(maximo)?.nombre],
  ]) {
    const valor = crea('dd', '', String(cuanto));
    if (nota) valor.append(crea('small', '', nota));
    lista.append(crea('div', '', crea('dt', '', que), valor));
  }
  const recibo = crea('section', 'recibo', crea('h3', '', nombre), lista, boton('suave', alNombre, 'Cambiar nombre'));
  recibo.setAttribute('aria-label', 'Tus estadísticas');
  return recibo;
}
