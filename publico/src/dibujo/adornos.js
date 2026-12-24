// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que decora la pared de cada nivel. Va detrás de todo y en tonos apagados, para que no parezca parte del juego.
import { CERCANOS, LEJANOS } from './adornos-mundo.js';
import { DEL_VIAJE } from './adornos-viaje.js';
import { azar, bloque, disco, ovalo, rodaja, T, VINO } from './pincel.js';

const DEL_PUESTO = { tapa: '#d9735f', frascos: ['#f6907c', '#ee7f6c', '#ffcf7a', '#c98bb5'] };

function repisa(c, { x, y, ancho, semilla }, { vidrios = DEL_PUESTO }) {
  const { tapa, frascos } = vidrios;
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

/** Edificios a lo lejos, en dos filas. */
function ciudad(c, { base, semilla }) {
  for (const [fila, color, luz] of [[0, '#e59ab0', '#ffe3b8'], [1, '#c57aa0', '#ffd98a']]) {
    for (let x = 20, i = 0; x < 940; i++) {
      const a = azar(semilla + i * 2 + fila * 50), w = 52 + a * 46, h = (fila ? 60 : 130) + azar(semilla + i * 5 + fila) * 110;
      c.fillStyle = color; c.fillRect(x, base - h, w, h);
      for (let y = base - h + 12; y < base - 14; y += 20) {
        for (let v = x + 9; v < x + w - 10; v += 15) {
          if (azar(v * 3 + y) > .62) { c.fillStyle = luz; c.fillRect(v, y, 6, 8); }
        }
      }
      x += w + (fila ? 14 : 2);
    }
  }
}

/** Una guirnalda de bombillos. */
function guirnalda(c, { x, y, hasta, cuelga }) {
  const colores = ['#ffd21f', '#fff1e0', '#ff8f7a', '#c9a4ff'], w = hasta - x;
  c.strokeStyle = VINO; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y + cuelga * 2, hasta, y); c.stroke();
  for (let i = 1; i < 9; i++) {
    const p = i / 9, bx = x + w * p, by = y + 4 * cuelga * p * (1 - p) + 8;
    disco(c, bx, by, 13, colores[i % 4] + '40');
    disco(c, bx, by, 5.5, colores[i % 4]);
  }
}

function barril(c, { x, y, r }) {
  c.save(); c.globalAlpha = .24;
  disco(c, x, y - r, r, '#7d4038'); disco(c, x, y - r, r * .84, '#a65f4c');
  c.strokeStyle = '#8d4b3f'; c.lineWidth = 2;
  for (let k = -2; k <= 2; k++) {
    const alto = Math.sqrt((r * .84) ** 2 - (k * r * .3) ** 2);
    c.beginPath(); c.moveTo(x + k * r * .3, y - r - alto); c.lineTo(x + k * r * .3, y - r + alto); c.stroke();
  }
  disco(c, x, y - r, r * .13, '#6b352f');
  c.restore();
}

/** Una licuadora enorme llena de fruta. `y` es donde se apoya. */
function licuadora(c, { x, y, alto }) {
  const u = alto / 180;
  c.save(); c.translate(x, y); c.scale(u, u); c.globalAlpha = .6;
  bloque(c, -62, -46, 124, 46, [14, 14, 6, 6], '#c7527c');
  for (const k of [-1, 0, 1]) disco(c, k * 26, -22, 8, '#ffd3df');
  const vaso = () => { c.beginPath(); c.moveTo(-74, -168); c.lineTo(74, -168); c.lineTo(52, -46); c.lineTo(-52, -46); c.closePath(); };
  c.fillStyle = '#ffe6ee'; vaso(); c.fill();
  c.save(); vaso(); c.clip();
  c.fillStyle = '#ff7f9f'; c.fillRect(-80, -118, 160, 80);
  ovalo(c, 0, -118, 70, 7, '#ffb1c4');
  rodaja(c, -30, -112, 20, '#ffe9a0', '#ffcb3d'); rodaja(c, 34, -92, 16, '#e2ccff', '#a56be8');
  c.restore();
  c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineJoin = 'round'; vaso(); c.stroke();
  bloque(c, -80, -180, 160, 14, 6, '#c7527c');
  c.beginPath(); c.moveTo(72, -150); c.quadraticCurveTo(112, -146, 96, -106); c.quadraticCurveTo(86, -80, 60, -82); c.stroke();
  c.restore();
}

/** Los carámbanos que cuelgan debajo de cada casilla. */
export function hielo(c, x, y, semilla) {
  c.fillStyle = '#ffffffcc';
  for (let i = 0; i < 3; i++) {
    const h = 4 + azar(semilla + i) * 13;
    c.beginPath(); c.moveTo(x + i * T / 3, y); c.lineTo(x + (i + 1) * T / 3, y); c.lineTo(x + (i + .5) * T / 3, y + h); c.fill();
  }
}

/** Se pintan en este orden. La clave es el nombre con que los pide `decorado`. */
export const ADORNOS = {
  ...LEJANOS, ciudad, ...DEL_VIAJE, ...CERCANOS, licuadoras: licuadora, barriles: barril, repisas: repisa, luces: guirnalda, lamparas: lampara,
};
