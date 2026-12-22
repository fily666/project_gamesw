import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { DER, IZQ, pon, QUIETA, SALTA, simula } from './ayudas/mundo.js';

describe('charcos', () => {
  test('Mora pierde en el jugo de limón', () => {
    const e = simula({ mandos: [QUIETA, DER], segundos: 2 });
    assert.equal(e.fase, 'pierde');
    assert.deepEqual(e.caida, { fruta: 1, letra: 'L' });
  });
  test('Limón cruza su jugo y pierde en el de mora', () => {
    const e = simula({ mandos: [DER, QUIETA], segundos: 3 });
    assert.deepEqual(e.caida, { fruta: 0, letra: 'M' });
    assert.ok(e.frutas[0].x > 14, 'debió cruzar el primer charco');
  });
  for (const fruta of [0, 1]) {
    test(`el jabón daña a la fruta ${fruta}`, () => {
      const e = simula({
        prepara: s => pon(s.frutas[fruta], 19, 18),
        mandos: fruta ? [QUIETA, DER] : [DER, QUIETA], segundos: 2,
      });
      assert.deepEqual(e.caida, { fruta, letra: 'J' });
    });
  }
});

describe('salto', () => {
  test('sube unas 3,1 casillas', () => {
    let minimo = Infinity;
    simula({
      prepara: s => pon(s.frutas[0], 4.6, 8), mandos: [SALTA, QUIETA], segundos: 1,
      cadaPaso: ({ estado }) => { minimo = Math.min(minimo, estado.frutas[0].y); },
    });
    assert.ok(Math.abs(8 - minimo - 3.14) < .02, `subió ${(8 - minimo).toFixed(2)}`);
  });
  test('mantener la tecla no lo repite', () => {
    let saltos = 0, antes = true;
    simula({
      mandos: [SALTA, QUIETA], segundos: 3,
      cadaPaso: ({ estado: { frutas: [f] } }) => { if (antes && !f.suelo) saltos++; antes = f.suelo; },
    });
    assert.equal(saltos, 1);
  });
});

describe('mecanismos', () => {
  test('una sola fruta no alcanza a pasar la persiana', () => {
    const e = simula({
      prepara: s => pon(s.frutas[0], 25.4, 13), segundos: 5,
      mandos: ({ estado: { frutas: [f] } }, n) => [n < 90 ? QUIETA : { izq: true, salta: f.x < 23.6 && f.x > 22.6 }, QUIETA],
    });
    assert.ok(e.frutas[0].x > 19.5, `pasó hasta x=${e.frutas[0].x}`);
  });
  test('la persiana no aplasta', () => {
    const e = simula({ prepara: s => { pon(s.frutas[0], 19.5, 13); s.persianas[0] = 1; }, segundos: 1 });
    assert.ok(e.persianas[0] > .3);
    assert.equal(e.frutas[0].y, 13);
  });
  test('el ascensor no atrapa a quien quede debajo', () => {
    const e = simula({
      prepara: s => { pon(s.frutas[0], 2.5, 13.5); Object.assign(s.ascensores[0], { y: 8, py: 8, destino: 8 }); },
      mandos: (_, n) => [n < 260 ? QUIETA : { der: true, salta: n % 50 < 25 }, QUIETA], segundos: 9,
    });
    assert.ok(e.frutas[0].x > 4, 'debió salir del hueco');
  });
  test('la caja vuelve a su lugar si cae al jabón', () => {
    const e = simula({ prepara: s => pon(s.cajas[0], 21, 8), segundos: .2 });
    assert.equal(e.cajas[0].x, 12.3);
  });
  test('la caja no se puede perder empujándola a la izquierda', () => {
    const e = simula({ prepara: s => pon(s.frutas[0], 14.5, 8), mandos: [IZQ, QUIETA], segundos: 3 });
    assert.ok(e.cajas[0].x > 11.7);
  });
});

test('con teclas al azar nadie atraviesa paredes ni se teletransporta', () => {
  let semilla = 7;
  const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  const lugares = [[2, 18], [25, 13], [13, 13], [6, 8], [14, 8], [17.5, 8]];
  for (let partida = 0; partida < 120; partida++) {
    const [x, y] = lugares[partida % lugares.length];
    let mandos;
    simula({
      prepara: s => s.frutas.forEach(f => pon(f, x, y)), segundos: 40,
      mandos: (_, n) => n % 14 ? mandos : (mandos = [0, 1].map(() => ({ izq: azar() < .4, der: azar() < .45, salta: azar() < .5 }))),
      cadaPaso: ({ estado }) => estado.frutas.forEach(f => {
        assert.ok(f.x > 1 && f.x < 31 && f.y > 1 && f.y < 19, `fuera del mapa: ${f.x}, ${f.y}`);
        assert.ok(Math.abs(f.y - f.py) < .75, `salto imposible en ${f.x}, ${f.y}`);
      }),
    });
  }
});
