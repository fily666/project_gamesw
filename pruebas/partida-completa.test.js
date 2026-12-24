// © 2026 FilyRincon. Todos los derechos reservados.
// Repite las partidas que grabó el bot (herramientas/graba.js). Si un cambio en la física, en un cuarto o en una pieza vuelve
// imposible un nivel, aquí se ve en cuál y dónde quedó. Si el cambio era a propósito: npm run graba.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rectFruta, solidos } from '../publico/src/fisica/colisiones.js';
import { crearMundo, paso, resultado, tramoDe } from '../publico/src/fisica/mundo.js';
import { CUARTOS, NIVELES, PISTAS } from '../publico/src/niveles/index.js';
import { juega } from './ayudas/bot.js';
import { leePartida } from './ayudas/partidas.js';
import { azarDe } from './ayudas/red-simulada.js';

const TODOS = [...NIVELES.map(n => [`nivel-${n.numero}`, n]), ...PISTAS.map(p => [`pista-${p.numero}`, p])];
const jugando = (nivel, datos) => { const mundo = crearMundo(nivel, datos); mundo.estado.fase = 'juega'; return mundo; };

function repite(nombre, nivel, cuantos = 2) {
  const { teclas } = leePartida(nombre), mundo = jugando(nivel, { cuantos }), eventos = [];
  for (let n = 0; n < teclas[0].length; n++) eventos.push(...paso(mundo, mundo.estado.frutas.map((_, i) => teclas[i % 2][n])));
  return { mundo, eventos };
}

for (const [nombre, nivel] of TODOS) {
  test(`${nombre} se puede ganar con los tres vasos y sin caerse`, () => {
    const { mundo, eventos } = repite(nombre, nivel), { estado } = mundo;
    assert.equal(estado.fase, 'gana', `quedó en el tramo ${estado.tramo}, con ${estado.caidas} caídas`);
    assert.equal(estado.caidas, 0);
    assert.deepEqual(resultado(mundo).logros, { terminar: true, aTiempo: true, calcos: true });
    assert.equal(eventos.filter(e => e.tipo === 'calco').length, nivel.calcos.length);
    assert.equal(eventos.filter(e => e.tipo === 'llega').length, nivel.tramos.length - 1);
    // El bot mueve una fruta a la vez, pero no duda ni se cae. Si a él le sobra poco tiempo, a la gente no le alcanza.
    assert.ok(estado.t < nivel.metaSegundos * .75, `el bot tardó ${estado.t.toFixed(1)} s`);
  });

  test(`en ${nombre}, con teclas al azar, nadie sale de su tramo ni queda dentro de una pared`, () => {
    const azar = azarDe(nivel.id * 31), entero = (de, cuantos) => de + Math.floor(azar() * cuantos);
    nivel.tramos.forEach(({ cuadro: c, mapa }, tramo) => {
      for (let partida = 0; partida < 4; partida++) {
        const mundo = jugando(nivel, { cuantos: 2 + partida % 3, tramo }), { estado } = mundo, aqui = { nivel: tramoDe(mundo), estado };
        for (const f of estado.frutas) {
          let x, y;
          do { x = entero(c.x + 1, c.ancho - 2) + .5; y = entero(c.y + 3, c.alto - 4); }
          while (mapa[y][Math.floor(x)] !== '#' || solidos(aqui, rectFruta(x, y)).length);
          Object.assign(f, { x, y, px: x, py: y });
        }
        let mandos;
        for (let n = 0; n < 400 && !estado.viaje && estado.fase === 'juega'; n++) {
          if (n % 14 === 0) mandos = estado.frutas.map(() => ({ izq: azar() < .4, der: azar() < .45, salta: azar() < .5 }));
          const vuelve = paso(mundo, mandos).some(e => e.tipo === 'vuelve');
          for (const f of estado.frutas) {
            assert.ok(!solidos(aqui, rectFruta(f.x, f.y)).length, `tramo ${tramo}: metida en una pared en ${f.x}, ${f.y}`);
            assert.ok(f.x > c.x && f.x < c.x + c.ancho && f.y > c.y && f.y < c.y + c.alto, `tramo ${tramo}: fuera de lugar en ${f.x}, ${f.y}`);
            assert.ok(vuelve || Math.abs(f.y - f.py) < .75, `tramo ${tramo}: salto imposible en ${f.x}, ${f.y}`);
          }
        }
      }
    });
  });
}

// Con las mismas teclas, la fruta que se suma hace lo mismo que su pareja de jugo. No vale para los niveles con cajas o galletas:
// entre dos empujan distinto y hay que jugarlos de otra manera.
for (const cuantos of [3, 4]) test(`de a ${cuantos} también se gana`, () => {
  for (const n of [1, 2, 6, 7, 8, 13, 14, 21, 24, 25]) {
    const { mundo: { estado } } = repite(`nivel-${n}`, NIVELES[n - 1], cuantos);
    assert.equal(estado.frutas.length, cuantos);
    assert.ok(estado.fase === 'gana' && !estado.caidas, `nivel ${n}: quedó en el tramo ${estado.tramo}`);
  }
});

test('el bot todavía sabe resolver un cuarto por su cuenta', () => {
  for (const cuarto of CUARTOS.slice(0, 5)) {
    const { mundo } = juega(cuarto);
    assert.ok(mundo.estado.fase === 'gana' && mundo.estado.calcos.every(Boolean), `cuarto ${cuarto.id}`);
  }
});
