// Los dibujos de los dos tipos de juego: una pantalla con las dos frutas, o dos celulares con una cada uno.
import { fruta } from './frutas.js';
import { bloque, CREMA, ovalo, VINO } from './pincel.js';

const ANCHO = 300, ALTO = 150;

function parada(c, i, x, y, tamaño, mira) {
  const quieta = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, suelo: true, dir: mira, zancada: 0, escalon: 0, empuja: false };
  c.save(); c.translate(x, y); c.scale(tamaño, tamaño);
  fruta(c, { frutas: [quieta, quieta] }, i, 1, 1);
  c.restore();
}

/** Una pantalla con su pared y su piso. */
function pantalla(c, x, y, ancho, alto, borde, pared) {
  bloque(c, x, y, ancho, alto, borde + 5, VINO);
  c.save(); c.beginPath(); c.roundRect(x + borde, y + borde, ancho - 2 * borde, alto - 2 * borde, 5); c.clip();
  c.fillStyle = pared; c.fillRect(x, y, ancho, alto);
  c.fillStyle = '#5f1f47'; c.fillRect(x, y + alto - borde - 13, ancho, 20);
  c.fillStyle = CREMA; c.fillRect(x, y + alto - borde - 16, ancho, 5);
  c.restore();
  return y + alto - borde - 16;
}

const MODOS = {
  uno(c) {
    const piso = pantalla(c, 62, 8, 176, 116, 8, '#ffb9a4');
    ovalo(c, 150, 130, 34, 6, '#3b0c2b40'); bloque(c, 138, 122, 24, 10, 2, VINO); bloque(c, 112, 130, 76, 8, 4, VINO);
    parada(c, 0, 116, piso, 1.35, 1); parada(c, 1, 184, piso, 1.35, -1);
  },
  dos(c) {
    c.setLineDash([1, 11]); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#fff';
    c.beginPath(); c.moveTo(96, 24); c.quadraticCurveTo(150, -6, 204, 24); c.stroke(); c.setLineDash([]);
    [[0, 6, '#bfe9e4', 1], [1, 158, '#ffb9a4', -1]].forEach(([i, x, pared, mira]) => {
      const piso = pantalla(c, x, 38, 136, 92, 7, pared);
      parada(c, i, x + 68, piso, 1.05, mira);
    });
  },
};

export function dibujoModo(cual, escala = 2) {
  const lamina = document.createElement('canvas');
  lamina.width = ANCHO * escala; lamina.height = ALTO * escala;
  const c = lamina.getContext('2d');
  c.scale(escala, escala);
  MODOS[cual](c);
  return lamina;
}
