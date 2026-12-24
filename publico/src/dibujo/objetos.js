// © 2026 FilyRincon. Todos los derechos reservados.
// Calcomanías y vasos.
import { disco, LIMON, MORA, ovalo, T, TAU } from './pincel.js';

export function calco(c, fruta, x, y, tamaño = 1) {
  c.save(); c.translate(x, y); c.scale(tamaño, tamaño); c.rotate(-.15);
  if (fruta) {
    disco(c, 0, 1.5, 12, '#4b123640');
    disco(c, 0, 0, 12, '#fff');
    disco(c, 0, 0, 10, MORA.base);
    for (const [x, y] of [[-3, -2], [3, -2], [0, 2.6], [0, -5]]) disco(c, x, y, 3.1, '#e2ccff');
  } else {
    ovalo(c, 0, 1.5, 14, 10.5, '#4b123640');
    ovalo(c, 0, 0, 14, 10.5, '#fff');
    ovalo(c, 0, 0, 12, 8.5, LIMON.base);
    ovalo(c, 0, 0, 6.5, 4.4, '#fff9d0');
    ovalo(c, 2.5, .8, 1.4, 1, '#e39c00');
    ovalo(c, -2.5, -.6, 1.4, 1, '#e39c00');
  }
  c.restore();
}

export function vaso(c, { fruta, x, y }, lleno, t) {
  const X = x * T, Y = y * T, jugo = fruta ? MORA : LIMON;
  const contorno = m => {
    c.beginPath(); c.moveTo(X - 24 + m, Y - 62 + m); c.lineTo(X + 24 - m, Y - 62 + m);
    c.lineTo(X + 17 - m, Y - m * .6); c.lineTo(X - 17 + m, Y - m * .6); c.closePath();
  };
  // Pitillo
  c.strokeStyle = fruta ? LIMON.base : '#e8402a'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(X + 3, Y - 8); c.lineTo(X + 12, Y - 78); c.lineTo(X + 26, Y - 84); c.stroke();
  // Vidrio y jugo
  c.fillStyle = '#ffffff70'; contorno(0); c.fill();
  c.save(); contorno(3); c.clip();
  const alto = 8 + lleno * 44, mueve = lleno > 0 && lleno < 1 ? 2 : .3;
  c.fillStyle = jugo.base; c.fillRect(X - 26, Y - alto, 52, alto);
  c.fillStyle = jugo.luz; c.beginPath();
  c.ellipse(X, Y - alto, 24, 3.5 + Math.sin(t * 4) * mueve, 0, 0, TAU); c.fill();
  c.fillStyle = '#ffffff80'; c.fillRect(X - 16, Y - 58, 5, 54);
  c.restore();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round'; contorno(0); c.stroke();
  calco(c, fruta, X, Y - 30, .95);
}
