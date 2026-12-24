// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que pasa en una carrera cuando la conexión falla, alguien se va a otra aplicación o las dos parejas llegan casi juntas.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NIVELES, PISTAS } from '../publico/src/niveles/index.js';
import { partidaCarrera } from '../publico/src/partida/carrera.js';
import { partidaEnLinea } from '../publico/src/partida/en-linea.js';
import { varias } from './ayudas/varias.js';

const GANA = ['gana tiempo'], PIERDE = ['pierde tiempo'];
function corriendo() {
  const g = varias({ crea: partidaCarrera, cuantas: 4, nivel: PISTAS[0] });
  g.js[0].elige(PISTAS[2]); g.corre(6);
  assert.ok(g.js.every(j => j.jugando && j.mundo.nivel === PISTAS[2] && j.mundo.estado.t > 2));
  return g;
}
/** Una persona de la segunda pareja mira otra aplicación: el reloj de las dos se atrasa. */
function atrasadas() {
  const g = corriendo();
  g.fuera.add(3); g.corre(5); g.fuera.delete(3); g.corre(14);        // y otro rato, mientras las dos vuelven a ir a la par
  assert.ok(g.js[2].mundo.estado.t < g.js[0].mundo.estado.t - 2);
  return g;
}

test('gana la pareja que llega primero, aunque el reloj de la otra vaya atrasado', () => {
  const g = atrasadas();
  g.llegan(0, 1); g.corre(3); g.llegan(2, 3); g.corre(6);
  assert.deepEqual(g.finales(), [GANA, GANA, PIERDE, PIERDE]);
  assert.ok(g.js.every(j => j.resultado.nuestra.segundos !== null || j.resultado.rival.segundos !== null));
});

test('si llegan casi juntas decide el reloj, y a las cuatro personas les sale lo mismo', () => {
  const g = atrasadas();
  g.llegan(0, 1); g.corre(.3); g.llegan(2, 3); g.corre(4);
  assert.deepEqual(g.finales(), [PIERDE, PIERDE, GANA, GANA]);
  const [a, , , d] = g.js.map(j => j.resultado);
  assert.ok(Math.abs(a.nuestra.segundos - d.rival.segundos) < .1 && Math.abs(a.rival.segundos - d.nuestra.segundos) < .1);
});

test('la pareja que todavía se estaba enlazando también sale', () => {
  const g = varias({ crea: partidaCarrera, cuantas: 4, nivel: PISTAS[0] });
  g.corta(2, 3);
  g.js[0].elige(PISTAS[1]); g.corre(5);
  assert.deepEqual(g.js.map(j => j.jugando), [true, true, false, false]);
  g.une(2, 3); g.corre(4);
  assert.ok(g.js.every(j => j.jugando && !j.esperando && j.mundo.nivel === PISTAS[1] && j.mundo.estado.t > .3));
});

test('si el enlace de una pareja se corta y vuelve tarde, la carrera se acaba para las cuatro', () => {
  const g = corriendo();
  g.corta(2, 3); g.corre(9);
  g.js[2].revisa(); g.corre(.5);
  const todas = [['gana retiro'], ['gana retiro'], ['pierde solos'], ['pierde solos']];
  assert.deepEqual(g.finales(), todas, 'a quien quedó aparte le avisa la otra pareja');
  g.une(2, 3); g.js[3].vuelve(); g.corre(1);
  assert.deepEqual(g.finales(), todas);
});

test('quien deja el juego en segundo plano se entera al volver de que la carrera terminó', () => {
  const g = corriendo();
  for (const p of [0, 1, 2]) g.corta(p, 3);
  g.fuera.add(3); for (const p of [0, 1]) g.js[p].seguir();
  g.corre(12); for (const p of [0, 1, 2]) g.js[p].revisa();
  g.fuera.delete(3); for (const p of [0, 1, 2]) g.une(p, 3);
  g.js[3].vuelve(); g.corre(2);
  assert.deepEqual(g.finales(), [['gana retiro'], ['gana retiro'], ['pierde solos'], ['pierde solos']]);
});

test('si piden la revancha antes de que a la otra pareja le salga el resultado, primero le sale', () => {
  const g = corriendo();
  for (const p of [2, 3]) g.fuera.add(p);
  g.llegan(0, 1); g.corre(1.6);
  assert.deepEqual(g.finales(), [GANA, GANA, [], []]);
  g.js[0].seguir(); g.corre(.2); g.fuera.clear(); g.corre(5);
  assert.deepEqual(g.finales(), [GANA, GANA, PIERDE, PIERDE]);
  assert.ok(g.js.every(j => j.jugando && !j.resultado && j.mundo.estado.t > .5), 'y la revancha empieza para todas');
});

test('si la partida se reanuda con el cartel de pausa abierto, «Pausa» sigue sirviendo', () => {
  const g = corriendo(), pausas = () => g.veces('pausa')[0];
  g.js[0].pausa(); g.js[1].otraVezElTramo(); g.corre(1);
  assert.equal(pausas(), 1);
  g.js[0].pausa();
  assert.equal(pausas(), 2);
});

test('de a tres: si el corte fue entre dos que no mandan, «Seguir» sirve', () => {
  const g = varias({ crea: partidaEnLinea, cuantas: 3, nivel: NIVELES[0] });
  g.js[0].elige(NIVELES[0]); g.corre(2);
  g.corta(1, 2); g.corre(3);
  assert.ok(g.js[0].jugando && g.js[0].esperando, 'quien manda no se enteró del corte');
  g.une(1, 2); g.corre(.2);
  g.js[1].seguir(); g.js[2].seguir(); g.corre(2);
  assert.ok(g.js.every(j => j.jugando && !j.esperando));
  assert.deepEqual(g.veces('juega'), [2, 2, 2], 'aunque lo toquen dos a la vez, arranca una sola vez');
});
