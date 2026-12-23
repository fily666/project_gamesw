// Las salas: crear, entrar con código, perder el contacto y volver. Contra un Supabase simulado.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { limpiaCodigo } from '../publico/src/en-linea/codigo.js';
import { abreSala } from '../publico/src/en-linea/sala.js';
import { partidaEnLinea } from '../publico/src/partida/en-linea.js';
import { nivelDe } from '../publico/src/niveles/index.js';
import nivel1 from '../publico/src/niveles/nivel-1.js';
import { RealtimeClient } from '../publico/vendor/supabase-realtime.js';
import { supabaseSimulado } from './ayudas/supabase-simulado.js';

let supabase;
before(async () => { supabase = await supabaseSimulado(); });
after(() => supabase.cierra());

/** Abre una sala y deja esperar cada aviso: await a.oye('lista'). */
function jugador(codigo, url = supabase.url, ficha = { valor: null }, nombre) {
  const avisos = [], esperan = [];
  const sala = abreSala({
    codigo, yoSoy: { nombre, avatar: { fruta: 'fresa', gorro: '<b>' }, id: 12345678 },
    memoria: { lee: () => ficha.valor, guarda: v => { ficha.valor = v; }, borra: () => { ficha.valor = null; } },
    creaCliente: async () => new RealtimeClient(`${url.replace('http', 'ws')}/realtime/v1`, { params: { apikey: 'x' }, accessToken: async () => 'x' }),
    avisa(que, dato) {
      avisos.push({ que, dato });
      esperan.forEach((e, i) => { if (e?.que === que) { esperan[i] = null; e.listo(dato); } });
    },
  });
  return {
    sala, avisos, ficha,
    oye: (que, plazo = 4000) => new Promise((listo, falla) => {
      esperan.push({ que, listo });
      setTimeout(() => falla(new Error(`no llegó «${que}»; llegaron: ${avisos.map(a => a.que)}`)), plazo).unref();
    }),
  };
}
async function pareja(url) {
  const limon = jugador('', url), codigo = await limon.oye('codigo');
  const mora = jugador(codigo, url);
  await Promise.all([limon.oye('lista'), mora.oye('lista')]);
  return { limon, mora, codigo };
}
const salen = (...js) => js.forEach(j => j.sala.sale());

describe('salas', { concurrency: true }, () => {
  test('el código tiene 4 letras o números fáciles de dictar', async () => {
    const a = jugador(), codigo = await a.oye('codigo');
    assert.match(codigo, /^[BCDFGHJKMNPQRSTVWXYZ2-9]{4}$/);
    assert.equal(limpiaCodigo(` ${codigo.toLowerCase()}-`), codigo);
    salen(a);
  });

  test('quien crea es Limón, quien entra es Mora, y se oyen solo entre ellos', async () => {
    const uno = await pareja(), dos = await pareja();
    assert.deepEqual([uno.limon.sala.puesto, uno.mora.sala.puesto], [0, 1]);
    const llega = uno.mora.oye('mensaje');
    uno.limon.sala.manda({ t: 'hola' });
    assert.deepEqual(await llega, { t: 'hola' });
    assert.ok(!dos.mora.avisos.some(a => a.que === 'mensaje'));
    salen(uno.limon, uno.mora, dos.limon, dos.mora);
  });

  test('cada quien sabe cómo se llama la otra persona, y lo recuerda si se va', async () => {
    const limon = jugador('', undefined, undefined, 'Ana María'), codigo = await limon.oye('codigo');
    const mora = jugador(codigo, undefined, undefined, '<b>Wil</b>');
    await Promise.all([limon.oye('juntas'), mora.oye('juntas')]);
    assert.equal(mora.sala.companero.nombre, 'Ana María');
    assert.deepEqual([mora.sala.companero.id, mora.sala.companero.avatar.fruta, mora.sala.companero.avatar.gorro], [12345678, 'fresa', '']);
    assert.equal(limon.sala.companero.nombre, 'bWilb', 'lo que llega de afuera se limpia');
    const cae = limon.oye('caida');
    salen(mora);
    await cae;
    assert.equal(limon.sala.companero.nombre, 'bWilb');
    salen(limon);
  });

  test('sin nombre no falla: queda vacío', async () => {
    const { limon, mora } = await pareja();
    assert.deepEqual([limon.sala.companero.nombre, mora.sala.companero.nombre], ['', '']);
    salen(limon, mora);
  });

  test('la tercera persona no entra', async () => {
    const { limon, mora, codigo } = await pareja();
    const tercera = jugador(codigo);
    await tercera.oye('llena');
    const llega = limon.oye('mensaje');
    mora.sala.manda({ t: 'sigo aquí' });
    assert.deepEqual(await llega, { t: 'sigo aquí' });
    salen(limon, mora);
  });

  test('si alguien se va, su puesto queda libre', async () => {
    const { limon, mora, codigo } = await pareja();
    const cae = limon.oye('caida');
    mora.sala.sale();
    await cae;
    const otra = jugador(codigo);
    await Promise.all([limon.oye('lista'), otra.oye('lista')]);
    salen(limon, otra);
  });

  test('si Mora entra mientras Limón no está, lo espera', async () => {
    // Pasa al mandar el código por WhatsApp: el celular de quien creó la sala se desconecta un rato.
    const propio = await supabaseSimulado();
    const limon = jugador('', propio.url), codigo = await limon.oye('codigo'), { ficha } = limon, guardada = { ...ficha.valor };
    limon.sala.sale();
    await new Promise(r => setTimeout(r, 200));
    const mora = jugador(codigo, propio.url);
    await mora.oye('codigo');
    const vuelve = jugador(codigo, propio.url, { valor: guardada });
    await Promise.all([mora.oye('lista'), vuelve.oye('lista')]);
    assert.equal(vuelve.sala.puesto, 0, 'debió recuperar su puesto');
    salen(mora, vuelve);
    propio.cierra();
  });

  test('si se corta internet, los dos vuelven solos', async () => {
    const propio = await supabaseSimulado(), { limon, mora } = await pareja(propio.url);
    propio.corta();
    const vuelven = [limon, mora].map(j => j.oye('mensaje', 12000));
    const insiste = setInterval(() => { for (const j of [limon, mora]) j.sala.manda({ t: 'hola' }); }, 200);
    await Promise.all(vuelven);
    clearInterval(insiste);
    salen(limon, mora);
    propio.cierra();
  });

  test('sin servidor avisa en vez de quedarse esperando', async () => {
    const a = jugador('', 'http://127.0.0.1:9');
    await a.oye('sin-red', 15000);
  });

  test('una partida: empieza, pausa, sigue y reinicia en los dos lados', async () => {
    const { limon, mora } = await pareja();
    const lados = [limon, mora].map((j, yo) => {
      const avisos = [];
      const partida = partidaEnLinea({ nivel: nivel1, yo, manda: m => j.sala.manda(m), avisa: a => avisos.push(a) });
      j.recibe = m => partida.recibe(m);
      return { partida, avisos };
    });
    // Los mensajes de la sala van a la partida de cada lado.
    for (const j of [limon, mora]) { const p = j.avisos.push.bind(j.avisos); j.avisos.push = a => { if (a.que === 'mensaje') j.recibe(a.dato); return p(a); }; }
    const corre = async segundos => {
      for (let t = 0; t < segundos; t += .05) { for (const { partida } of lados) partida.avanza(.05); await new Promise(r => setTimeout(r, 12)); }
    };
    const [a, b] = lados.map(l => l.partida);

    b.seguir();                                  // lo pide Mora y arranca en los dos
    await corre(1.5);
    assert.ok(a.jugando && b.jugando);
    assert.ok(a.mundo.estado.t > .8 && Math.abs(a.mundo.estado.t - b.mundo.estado.t) < .4);

    b.pausa(); await corre(.3);
    assert.ok(!a.jugando && !b.jugando);
    assert.ok(lados[0].avisos.includes('pausa-ajena'));
    const t = a.mundo.estado.t;
    a.seguir(); await corre(.5);
    assert.ok(a.jugando && b.jugando && b.mundo.estado.t > t - .3);

    b.reiniciar(); await corre(.4);
    assert.ok(a.mundo.estado.t < .7 && b.mundo.estado.t < .7, 'el reloj debió volver a cero');

    // Cualquiera de los dos elige el nivel.
    b.elige(nivelDe(3)); await corre(.4);
    assert.deepEqual([a, b].map(p => p.mundo.nivel.id), [3, 3]);
    a.elige(nivelDe(5)); await corre(.4);
    assert.deepEqual([a, b].map(p => p.mundo.nivel.id), [5, 5]);
    assert.ok(a.jugando && b.jugando);

    // Si Limón recarga la página, Mora le dice en qué nivel iban.
    b.pausa(); await corre(.1);
    lados[0].partida = partidaEnLinea({ nivel: nivel1, yo: 0, manda: m => limon.sala.manda(m), avisa() {} });
    limon.recibe = m => lados[0].partida.recibe(m);
    b.seguir(); await corre(.4);
    assert.equal(lados[0].partida.mundo.nivel.id, 5);
    assert.ok(lados[0].partida.jugando && b.jugando);
    // Un nivel que no existe no daña nada.
    limon.recibe({ t: 'pide', q: 'nueva', v: 99 }); await corre(.3);
    assert.equal(lados[0].partida.mundo.nivel.id, 5);
    salen(limon, mora);
  });
});
