// © 2026 FilyRincon. Todos los derechos reservados.
import { CAJA } from '../fisica/constantes.js';
import { rectPersiana } from '../fisica/colisiones.js';
import { señalesActivas } from '../fisica/mecanismos.js';
import { azar, bloque, CREMA, disco, ovalo, rodaja, SEÑAL, SEÑAL_CLARA, T, TAU, VINO } from './pincel.js';

const entre = (antes, ahora, alfa) => antes + (ahora - antes) * alfa;

export function mecanismos(c, mundo, alfa, giroPalancas, reloj = 0, ve = () => true) {
  const { nivel, estado } = mundo;
  if (nivel.ventiladores) {
    const señales = señalesActivas(mundo);
    nivel.ventiladores.forEach(v => { if (ve(v.x0 + 2, v.y - v.alto / 2, v.alto)) ventilador(c, v, !v.oye || señales.has(v.oye), reloj); });
  }
  nivel.persianas.forEach((p, i) => ve(p.x, p.y, 6) && persiana(c, p, rectPersiana(mundo, i)));
  nivel.ascensores.forEach((a, i) => ascensor(c, a, estado.ascensores[i], alfa));
  nivel.botones.forEach((b, i) => ve(b.x, b.y) && boton(c, b, estado.botones[i], estado.relojes[i]));
  nivel.palancas.forEach((p, i) => palanca(c, p, giroPalancas[i]));
  estado.cajas.forEach(b => caja(c, entre(b.px, b.x, alfa) * T, entre(b.py, b.y, alfa) * T));
}

/** Cada señal tiene forma además de color, para no depender solo del tono. */
function marca(c, x, y, señal, r) {
  c.fillStyle = '#fff'; c.beginPath();
  if (señal === 'turquesa') c.arc(x, y, r, 0, TAU);
  else if (señal === 'tomate') c.rect(x - r * .9, y - r * .9, r * 1.8, r * 1.8);
  else if (señal === 'lima') { c.moveTo(x, y - r * 1.1); c.lineTo(x + r * 1.1, y + r * .9); c.lineTo(x - r * 1.1, y + r * .9); }
  else { c.moveTo(x, y - r * 1.3); c.lineTo(x + r * 1.3, y); c.lineTo(x, y + r * 1.3); c.lineTo(x - r * 1.3, y); }
  c.fill();
}

function persiana(c, { oye }, rect) {
  const X = rect.x0 * T, Y = rect.y0 * T, w = 15, h = (rect.y1 - rect.y0) * T;
  c.fillStyle = SEÑAL[oye]; c.fillRect(X, Y, w, h);
  c.fillStyle = '#00000026';
  for (let y = Y + 16 + (h % 7); y < Y + h - 3; y += 7) c.fillRect(X, y, w, 2);
  c.fillStyle = '#ffffff40'; c.fillRect(X, Y, 4, h);
  bloque(c, X - 2, Y + h - 5, w + 4, 6, 3, VINO);
  bloque(c, X - 8, Y - 3, w + 16, 19, 7, SEÑAL[oye]);
  marca(c, X + w / 2, Y + 6.5, oye, 4);
}

function ascensor(c, { x0, x1, abajo, arriba, oye }, a, alfa) {
  const X = x0 * T + 1, w = (x1 - x0) * T - 2, y = entre(a.py, a.y, alfa) * T;
  const parpadea = a.aviso > 0 && a.aviso * 6 % 1 > .5;
  c.fillStyle = '#4b123640'; c.fillRect(X + w / 2 - 3, arriba * T, 6, (abajo - arriba + 1) * T);
  bloque(c, X, y, w, 15, 5, SEÑAL[oye]);
  bloque(c, X, y, w, 6, 4, parpadea ? '#fff' : SEÑAL_CLARA[oye]);
  marca(c, X + w / 2, y + 10, oye, 3.4);
}

/** Uno con reloj sigue contando después de soltarlo: el reloj muestra cuánto le queda. */
function boton(c, { x, y, da, dura }, hundido, queda) {
  const X = x * T, Y = y * T, h = hundido ? 3 : 8;
  bloque(c, X - 16, Y - h, 32, h + 1, [5, 5, 0, 0], SEÑAL[da]);
  bloque(c, X - 20, Y - 2, 40, 4, 2, VINO);
  if (!hundido) marca(c, X, Y - 5, da, 2.2);
  if (!dura) return;
  const cy = Y - 27, r = 10;
  c.fillStyle = VINO; c.fillRect(X - 1.5, cy + r, 3, 9 - h * .1);
  disco(c, X, cy, r + 3, VINO); disco(c, X, cy, r, '#fff');
  if (queda > 0) {
    c.fillStyle = SEÑAL[da]; c.beginPath(); c.moveTo(X, cy);
    c.arc(X, cy, r, -TAU / 4 - TAU * queda / dura, -TAU / 4); c.fill();
  } else {
    c.strokeStyle = SEÑAL[da]; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(X, cy - 6); c.lineTo(X, cy); c.lineTo(X + 4.5, cy + 2.5); c.stroke();
  }
}

/** La rejilla en el piso y, si está prendido, las rayas de aire que suben. */
function ventilador(c, { x0, x1, y, alto, oye }, prendido, t) {
  const X = x0 * T, Y = y * T, w = (x1 - x0) * T, H = alto * T, color = oye ? SEÑAL[oye] : '#8b7f95';
  if (prendido) {
    const aire = c.createLinearGradient(0, Y - H, 0, Y);
    aire.addColorStop(0, '#ffffff00'); aire.addColorStop(1, '#ffffff8c');
    c.fillStyle = aire; c.fillRect(X + 4, Y - H, w - 8, H);
    c.lineWidth = 3; c.lineCap = 'round';
    const rayas = Math.round(w * H / 1900);
    for (let i = 0; i < rayas; i++) {
      const sube = (t * (.8 + azar(i) * .5) * 220 / H + azar(i * 5 + x0)) % 1, largo = 18 + azar(i * 3) * 22;
      const x = X + 10 + azar(i * 7 + x0) * (w - 20), yy = Y - 8 - sube * (H - largo);
      c.strokeStyle = `rgb(255 255 255/${(.95 * Math.sin(Math.PI * Math.min(1, sube + .12))).toFixed(2)})`;
      c.beginPath(); c.moveTo(x, yy); c.lineTo(x + Math.sin(t * 3 + i) * 2, yy - Math.min(largo, H - 8)); c.stroke();
    }
  }
  bloque(c, X + 2, Y - 3, w - 4, 17, 4, VINO);
  const aspa = w / 2 - 9, giro = prendido ? Math.cos(t * 22) : 1;
  ovalo(c, X + w / 2 - aspa / 2 * giro, Y + 6, Math.abs(aspa / 2 * giro) + 1, 3.4, '#cfc4d6');
  ovalo(c, X + w / 2 + aspa / 2 * giro, Y + 6, Math.abs(aspa / 2 * giro) + 1, 3.4, '#efe6f2');
  bloque(c, X, Y - 4, w, 5, 2.5, color);
  c.fillStyle = VINO; for (let x = X + 9; x < X + w - 6; x += 9) c.fillRect(x, Y - 4, 2.5, 4);
  if (oye) { disco(c, X + w / 2, Y + 6, 7.5, color); marca(c, X + w / 2, Y + 6, oye, 3.4); }
}

function palanca(c, { x, y, da }, giro) {
  const X = x * T, Y = y * T;
  c.save(); c.translate(X, Y - 3); c.rotate(giro);
  bloque(c, -3, -30, 6, 30, 3, VINO);
  disco(c, 0, -32, 8, SEÑAL[da]);
  marca(c, 0, -32, da, 3.4);
  c.restore();
  c.fillStyle = VINO; c.beginPath(); c.arc(X, Y, 11, Math.PI, 0); c.fill();
}

function caja(c, x, y) {
  const w = CAJA.medio * 2 * T, X = x - w / 2, Y = y - w;
  bloque(c, X, Y, w, w, 4, '#8a4a1c');
  for (let i = 0; i < 3; i++) {
    bloque(c, X + 2, Y + 2 + i * 15.4, w - 4, 13, 2, '#d68a48');
    c.fillStyle = '#efae70'; c.fillRect(X + 3, Y + 3 + i * 15.4, w - 6, 3);
  }
  c.fillStyle = '#b26a30'; c.fillRect(X + 2, Y + 2, 7, w - 4); c.fillRect(X + w - 9, Y + 2, 7, w - 4);
  rodaja(c, x, y - w / 2, 10, CREMA, '#e8402a');
}
