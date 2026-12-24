// © 2026 FilyRincon. Todos los derechos reservados.
// Medidas, colores y trazos que comparten todos los dibujos. `c` es siempre el contexto 2D.
export const T = 30;                 // píxeles de dibujo por casilla
export const TAU = Math.PI * 2;

export const SEÑAL = { turquesa: '#00a7a0', tomate: '#e8402a', lima: '#5cb531', azul: '#2563d9' };
export const SEÑAL_CLARA = { turquesa: '#7fdcd6', tomate: '#ff9a86', lima: '#a6e07f', azul: '#93b6ff' };
export const VINO = '#4b1236';
export const CREMA = '#fff1e0';
export const LIMON = { base: '#ffd21f', luz: '#fff3a0', sombra: '#f0b000' };
export const MORA = { base: '#8d4be6', luz: '#cba6ff', sombra: '#6a2bb8' };
export const NARANJA = { base: '#ff9a2e', luz: '#ffd39a', sombra: '#ee7408' };
export const FRESA = { base: '#f2456a', luz: '#ffb3c1', sombra: '#c81f49' };

export function disco(c, x, y, r, color) {
  c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
export function ovalo(c, x, y, rx, ry, color, giro = 0) {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, giro, 0, TAU); c.fill();
}
export function bloque(c, x, y, ancho, alto, radio, color) {
  c.fillStyle = color; c.beginPath(); c.roundRect(x, y, ancho, alto, radio); c.fill();
}

/** Pinta con transparencia, moviendo el origen a `x, y`. */
export function apagado(c, x, y, alfa, pinta) {
  c.save(); c.translate(x, y); c.globalAlpha = alfa; pinta(); c.restore();
}

export function poligono(c, color, ...puntos) {
  c.fillStyle = color; c.beginPath();
  puntos.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath(); c.fill();
}

/** Azar repetible: la misma semilla da siempre el mismo adorno. */
export function azar(semilla) {
  const s = Math.sin(semilla * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

export function rodaja(c, x, y, r, borde, centro) {
  disco(c, x, y, r, borde);
  disco(c, x, y, r * .86, centro);
  c.fillStyle = borde;
  for (let i = 0; i < 9; i++) {
    c.save(); c.translate(x, y); c.rotate(i / 9 * TAU);
    c.beginPath(); c.moveTo(0, -r * .1);
    c.quadraticCurveTo(r * .27, -r * .7, 0, -r * .78);
    c.quadraticCurveTo(-r * .27, -r * .7, 0, -r * .1);
    c.fill(); c.restore();
  }
}
