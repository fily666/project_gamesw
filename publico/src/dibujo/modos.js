// © 2026 FilyRincon. Todos los derechos reservados.
// Los dibujos de los tipos de juego: una pantalla con las frutas, dos celulares, una ruleta o cuántas personas juegan.
import { fruta } from './frutas.js';
import { bloque, CREMA, disco, FRESA, LIMON, MORA, NARANJA, ovalo, TAU, VINO } from './pincel.js';

const ANCHO = 300, ALTO = 150;

function parada(c, i, x, y, tamaño, mira) {
  const quieta = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, suelo: true, dir: mira, zancada: 0, escalon: 0, empuja: false };
  c.save(); c.translate(x, y); c.scale(tamaño, tamaño);
  fruta(c, { frutas: Array(4).fill(quieta) }, i, 1, 1);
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

/** Las frutas en fila sobre una mesa: la primera es quien juega y las otras son las personas que faltan. */
function fila(c, cuantas) {
  const paso = 62, x0 = 150 - (cuantas - 1) * paso / 2;
  bloque(c, 18, 124, 264, 12, 6, '#3b0c2b2e');
  for (let i = 0; i < cuantas; i++) parada(c, i, x0 + i * paso, 126, 1.75, i < cuantas / 2 ? 1 : -1);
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
  /** Una ruleta de frutas. */
  azar(c) {
    const x = 150, y = 78, r = 66;
    disco(c, x, y + 5, r + 6, '#3b0c2b33'); disco(c, x, y, r + 6, VINO);
    [LIMON.base, MORA.base, NARANJA.base, FRESA.base, LIMON.base, MORA.base, NARANJA.base, FRESA.base].forEach((color, k) => {
      c.fillStyle = color; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, (k - .5) / 8 * TAU, (k + .5) / 8 * TAU); c.fill();
    });
    c.strokeStyle = VINO; c.lineWidth = 3;
    for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); disco(c, x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1), 3.5, CREMA); }
    disco(c, x, y, 25, VINO); disco(c, x, y, 21, CREMA);
    c.fillStyle = VINO; c.font = '400 32px Shrikhand,Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + 2);
    c.fillStyle = CREMA; c.strokeStyle = VINO; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 13, 1); c.lineTo(x + 13, 1); c.lineTo(x, 25); c.closePath(); c.fill(); c.stroke();
    parada(c, 0, 40, 140, 1.5, 1); parada(c, 1, 260, 140, 1.5, -1);
  },
  pareja: c => fila(c, 2), trio: c => fila(c, 3), grupo: c => fila(c, 4),
  /** Dos parejas y la bandera de cuadros en la mitad. */
  carrera(c) {
    bloque(c, 18, 124, 264, 12, 6, '#3b0c2b2e');
    [[0, 34], [1, 84]].forEach(([i, x]) => parada(c, i, x, 126, 1.55, 1));
    [[2, 216], [3, 266]].forEach(([i, x]) => parada(c, i, x, 126, 1.55, -1));
    bloque(c, 122, 16, 6, 114, 3, VINO); bloque(c, 126, 18, 58, 44, 3, CREMA);
    c.fillStyle = VINO;
    for (let f = 0; f < 4; f++) for (let k = 0; k < 5; k++) if ((f + k) % 2) c.fillRect(127 + k * 11.2, 19 + f * 10.6, 11.2, 10.6);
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
