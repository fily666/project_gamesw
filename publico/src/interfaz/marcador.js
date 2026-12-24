// © 2026 FilyRincon. Todos los derechos reservados.
// Nivel, tiempo, calcomanías y cuánto falta por recorrer.
import { avance, calcosDe } from '../fisica/mundo.js';
import { minutos } from './textos.js';

const $ = id => document.getElementById(id);
const pon = (id, texto) => { if ($(id).textContent !== texto) $(id).textContent = texto; };
const lugar = (id, donde) => { const izq = `${(Math.max(0, Math.min(1, donde)) * 100).toFixed(1)}%`; if ($(id).style.left !== izq) $(id).style.left = izq; };

/** `rival` es { avance } en las carreras. */
export function marcador(mundo, rival = null) {
  const { nivel, estado } = mundo;
  pon('nivel', `${nivel.carrera ? 'Pista' : 'Nivel'} ${nivel.numero}`);
  pon('reloj', minutos(estado.t));
  ['calcos-limon', 'calcos-mora'].forEach((id, jugo) => {
    const { juntas, total } = calcosDe(mundo, jugo);
    pon(id, `${juntas}/${total}`);
  });
  const tramos = String(nivel.tramos.length), caja = $('recorrido');
  if (caja.style.getPropertyValue('--tramos') !== tramos) caja.style.setProperty('--tramos', tramos);
  lugar('van', avance(mundo));
  $('va-rival').hidden = !rival;
  if (rival) lugar('va-rival', rival.avance);
  const cuenta = estado.cuenta > 0 ? String(Math.min(3, Math.ceil(estado.cuenta))) : '';
  if ($('cuenta').textContent !== cuenta) { $('cuenta').textContent = cuenta; $('cuenta').hidden = !cuenta; }
}
