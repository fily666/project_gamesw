// Jugando en línea, los dos lados deben terminar con exactamente la misma partida.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { RETRASO } from '../publico/src/en-linea/sincronia.js';
import { crearMundo, paso } from '../publico/src/fisica/mundo.js';
import nivel1 from '../publico/src/niveles/nivel-1.js';
import { NIVELES } from '../publico/src/niveles/index.js';
import { juega } from './ayudas/bot.js';
import { pon } from './ayudas/mundo.js';
import { azarDe, estadoJugando, juegaEnRed } from './ayudas/red-simulada.js';

const QUIETA = { izq: false, der: false, salta: false };
const cuenta = (eventos, tipo) => eventos.filter(e => e.tipo === tipo).length;

/** La misma partida sin red de por medio: es la respuesta correcta. */
function sinRed(estado, usadas, pasos) {
  const mundo = { nivel: nivel1, estado: structuredClone(estado) }, eventos = [];
  for (let n = 0; n < pasos; n++) eventos.push(...paso(mundo, usadas.map(u => u[n - RETRASO] ?? QUIETA)));
  return { estado: mundo.estado, eventos };
}

function teclasAlAzar(semilla, cambio = 12) {
  const azares = [azarDe(semilla), azarDe(semilla + 99)], actuales = [QUIETA, QUIETA];
  return (yo, { ahora }) => {
    const azar = azares[yo];
    if (ahora % cambio === 0) actuales[yo] = { izq: azar() < .4, der: azar() < .45, salta: azar() < .5 };
    return actuales[yo];
  };
}

const REDES = {
  'misma casa': { demora: 1, varia: 1 },
  'misma ciudad': { demora: 4, varia: 3 },
  'datos móviles': { demora: 9, varia: 12 },
  'muy mala': { demora: 20, varia: 40 },
  'pierde mensajes': { demora: 6, varia: 6, pierde: .2, latido: 12 },
};

for (const [nombre, red] of Object.entries(REDES)) test(`con red «${nombre}» los dos lados ven lo mismo`, () => {
  const lugares = [[2, 18], [25, 13], [13, 13], [6, 8], [14, 8], [17.5, 8]];
  let comparados = 0;
  for (let k = 0; k < 30; k++) {
    const [x, y] = lugares[k % lugares.length];
    const estado = estadoJugando(s => s.frutas.forEach(f => pon(f, x, y)));
    const { lados, eventos, usadas } = juegaEnRed({ estado, mando: teclasAlAzar(k * 7 + 1), pasos: 900, semilla: k + 1, atraso: k % 10, ...red });
    for (const yo of [0, 1]) {
      const hasta = Math.min(lados[0].ahora, lados[1].ahora) - 1;
      const bien = sinRed(estado, usadas, 1300);
      if (lados[yo].terminada) {
        assert.deepEqual(lados[yo].estadoSeguro(), bien.estado, `partida ${k}, lado ${yo}`);
        assert.equal(cuenta(eventos[yo], 'cae'), 1, 'la caída se avisa una sola vez');
        // Mi fruta puede tomar una calcomanía justo cuando la otra ya había perdido: sobra ese sonido, nunca falta.
        const de = (lista, fruta) => lista.filter(e => e.tipo === 'calco' && e.fruta === fruta).length;
        assert.equal(de(eventos[yo], 1 - yo), de(bien.eventos, 1 - yo));
        assert.ok(de(eventos[yo], yo) >= de(bien.eventos, yo));
        comparados++;
      } else assert.ok(hasta > 300, `se quedó en el paso ${hasta}`);
    }
    assert.equal(lados[0].terminada, lados[1].terminada, `partida ${k}: solo un lado terminó`);
  }
  assert.ok(comparados >= 20, `muy pocas partidas terminaron: ${comparados}`);
});

for (const nivel of NIVELES) test(`el bot gana el nivel ${nivel.id} en línea, con el mismo tiempo en los dos lados`, () => {
  // Se graban las teclas del bot y se repiten, cada fruta desde su lado.
  const { teclas, mundo } = juega(nivel.id);
  for (const red of Object.values(REDES)) {
    const { lados, eventos } = juegaEnRed({
      nivel, mando: (yo, { ahora }) => teclas[ahora]?.[yo] ?? QUIETA, pasos: 6000, ...red,
    });
    for (const yo of [0, 1]) {
      assert.equal(lados[yo].estadoSeguro().fase, 'gana', `lado ${yo}`);
      assert.equal(cuenta(eventos[yo], 'gana'), 1);
      assert.equal(cuenta(eventos[yo], 'calco'), nivel.calcos.length);
      assert.equal(Math.floor(lados[yo].estadoSeguro().t), Math.floor(mundo.estado.t));
    }
    assert.deepEqual(lados[0].estadoSeguro(), lados[1].estadoSeguro());
  }
});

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
  });
  test('sin noticias del otro se detiene y avisa', () => {
    let esperando, ahora;
    juegaEnRed({ mando: () => QUIETA, pasos: 300, demora: 10_000, cadaTic: ([a]) => ({ esperando, ahora } = a) });
    assert.ok(esperando && ahora < 120);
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
  for (const m of [{}, { t: 'm' }, { t: 'm', d: 1, b: 0, h: 'x', s: 1, c: [] }, { t: 'm', d: 1, b: 0, h: 1e9, s: 1, c: [] },
    { t: 'm', d: 1, b: 0, h: 40, s: 1 }, { t: 'm', d: 39, b: 7, h: 40, s: 1, c: [] }, { t: 'foto' }]) a.recibe(m);
  assert.equal(JSON.stringify(a.mundo.estado), antes);
});

test('gasta pocos mensajes', () => {
  // Por Supabase cada mensaje cuenta doble (uno mandado y uno recibido) y el plan gratis permite 100 por segundo.
  const { mensajes, bytes } = juegaEnRed({ mando: teclasAlAzar(5, 20), pasos: 600, latido: 12 });
  assert.ok(mensajes / 10 * 2 < 40, `${mensajes / 10 * 2} por segundo`);
  assert.ok(bytes / 10 < 4000, `${bytes / 10} bytes por segundo`);
});
