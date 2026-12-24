// © 2026 FilyRincon. Todos los derechos reservados.
// Pared, adornos y mostradores. No cambian durante la partida, así que se pintan una sola vez: ver terreno.js.
import { casilla, hondura } from '../fisica/colisiones.js';
import { ADORNOS, hielo } from './adornos.js';
import { azar, bloque, CREMA, disco, rodaja, T, VINO } from './pincel.js';

/** Un cuarto completo con su decorado. Si se juega volteado, el decorado también. */
export function pintaFondo(cuarto, escala) {
  const { decorado, espejo } = cuarto, { x, y, ancho, alto } = cuarto.cuadro ?? { x: 0, y: 0, ancho: cuarto.mapa[0].length, alto: cuarto.mapa.length };
  const W = ancho * T, H = alto * T, lamina = document.createElement('canvas');
  lamina.width = Math.round(W * escala); lamina.height = Math.round(H * escala);
  const c = lamina.getContext('2d');
  c.scale(escala, escala);
  c.save();
  if (espejo) { c.translate(W, 0); c.scale(-1, 1); }
  pared(c, decorado, W, H);
  for (const [nombre, pinta] of Object.entries(ADORNOS)) {
    [decorado[nombre] ?? []].flat().forEach(adorno => pinta(c, adorno, decorado));
  }
  c.restore();
  c.translate(-x * T, -y * T);
  mostradores(c, cuarto, decorado, { x0: x, x1: x + ancho, y0: y, y1: y + alto });
  return lamina;
}

export function pared(c, decorado, W, H) {
  const { arriba, medio, abajo, lisa } = decorado.pared;
  const cielo = c.createLinearGradient(0, 0, 0, H);
  cielo.addColorStop(0, arriba); cielo.addColorStop(1, abajo);
  if (medio) cielo.addColorStop(.55, medio);
  c.fillStyle = cielo; c.fillRect(0, 0, W, H);

  c.save(); c.globalAlpha = .55;
  decorado.rodajas.forEach(r => rodaja(c, r.x, r.y, r.r, r.borde, r.centro));
  c.restore();

  if (lisa) return;
  const alto = 22.5, ancho = 45;     // azulejos
  c.strokeStyle = '#ffffff40'; c.lineWidth = 1.5; c.beginPath();
  for (let y = 0; y <= H; y += alto) { c.moveTo(0, y); c.lineTo(W, y); }
  for (let fila = 0, y = 0; y < H; y += alto, fila++) {
    for (let x = fila % 2 ? ancho / 2 : 0; x < W; x += ancho) { c.moveTo(x, y); c.lineTo(x, y + alto); }
  }
  c.stroke();
}

const vacia = letra => letra === '.' || letra === '=';
function recorre(nivel, { x0, x1, y0, y1 }, visita) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) visita(casilla(nivel, x, y), x, y);
}

/** Los mostradores que caen en ese pedazo del mapa, con lo que se pisa encima. */
export function mostradores(c, nivel, decorado, donde) {
  // La sombra de los de arriba también entra en este pedazo.
  recorre(nivel, { ...donde, y0: donde.y0 - 1 }, (letra, x, y) => {
    if (letra === '=') tabla(c, x * T, y * T, casilla(nivel, x - 1, y) !== '=', casilla(nivel, x + 1, y) !== '=');
    if (vacia(letra)) return;
    const X = x * T, Y = y * T, baja = hondura(letra) * T;
    if (y + 1 < nivel.mapa.length && vacia(casilla(nivel, x, y + 1))) {
      const sombra = c.createLinearGradient(0, Y + T, 0, Y + T + 26);
      sombra.addColorStop(0, '#4b123655'); sombra.addColorStop(1, '#4b123600');
      c.fillStyle = sombra; c.fillRect(X, Y + T, T, 26);
      if (decorado.hielos) hielo(c, X, Y + T, x * 13 + y * 5);
    }
    c.fillStyle = VINO; c.fillRect(X - .3, Y + baja, T + .6, T - baja + .3);
    c.fillStyle = '#5f1f47'; c.fillRect(X, Y + baja + 4, T, Math.min(9, 24 - baja));
    if (baja < 12) c.fillRect(X, Y + 19, T, 9);
    if (azar(x * 7 + y * 31) > .72) {
      disco(c, X + 6, Y + 23.5, 1.6, '#9b4a78');
      disco(c, X + 24, Y + 23.5, 1.6, '#9b4a78');
    }
  });
  cubiertas(c, nivel, donde);
}

/** Una tabla delgada: se atraviesa saltando desde abajo. */
function tabla(c, X, Y, finIzq, finDer) {
  const izq = finIzq ? 3 : .3, der = finDer ? 3 : .3;
  c.fillStyle = '#4b123630'; c.fillRect(X, Y + 11, T, 7);
  bloque(c, X - izq, Y, T + izq + der, 11, [finIzq ? 5 : 0, finDer ? 5 : 0, finDer ? 5 : 0, finIzq ? 5 : 0], '#b26a30');
  c.fillStyle = '#efae70'; c.fillRect(X - izq + (finIzq ? 3 : 0), Y + 1.5, T + izq + der - (finIzq ? 3 : 0) - (finDer ? 3 : 0), 3.5);
  c.fillStyle = '#8a4a1c'; if (finIzq) c.fillRect(X + 5, Y + 6, 3, 3); if (finDer) c.fillRect(X + T - 8, Y + 6, 3, 3);
}

/** La franja clara que muestra dónde se puede caminar. */
function cubiertas(c, nivel, donde) {
  const libre = (x, y) => vacia(casilla(nivel, x, y));
  const cubierta = (x, y) => casilla(nivel, x, y) === '#' && libre(x, y - 1);
  recorre(nivel, donde, (_, x, y) => {
    if (y === 0 || !cubierta(x, y)) return;
    const X = x * T, Y = y * T, finIzq = !cubierta(x - 1, y), finDer = !cubierta(x + 1, y);
    const izq = finIzq && libre(x - 1, y) ? 3 : .3, der = finDer && libre(x + 1, y) ? 3 : .3;
    const ri = finIzq ? 4 : 0, rd = finDer ? 4 : 0;
    bloque(c, X - izq, Y, T + izq + der, 8, [ri, rd, rd, ri], CREMA);
    c.fillStyle = '#e9b9a0'; c.fillRect(X, Y + 6, T, 2);
  });
}
