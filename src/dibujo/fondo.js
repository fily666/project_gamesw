// Pared, adornos y mostradores. No cambian durante la partida, así que se pintan una sola vez.
import { casilla, hondura } from '../fisica/colisiones.js';
import { azar, bloque, CREMA, disco, rodaja, T, VINO } from './pincel.js';

export function pintaFondo(nivel, ancho, alto, escala) {
  const lamina = document.createElement('canvas');
  lamina.width = ancho; lamina.height = alto;
  const c = lamina.getContext('2d');
  c.scale(escala, escala);
  pared(c, nivel);
  nivel.decorado.repisas.forEach(r => repisa(c, r));
  nivel.decorado.lamparas.forEach(l => lampara(c, l));
  mostradores(c, nivel);
  cubiertas(c, nivel);
  return lamina;
}

function pared(c, nivel) {
  const W = nivel.mapa[0].length * T, H = nivel.mapa.length * T;
  const cielo = c.createLinearGradient(0, 0, 0, H);
  cielo.addColorStop(0, '#ffc4b2'); cielo.addColorStop(1, '#ffa492');
  c.fillStyle = cielo; c.fillRect(0, 0, W, H);

  c.save(); c.globalAlpha = .55;
  nivel.decorado.rodajas.forEach(r => rodaja(c, r.x, r.y, r.r, r.borde, r.centro));
  c.restore();

  const alto = 22.5, ancho = 45;     // azulejos
  c.strokeStyle = '#ffffff40'; c.lineWidth = 1.5; c.beginPath();
  for (let y = 0; y <= H; y += alto) { c.moveTo(0, y); c.lineTo(W, y); }
  for (let fila = 0, y = 0; y < H; y += alto, fila++) {
    for (let x = fila % 2 ? ancho / 2 : 0; x < W; x += ancho) { c.moveTo(x, y); c.lineTo(x, y + alto); }
  }
  c.stroke();
}

function repisa(c, { x, y, ancho, semilla }) {
  const tapa = '#d9735f', frascos = ['#f6907c', '#ee7f6c', '#ffcf7a', '#c98bb5'];
  bloque(c, x, y, ancho, 6, 2, tapa);
  for (let i = 0, px = x + 8; px < x + ancho - 24; i++) {
    const a = azar(semilla + i), w = 16 + a * 10, h = 26 + azar(semilla + i * 3) * 26;
    bloque(c, px, y - h, w, h, 5, frascos[Math.floor(a * 4)]);
    bloque(c, px + w * .25, y - h - 7, w * .5, 9, 2, tapa);
    c.fillStyle = '#ffffff55'; c.fillRect(px + 3, y - h + 6, 3, h - 12);
    px += w + 7;
  }
}

function lampara(c, { x, y, cable }) {
  const b = y + cable;
  c.fillStyle = VINO; c.fillRect(x - 1.5, y, 3, cable);
  const luz = c.createRadialGradient(x, b + 14, 4, x, b + 14, 120);
  luz.addColorStop(0, '#fff6c9aa'); luz.addColorStop(1, '#fff6c900');
  c.fillStyle = luz; c.fillRect(x - 120, y, 240, 200);
  c.fillStyle = '#e8402a'; c.beginPath(); c.moveTo(x - 24, b + 16);
  c.quadraticCurveTo(x - 20, b - 8, x, b - 8);
  c.quadraticCurveTo(x + 20, b - 8, x + 24, b + 16);
  c.fill();
  disco(c, x, b + 17, 7, '#fff3b0');
}

function recorre(nivel, visita) {
  nivel.mapa.forEach((fila, y) => [...fila].forEach((letra, x) => visita(letra, x, y)));
}

function mostradores(c, nivel) {
  recorre(nivel, (letra, x, y) => {
    if (letra === '.') return;
    const X = x * T, Y = y * T, baja = hondura(letra) * T;
    if (y + 1 < nivel.mapa.length && casilla(nivel, x, y + 1) === '.') {
      const sombra = c.createLinearGradient(0, Y + T, 0, Y + T + 26);
      sombra.addColorStop(0, '#4b123655'); sombra.addColorStop(1, '#4b123600');
      c.fillStyle = sombra; c.fillRect(X, Y + T, T, 26);
    }
    c.fillStyle = VINO; c.fillRect(X - .3, Y + baja, T + .6, T - baja + .3);
    c.fillStyle = '#5f1f47'; c.fillRect(X, Y + baja + 4, T, Math.min(9, 24 - baja));
    if (baja < 12) c.fillRect(X, Y + 19, T, 9);
    if (azar(x * 7 + y * 31) > .72) {
      disco(c, X + 6, Y + 23.5, 1.6, '#9b4a78');
      disco(c, X + 24, Y + 23.5, 1.6, '#9b4a78');
    }
  });
}

/** La franja clara que muestra dónde se puede caminar. */
function cubiertas(c, nivel) {
  const libre = (x, y) => casilla(nivel, x, y) === '.';
  const cubierta = (x, y) => casilla(nivel, x, y) === '#' && libre(x, y - 1);
  recorre(nivel, (_, x, y) => {
    if (y === 0 || !cubierta(x, y)) return;
    const X = x * T, Y = y * T, finIzq = !cubierta(x - 1, y), finDer = !cubierta(x + 1, y);
    const izq = finIzq && libre(x - 1, y) ? 3 : .3, der = finDer && libre(x + 1, y) ? 3 : .3;
    const ri = finIzq ? 4 : 0, rd = finDer ? 4 : 0;
    bloque(c, X - izq, Y, T + izq + der, 8, [ri, rd, rd, ri], CREMA);
    c.fillStyle = '#e9b9a0'; c.fillRect(X, Y + 6, T, 2);
  });
}
