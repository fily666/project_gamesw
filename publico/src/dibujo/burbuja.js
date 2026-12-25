// © 2026 FilyRincon. Todos los derechos reservados.
// La burbuja de jabón que recoge a un bot cuando se traba y lo deja donde debe estar.
import { disco, ovalo, TAU, VINO } from './pincel.js';

const RADIO = 37, CENTRO = -27;                   // del centro de la fruta, medido desde sus pies
const BRILLOS = [['#ff9ec4', -.35, .75], ['#ffe27a', .85, 1.75], ['#7fdcd6', 1.85, 2.7]];
/** Se pasa un poco del tamaño y vuelve, como algo elástico. */
const elastico = n => 1 + 2.2 * (n - 1) ** 3 + 1.2 * (n - 1) ** 2;

/**
 * `x`, `y` son los pies de la fruta en píxeles de dibujo y `cuanto` (0 a 1) lo que se ve. `revienta` es si se está yendo y no
 * llegando. `quieta` la deja aparecer y desaparecer sin crecer ni saltar en gotas.
 */
export function burbuja(c, x, y, cuanto, t, { revienta = false, quieta = false } = {}) {
  if (!(cuanto > 0)) return;
  const n = Math.min(1, cuanto), crece = quieta ? 1 : revienta ? 1 + (1 - n) * .28 : elastico(n), late = Math.sin(t * 3.1) * .03;
  c.save(); c.translate(x, y + CENTRO);
  c.globalAlpha = revienta ? n * n : n;
  c.save(); c.rotate(Math.sin(t * 1.3) * .12); c.scale(crece * (1 + late), crece * (1 - late));
  // Tres bordes, oscuro, blanco y de colores: así se ve sobre un cielo claro, la espuma o la noche.
  disco(c, 0, 0, RADIO, '#e6fbff26');
  c.fillStyle = '#8fe8ee40'; c.beginPath(); c.arc(0, 0, RADIO - 2, .15, Math.PI - .15); c.quadraticCurveTo(0, RADIO * .95, RADIO * .97, RADIO * .14); c.fill();
  aro(c, RADIO + 1, `${VINO}80`, 6); aro(c, RADIO, '#ffffff', 3.2);
  for (const [color, desde, hasta] of BRILLOS) aro(c, RADIO - 5, color, 3.4, desde, hasta);
  ovalo(c, -RADIO * .5, -RADIO * .56, 9.5, 5, '#ffffff', -.78); disco(c, -RADIO * .8, -RADIO * .14, 2.8, '#ffffff');
  ovalo(c, RADIO * .6, RADIO * .52, 5.5, 2.4, '#ffffffc0', -.8);
  c.restore();
  if (revienta && !quieta) gotas(c, 1 - n);
  c.restore();
}

function aro(c, r, color, grueso, desde = 0, hasta = TAU) {
  c.strokeStyle = color; c.lineWidth = grueso; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, r, desde, hasta); c.stroke();
}

/** Al reventar salta en gotas hacia todos los lados. */
function gotas(c, va) {
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * TAU + .3, r = RADIO * (1 + va * .9), tamaño = (k % 2 ? 4.6 : 3.2) * (1 - va * .5);
    disco(c, Math.cos(a) * r, Math.sin(a) * r + va * va * 16, tamaño + 1.4, `${VINO}66`); disco(c, Math.cos(a) * r, Math.sin(a) * r + va * va * 16, tamaño, k % 3 ? '#ffffff' : '#8fe8ee');
  }
}
