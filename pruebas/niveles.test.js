// Revisa que cada nivel esté bien armado. Corre solo sobre todos los de src/niveles/index.js.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ADORNOS } from '../publico/src/dibujo/adornos.js';
import { casilla } from '../publico/src/fisica/colisiones.js';
import { NIVELES, nivelDe, siguienteDe } from '../publico/src/niveles/index.js';

test('no hay dos niveles con el mismo id', () => {
  assert.equal(new Set(NIVELES.map(n => n.id)).size, NIVELES.length);
});

test('son quince, en orden, y el último no tiene siguiente', () => {
  assert.deepEqual(NIVELES.map(n => n.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  assert.equal(siguienteDe(nivelDe(1)).id, 2);
  assert.equal(siguienteDe(nivelDe(15)), undefined);
  assert.equal(nivelDe(16), undefined);
});

for (const nivel of NIVELES) describe(`nivel ${nivel.id}`, () => {
  const ancho = nivel.mapa[0].length;

  test('el mapa es un rectángulo cerrado de 32 × 20 con letras conocidas', () => {
    assert.equal(ancho, 32);
    assert.equal(nivel.mapa.length, 20);
    nivel.mapa.forEach((fila, y) => {
      assert.equal(fila.length, ancho, `fila ${y}`);
      assert.match(fila, /^#[#.LMJG_]*#$/, `fila ${y}`);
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

  test('cada ventilador tiene piso debajo y aire hasta donde llega', () => {
    for (const { x0, x1, y, alto } of nivel.ventiladores ?? []) {
      for (let x = x0; x < x1; x++) {
        assert.equal(casilla(nivel, x, y), '#', `sin piso en ${x}, ${y}`);
        for (let arriba = 1; arriba <= alto; arriba++) assert.equal(casilla(nivel, x, y - arriba), '.', `tapado en ${x}, ${y - arriba}`);
      }
    }
  });

  test('las calcomanías están en casillas vacías', () => {
    for (const { x, y } of nivel.calcos) assert.equal(casilla(nivel, Math.floor(x), Math.floor(y)), '.', `${x}, ${y}`);
  });

  test('tiene un vaso y cuatro calcomanías para cada fruta', () => {
    // La ayuda dice que son 8 en todos los niveles.
    assert.deepEqual(nivel.vasos.map(v => v.fruta).sort(), [0, 1]);
    assert.deepEqual([0, 1].map(f => nivel.calcos.filter(c => c.fruta === f).length), [4, 4]);
  });

  test('cada señal tiene quien la dé y quien la oiga', () => {
    const da = new Set([...nivel.botones, ...nivel.palancas].map(o => o.da));
    const oye = new Set([...nivel.persianas, ...nivel.ascensores, ...nivel.ventiladores ?? []].map(o => o.oye).filter(Boolean));
    assert.deepEqual([...da].sort(), [...oye].sort());
  });
  test('su decorado usa adornos que existen', () => {
    const { pared, rodajas, vidrios, hielos, ...adornos } = nivel.decorado;
    assert.ok(pared.arriba && pared.abajo && Array.isArray(rodajas));
    for (const nombre of Object.keys(adornos)) assert.ok(ADORNOS[nombre], `no existe el adorno «${nombre}»`);
  });
});
