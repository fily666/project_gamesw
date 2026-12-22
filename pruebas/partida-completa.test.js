import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resultado } from '../publico/src/fisica/mundo.js';
import { juegaNivel1 } from './ayudas/bot-nivel-1.js';

test('el nivel 1 se puede ganar con los tres vasos', () => {
  const { mundo, eventos } = juegaNivel1();
  assert.equal(mundo.estado.fase, 'gana');
  assert.deepEqual(resultado(mundo).logros, { terminar: true, aTiempo: true, todas: true });
  assert.equal(eventos.filter(e => e.tipo === 'calco').length, mundo.nivel.calcos.length);
});
