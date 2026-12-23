import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rectFruta, solidos } from '../publico/src/fisica/colisiones.js';
import { crearMundo, paso, resultado } from '../publico/src/fisica/mundo.js';
import { NIVELES } from '../publico/src/niveles/index.js';
import { juega } from './ayudas/bot.js';
import { azarDe } from './ayudas/red-simulada.js';

for (const nivel of NIVELES) {
  test(`el nivel ${nivel.id} se puede ganar con los tres vasos`, () => {
    const { mundo, eventos } = juega(nivel.id);
    assert.equal(mundo.estado.fase, 'gana');
    assert.deepEqual(resultado(mundo).logros, { terminar: true, aTiempo: true, todas: true });
    assert.equal(eventos.filter(e => e.tipo === 'calco').length, nivel.calcos.length);
    // El bot mueve una fruta a la vez. Si a él le sobra poco tiempo, a dos personas no les alcanza.
    assert.ok(mundo.estado.t < nivel.metaSegundos * .75, `el bot tardó ${mundo.estado.t.toFixed(1)} s`);
  });

  test(`en el nivel ${nivel.id}, con teclas al azar, nadie sale del mapa ni queda dentro de una pared`, () => {
    const azar = azarDe(nivel.id * 31), entero = (de, cuantos) => de + Math.floor(azar() * cuantos);
    for (let partida = 0; partida < 40; partida++) {
      const mundo = crearMundo(nivel), { estado } = mundo;
      estado.fase = 'juega';
      for (const f of estado.frutas) {
        let x, y;
        do { x = entero(1, 30) + .5; y = entero(3, 16); }
        while (nivel.mapa[y][Math.floor(x)] !== '#' || solidos(mundo, rectFruta(x, y)).length);
        Object.assign(f, { x, y, px: x, py: y });
      }
      let mandos;
      for (let n = 0; n < 1200 && estado.fase === 'juega'; n++) {
        if (n % 14 === 0) mandos = [0, 1].map(() => ({ izq: azar() < .4, der: azar() < .45, salta: azar() < .5 }));
        paso(mundo, mandos);
        for (const f of estado.frutas) {
          assert.ok(!solidos(mundo, rectFruta(f.x, f.y)).length, `metida en una pared: ${f.x}, ${f.y}`);
          assert.ok(f.x > 1 && f.x < 31 && f.y > 1 && f.y < 19 && Math.abs(f.y - f.py) < .75, `fuera de lugar: ${f.x}, ${f.y}`);
        }
      }
    }
  });
}
