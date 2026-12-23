// Los adornos de los niveles 6 en adelante. Igual que los otros: apagados, para que no parezcan parte del juego.
import { azar, bloque, disco, ovalo, TAU } from './pincel.js';

/** Pinta con transparencia, moviendo el origen a `x, y`. */
function apagado(c, x, y, alfa, pinta) {
  c.save(); c.translate(x, y); c.globalAlpha = alfa; pinta(); c.restore();
}

function poligono(c, color, ...puntos) {
  c.fillStyle = color; c.beginPath();
  puntos.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath(); c.fill();
}

/** Un cono enorme. `y` es la punta de abajo. */
function cono(c, { x, y, alto, sabores }) {
  const u = alto / 170;
  apagado(c, x, y, .55, () => {
    c.scale(u, u);
    sabores.forEach((color, i) => disco(c, [-20, 20, 0][i], [-98, -98, -130][i], 31, color));
    sabores.forEach((_, i) => disco(c, [-30, 10, -10][i], [-108, -108, -141][i], 6, '#ffffff99'));
    poligono(c, '#e3a566', [-44, -88], [44, -88], [0, 0]);
    c.strokeStyle = '#c98646'; c.lineWidth = 3; c.beginPath();
    for (const k of [-1, 0, 1]) { c.moveTo(k * 26 - 10, -86); c.lineTo(k * 9 + 12, -24); c.moveTo(k * 26 + 10, -86); c.lineTo(k * 9 - 12, -24); }
    c.stroke();
    bloque(c, -48, -96, 96, 13, 6, '#edb87e');
  });
}

/** Una mata en su matera. */
function planta(c, { x, y, alto, semilla }) {
  apagado(c, x, y, .5, () => {
    const verdes = ['#3f8f5b', '#5aa86a', '#2f7a55'];
    for (let i = 0; i < 9; i++) {
      const lado = (i - 4) / 4, largo = alto * (.62 + azar(semilla + i) * .38) * (1 - Math.abs(lado) * .25);
      c.save(); c.translate(0, -24); c.rotate(lado * 1.05);
      c.fillStyle = verdes[i % 3]; c.beginPath(); c.moveTo(0, 0);
      c.quadraticCurveTo(-alto * .13, -largo * .6, 0, -largo); c.quadraticCurveTo(alto * .13, -largo * .6, 0, 0);
      c.fill(); c.restore();
    }
    poligono(c, '#b8664f', [-21, -28], [21, -28], [15, 0], [-15, 0]);
    bloque(c, -24, -34, 48, 10, 3, '#cf7d62');
  });
}

/** Los vidrios del invernadero. */
function ventanal(c, { x, y, ancho, alto }) {
  apagado(c, x, y, .4, () => {
    bloque(c, 0, 0, ancho, alto, [ancho / 2, ancho / 2, 0, 0], '#f3fff0');
    c.strokeStyle = '#5f9c7c'; c.lineWidth = 5;
    c.beginPath(); c.roundRect(0, 0, ancho, alto, [ancho / 2, ancho / 2, 0, 0]);
    c.moveTo(ancho / 2, 0); c.lineTo(ancho / 2, alto);
    for (let k = ancho / 2; k < alto; k += 55) { c.moveTo(0, k); c.lineTo(ancho, k); }
    c.stroke();
  });
}

/** Un horno de barro con el fuego prendido. */
function horno(c, { x, y, ancho }) {
  const r = ancho / 2;
  apagado(c, x, y, .5, () => {
    c.fillStyle = '#9c4f38'; c.beginPath(); c.moveTo(-r, 0); c.lineTo(-r, -r * .5);
    c.arc(0, -r * .5, r, Math.PI, 0); c.lineTo(r, 0); c.fill();
    c.fillStyle = '#b9674b';
    for (let i = 0; i < 9; i++) {
      c.save(); c.translate(0, -r * .5); c.rotate(-Math.PI / 2 + (i + .5) / 9 * Math.PI);
      bloque(c, -r * .14, -r * .95, r * .28, r * .24, 3, '#c47a5b'); c.restore();
    }
    c.fillStyle = '#5a2320'; c.beginPath(); c.moveTo(-r * .58, 0); c.lineTo(-r * .58, -r * .42);
    c.arc(0, -r * .42, r * .58, Math.PI, 0); c.lineTo(r * .58, 0); c.fill();
    const fuego = c.createRadialGradient(0, 0, 2, 0, 0, r * .75);
    fuego.addColorStop(0, '#ffe08a'); fuego.addColorStop(.5, '#ff9a3d'); fuego.addColorStop(1, '#ff9a3d00');
    c.fillStyle = fuego; c.beginPath(); c.moveTo(-r * .58, 0); c.arc(0, 0, r * .58, Math.PI, 0); c.fill();
  });
}

/** Una tabla con panes. */
function panes(c, { x, y, cuantos }) {
  apagado(c, x, y, .6, () => {
    bloque(c, 0, 0, cuantos * 46 + 10, 6, 2, '#8f4f35');
    for (let i = 0; i < cuantos; i++) {
      const px = 28 + i * 46;
      c.fillStyle = '#c97a3d'; c.beginPath(); c.ellipse(px, 0, 21, 20, 0, Math.PI, 0); c.fill();
      c.strokeStyle = '#f0b878'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
      for (const k of [-9, 0, 9]) { c.moveTo(px + k - 3, -7); c.lineTo(px + k + 3, -14); }
      c.stroke();
    }
  });
}

/** Una fila de arcos de piedra. */
function arcos(c, { x, y, ancho, alto, cuantos }) {
  const w = ancho / cuantos, pata = w * .13;
  apagado(c, x, y, .5, () => {
    c.fillStyle = '#7f9fc4'; c.beginPath(); c.rect(0, -alto, ancho, alto);
    for (let i = 0; i < cuantos; i++) {
      const a = i * w + pata, r = w / 2 - pata, techo = Math.min(-r - 2, -alto + r + 24);
      c.moveTo(a, 0); c.lineTo(a, techo); c.arc(a + r, techo, r, Math.PI, 0); c.lineTo(a + 2 * r, 0); c.closePath();
    }
    c.fill('evenodd');
    bloque(c, -6, -alto - 8, ancho + 12, 12, 3, '#6a8ab2');
  });
}

function nube(c, { x, y, ancho }) {
  const r = ancho / 5;
  apagado(c, x, y, .75, () => {
    c.fillStyle = '#fff'; c.beginPath();
    c.roundRect(-ancho / 2, -r, ancho, r, r / 2);
    c.moveTo(-r * .2, -r); c.arc(-r * 1.1, -r, r * .95, 0, TAU);
    c.moveTo(r * 1.8, -r * 1.1); c.arc(r * .5, -r * 1.1, r * 1.3, 0, TAU);
    c.fill();
  });
}

/** Lomas a lo lejos. */
function lomas(c, { base, color, semilla, alto }) {
  apagado(c, 0, base, .6, () => {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, 0);
    for (let x = 0; x <= 960; x += 12) c.lineTo(x, -alto * (.6 + .4 * Math.sin(x / 120 + semilla) * Math.cos(x / 210 + semilla * 2)));
    c.lineTo(960, 0); c.fill();
  });
}

/** Un molino con sus aspas. `y` es donde se apoya. */
function molino(c, { x, y, alto }) {
  const u = alto / 260;
  apagado(c, x, y, .6, () => {
    c.scale(u, u);
    poligono(c, '#f2dfd0', [-44, 0], [44, 0], [28, -170], [-28, -170]);
    poligono(c, '#c4635a', [-36, -168], [36, -168], [0, -212]);
    bloque(c, -13, -46, 26, 46, [13, 13, 0, 0], '#a3594f');
    disco(c, 0, -118, 11, '#8fb9d6');
    c.translate(0, -178); c.rotate(.35);
    for (let i = 0; i < 4; i++) {
      c.rotate(TAU / 4);
      bloque(c, -3, -112, 6, 112, 2, '#8a5a4a'); bloque(c, 3, -110, 24, 78, 3, '#fff7ee');
      c.fillStyle = '#d9b8a6'; for (let k = 0; k < 4; k++) c.fillRect(3, -96 + k * 18, 24, 2.5);
    }
    disco(c, 0, 0, 9, '#8a5a4a');
  });
}

/** Un toldo de rayas con su puesto debajo. */
function toldo(c, { x, y, ancho, color, alto = 0 }) {
  const n = Math.round(ancho / 24), w = ancho / n;
  apagado(c, x, y, .6, () => {
    if (alto) {
      c.fillStyle = '#8f4a63'; c.fillRect(8, 0, 6, alto); c.fillRect(ancho - 14, 0, 6, alto);
      bloque(c, 2, alto - 34, ancho - 4, 34, 4, '#b56a78');
      for (let i = 0; i * 19 < ancho - 34; i++) disco(c, 20 + i * 19, alto - 38, 10, ['#f0b35a', '#d9776a', '#9cc27a'][i % 3]);
    }
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? '#fff4ea' : color;
      c.beginPath(); c.moveTo(10 + i * (ancho - 20) / n, -42); c.lineTo(10 + (i + 1) * (ancho - 20) / n, -42);
      c.lineTo((i + 1) * w, 0); c.arc((i + .5) * w, 0, w / 2, 0, Math.PI); c.closePath(); c.fill();
    }
  });
}

/** Cristales de azúcar que salen del piso (o del techo, con `alto` negativo). */
function cristal(c, { x, y, alto, semilla }) {
  apagado(c, x, y, .5, () => {
    for (let i = 0; i < 4; i++) {
      const h = alto * (.5 + azar(semilla + i) * .5), w = Math.abs(alto) * .16, giro = (i - 1.5) * .32 * Math.sign(alto);
      c.save(); c.translate((i - 1.5) * w * 1.1, 0); c.rotate(giro);
      poligono(c, ['#bff0ee', '#f3b9d3', '#d5c6f7', '#fbe3b0'][(i + semilla) % 4], [-w, 0], [-w, -h * .72], [0, -h], [w, -h * .72], [w, 0]);
      poligono(c, '#ffffff66', [-w, 0], [-w, -h * .72], [0, -h], [-w * .25, -h * .68], [-w * .25, 0]);
      c.restore();
    }
  });
}

function engranaje(c, { x, y, r, dientes = 10, color = '#7f8fab' }) {
  apagado(c, x, y, .5, () => {
    for (let i = 0; i < dientes; i++) {
      c.save(); c.rotate(i / dientes * TAU); bloque(c, -r * .15, -r * 1.16, r * .3, r * .4, 3, color); c.restore();
    }
    disco(c, 0, 0, r, color); disco(c, 0, 0, r * .74, '#c3cddd'); disco(c, 0, 0, r * .3, color);
    for (let i = 0; i < 4; i++) { c.save(); c.rotate(i / 4 * TAU + .4); bloque(c, -r * .07, -r * .8, r * .14, r * .7, 2, color); c.restore(); }
  });
}

/** Tubería por donde pasa el jugo: una lista de esquinas. */
function tubo(c, { puntos, color = '#8b9bb5' }) {
  apagado(c, 0, 0, .5, () => {
    c.lineJoin = 'round';
    for (const [ancho, tono] of [[20, color], [8, '#dfe6f0']]) {
      c.strokeStyle = tono; c.lineWidth = ancho; c.beginPath(); puntos.forEach(([x, y]) => c.lineTo(x, y)); c.stroke();
    }
  });
}

/** Un frasco gigante con conserva. */
function frasco(c, { x, y, ancho, alto, color }) {
  apagado(c, x, y, .5, () => {
    bloque(c, -ancho / 2, -alto, ancho, alto, 18, '#f2f3ff');
    bloque(c, -ancho / 2 + 7, -alto * .74, ancho - 14, alto * .74 - 7, 12, color);
    for (let i = 0; i < 7; i++) disco(c, (azar(i + x) - .5) * (ancho - 44), -18 - azar(i * 3 + x) * (alto * .74 - 40), 11, '#ffffff4d');
    bloque(c, -ancho / 2 + 10, -alto - 14, ancho - 20, 20, 6, '#7a6fc0');
    bloque(c, -ancho * .27, -alto * .5, ancho * .54, alto * .24, 5, '#fffaf0');
    c.fillStyle = '#ffffff80'; c.fillRect(-ancho / 2 + 11, -alto + 22, 6, alto - 48);
  });
}

function globo(c, { x, y, r, color }) {
  apagado(c, x, y, .7, () => {
    c.strokeStyle = '#ffffff99'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, r);
    c.bezierCurveTo(r * .5, r * 1.8, -r * .5, r * 2.4, r * .1, r * 3.2); c.stroke();
    ovalo(c, 0, 0, r * .86, r, color); poligono(c, color, [-5, r + 6], [5, r + 6], [0, r - 4]);
    ovalo(c, -r * .32, -r * .4, r * .14, r * .26, '#ffffff99', .4);
  });
}

function confeti(c, { semilla, cuantos }) {
  for (let i = 0; i < cuantos; i++) {
    apagado(c, azar(semilla + i) * 960, azar(semilla + i * 7 + 3) * 600, .55, () => {
      c.rotate(azar(i) * TAU);
      bloque(c, -5, -2.5, 10, 5, 1.5, ['#ffd98a', '#ff9db4', '#bdeee6', '#d9c3ff'][i % 4]);
    });
  }
}

export const DEL_VIAJE = {
  confeti, lomas, nubes: nube, ventanales: ventanal, arcos, tubos: tubo, engranajes: engranaje, conos: cono,
  plantas: planta, hornos: horno, panes, molinos: molino, toldos: toldo, cristales: cristal, frascos: frasco, globos: globo,
};
