// © 2026 FilyRincon. Todos los derechos reservados.
// Los adornos que aparecen en los niveles 16 a 30: el viaje del muelle a la luna. Apagados, como los otros.
import { apagado, azar, bloque, disco, ovalo, poligono, TAU } from './pincel.js';

/* ── Lo que se ve a lo lejos ── */

function estrellas(c, { semilla, cuantas, hasta = 600 }) {
  for (let i = 0; i < cuantas; i++) {
    const x = azar(semilla + i) * 960, y = azar(semilla + i * 5 + 2) * hasta, r = 1 + azar(semilla + i * 3) * 2;
    apagado(c, x, y, .35 + azar(i) * .5, () => {
      if (i % 5) return disco(c, 0, 0, r, '#fff6dc');
      poligono(c, '#fff6dc', [0, -r * 4], [r, -r], [r * 4, 0], [r, r], [0, r * 4], [-r, r], [-r * 4, 0], [-r, -r]);
    });
  }
}

function planeta(c, { x, y, r, color, sombra, anillo }) {
  apagado(c, x, y, .7, () => {
    disco(c, 0, 0, r, color);
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
    for (const [px, py, k] of [[-.4, -.3, .22], [.35, .1, .3], [-.15, .5, .18], [.2, -.6, .13], [-.65, .2, .12]]) disco(c, px * r, py * r, k * r, sombra);
    c.globalAlpha = .25; disco(c, r * .5, r * .5, r * 1.1, sombra);
    c.restore();
    if (!anillo) return;
    c.strokeStyle = anillo; c.lineWidth = r * .16; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * .42, -.3, -.35, Math.PI + .35); c.stroke();
  });
}

/** Una montaña con la punta nevada. */
function pico(c, { x, y, ancho, alto, color = '#9db4d8' }) {
  const a = ancho / 2, corte = .36;
  apagado(c, x, y, .7, () => {
    poligono(c, color, [-a, 0], [0, -alto], [a, 0]);
    poligono(c, '#00000014', [0, -alto], [a, 0], [a * .15, 0]);
    poligono(c, '#ffffff', [0, -alto], [a * corte, -alto * (1 - corte)], [a * .16, -alto * .72], [a * .02, -alto * .58],
      [-a * .13, -alto * .7], [-a * corte, -alto * (1 - corte)]);
  });
}

function volcan(c, { x, y, ancho, alto }) {
  const a = ancho / 2, boca = a * .24;
  apagado(c, x, y, .6, () => {
    for (let i = 0; i < 6; i++) disco(c, (azar(i + 3) - .5) * a * .7 + i * 9, -alto - 34 - i * 24, 24 + i * 6, i % 2 ? '#f6d8cf' : '#fbe7de');
    c.fillStyle = '#a85a55'; c.beginPath(); c.moveTo(-a, 0);
    c.quadraticCurveTo(-a * .35, -alto * .3, -boca, -alto); c.lineTo(boca, -alto); c.quadraticCurveTo(a * .35, -alto * .3, a, 0); c.fill();
    c.fillStyle = '#ffa457';
    for (const [de, ancha, largo] of [[-.7, .5, .5], [-.1, .4, .75], [.45, .5, .38]]) {
      c.beginPath(); c.moveTo(boca * de, -alto); c.quadraticCurveTo(boca * de * 1.6, -alto * .6, boca * de * 2.4, -alto * (1 - largo));
      c.quadraticCurveTo(boca * (de + ancha) * 1.8, -alto * .6, boca * (de + ancha), -alto); c.fill();
    }
    ovalo(c, 0, -alto, boca, boca * .24, '#ffd28a');
  });
}

/** Una franja de mar desde `y` hacia abajo. */
function mar(c, { y, alto, color, semilla = 0 }) {
  apagado(c, 0, y, .6, () => {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, alto);
    for (let x = 0; x <= 960; x += 8) c.lineTo(x, Math.sin(x / 21 + semilla) * 4);
    c.lineTo(960, alto); c.fill();
    c.strokeStyle = '#ffffff70'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < alto / 9; i++) {
      const x = azar(semilla + i) * 900, yy = 18 + azar(semilla + i * 3) * (alto - 26);
      c.moveTo(x, yy); c.quadraticCurveTo(x + 11, yy - 7, x + 22, yy);
    }
    c.stroke();
  });
}

function velero(c, { x, y, ancho, color }) {
  const u = ancho / 120;
  apagado(c, x, y, .7, () => {
    c.scale(u, u);
    c.fillStyle = '#8a5a4a'; c.fillRect(-2, -118, 4, 100);
    poligono(c, '#fff8ec', [6, -114], [6, -26], [50, -26]); poligono(c, color, [-6, -104], [-6, -26], [-40, -26]);
    c.fillStyle = '#b8664f'; c.beginPath(); c.moveTo(-58, -20); c.lineTo(60, -20); c.quadraticCurveTo(48, 4, 30, 4); c.lineTo(-34, 4); c.quadraticCurveTo(-50, 4, -58, -20); c.fill();
    bloque(c, -58, -23, 118, 6, 3, '#e7b48c');
  });
}

/* ── Lo que está cerca. `y` es donde se apoya ── */

function faro(c, { x, y, alto }) {
  const u = alto / 240;
  apagado(c, x, y, .6, () => {
    c.scale(u, u);
    poligono(c, '#fff3b866', [0, -208], [190, -262], [190, -150]); poligono(c, '#fff3b866', [0, -208], [-190, -262], [-190, -150]);
    poligono(c, '#fff4ea', [-36, 0], [36, 0], [22, -190], [-22, -190]);
    for (const k of [0, 2, 4]) {
      const de = -20 - k * 34, a = de - 34, w = q => 36 + q * 14 / 190;
      poligono(c, '#d9705f', [-w(de), de], [w(de), de], [w(a), a], [-w(a), a]);
    }
    bloque(c, -30, -196, 60, 9, 3, '#8f4a4f'); bloque(c, -17, -224, 34, 30, 3, '#ffe9a0');
    poligono(c, '#d9705f', [-25, -222], [25, -222], [0, -248]);
    bloque(c, -9, -26, 18, 26, [9, 9, 0, 0], '#8f4a4f');
  });
}

/** Una ventana redonda de barco. */
function ojo(c, { x, y, r }) {
  apagado(c, x, y, .75, () => {
    disco(c, 0, 0, r, '#b98a4e'); disco(c, 0, 0, r * .78, '#c9ecf5');
    c.save(); c.beginPath(); c.arc(0, 0, r * .78, 0, TAU); c.clip();
    c.fillStyle = '#7fc0d6'; c.fillRect(-r, r * .12, r * 2, r); ovalo(c, -r * .25, -r * .3, r * .3, r * .1, '#ffffffcc');
    c.restore();
    for (let i = 0; i < 6; i++) disco(c, Math.cos(i / 6 * TAU) * r * .89, Math.sin(i / 6 * TAU) * r * .89, r * .06, '#8a6233');
  });
}

/** Un mástil con su vela inflada. */
function vela(c, { x, y, alto, ancho, color = '#fff6e6' }) {
  apagado(c, x, y, .7, () => {
    bloque(c, -4, -alto, 8, alto, 3, '#a06a48');
    c.fillStyle = color; c.beginPath(); c.moveTo(-ancho / 2, -alto + 16); c.lineTo(ancho / 2, -alto + 16);
    c.quadraticCurveTo(ancho * .62, -alto * .6, ancho * .46, -alto * .26); c.quadraticCurveTo(0, -alto * .14, -ancho * .46, -alto * .26);
    c.quadraticCurveTo(-ancho * .62, -alto * .6, -ancho / 2, -alto + 16); c.fill();
    bloque(c, -ancho / 2 - 8, -alto + 10, ancho + 16, 8, 4, '#a06a48');
    disco(c, 0, -alto * .57, Math.min(ancho, alto) * .15, '#ffc98f');
  });
}

function palmera(c, { x, y, alto, lado = 1 }) {
  const px = lado * alto * .2;
  apagado(c, x, y, .6, () => {
    c.strokeStyle = '#a9744f'; c.lineWidth = alto * .075; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0, -alto * .55, px, -alto * .8); c.stroke();
    for (const [giro, tono] of [[-2.5, 0], [-1.9, 1], [-1.2, 0], [-.6, 1], [0, 0], [.35, 1], [2.85, 1]]) {
      c.save(); c.translate(px, -alto * .8); c.rotate(giro);
      c.fillStyle = tono ? '#4f9d63' : '#6db573'; c.beginPath(); c.moveTo(0, 0);
      c.quadraticCurveTo(alto * .22, -alto * .13, alto * .42, alto * .06); c.quadraticCurveTo(alto * .2, alto * .01, 0, 0); c.fill(); c.restore();
    }
    for (const k of [-1, 1]) disco(c, px + k * alto * .035, -alto * .77, alto * .035, '#8a5a3c');
  });
}

function pez(c, { x, y, largo, color, mira = 1 }) {
  apagado(c, x, y, .6, () => {
    c.scale(mira * largo / 60, largo / 60);
    poligono(c, color, [-20, 0], [-38, -14], [-33, 0], [-38, 14]);
    ovalo(c, 0, 0, 26, 15, color); ovalo(c, -3, 0, 5, 13, '#ffffff66'); ovalo(c, 8, 0, 4, 11, '#ffffff66');
    disco(c, 17, -4, 3.6, '#fff'); disco(c, 18, -4, 1.9, '#3b0c2b');
  });
}

function alga(c, { x, y, alto, semilla }) {
  apagado(c, x, y, .55, () => {
    c.lineCap = 'round'; c.lineWidth = 9;
    for (let i = 0; i < 4; i++) {
      const h = alto * (.55 + azar(semilla + i) * .45), px = (i - 1.5) * 15, va = i % 2 ? 1 : -1;
      c.strokeStyle = ['#3f9a7d', '#5bb58d', '#2f8573', '#77c49a'][i];
      c.beginPath(); c.moveTo(px, 0); c.bezierCurveTo(px + va * 18, -h * .35, px - va * 18, -h * .65, px + va * 6, -h); c.stroke();
    }
  });
}

function burbujas(c, { semilla, cuantas }) {
  for (let i = 0; i < cuantas; i++) {
    apagado(c, azar(semilla + i) * 960, azar(semilla + i * 7 + 1) * 600, .5, () => {
      const r = 3 + azar(semilla + i * 3) * 8;
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); disco(c, -r * .35, -r * .35, r * .22, '#fff');
    });
  }
}

/** Una enredadera que cuelga desde `y`. */
function liana(c, { x, y, largo, semilla }) {
  apagado(c, x, y, .55, () => {
    const va = azar(semilla) > .5 ? 14 : -14;
    c.strokeStyle = '#3f8a5a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(va, largo * .5, 0, largo); c.stroke();
    for (let i = 1; i < largo / 17; i++) {
      const p = i * 17 / largo, px = 2 * p * (1 - p) * va, lado = i % 2 ? 1 : -1;
      ovalo(c, px + lado * 9, i * 17, 10, 5, i % 3 ? '#5aa86a' : '#83c47c', lado * .5);
    }
  });
}

function columna(c, { x, y, alto, ancho = 40 }) {
  apagado(c, x, y, .55, () => {
    bloque(c, -ancho * .5, -alto, ancho, alto, 2, '#f1dcae');
    c.fillStyle = '#d4b27a'; for (let i = 0; i < 4; i++) c.fillRect(-ancho * .38 + i * ancho * .22, -alto + 20, ancho * .08, alto - 38);
    bloque(c, -ancho * .68, -14, ancho * 1.36, 14, 3, '#dcbb84'); bloque(c, -ancho * .68, -alto, ancho * 1.36, 16, 3, '#dcbb84');
    bloque(c, -ancho * .58, -alto + 14, ancho * 1.16, 7, 3, '#c9a26a');
  });
}

function pino(c, { x, y, alto }) {
  apagado(c, x, y, .6, () => {
    c.fillStyle = '#8a5a4a'; c.fillRect(-alto * .05, -alto * .16, alto * .1, alto * .16);
    for (const [de, a, w] of [[.12, .55, .3], [.36, .78, .24], [.6, 1, .17]]) {
      poligono(c, '#4d9480', [-alto * w, -alto * de], [alto * w, -alto * de], [0, -alto * a]);
      poligono(c, '#ffffffd0', [0, -alto * a], [alto * w * .4, -alto * (a - (a - de) * .4)], [0, -alto * (a - (a - de) * .28)], [-alto * w * .4, -alto * (a - (a - de) * .4)]);
    }
  });
}

/** Una torre con almenas; con `techo` lleva punta y bandera. */
function torre(c, { x, y, ancho, alto, techo }) {
  const a = ancho / 2;
  apagado(c, x, y, .5, () => {
    c.fillStyle = '#8f86b8'; c.fillRect(-a, -alto, ancho, alto);
    c.fillStyle = '#7b72a6'; for (let i = 0; i < alto / 26; i++) c.fillRect(-a + (i % 2 ? .12 : .56) * ancho, -alto + 14 + i * 26, ancho * .3, 5);
    for (let i = 0; i < 4; i++) bloque(c, -a - 5 + i * (ancho + 10) * .275, -alto - 15, (ancho + 10) * .175, 18, 2, '#8f86b8');
    bloque(c, -a - 5, -alto, ancho + 10, 9, 2, '#a59dcb');
    bloque(c, -9, -alto * .72, 18, 32, [9, 9, 0, 0], '#ffe3a0');
    if (!techo) return;
    poligono(c, techo, [-a - 8, -alto - 8], [a + 8, -alto - 8], [0, -alto - ancho * 1.15]);
    c.fillStyle = '#6a5f92'; c.fillRect(-1.5, -alto - ancho * 1.15 - 26, 3, 30);
    poligono(c, '#ffd98a', [1.5, -alto - ancho * 1.15 - 26], [26, -alto - ancho * 1.15 - 18], [1.5, -alto - ancho * 1.15 - 10]);
  });
}

/** La carpa del circo. */
function carpa(c, { x, y, ancho, alto, color }) {
  const a = ancho / 2, n = 8;
  apagado(c, x, y, .5, () => {
    for (let i = 0; i < n; i++) {
      const p = i / n * 2 - 1, q = (i + 1) / n * 2 - 1;
      poligono(c, i % 2 ? '#fff4e4' : color, [p * a * .84, 0], [q * a * .84, 0], [q * a, -alto * .52], [p * a, -alto * .52]);
      poligono(c, i % 2 ? '#fffaf0' : color, [p * a, -alto * .52], [q * a, -alto * .52], [0, -alto]);
      c.fillStyle = i % 2 ? '#ffd98a' : '#fff4e4'; c.beginPath(); c.arc((p + q) / 2 * a, -alto * .52, a / n, 0, Math.PI); c.fill();
    }
    c.fillStyle = '#8f4a63'; c.fillRect(-2, -alto - 30, 4, 34);
    poligono(c, '#ffc95e', [2, -alto - 30], [34, -alto - 20], [2, -alto - 9]);
  });
}

function noria(c, { x, y, r }) {
  apagado(c, x, y, .55, () => {
    c.strokeStyle = '#8c6fa8'; c.lineWidth = 9; c.beginPath(); c.moveTo(-r * .5, r * 1.3); c.lineTo(0, 0); c.lineTo(r * .5, r * 1.3); c.stroke();
    c.strokeStyle = '#fff1e6'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r * .8, 0, TAU);
    for (let i = 0; i < 12; i++) { c.moveTo(0, 0); c.lineTo(Math.cos(i / 12 * TAU) * r, Math.sin(i / 12 * TAU) * r); }
    c.stroke();
    for (let i = 0; i < 12; i++) {
      const px = Math.cos((i + .5) / 12 * TAU) * r, py = Math.sin((i + .5) / 12 * TAU) * r, color = ['#f2938a', '#ffd98a', '#9fd8c9', '#c7a8e8'][i % 4];
      bloque(c, px - r * .11, py + r * .03, r * .22, r * .15, 5, color); poligono(c, color, [px - r * .13, py + r * .01], [px + r * .13, py + r * .01], [px, py - r * .09]);
    }
    disco(c, 0, 0, r * .13, '#8c6fa8'); disco(c, 0, 0, r * .07, '#ffd98a');
  });
}

/** Un vagón visto por dentro: la pared, sus ventanas y las ruedas. */
function vagon(c, { x, y, ancho, alto, color }) {
  apagado(c, x, y, .7, () => {
    bloque(c, 0, -alto, ancho, alto, 8, color);
    c.fillStyle = '#ffffff40'; c.fillRect(0, -alto * .36, ancho, 5);
    const n = Math.floor(ancho / 78), w = ancho / n;
    for (let i = 0; i < n; i++) {
      bloque(c, i * w + w * .18, -alto * .86, w * .64, alto * .42, 9, '#fff4dc'); bloque(c, i * w + w * .24, -alto * .82, w * .52, alto * .34, 6, '#c4e8f0');
    }
  });
}

function telescopio(c, { x, y, alto }) {
  const u = alto / 200;
  apagado(c, x, y, .65, () => {
    c.scale(u, u); c.strokeStyle = '#7a5f8f'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-46, 0); c.lineTo(0, -92); c.lineTo(46, 0); c.moveTo(0, -92); c.lineTo(0, -8); c.stroke();
    c.translate(0, -104); c.rotate(-.55);
    bloque(c, -72, -15, 70, 30, 6, '#c98f6a'); bloque(c, -14, -20, 74, 40, 6, '#e0a97c'); bloque(c, 52, -26, 46, 52, 7, '#c98f6a');
    bloque(c, 94, -28, 10, 56, 4, '#ffe3a0'); bloque(c, -92, -9, 24, 18, 5, '#7a5f8f'); disco(c, 2, 0, 11, '#7a5f8f');
  });
}

function cohete(c, { x, y, alto }) {
  const u = alto / 220;
  apagado(c, x, y, .7, () => {
    c.scale(u, u);
    poligono(c, '#d9705f', [-34, -74], [-66, -12], [-60, 0], [-30, -22]); poligono(c, '#d9705f', [34, -74], [66, -12], [60, 0], [30, -22]);
    c.fillStyle = '#fff4ea'; c.beginPath(); c.moveTo(-28, -16); c.quadraticCurveTo(-54, -120, 0, -214); c.quadraticCurveTo(54, -120, 28, -16); c.fill();
    c.save(); c.beginPath(); c.moveTo(-28, -16); c.quadraticCurveTo(-54, -120, 0, -214); c.quadraticCurveTo(54, -120, 28, -16); c.clip();
    c.fillStyle = '#d9705f'; c.fillRect(-60, -220, 120, 56); c.fillStyle = '#ffd98a'; c.fillRect(-60, -164, 120, 7); c.restore();
    disco(c, 0, -118, 19, '#8f7fc0'); disco(c, 0, -118, 13, '#c4e8f0'); disco(c, 0, -66, 9, '#8f7fc0');
    bloque(c, -24, -18, 48, 12, 4, '#8f7fc0');
  });
}

export const LEJANOS = { estrellas, planetas: planeta, volcanes: volcan, picos: pico, mares: mar, veleros: velero };
export const CERCANOS = {
  norias: noria, carpas: carpa, torres: torre, vagones: vagon, velas: vela, ojos: ojo, faros: faro, columnas: columna, palmeras: palmera, pinos: pino,
  algas: alga, peces: pez, burbujas, lianas: liana, telescopios: telescopio, cohetes: cohete,
};
