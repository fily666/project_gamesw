// © 2026 FilyRincon. Todos los derechos reservados.
// Cada nivel largo se gana jugando en línea, y los dos lados ven lo mismo de principio a fin.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RETRASO } from '../publico/src/en-linea/sincronia.js';
import { DT } from '../publico/src/fisica/constantes.js';
import { NIVELES } from '../publico/src/niveles/index.js';
import { leePartida } from './ayudas/partidas.js';
import { estadoJugando, juegaEnRed, REDES } from './ayudas/red-simulada.js';

const QUIETA = { izq: false, der: false, salta: false };
const cuenta = (eventos, tipo) => eventos.filter(e => e.tipo === tipo).length;

// Se repiten las partidas grabadas del bot, cada fruta desde su lado y cada nivel con una red distinta.
const redDe = n => Object.entries(REDES)[n % Object.keys(REDES).length];
for (const nivel of NIVELES) test(`el nivel ${nivel.numero} se gana en línea con red «${redDe(nivel.numero)[0]}», con el mismo tiempo en los dos lados`, () => {
  const { teclas, segundos } = leePartida(`nivel-${nivel.numero}`), [, red] = redDe(nivel.numero);
  // La partida se grabó sin red. Se detiene mientras llegan las primeras teclas, para que las moscas y las barcas coincidan.
  const estado = estadoJugando(e => { e.cuenta = RETRASO * DT; }, nivel);
  const { lados, eventos } = juegaEnRed({ nivel, estado, mando: (yo, { ahora }) => teclas[yo][ahora] ?? QUIETA, pasos: Math.round(teclas[0].length * 1.4), ...red });
  for (const yo of [0, 1]) {
    const e = lados[yo].estadoSeguro();
    assert.equal(e.fase, 'gana', `lado ${yo}: tramo ${e.tramo}, ${e.caidas} caídas`);
    assert.equal(cuenta(eventos[yo], 'gana'), 1);
    assert.equal(cuenta(eventos[yo], 'llega'), nivel.tramos.length - 1);
    assert.equal(cuenta(eventos[yo], 'calco'), e.calcos.filter(Boolean).length);
    assert.equal(Math.floor(e.t), segundos);
  }
  assert.deepEqual(lados[0].estadoSeguro(), lados[1].estadoSeguro());
});
