// © 2026 FilyRincon. Todos los derechos reservados.
// Los botones en pantalla: qué presiona un dedo según dónde esté.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { queToca } from '../publico/src/entrada/toque.js';

const caja = (left, top, ancho, alto) => ({ left, top, right: left + ancho, bottom: top + alto });
// Como en el celular: saltar arriba, las flechas debajo.
const botones = [
  { accion: 'izq', caja: caja(0, 75, 45, 70) },
  { accion: 'der', caja: caja(50, 75, 45, 70) },
  { accion: 'salta', caja: caja(0, 0, 95, 70) },
];

test('en medio de un botón solo presiona ese', () => {
  assert.deepEqual(queToca(botones, 22, 115), ['izq']);
  assert.deepEqual(queToca(botones, 72, 115), ['der']);
  assert.deepEqual(queToca(botones, 47, 25), ['salta']);
});
test('entre la flecha y saltar presiona las dos, para saltar hacia un lado con un dedo', () => {
  assert.deepEqual(queToca(botones, 80, 78).sort(), ['der', 'salta']);
  assert.deepEqual(queToca(botones, 10, 66).sort(), ['izq', 'salta']);
});
test('nunca presiona las dos flechas a la vez', () => {
  for (let x = 0; x <= 95; x++) assert.equal(queToca(botones, x, 120).length, 1);
});
test('perdona si el dedo se sale un poco, y suelta si se va lejos', () => {
  assert.deepEqual(queToca(botones, 115, 110), ['der']);
  assert.deepEqual(queToca(botones, 140, 110), []);
});
