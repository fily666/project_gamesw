// © 2026 FilyRincon. Todos los derechos reservados.
// Al azar se juega con cualquiera: un mensaje armado a mano no puede trabar ni dañar la partida de la otra persona.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearMundo } from '../publico/src/fisica/mundo.js';
import { NIVELES } from '../publico/src/niveles/index.js';
import { partidaEnLinea } from '../publico/src/partida/en-linea.js';

const nivel = NIVELES.find(n => n.tramos.some(t => t.cajas.length && t.ascensores.length)) ?? NIVELES[0];
/** Una partida andando y lo que la otra persona podría mandarle. */
function jugando() {
  const van = [], p = partidaEnLinea({ nivel, puesto: 0, presentes: () => [0, 1], manda: m => van.push(m), avisa() {}, latido: () => 6 });
  p.elige(nivel);
  for (let i = 0; i < 20; i++) p.avanza(1 / 60);
  let numero = van.find(m => m.t === 'empieza').p;
  return {
    p, numero,
    estado: (tramo = 0) => ({ ...crearMundo(nivel, { tramo }).estado, fase: 'juega' }),
    empieza(e) { const t = p.mundo.estado.t; p.recibe(JSON.parse(JSON.stringify({ t: 'empieza', p: ++numero + 1e6, v: nivel.id, q: [0, 1], e })), 1); for (let i = 0; i < 10; i++) p.avanza(1 / 60); return p.mundo.estado.t < t; },
  };
}
/** Cada número de un estado, como una función que lo cambia. */
function numeros(e, camino = []) {
  return Object.entries(e).flatMap(([k, v]) => typeof v === 'number' ? [[...camino, k]] : v && typeof v === 'object' ? numeros(v, [...camino, k]) : []);
}
const cambia = (e, camino, valor) => { camino.slice(0, -1).reduce((o, k) => o[k], e)[camino.at(-1)] = valor; return e; };

test('un aviso de teclas que cuenta millones de pasos no se usa', () => {
  const { p, numero } = jugando(), antes = performance.now();
  for (const d of [-9007199254740991, -1e9, -5000]) p.recibe({ t: 'm', p: numero, f: 1, d, b: 0, c: [], h: 25, s: [1, 1], a: [0, 0] }, 1);
  assert.ok(performance.now() - antes < 200);
  assert.ok(p.jugando);
});

test('un estado con números imposibles no se usa, y con números raros no se daña nada', () => {
  const tramo = nivel.tramos.findIndex(t => t.cajas.length && t.ascensores.length), g = jugando();
  assert.ok(g.empieza(g.estado(Math.max(0, tramo))), 'uno bueno sí se usa');
  for (const camino of numeros(g.estado(Math.max(0, tramo)))) {
    for (const malo of [1e17, -1e17, 1e6]) assert.ok(!g.empieza(cambia(g.estado(Math.max(0, tramo)), camino, malo)), `${camino.join('.')} = ${malo}`);
    for (const raro of [99999, -99999, .5]) g.empieza(cambia(g.estado(Math.max(0, tramo)), camino, raro));
  }
});

test('tampoco uno que deja la partida quieta o fuera del nivel', () => {
  const g = jugando(), ultimo = nivel.tramos.length - 1;
  for (const fase of ['listo', 'fin', 'pausa', 'gana', 7]) assert.ok(!g.empieza({ ...g.estado(), fase }), fase);
  assert.ok(!g.empieza({ ...g.estado(ultimo), viaje: 1 }), 'del último tramo no sale ningún pitillo');
  assert.ok(!g.empieza({ ...g.estado(), tramo: 99 }) && !g.empieza({ ...g.estado(), caida: { fruta: 0, letra: 'x'.repeat(5000) } }) && !g.empieza(null));
  g.p.pausa();
  assert.ok(!g.p.jugando, 'y se puede poner pausa y salir');
});
