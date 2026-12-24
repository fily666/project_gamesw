// © 2026 FilyRincon. Todos los derechos reservados.
// Revisa que cada cuarto y cada nivel largo estén bien armados. Corre solo sobre todos los de src/niveles/index.js.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ADORNOS } from '../publico/src/dibujo/adornos.js';
import { casilla } from '../publico/src/fisica/colisiones.js';
import { barcaEn, moscaEn } from '../publico/src/fisica/moviles.js';
import { CUARTOS, NIVELES, nivelDe, PISTAS, siguienteDe } from '../publico/src/niveles/index.js';
import { MEDIDAS, MEDIDAS_PISTAS } from '../publico/src/niveles/medidas.js';
import { leePartida } from './ayudas/partidas.js';

test('son treinta niveles, en orden, y el último no tiene siguiente', () => {
  assert.deepEqual(NIVELES.map(n => n.id), Array.from({ length: 30 }, (_, i) => 101 + i));
  assert.deepEqual(NIVELES.map(n => n.numero), Array.from({ length: 30 }, (_, i) => i + 1));
  assert.equal(siguienteDe(nivelDe(101)).id, 102);
  assert.equal(siguienteDe(nivelDe(130)), undefined);
  for (const no of [1, 30, 131, 209, undefined]) assert.equal(nivelDe(no), undefined);
});
test('hay ocho pistas de carrera, aparte de los niveles', () => {
  assert.deepEqual(PISTAS.map(p => p.id), Array.from({ length: 8 }, (_, i) => 201 + i));
  assert.ok(PISTAS.every(p => p.carrera && nivelDe(p.id) === p) && NIVELES.every(n => !n.carrera));
});

/* ── Niveles largos ── */

const LARGOS = [...NIVELES.map(n => [`nivel-${n.numero}`, n]), ...PISTAS.map(p => [`pista-${p.numero}`, p])];
for (const [nombre, nivel] of LARGOS) describe(nombre, () => {
  const { mapa, tramos, calcos } = nivel, letra = (x, y) => mapa[Math.floor(y)]?.[Math.floor(x)] ?? '#';

  test('el mapa es un rectángulo con letras conocidas', () => {
    for (const fila of mapa) { assert.equal(fila.length, mapa[0].length); assert.match(fila, /^[#.=LMJG_]+$/); }
  });
  test('cada tramo tiene su cuadro cerrado y ninguno pisa a otro', () => {
    tramos.forEach(({ cuadro: a }, k) => {
      for (let x = a.x; x < a.x + a.ancho; x++) assert.ok(letra(x, a.y) !== '.' && letra(x, a.y + a.alto - 1) !== '.', `tramo ${k}: abierto en x=${x}`);
      for (let y = a.y; y < a.y + a.alto; y++) assert.ok(letra(a.x, y) !== '.' && letra(a.x + a.ancho - 1, y) !== '.', `tramo ${k}: abierto en y=${y}`);
      for (const { cuadro: b } of tramos.slice(k + 1)) assert.ok(a.x + a.ancho <= b.x || b.x + b.ancho <= a.x || a.y + a.alto <= b.y || b.y + b.alto <= a.y, `el tramo ${k} se encima con otro`);
    });
  });
  test('frutas, vasos, botones, palancas y cajas tienen piso', () => {
    for (const { inicio, vasos, botones, palancas, cajas } of tramos) {
      assert.deepEqual(vasos.map(v => v.fruta).sort(), [0, 1]);
      for (const o of [...inicio, ...vasos, ...botones, ...palancas, ...cajas]) {
        assert.ok('#='.includes(letra(o.x, o.y)), `sin piso en ${o.x}, ${o.y}`);
        assert.equal(letra(o.x, o.y - 1), '.', `tapado en ${o.x}, ${o.y}`);
      }
    }
  });
  test('las calcomanías están en el aire, dentro de su tramo y repartidas', () => {
    for (const { calcos: suyas, desdeCalco, cuadro: c } of tramos) {
      assert.deepEqual(suyas, calcos.slice(desdeCalco, desdeCalco + suyas.length));
      for (const { x, y } of suyas) assert.ok(letra(x, y) === '.' && x > c.x && x < c.x + c.ancho && y > c.y && y < c.y + c.alto, `${x}, ${y}`);
    }
    const [limon, mora] = [0, 1].map(f => calcos.filter(c => c.fruta === f).length);
    assert.ok(limon >= 8 && mora >= 8 && Math.abs(limon - mora) <= calcos.length * .3, `${limon} y ${mora}`);
  });
  test('lo que se mueve no se mete en las paredes', () => {
    for (const { moscas = [], barcas = [] } of tramos) for (let t = 0; t < 20; t += .25) {
      for (const m of moscas) { const { x, y } = moscaEn(m, t); assert.ok('.='.includes(letra(x, y)), `mosca en ${x}, ${y}`); }
      for (const b of barcas) { const { x, y } = barcaEn(b, t); assert.ok('.='.includes(letra(x + .1, y - .5)) && '.='.includes(letra(x + b.ancho - .1, y - .5)), `barca en ${x}, ${y}`); }
    }
  });
  test('cada señal tiene quien la dé y quien la oiga', () => {
    for (const t of tramos) {
      const da = new Set([...t.botones, ...t.palancas].map(o => o.da)), oye = new Set([...t.persianas, ...t.ascensores, ...t.ventiladores ?? []].map(o => o.oye).filter(Boolean));
      assert.deepEqual([...da].sort(), [...oye].sort());
    }
  });
  test('sus medidas son las de la partida grabada', () => {
    const { meta, semillas } = nivel.carrera ? MEDIDAS_PISTAS[nivel.numero] : MEDIDAS[nivel.numero], grabada = leePartida(nombre);
    assert.deepEqual({ meta, semillas }, { meta: grabada.meta, semillas: grabada.semillas }, 'corre: npm run graba -- --reune');
  });
});

test('los niveles duran unos cinco minutos o más, y las carreras son más cortas', () => {
  for (const n of NIVELES) assert.ok(n.metaSegundos >= 300 && n.metaSegundos <= 660, `nivel ${n.numero}: ${n.metaSegundos} s`);
  for (const p of PISTAS) assert.ok(p.metaSegundos >= 90 && p.metaSegundos <= 300, `pista ${p.numero}: ${p.metaSegundos} s`);
  const media = lista => lista.reduce((suma, n) => suma + n.metaSegundos, 0) / lista.length;
  assert.ok(media(NIVELES.slice(0, 10)) < media(NIVELES.slice(10, 20)) && media(NIVELES.slice(10, 20)) < media(NIVELES.slice(20)), 'cada vez deben ser más largos');
});
test('el recorrido va hacia la derecha, hacia arriba y hacia abajo', () => {
  const hacia = nivel => new Set(nivel.tramos.slice(1).map((t, k) => { const a = nivel.tramos[k].cuadro, b = t.cuadro; return b.y + b.alto <= a.y ? 'arriba' : b.y >= a.y + a.alto ? 'abajo' : 'derecha'; }));
  assert.deepEqual([...hacia(NIVELES[0])], ['derecha'], 'el primero es el más sencillo');
  const todos = NIVELES.map(hacia);
  for (const lado of ['arriba', 'abajo', 'derecha']) assert.ok(todos.filter(h => h.has(lado)).length >= 10, lado);
});

/* ── Cuartos ── */

test('los cuartos van en orden', () => assert.deepEqual(CUARTOS.map(c => c.id), Array.from({ length: 30 }, (_, i) => i + 1)));

for (const nivel of CUARTOS) describe(`cuarto ${nivel.id}`, () => {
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
