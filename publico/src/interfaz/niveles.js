// © 2026 FilyRincon. Todos los derechos reservados.
// Las tarjetas para elegir nivel: su dibujo, su nombre y los vasos que ya se ganaron.
import { miniatura } from '../dibujo/escena.js';
import { NIVELES } from '../niveles/index.js';
import { minutos } from './textos.js';

/** Lo que se anota en una pista que se ganó sin llegar, porque la otra pareja se fue. */
export const SIN_TIEMPO = 3600;
const dibujos = new Map();       // cada miniatura se pinta una sola vez

const VASITO = lleno => `<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M2 2H18L15 22H5Z" fill="${lleno ? '#ffd21f' : 'none'}" stroke="#3b0c2b" stroke-width="2.4" stroke-linejoin="round"/></svg>`;

/** El primer nivel sin ganar, contando desde 0. Si ya los ganó todos, el último. */
export function nivelQueToca(marcas) {
  const falta = NIVELES.findIndex(n => !marcas[n.id]?.n);
  return falta < 0 ? NIVELES.length - 1 : falta;
}

/** Una por nivel, con sus `marcas` { id: { n, t } }. La que toca queda marcada, para que Enter la abra. `lista` también puede ser la de las pistas. */
export function tarjetas({ marcas, al, lista = NIVELES }) {
  const toca = lista === NIVELES ? nivelQueToca(marcas) : 0;
  return lista.map((nivel, i) => {
    const boton = document.createElement('button'), marca = marcas[nivel.id], ganados = marca?.n ?? 0, tiempo = marca?.t < SIN_TIEMPO ? minutos(marca.t) : '';
    boton.type = 'button';
    const como = nivel.carrera ? tiempo ? `Tu mejor tiempo: ${tiempo}` : marca ? 'Ganada' : 'Sin correr' : ganados ? `${ganados} de 3 vasos` : 'Sin jugar';
    boton.setAttribute('aria-label', `${nivel.carrera ? 'Pista' : 'Nivel'} ${nivel.numero}, ${nivel.nombre}. ${como}`);
    if (i === toca) boton.dataset.primero = '';
    if (!dibujos.has(nivel)) dibujos.set(nivel, miniatura(nivel, 320));
    boton.append(dibujos.get(nivel));
    boton.insertAdjacentHTML('beforeend', `<b>${nivel.numero}</b>
      <span class="ganados">${nivel.carrera ? tiempo || (marca ? 'Ganada' : '') : [1, 2, 3].map(n => VASITO(n <= ganados)).join('')}</span><span class="nombre">${nivel.nombre}</span>`);
    boton.addEventListener('click', () => al(nivel));
    return boton;
  });
}
