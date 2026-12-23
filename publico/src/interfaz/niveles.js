// Las tarjetas para elegir nivel: su dibujo, su nombre y los vasos que ya se ganaron en este navegador.
import { miniatura } from '../dibujo/escena.js';
import { leeMejor } from '../guardado.js';
import { NIVELES } from '../niveles/index.js';

const dibujos = new Map();       // cada miniatura se pinta una sola vez

const VASITO = lleno => `<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M2 2H18L15 22H5Z" fill="${lleno ? '#ffd21f' : 'none'}" stroke="#3b0c2b" stroke-width="2.4" stroke-linejoin="round"/></svg>`;

/** Una por nivel. La primera que falta por ganar queda marcada, para que Enter la abra. */
export function tarjetas(alElegir) {
  const ganados = NIVELES.map(n => leeMejor(n.id)?.n ?? 0);
  const toca = Math.max(0, ganados.indexOf(0));
  return NIVELES.map((nivel, i) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.setAttribute('aria-label', `Nivel ${nivel.id}, ${nivel.nombre}. ${ganados[i] ? `${ganados[i]} de 3 vasos` : 'Sin jugar'}`);
    if (i === toca) boton.dataset.primero = '';
    if (!dibujos.has(nivel)) dibujos.set(nivel, miniatura(nivel, 320));
    boton.append(dibujos.get(nivel));
    boton.insertAdjacentHTML('beforeend', `<b>${nivel.id}</b>
      <span class="ganados">${[1, 2, 3].map(n => VASITO(n <= ganados[i])).join('')}</span><span class="nombre">${nivel.nombre}</span>`);
    boton.addEventListener('click', () => alElegir(nivel));
    return boton;
  });
}
