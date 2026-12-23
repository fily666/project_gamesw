// Nivel, tiempo y calcomanías.
import { calcosDe } from '../fisica/mundo.js';
import { minutos } from './textos.js';

const $ = id => document.getElementById(id);
const pon = (id, texto) => { if ($(id).textContent !== texto) $(id).textContent = texto; };

export function marcador(mundo) {
  pon('nivel', `Nivel ${mundo.nivel.id}`);
  pon('reloj', minutos(mundo.estado.t));
  ['calcos-limon', 'calcos-mora'].forEach((id, fruta) => {
    const { juntas, total } = calcosDe(mundo, fruta);
    pon(id, `${juntas}/${total}`);
  });
}
