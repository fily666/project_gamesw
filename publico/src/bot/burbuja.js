// © 2026 FilyRincon. Todos los derechos reservados.
// La burbuja: cuando un bot se traba, flota hasta donde debería estar. Aquí solo se cambia el estado; el vuelo lo dibuja la pantalla.

/**
 * `burbuja` es { x, y, signo?, cajas?, palancas? }. `cajas` trae [cuál, x, y] y `palancas` [cuál, prendida]: lo que la fruta habría movido
 * si hubiera hecho el camino. `signo` es el resto de velocidad con que se llega caminando; no la mueve, pero la física lo mira al arrancar.
 */
export function aplicaBurbuja({ estado }, fruta, { x, y, signo = 0, cajas = [], palancas = [] }) {
  Object.assign(estado.frutas[fruta], { x, y, px: x, py: y, vx: signo * 1e-7, vy: 0, suelo: true, enAire: 0, saltoPedido: 0, solto: true, empuja: 0, escalon: 0 });
  for (const [k, cx, cy] of cajas) Object.assign(estado.cajas[k], { x: cx, y: cy, px: cx, py: cy, vy: 0 });
  for (const [k, prendida] of palancas) estado.palancas[k] = prendida;
}
