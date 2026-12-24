// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que se mueve solo: barcas, galletas, moscas y la espuma que sube. Y el pitillo que une los tramos.
import { GALLETA } from '../fisica/constantes.js';
import { alturaDeMarea, barcaEn, galletaEntera, moscaEn } from '../fisica/moviles.js';
import { pitillo, puntoDelPitillo } from '../fisica/mundo.js';
import { azar, bloque, disco, LIMON, MORA, ovalo, T, TAU, VINO } from './pincel.js';

/** `tt` es el momento del tramo que se dibuja, entre un paso de física y el siguiente. */
export function moviles(c, tramo, estado, tt, ve) {
  for (const b of tramo.barcas ?? []) {
    const { x, y } = barcaEn(b, tt);
    if (ve(x + b.ancho / 2, y, b.ancho)) barca(c, x * T, y * T, b.ancho * T);
  }
  (tramo.galletas ?? []).forEach((g, i) => { if (ve(g.x + 1, g.y, 3)) galleta(c, g, estado.galletas[i] ?? 0); });
}
export function moscas(c, tramo, tt, ve) {
  (tramo.moscas ?? []).forEach((m, i) => {
    const { x, y } = moscaEn(m, tt), antes = moscaEn(m, Math.max(0, tt - .05));
    if (ve(x, y)) mosca(c, x * T, y * T, tt + i, x < antes.x ? -1 : 1);
  });
}

function barca(c, X, Y, w) {
  c.fillStyle = '#4b123630'; c.fillRect(X + 6, Y + 13, w - 12, 8);
  c.fillStyle = '#c7527c'; c.beginPath(); c.moveTo(X, Y + 5); c.lineTo(X + w, Y + 5); c.quadraticCurveTo(X + w - 5, Y + 21, X + w - 17, Y + 21);
  c.lineTo(X + 17, Y + 21); c.quadraticCurveTo(X + 5, Y + 21, X, Y + 5); c.fill();
  bloque(c, X - 3, Y, w + 6, 8, 4, '#ffe9a0');
  c.fillStyle = '#ffffff70'; c.fillRect(X + 12, Y + 12, w - 24, 2.5);
}

/** Tiembla y se agrieta antes de caer; vuelve apareciendo de a poco. */
function galleta(c, { x, y, ancho }, lleva) {
  const X = x * T, Y = y * T, w = ancho * T;
  if (!galletaEntera(lleva)) {
    const cae = lleva - GALLETA.aguanta, falta = GALLETA.vuelve - lleva;
    if (cae < .5) for (let k = 0; k < 4; k++) disco(c, X + w * (k + .5) / 4, Y + 8 + cae * cae * 600 + k * 5, 7 - cae * 9, '#c98a45');
    else if (falta < .8) { c.save(); c.globalAlpha = (1 - falta / .8) * .5; entera(c, X, Y, w); c.restore(); }
    return;
  }
  const tiembla = lleva > 0 ? Math.sin(lleva * 70) * 2 : 0;
  entera(c, X + tiembla, Y + (lleva > 0 ? 1.5 : 0), w);
  if (lleva > .2) {
    c.strokeStyle = '#7d4a1c'; c.lineWidth = 2; c.beginPath();
    c.moveTo(X + w * .42 + tiembla, Y); c.lineTo(X + w * .5 + tiembla, Y + 6); c.lineTo(X + w * .44 + tiembla, Y + 13); c.stroke();
  }
}
function entera(c, X, Y, w) {
  bloque(c, X, Y, w, 14, 6, '#b8742f'); bloque(c, X, Y, w, 10, 5, '#e2a45c');
  for (let i = 0; i < w / 12; i++) disco(c, X + 8 + i * 12, Y + 4 + (i % 2) * 3, 1.9, '#5b2f14');
}

function mosca(c, X, Y, t, mira) {
  c.save(); c.translate(X, Y + Math.sin(t * 9) * 1.5); c.scale(mira, 1);
  c.globalAlpha = .75;
  const ala = Math.sin(t * 60) * .5;
  for (const g of [-1, 1]) { c.save(); c.translate(-1, -5); c.rotate(g * (.7 + ala * g)); ovalo(c, 0, -8, 4.5, 9, '#ffffff'); c.restore(); }
  c.globalAlpha = 1;
  ovalo(c, 0, 1, 10.5, 8, '#3a2348'); ovalo(c, -3, 1, 2, 7.4, '#8bd35f'); ovalo(c, -8, 1, 1.6, 5, '#8bd35f');
  disco(c, 7, -2, 5.4, '#e8402a'); disco(c, 8.6, -3.4, 1.7, '#ffd0c8');
  c.restore();
}

/** La espuma tapa todo lo que queda debajo. */
export function marea(c, tramo, tt, reloj, camara) {
  if (!tramo.marea || !tramo.cuadro) return;
  const { x, ancho, y, alto } = tramo.cuadro, Y = alturaDeMarea(tramo.marea, tt), hasta = Math.min(y + alto, camara.y0 + camara.alto + 1);
  if (Y > hasta) return;
  const X = (x + 1) * T, w = (ancho - 2) * T, y0 = Y * T;
  c.fillStyle = '#8fe8eecc'; c.fillRect(X, y0, w, hasta * T - y0);
  c.fillStyle = '#5cc9d488'; c.fillRect(X, y0 + 34, w, hasta * T - y0);
  for (let i = 0; i < ancho * 1.6; i++) {
    const r = 8 + azar(i * 5 + x) * 12;
    disco(c, X + azar(i * 3 + 1) * w, y0 + Math.sin(reloj * 2 + i) * 3 - r * .2, r, '#ffffffee');
  }
}

/** El tubo por donde pasan de un tramo al siguiente. `n` es el tramo de donde sale. */
/** Entero mientras viajan. El resto del tiempo solo se asoman las dos bocas, para que no tape el juego. */
export function dibujaPitillo(c, nivel, n, ve, viajan) {
  const camino = pitillo(nivel, n), total = Math.abs(camino.x1 - camino.x0) + Math.abs(camino.y1 - camino.y0) + 6, punta = Math.min(.25, 4 / total);
  const desde = (a, b) => Array.from({ length: 41 }, (_, k) => puntoDelPitillo(camino, a + (b - a) * k / 40)).map(({ x, y }) => ({ x, y: y - .6 }));
  if (viajan) pedazo(c, desde(0, 1), ve, false); else { pedazo(c, desde(0, punta), ve, true); pedazo(c, desde(1, 1 - punta), ve, true); }
}
/** Empieza en la boca. Si es una punta, se desvanece hacia el otro lado. */
function pedazo(c, puntos, ve, esPunta) {
  const [boca, sigue] = puntos, fin = puntos.at(-1);
  if (!puntos.some(p => ve(p.x, p.y, 3))) return;
  const traza = (color, grueso, raya = []) => {
    c.strokeStyle = color; c.lineWidth = grueso; c.setLineDash(raya); c.beginPath();
    if (esPunta) {
      const tinta = c.createLinearGradient(boca.x * T, boca.y * T, fin.x * T, fin.y * T);
      tinta.addColorStop(.35, color); tinta.addColorStop(1, color.slice(0, 7) + '00');
      c.strokeStyle = tinta;
    }
    puntos.forEach((p, k) => k ? c.lineTo(p.x * T, p.y * T) : c.moveTo(p.x * T, p.y * T));
    c.stroke();
  };
  c.save(); c.lineJoin = 'round';
  traza('#4b123655', 66); traza('#ffffff', 58); traza('#ffd3df', 48); traza('#ff8fa8', 48, [26, 34]); traza('#ffffff66', 10);
  for (const [p, hacia] of esPunta ? [[boca, sigue]] : [[boca, sigue], [fin, puntos.at(-2)]]) {
    c.save(); c.setLineDash([]); c.translate(p.x * T, p.y * T); c.rotate(Math.atan2(hacia.y - p.y, hacia.x - p.x));
    ovalo(c, 0, 0, 13, 32, '#ffffff'); ovalo(c, 0, 0, 9, 25, '#a83b5c'); ovalo(c, 2.5, 0, 6, 20, VINO);
    c.restore();
  }
  c.restore();
}

/** Una flecha en el borde, hacia quien no se alcanza a ver. `x`, `y` van en casillas. */
export function flecha(c, x, y, angulo, color, pinta) {
  c.save(); c.translate(x * T, y * T);
  c.save(); c.rotate(angulo);
  c.fillStyle = VINO; c.beginPath(); c.moveTo(38, 0); c.lineTo(17, -17); c.lineTo(17, 17); c.closePath(); c.fill();
  c.restore();
  disco(c, 0, 0, 25, VINO); disco(c, 0, 0, 21.5, color);
  c.beginPath(); c.arc(0, 0, 21.5, 0, TAU); c.clip();
  c.scale(.82, .82); pinta(); c.restore();
}
export const COLOR_DE = [LIMON.luz, MORA.luz, '#ffd9a8', '#ffc2cc'];
