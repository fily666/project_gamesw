// © 2026 FilyRincon. Todos los derechos reservados.
// Jugando en línea, todos los lados deben terminar con exactamente la misma partida.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { RETRASO } from '../publico/src/en-linea/sincronia.js';
import { paso } from '../publico/src/fisica/mundo.js';
import nivel1 from '../publico/src/niveles/cuartos/cuarto-1.js';
import { pon } from './ayudas/mundo.js';
import { azarDe, estadoJugando, juegaEnRed, REDES } from './ayudas/red-simulada.js';

const QUIETA = { izq: false, der: false, salta: false };
const cuenta = (eventos, tipo) => eventos.filter(e => e.tipo === tipo).length;

/** La misma partida sin red de por medio: es la respuesta correcta. */
function sinRed(estado, usadas, pasos) {
  const mundo = { nivel: nivel1, estado: structuredClone(estado) }, eventos = [];
  for (let n = 0; n < pasos; n++) eventos.push(...paso(mundo, usadas.map(u => u[n - RETRASO] ?? QUIETA)));
  return { estado: mundo.estado, eventos };
}

function teclasAlAzar(semilla, cambio = 12) {
  const azares = [0, 1, 2, 3].map(yo => azarDe(semilla + yo * 99)), actuales = azares.map(() => QUIETA);
  return (yo, { ahora }) => {
    const azar = azares[yo];
    if (ahora % cambio === 0) actuales[yo] = { izq: azar() < .4, der: azar() < .45, salta: azar() < .5 };
    return actuales[yo];
  };
}

const LUGARES = [[2, 18], [25, 13], [13, 13], [6, 8], [14, 8], [17.5, 8]];
/** Teclas al azar durante 15 segundos: cada lado debe ver lo que habría pasado sin red. */
function compara(cuantos, k, red) {
  const [x, y] = LUGARES[k % LUGARES.length], estado = estadoJugando(s => s.frutas.forEach(f => pon(f, x, y)), nivel1, cuantos);
  const { lados, eventos, usadas } = juegaEnRed({ estado, mando: teclasAlAzar(k * 7 + 1), pasos: 900, semilla: k + 1, atraso: k % 10, ...red });
  const bien = sinRed(estado, usadas, 1300), hasta = Math.min(...lados.map(l => l.ahora)) - 1;
  let comparados = 0;
  lados.forEach((lado, yo) => {
    assert.equal(lado.terminada, lados[0].terminada, `partida ${k}: solo algunos terminaron`);
    if (!lado.terminada) return assert.ok(hasta > 300, `se quedó en el paso ${hasta}`);
    assert.deepEqual(lado.estadoSeguro(), bien.estado, `partida ${k}, lado ${yo}`);
    assert.equal(cuenta(eventos[yo], 'cae'), 1, 'la caída se avisa una sola vez');
    // Mi fruta puede tomar una calcomanía justo cuando otra ya había perdido: sobra ese sonido, nunca falta ni se repite.
    const suenan = eventos[yo].filter(e => e.tipo === 'calco').map(({ x, y, fruta }) => ({ donde: `${x},${y}`, fruta })), donde = suenan.map(c => c.donde);
    const deVerdad = bien.eventos.filter(e => e.tipo === 'calco').map(({ x, y }) => `${x},${y}`);
    assert.equal(new Set(donde).size, donde.length, 'una calcomanía sonó dos veces');
    assert.ok(deVerdad.every(c => donde.includes(c)), 'faltó una calcomanía');
    assert.ok(suenan.every(c => c.fruta === yo || deVerdad.includes(c.donde)), 'sonó una calcomanía que nadie tomó');
    comparados++;
  });
  return comparados;
}

for (const [nombre, red] of Object.entries(REDES)) {
  test(`con red «${nombre}» los dos lados ven lo mismo`, () => {
    let comparados = 0;
    for (let k = 0; k < 30; k++) comparados += compara(2, k, red);
    assert.ok(comparados >= 20, `muy pocas partidas terminaron: ${comparados}`);
  });
  for (const cuantos of [3, 4]) test(`con red «${nombre}» y ${cuantos} personas, todas ven lo mismo`, () => {
    let comparados = 0;
    for (let k = 0; k < 8; k++) comparados += compara(cuantos, k, red);
    assert.ok(comparados >= cuantos * 2, `muy pocas partidas terminaron: ${comparados}`);
  });
}

describe('ritmo', () => {
  test('mi fruta responde en dos pasos aunque la red sea lenta', () => {
    let movio = null;
    juegaEnRed({
      mando: yo => yo ? { der: true } : QUIETA, pasos: 60, demora: 15,
      cadaTic: ([, mora], tic) => { if (movio === null && mora.mundo.estado.frutas[1].x > 4.3) movio = tic; },
    });
    assert.ok(movio <= RETRASO + 1, `tardó ${movio} pasos`);
  });
  test('si un lado arranca antes o es más lento, el otro lo espera', () => {
    const { lados: [a, b] } = juegaEnRed({ mando: () => QUIETA, pasos: 1200, atraso: 40 });
    assert.ok(Math.abs(a.ahora - b.ahora) <= 4, `quedaron a ${a.ahora - b.ahora} pasos`);
    const { lados: [c, d] } = juegaEnRed({ mando: () => QUIETA, pasos: 1200, ritmo: [1, .92] });
    assert.ok(Math.abs(c.ahora - d.ahora) <= 8, `quedaron a ${c.ahora - d.ahora} pasos`);
    const { lados } = juegaEnRed({ estado: estadoJugando(null, nivel1, 4), mando: () => QUIETA, pasos: 1200, ritmo: [1, 1, .92, 1] }), van = lados.map(l => l.ahora);
    assert.ok(Math.max(...van) - Math.min(...van) <= 10, `los cuatro quedaron en ${van}`);
  });
  test('sin noticias del otro se detiene y avisa', () => {
    let esperando, ahora;
    juegaEnRed({ mando: () => QUIETA, pasos: 300, demora: 10_000, cadaTic: ([a]) => ({ esperando, ahora } = a) });
    assert.ok(esperando && ahora < 120);
  });
  test('de tres, dice cuál es la persona que falta', () => {
    let faltan;
    juegaEnRed({ estado: estadoJugando(null, nivel1, 3), mando: () => QUIETA, pasos: 300, ritmo: [1, 1, 0], cadaTic: ([a]) => ({ faltan } = a) });
    assert.deepEqual(faltan, [2]);
  });
});

test('si los dos lados se desajustan, se corrige solo', () => {
  const { lados } = juegaEnRed({
    mando: () => QUIETA, pasos: 900,
    cadaTic: ([, mora], tic) => { if (tic === 200) mora.mundo.estado.frutas[0].x += .5; },
  });
  assert.equal(lados[1].mundo.estado.frutas[0].x, lados[0].mundo.estado.frutas[0].x);
});

test('mensajes sin sentido no rompen la partida', () => {
  const { lados: [a] } = juegaEnRed({ mando: () => QUIETA, pasos: 30 });
  const antes = JSON.stringify(a.mundo.estado);
  const m = { t: 'm', f: 1, d: 1, b: 0, h: 40, s: [1, 1], c: [] };
  for (const malo of [{}, { t: 'm' }, { ...m, h: 'x' }, { ...m, h: 1e9 }, { ...m, c: undefined }, { ...m, s: 1 }, { ...m, s: undefined },
    { ...m, d: 39, b: 7 }, { ...m, f: 0 }, { ...m, f: 7 }, { ...m, f: undefined }, { t: 'foto' }]) a.recibe(malo);
  assert.equal(JSON.stringify(a.mundo.estado), antes);
});

test('gasta pocos mensajes', () => {
  // Por Supabase cada mensaje cuenta doble (uno mandado y uno recibido) y el plan gratis permite 100 por segundo.
  const { mensajes, bytes } = juegaEnRed({ mando: teclasAlAzar(5, 20), pasos: 600, latido: 12 });
  assert.ok(mensajes / 10 * 2 < 40, `${mensajes / 10 * 2} por segundo`);
  assert.ok(bytes / 10 < 4000, `${bytes / 10} bytes por segundo`);
  // De cuatro, cada mensaje lo reciben tres. El latido más lento es el que usa el juego cuando son más.
  const cuatro = juegaEnRed({ estado: estadoJugando(null, nivel1, 4), mando: teclasAlAzar(5, 20), pasos: 600, latido: 24 });
  assert.ok(cuatro.mensajes / 10 * 4 < 100, `${cuatro.mensajes / 10 * 4} por segundo entre cuatro`);
});
