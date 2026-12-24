// © 2026 FilyRincon. Todos los derechos reservados.
// Las salas de dos a cuatro personas: crear, entrar con código, perder el contacto, volver y jugar. Contra un Supabase simulado.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { limpiaCodigo } from '../publico/src/en-linea/codigo.js';
import { abreSala } from '../publico/src/en-linea/sala.js';
import { NIVELES, nivelDe, PISTAS } from '../publico/src/niveles/index.js';
import { partidaCarrera } from '../publico/src/partida/carrera.js';
import { partidaEnLinea } from '../publico/src/partida/en-linea.js';
import { RealtimeClient } from '../publico/vendor/supabase-realtime.js';
import { supabaseSimulado } from './ayudas/supabase-simulado.js';

let supabase;
before(async () => { supabase = await supabaseSimulado(); });
after(() => supabase.cierra());

/** Abre una sala y deja esperar cada aviso: await a.oye('lista'). */
function jugador(codigo, url = supabase.url, ficha = { valor: null }, nombre, mas = {}) {
  const avisos = [], esperan = [];
  const sala = abreSala({
    codigo, ...mas, yoSoy: { nombre, avatar: { fruta: 'fresa', gorro: '<b>' }, id: 12345678 },
    memoria: { lee: () => ficha.valor, guarda: v => { ficha.valor = v; }, borra: () => { ficha.valor = null; } },
    creaCliente: async () => new RealtimeClient(`${url.replace('http', 'ws')}/realtime/v1`, { params: { apikey: 'x' }, accessToken: async () => 'x' }),
    avisa(que, dato, puesto) {
      avisos.push({ que, dato, puesto });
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
const un = ms => new Promise(r => setTimeout(r, ms));
async function hasta(listo, que, plazo = 5000) {
  for (let t = 0; !listo(); t += 20) { if (t > plazo) throw new Error(`no pasó: ${que}`); await un(20); }
}
/** Una sala de ese modo con `cuantos` ya enlazados entre todos. */
async function grupo(cuantos, modo = 'grupo') {
  const primero = jugador('', undefined, undefined, 'P0', { modo }), codigo = await primero.oye('codigo'), js = [primero];
  for (let k = 1; k < cuantos; k++) { const j = jugador(codigo, undefined, undefined, `P${k}`); await j.oye('codigo'); js.push(j); }
  await hasta(() => js.every(j => j.sala.presentes.length === cuantos - 1), 'enlazarse todas');
  return { js, codigo };
}
const puestos = j => [j.sala.puesto, ...j.sala.presentes.map(p => p.puesto)].sort();
/** Cada quien con su partida. `corre(s)` las hace avanzar a todas. */
function aJugar(js, crea = partidaEnLinea, nivel = NIVELES[0]) {
  const nueva = j => {
    const avisos = [], partida = crea({ nivel, puesto: j.sala.puesto, presentes: () => puestos(j), manda: j.sala.manda, avisa: (que, dato) => avisos.push([que, dato]) });
    return { j, partida, avisos, oyo: que => avisos.some(([q]) => q === que) };
  };
  const lados = js.map(nueva);
  // Los mensajes de la sala van a la partida de cada lado, como hace menu.js.
  js.forEach((j, k) => {
    const guarda = j.avisos.push.bind(j.avisos);
    j.avisos.push = a => { if (a.que === 'mensaje') lados[k].partida.recibe(a.dato, a.puesto); if (a.que === 'lista') lados[k].partida.saluda(a.puesto); if (a.que === 'caida') lados[k].partida.detiene(); return guarda(a); };
  });
  return {
    lados, recarga(k) { lados[k] = nueva(js[k]); return lados[k]; },
    async corre(segundos) { for (let t = 0; t < segundos; t += .05) { for (const l of lados) if (!l.fuera) l.partida.avanza(.05); await un(12); } },
  };
}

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
    assert.equal(mora.sala.quien(0).nombre, 'Ana María');
    assert.deepEqual([mora.sala.quien(0).id, mora.sala.quien(0).avatar.fruta, mora.sala.quien(0).avatar.gorro], [12345678, 'fresa', '']);
    assert.equal(limon.sala.quien(1).nombre, 'bWilb', 'lo que llega de afuera se limpia');
    const cae = limon.oye('caida');
    salen(mora);
    await cae;
    assert.equal(limon.sala.quien(1).nombre, 'bWilb');
    salen(limon);
  });

  test('sin nombre no falla: queda vacío', async () => {
    const { limon, mora } = await pareja();
    assert.deepEqual([limon.sala.quien(1).nombre, mora.sala.quien(0).nombre], ['', '']);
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

  test('en una sala de varias también se entra mientras no está quien la creó, y al volver se sabe de cuántas es', async () => {
    const propio = await supabaseSimulado();
    for (const [modo, caben] of [['carrera', 3], ['pareja', 1]]) {
      const crea = jugador('', propio.url, undefined, 'P0', { modo }), codigo = await crea.oye('codigo'), guardada = { ...crea.ficha.valor };
      crea.sala.sale();
      await un(200);
      const js = [];
      for (let i = 0; i < 3; i++) { const j = jugador(codigo, propio.url); await j.oye('codigo'); js.push(j); }
      assert.deepEqual(js.map(j => [j.sala.puesto, j.sala.modo]), [[1, null], [2, null], [3, null]]);
      const vuelve = jugador(codigo, propio.url, { valor: guardada });
      await hasta(() => vuelve.sala.presentes.length === caben, `enlazarse con ${caben}`, 9000);
      await hasta(() => js.filter(j => j.avisos.some(a => a.que === 'llena')).length === 3 - caben, 'que salgan las que no caben');
      assert.ok(js.slice(0, caben).every(j => j.sala.modo === modo));
      salen(...js, vuelve);
    }
    propio.cierra();
  });

  test('dos versiones distintas del juego no se enlazan, y cada lado sabe cuál es la vieja', async () => {
    const vieja = jugador('', undefined, undefined, 'Leo', { version: 1 }), codigo = await vieja.oye('codigo'), nueva = jugador(codigo);
    await hasta(() => [vieja, nueva].every(j => j.avisos.some(a => a.que === 'otra-version')), 'darse cuenta');
    const oyo = j => j.avisos.filter(a => a.que === 'otra-version').map(a => [a.dato, a.puesto]);
    assert.deepEqual([oyo(vieja), oyo(nueva)], [[[true, 1]], [[false, 0]]]);
    assert.equal(nueva.sala.quien(0).nombre, 'Leo');
    // Recarga la página: vuelve a su puesto, ya con la versión nueva.
    const { valor } = vieja.ficha, guardada = { ...valor };
    vieja.sala.sale();
    const recargada = jugador(codigo, undefined, { valor: guardada }, 'Leo');
    await hasta(() => recargada.sala.presentes.length === 1 && nueva.sala.presentes.length === 1, 'enlazarse');
    salen(recargada, nueva);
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

  test('en grupo caben cuatro, cada quien en su puesto, y todas se oyen', async () => {
    const { js, codigo } = await grupo(4);
    assert.deepEqual(js.map(j => j.sala.puesto), [0, 1, 2, 3]);
    assert.ok(js.every(j => j.sala.modo === 'grupo'), 'el modo lo pone quien crea la sala');
    assert.deepEqual(js[2].sala.presentes.map(p => p.nombre), ['P0', 'P1', 'P3']);
    const quinta = jugador(codigo);
    await quinta.oye('llena');
    js[1].sala.manda({ t: 'hola' });
    await hasta(() => [0, 2, 3].every(k => js[k].avisos.some(a => a.que === 'mensaje' && a.dato.t === 'hola' && a.puesto === 1)), 'oír a la segunda');
    // A una sola persona.
    js[0].sala.manda({ t: 'secreto' }, 3);
    await hasta(() => js[3].avisos.some(a => a.dato?.t === 'secreto'), 'oír el secreto');
    assert.ok(![1, 2].some(k => js[k].avisos.some(a => a.dato?.t === 'secreto')));
    // Quien se va deja su puesto libre y las demás siguen.
    js[1].sala.sale();
    await hasta(() => js[0].sala.presentes.length === 2, 'notar que se fue');
    assert.equal(js[0].sala.quien(1).nombre, 'P1');
    const otra = jugador(codigo, undefined, undefined, 'Nueva');
    await hasta(() => otra.sala.presentes.length === 3, 'ocupar el puesto libre');
    assert.equal(otra.sala.puesto, 1);
    salen(js[0], js[2], js[3], otra);
  });

  test('de a tres caben tres', async () => {
    const { js, codigo } = await grupo(3, 'trio');
    const cuarta = jugador(codigo);
    await cuarta.oye('llena');
    salen(...js);
  });

  test('al azar cada quien llega con su puesto, en cualquier orden', async () => {
    const codigo = 'QWRT', js = [3, 1, 0, 2].map(puesto => jugador(codigo, undefined, undefined, `P${puesto}`, { modo: 'carrera', puesto }));
    await hasta(() => js.every(j => j.sala.presentes.length === 3), 'juntarse');
    assert.deepEqual(js.map(j => j.sala.puesto), [3, 1, 0, 2]);
    assert.ok(js.every(j => j.sala.modo === 'carrera'));
    salen(...js);
  });

  test('una partida: empieza, pausa, sigue y reinicia en los dos lados', async () => {
    const { limon, mora } = await pareja(), { lados, corre, recarga } = aJugar([limon, mora]);
    let [a, b] = lados.map(l => l.partida);

    b.elige(nivelDe(101));                       // lo pide Mora y arranca en los dos
    await corre(1.5);
    assert.ok(a.jugando && b.jugando);
    assert.deepEqual([a.yo, b.yo], [0, 1]);
    assert.ok(a.mundo.estado.t > .8 && Math.abs(a.mundo.estado.t - b.mundo.estado.t) < .4);

    b.pausa(); await corre(.3);
    assert.ok(!a.jugando && !b.jugando);
    assert.deepEqual(lados[0].avisos.at(-1), ['pausa-ajena', 1]);
    const t = a.mundo.estado.t;
    a.seguir(); await corre(.5);
    assert.ok(a.jugando && b.jugando && b.mundo.estado.t > t - .3);

    b.reiniciar(); await corre(.4);
    assert.ok(a.mundo.estado.t < .7 && b.mundo.estado.t < .7, 'el reloj debió volver a cero');

    // Repetir solo el tramo no borra el reloj ni las calcomanías.
    await corre(.6); b.otraVezElTramo(); await corre(.3);
    assert.ok(a.mundo.estado.tt < .7 && a.mundo.estado.t > .8 && a.jugando && b.jugando);

    // Cualquiera de los dos elige el nivel.
    b.elige(nivelDe(103)); await corre(.4);
    assert.deepEqual([a, b].map(p => p.mundo.nivel.id), [103, 103]);
    a.elige(nivelDe(105)); await corre(.4);
    assert.deepEqual([a, b].map(p => p.mundo.nivel.id), [105, 105]);
    assert.ok(a.jugando && b.jugando);

    // Si Limón recarga la página, Mora le dice en qué nivel iban.
    b.pausa(); await corre(.1);
    a = recarga(0).partida;
    a.saluda(1); b.saluda(0); await un(80);
    b.seguir(); await corre(.4);
    assert.equal(a.mundo.nivel.id, 105);
    assert.ok(a.jugando && b.jugando);
    // Un nivel que no existe no daña nada.
    a.recibe({ t: 'pide', q: 'nueva', v: 99 }, 1); await corre(.3);
    assert.equal(a.mundo.nivel.id, 105);
    salen(limon, mora);
  });

  test('de a cuatro: juegan juntas, una se va y otra llega a mitad', async () => {
    const { js, codigo } = await grupo(4), { lados, corre } = aJugar(js);
    const estado = k => lados[k].partida.mundo.estado;
    lados[2].partida.elige(nivelDe(102)); await corre(1);
    assert.ok(lados.every(l => l.partida.jugando && l.partida.mundo.nivel.id === 102));
    assert.deepEqual(lados.map(l => l.partida.yo), [0, 1, 2, 3]);
    assert.ok(lados.every((_, k) => estado(k).frutas.length === 4 && Math.abs(estado(k).t - estado(0).t) < .4));

    // Se va quien mandaba: sigue la siguiente, desde el inicio del tramo y con el mismo reloj.
    const t = estado(1).t;
    lados[0].fuera = true; js[0].sala.sale();
    await hasta(() => [1, 2, 3].every(k => js[k].sala.presentes.length === 2), 'notar que se fue');
    assert.ok([1, 2, 3].every(k => js[k].sala.modo === 'grupo'), 'la sala sigue siendo de grupo');
    lados[3].partida.seguir(); await corre(.5);
    assert.ok([1, 2, 3].every(k => lados[k].partida.jugando && estado(k).frutas.length === 3 && estado(k).t > t - .3));
    assert.deepEqual([1, 2, 3].map(k => lados[k].partida.yo), [0, 1, 2]);
    assert.deepEqual(lados[3].partida.quienes, [1, 2, 3]);

    // Llega otra con la partida andando: entra sola, y no manda aunque su puesto sea el menor.
    const otra = jugador(codigo);
    await otra.oye('codigo');
    const entra = aJugar([otra]), sigue = async s => { await Promise.all([corre(s), entra.corre(s)]); };
    await hasta(() => otra.sala.puesto === 0 && otra.sala.presentes.length === 3, 'entrar');
    await sigue(.6);
    const { partida } = entra.lados[0], suyo = partida.mundo.estado;
    assert.ok(partida.jugando && partida.mundo.nivel.id === 102 && suyo.frutas.length === 4, 'debió entrar a la partida que ya iba');
    assert.ok([1, 2, 3].every(k => estado(k).frutas.length === 4 && Math.abs(estado(k).t - suyo.t) < .4));
    assert.deepEqual([partida, ...[1, 2, 3].map(k => lados[k].partida)].map(p => p.yo), [0, 1, 2, 3]);
    salen(js[1], js[2], js[3], otra);
  });

  test('una carrera: cuenta regresiva, dos partidas aparte, espuma y un ganador', async () => {
    const { js } = await grupo(4, 'carrera'), { lados, corre, recarga } = aJugar(js, partidaCarrera, PISTAS[0]);
    const p = k => lados[k].partida;
    p(3).elige(PISTAS[2]); await corre(.5);
    assert.ok(lados.every((_, k) => p(k).mundo.nivel.id === 203 && p(k).mundo.estado.cuenta > 1), 'empieza con la cuenta regresiva');
    assert.deepEqual(lados.map((_, k) => p(k).quienes), [[0, 1], [0, 1], [2, 3], [2, 3]]);
    await corre(3.4);
    assert.ok(lados.every((_, k) => p(k).mundo.estado.cuenta === 0 && p(k).mundo.estado.t > .2));

    // Lo que hace una pareja no se ve en la partida de la otra; solo cuánto lleva.
    p(0).recibe({ t: 'va', g: 1, c: 0, a: .9, k: 1 }, 2);
    assert.ok(p(0).rival.avance < .5, 'un aviso de otra carrera no cuenta');
    const numero = js[0].avisos.find(a => a.dato?.t === 'corre')?.dato.c ?? js[1].avisos.find(a => a.dato?.t === 'corre').dato.c;
    js[2].sala.manda({ t: 'va', g: 1, c: numero, a: .9, k: 6, x: 0 }); js[2].sala.manda({ t: 'espuma', g: 1, c: numero });
    await un(60);
    assert.equal(p(0).rival.avance, .9);
    assert.ok([0, 1].every(k => lados[k].oyo('espuma')) && ![2, 3].some(k => lados[k].oyo('espuma')));

    // La otra pareja llega: cuando el reloj de esta pasa de ese tiempo, pierde.
    js[2].sala.manda({ t: 'llego', g: 1, c: numero, s: p(0).mundo.estado.t + .3 });
    await corre(.9);
    assert.deepEqual([0, 1].map(k => p(k).resultado?.gana), [false, false]);
    assert.ok(lados[0].oyo('resultado') && !p(0).jugando);

    // La revancha la pide cualquiera y empieza de cero.
    p(1).elige(PISTAS[0]); await corre(.4);
    assert.ok(lados.every((_, k) => p(k).mundo.nivel.id === 201 && !p(k).resultado));

    // Piden otra cuando a una pareja, con el reloj atrasado, aún no le salía el resultado: primero se entera.
    const finales = () => [0, 1, 2, 3].map(k => lados[k].avisos.filter(([que]) => que === 'resultado').map(([, r]) => r.gana));
    const esta = js[2].avisos.findLast(a => a.dato?.t === 'corre').dato.c, antes = finales().map(f => f.length);
    js[2].sala.manda({ t: 'llego', g: 1, c: esta, s: 90 });
    await un(60);
    assert.ok(!p(0).resultado && !p(1).resultado);
    p(0).elige(PISTAS[0]); await corre(.4);
    assert.deepEqual(finales().map((f, k) => f.slice(antes[k])), [[false], [false], [], []]);
    assert.ok(lados.every((_, k) => p(k).mundo.nivel.id === 201 && !p(k).resultado && p(k).mundo.estado.t < 1));

    // Si alguien recarga la página, su pareja lo espera y siguen donde iban; la otra ni se entera.
    p(1).detiene(); recarga(0);
    p(0).saluda(1); p(1).saluda(0); p(1).vuelve();
    await un(80); await corre(.4);
    assert.ok(p(0).jugando && p(1).jugando && p(0).mundo.nivel.id === 201 && p(2).jugando);
    js[2].sala.manda({ t: 'va', g: 1, c: js[2].avisos.findLast(a => a.dato?.t === 'corre').dato.c, a: .8, k: 0, x: 0 });
    await un(60);
    assert.deepEqual([p(0).rival.avance, p(1).rival.avance], [.8, .8], 'quien recargó vuelve a ver al rival');

    // Si alguien se va y no vuelve, esa pareja se retira.
    lados[3].fuera = true; js[3].sala.sale();
    await hasta(() => js[0].sala.presentes.length === 2, 'notar que se fue');
    for (const k of [0, 1, 2]) p(k).revisa();
    assert.deepEqual([0, 1, 2].map(k => [p(k).resultado.gana, p(k).resultado.porque]), [[true, 'retiro'], [true, 'retiro'], [false, 'solos']]);
    salen(js[0], js[1], js[2]);
  });
});
