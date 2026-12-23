// La gelatina: un bloque que tiembla cuando alguien rebota en él.
import { casilla } from '../fisica/colisiones.js';
import { bloque, ovalo, T } from './pincel.js';

const DURA = .7;

/** `rebotes` es [{ x, y, hace }] en casillas y segundos. */
export function gelatinas(c, nivel, t, rebotes) {
  nivel.mapa.forEach((fila, y) => [...fila].forEach((letra, x) => {
    if (letra !== 'G' || casilla(nivel, x - 1, y) === 'G') return;
    let largo = 1;
    while (casilla(nivel, x + largo, y) === 'G') largo++;
    const golpe = rebotes.find(r => Math.abs(r.y - y) < .5 && r.x > x - .5 && r.x < x + largo + .5);
    const fuerza = golpe ? Math.cos(golpe.hace * 26) * (1 - golpe.hace / DURA) * 9 : 0;
    gelatina(c, x * T, y * T, largo * T, fuerza + Math.sin(t * 2.6 + x) * .8);
  }));
}

export const siguenTemblando = (rebotes, dt) => rebotes.filter(r => (r.hace += dt) < DURA);

function gelatina(c, X, Y, w, baja) {
  const abre = Math.max(0, baja) * .35;
  const forma = (m, color) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(X + 2 + m, Y + T - 4);
    c.quadraticCurveTo(X - abre + m, Y + 12, X + 5 + m, Y + m);
    c.quadraticCurveTo(X + w / 2, Y + m + baja, X + w - 5 - m, Y + m);
    c.quadraticCurveTo(X + w + abre - m, Y + 12, X + w - 2 - m, Y + T - 4);
    c.closePath(); c.fill();
  };
  forma(0, '#d81e5b'); forma(3, '#ff5c8a');
  c.save(); c.globalAlpha = .8;
  ovalo(c, X + w * .3, Y + 9 + baja * .5, w * .16, 2.6, '#ffd0de'); ovalo(c, X + w * .55, Y + 8 + baja * .5, 3, 2, '#ffd0de');
  c.restore();
  bloque(c, X + 1, Y + T - 6, w - 2, 6, 2, '#9b4a78');
}
