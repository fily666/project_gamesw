// Revisa que cada nivel esté bien armado. Corre solo sobre todos los de src/niveles/index.js.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { casilla } from '../publico/src/fisica/colisiones.js';
import { NIVELES } from '../publico/src/niveles/index.js';

test('no hay dos niveles con el mismo id', () => {
  assert.equal(new Set(NIVELES.map(n => n.id)).size, NIVELES.length);
});

for (const nivel of NIVELES) describe(`nivel ${nivel.id}`, () => {
  const ancho = nivel.mapa[0].length;

  test('el mapa es un rectángulo cerrado de 32 × 20 con letras conocidas', () => {
    assert.equal(ancho, 32);
    assert.equal(nivel.mapa.length, 20);
    nivel.mapa.forEach((fila, y) => {
      assert.equal(fila.length, ancho, `fila ${y}`);
      assert.match(fila, /^#[#.LMJ_]*#$/, `fila ${y}`);
    });
    assert.match(nivel.mapa[0], /^#+$/);
    assert.match(nivel.mapa.at(-1), /^#+$/);
  });

  test('frutas, vasos, botones, palancas y cajas tienen piso', () => {
    const { inicio, vasos, botones, palancas, cajas } = nivel;
    for (const o of [...inicio, ...vasos, ...botones, ...palancas, ...cajas]) {
      assert.equal(casilla(nivel, Math.floor(o.x), o.y), '#', `sin piso en ${o.x}, ${o.y}`);
      assert.equal(casilla(nivel, Math.floor(o.x), o.y - 1), '.', `tapado en ${o.x}, ${o.y}`);
    }
  });

  test('las calcomanías están en casillas vacías', () => {
    for (const { x, y } of nivel.calcos) assert.equal(casilla(nivel, Math.floor(x), Math.floor(y)), '.', `${x}, ${y}`);
  });

  test('cada señal tiene quien la dé y quien la oiga', () => {
    const da = new Set([...nivel.botones, ...nivel.palancas].map(o => o.da));
    const oye = new Set([...nivel.persianas, ...nivel.ascensores].map(o => o.oye));
    assert.deepEqual([...da].sort(), [...oye].sort());
  });
});
