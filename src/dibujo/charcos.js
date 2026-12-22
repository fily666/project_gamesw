import { casilla } from '../fisica/colisiones.js';
import { azar, disco, LIMON, MORA, T } from './pincel.js';

const LIQUIDO = {
  L: { base: LIMON.base, luz: LIMON.luz, fondo: '#f0a800' },
  M: { base: MORA.base, luz: MORA.luz, fondo: MORA.sombra },
  J: { base: '#8fe8ee', luz: '#ffffff', fondo: '#5cc9d4' },
};

export function charcos(c, nivel, t) {
  nivel.mapa.forEach((fila, y) => [...fila].forEach((letra, x) => {
    if (!LIQUIDO[letra] || casilla(nivel, x - 1, y) === letra) return;
    let largo = 1;
    while (casilla(nivel, x + largo, y) === letra) largo++;
    charco(c, letra, x, y, largo, t);
  }));
}

function charco(c, letra, x, y, largo, t) {
  const { base, luz, fondo } = LIQUIDO[letra];
  const X = x * T, Y = y * T, w = largo * T, ola = i => Math.sin(i * .11 + t * 2.4) * 1.8;

  c.save(); c.beginPath(); c.roundRect(X, Y - 6, w, T * .75 + 6, [0, 0, 11, 11]); c.clip();
  c.fillStyle = base; c.fillRect(X, Y + 3, w, T);
  c.fillStyle = fondo; c.fillRect(X, Y + 13, w, T);
  c.fillStyle = luz; c.beginPath(); c.moveTo(X, Y + 9);
  for (let i = 0; i <= w; i += 6) c.lineTo(X + i, Y + 3 + ola(i));
  for (let i = w; i >= 0; i -= 6) c.lineTo(X + i, Y + 6.5 + ola(i));
  c.fill(); c.restore();

  const burbujas = largo * 2;
  for (let i = 0; i < burbujas; i++) {
    if (letra === 'J') {
      const r = 4 + azar(i * 5 + x) * 5, bx = X + i * (w - 14) / (burbujas - 1);
      disco(c, bx + 7, Y + 3 - r * .3 + Math.sin(t * 2 + i), r, '#ffffffe6');
      disco(c, bx + 5, Y + 1 - r * .4, r * .3, '#c7f6f8');
    } else {
      const sube = (t * .35 + azar(i + x)) % 1;
      disco(c, X + 8 + azar(i * 3 + x) * (w - 16), Y + 19 - sube * 13, 1.8, luz);
    }
  }
}
