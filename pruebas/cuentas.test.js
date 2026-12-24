// © 2026 FilyRincon. Todos los derechos reservados.
// supabase/instalar.sql en un Postgres de verdad: cuentas, monedas, energía, amigos, charla y permisos.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { AVATAR, CAPAS } from '../publico/src/avatar/catalogo.js';
import { NIVELES, PISTAS } from '../publico/src/niveles/index.js';
import { comoEsta, INSTALAR, versionEscrita, versionReal } from '../herramientas/revisa.js';
import { baseDeDatos } from './ayudas/base-de-datos.js';

let base, avisos = [], cuantas = 0;
before(async () => { base = await baseDeDatos({ avisa: (...a) => avisos.push(a) }); });
after(() => base.cierra());

const llama = (fn, datos, ip) => base.llama(fn, datos, ip);
const sql = (texto, valores) => base.db.query(texto, valores).then(r => r.rows);
/** Cada persona llega de una conexión distinta. */
async function persona(nombre, antes = {}) {
  const r = await llama('lm_crea', { nombre, clave: `clave-${nombre}`, avatar: AVATAR, antes }, `10.1.0.${++cuantas}`);
  return { llave: r.llave, id: r.yo.id, yo: r.yo };
}
/** El nivel más alto que se guarda. */
const tope = () => sql(`select (limonymora.reglas() ->> 'niveles')::int as n`).then(([{ n }]) => n);
let numero = 0;
const gana = (llave, mas = {}) => llama('lm_partida', { llave, p: { clave: `p${++numero}`, jugados: 60, nivel: 101, gana: true, vasos: 1, segundos: 50, calcos: 4, ...mas } });
async function amigas(a, b) {
  await llama('lm_amigo', { llave: a.llave, otro: b.id, que: 'pide' });
  await llama('lm_amigo', { llave: b.llave, otro: a.id, que: 'acepta' });
}

test('se puede instalar otra vez sin perder las cuentas', async () => {
  const ana = await persona('Repite');
  await base.instala();
  assert.equal((await llama('lm_yo', { llave: ana.llave })).yo.nombre, 'Repite');
});

test('los precios son los mismos del juego y caben todos sus niveles', async () => {
  const js = Object.entries(CAPAS).flatMap(([capa, { piezas }]) => Object.entries(piezas).map(([p, [, precio]]) => [`${capa}:${p}`, precio]));
  const enBase = (await sql('select cosa, precio from limonymora.catalogo')).map(c => [c.cosa, c.precio]);
  assert.deepEqual(new Map(enBase), new Map(js));
  assert.ok((await tope()) >= Math.max(...[...NIVELES, ...PISTAS].map(n => n.id)), 'sube `niveles` en reglas(): un nivel más alto se anotaría en el que no es');
});

test('la versión de instalar.sql corresponde a su contenido', async () => {
  const debe = versionReal(INSTALAR);
  assert.equal(versionEscrita(INSTALAR), debe, `cambió instalar.sql: pon "version": "${debe}" en lm_version y pégalo otra vez en Supabase`);
  assert.deepEqual(await llama('lm_version'), { version: debe });
});

test('npm run revisa distingue si está al día, si es una versión anterior o si no hay cuentas', async () => {
  const contesta = respuestas => async funcion => respuestas[funcion] ?? { estado: 404 };
  assert.equal(await comoEsta(async (fn, datos) => ({ estado: 200, datos: await llama(fn, datos) })), 'al-dia');
  assert.equal(await comoEsta(contesta({ lm_version: { estado: 200, datos: { version: 'otra' } } })), 'vieja');
  assert.equal(await comoEsta(contesta({ lm_yo: { estado: 200, datos: { error: 'sesion' } } })), 'vieja');
  assert.equal(await comoEsta(contesta({})), 'sin-cuentas');
  await assert.rejects(comoEsta(async () => ({ estado: 503 })), /503/);
});

test('al inscribirse se recibe un ID de 8 números y se trae lo ya jugado', async () => {
  const { yo } = await persona('Trae', { segundos: 300, ganadas: 3, perdidas: 1, maximo: 103, niveles: { 101: { n: 3, t: 340 }, 102: { n: 2, t: 350 }, 999: { n: 3, t: 1 } } });
  assert.match(String(yo.id), /^[1-9]\d{7}$/);
  assert.deepEqual([yo.ganadas, yo.perdidas, yo.segundos, yo.maximo], [3, 1, 300, 103]);
  assert.deepEqual(yo.niveles, { 101: { n: 3, t: 340 }, 102: { n: 2, t: 350 } });
  assert.equal(yo.monedas, 150);
  assert.equal(yo.energia, 10);
});

test('la basura en lo ya jugado no daña nada', async () => {
  const { yo } = await persona('Basura', { segundos: 'x', ganadas: -5, perdidas: 1e99, maximo: 700, niveles: [1, 2] });
  assert.deepEqual([yo.segundos, yo.ganadas, yo.perdidas, yo.maximo], [0, 0, 10000, await tope()]);
});

test('no se inscribe sin nombre, con clave corta o con piezas que no son suyas', async () => {
  const con = mas => llama('lm_crea', { nombre: 'Ana', clave: 'secreta', avatar: AVATAR, ...mas }, '10.9.9.9').then(r => r.error);
  assert.equal(await con({ nombre: ' <> ' }), 'nombre');
  assert.equal(await con({ clave: '12345' }), 'clave');
  assert.equal(await con({ clave: 'a'.repeat(73) }), 'clave');
  assert.equal(await con({ avatar: { ...AVATAR, gorro: 'corona' } }), 'avatar');
  assert.equal(await con({ avatar: { ...AVATAR, fruta: '' } }), 'avatar');
});

test('se entra con el ID y la clave, y no con otra', async () => {
  const ana = await persona('Entra');
  const r = await llama('lm_entra', { id: ana.id, clave: 'clave-Entra' });
  assert.equal(r.yo.nombre, 'Entra');
  assert.notEqual(r.llave, ana.llave);
  assert.equal((await llama('lm_entra', { id: ana.id, clave: 'Clave-Entra' })).error, 'no-coincide');
  assert.equal((await llama('lm_entra', { id: 99999999, clave: 'x' })).error, 'no-coincide');
});

test('adivinar claves se frena, pero solo para quien lo intenta', async () => {
  const ana = await persona('Frena');
  const intenta = (clave, ip) => llama('lm_entra', { id: ana.id, clave }, ip).then(r => r.error);
  for (let i = 0; i < 8; i++) assert.equal(await intenta('mala', '10.6.6.6'), 'no-coincide');
  assert.equal(await intenta('clave-Frena', '10.6.6.6'), 'espera');
  assert.equal(await intenta('clave-Frena', '10.7.7.7'), undefined);
});

test('las claves y las llaves no quedan escritas en la base', async () => {
  const ana = await persona('Oculta');
  const [{ clave }] = await sql('select clave from limonymora.jugadores where id = $1', [ana.id]);
  assert.match(clave, /^\$2a\$10\$/);
  assert.equal((await sql('select 1 from limonymora.sesiones where huella = $1', [ana.llave])).length, 0);
});

test('desde internet no se ven las tablas ni las funciones de adentro', async () => {
  const comoAnon = texto => base.db.transaction(async t => { await t.exec('set local role anon'); await t.exec(texto); });
  for (const texto of ['select * from limonymora.jugadores', 'select * from limonymora.mensajes', 'delete from limonymora.jugadores',
    'select limonymora.huella(\'x\')', 'select limonymora.reglas()', 'create table public.x (a int)']) {
    await assert.rejects(comoAnon(texto), /permission denied/, texto);
  }
});

test('salir cierra solo esa sesión; cambiar la clave cierra las demás', async () => {
  const ana = await persona('Sale');
  const otra = (await llama('lm_entra', { id: ana.id, clave: 'clave-Sale' })).llave;
  await llama('lm_sale', { llave: otra });
  assert.equal((await llama('lm_yo', { llave: otra })).error, 'sesion');
  const tercera = (await llama('lm_entra', { id: ana.id, clave: 'clave-Sale' })).llave;
  assert.equal((await llama('lm_clave', { llave: ana.llave, nueva: 'corta' })).error, 'clave');
  await llama('lm_clave', { llave: ana.llave, nueva: 'otra clave' });
  assert.equal((await llama('lm_yo', { llave: tercera })).error, 'sesion');
  assert.equal((await llama('lm_yo', { llave: ana.llave })).yo.id, ana.id);
  assert.equal((await llama('lm_entra', { id: ana.id, clave: 'clave-Sale' })).error, 'no-coincide');
  assert.equal((await llama('lm_entra', { id: ana.id, clave: 'otra clave' })).error, undefined);
});

test('una llave inventada no abre nada', async () => {
  const otras = { lm_yo: {}, lm_late: {}, lm_cambia: { nombre: 'x' }, lm_clave: { nueva: 'abcdefg' }, lm_borra: { clave: 'x' }, lm_partida: { p: { clave: 'x' } },
    lm_compra: { cosa: 'energia' }, lm_regalo: {}, lm_mision: { mision: 'ganadas' }, lm_busca: { otro: 1 }, lm_amigos: {}, lm_amigo: { otro: 1, que: 'pide' },
    lm_charla: { otro: 1 }, lm_escribe: { otro: 1, texto: 'x' } };
  for (const llave of ['nada', null]) for (const [fn, datos] of Object.entries(otras)) assert.deepEqual(await llama(fn, { llave, ...datos }), { error: 'sesion' }, fn);
});

test('ganar da monedas y experiencia, gasta una de energía y guarda la mejor marca', async () => {
  const ana = await persona('Gana');
  const a = await gana(ana.llave, { nivel: 102, vasos: 2, segundos: 50 });
  assert.deepEqual(a.premio, { monedas: 117, xp: 42, rango: null, extra: 0, sin_energia: false });
  assert.deepEqual([a.yo.monedas, a.yo.energia, a.yo.ganadas, a.yo.maximo, a.yo.segundos], [217, 9, 1, 102, 60]);
  assert.ok(a.yo.energia_en > 470 && a.yo.energia_en <= 480);
  // Repetir con los mismos vasos paga menos, y una marca peor no tapa la buena.
  const b = await gana(ana.llave, { nivel: 102, vasos: 1, segundos: 30, juntos: true });
  assert.equal(b.premio.monedas, 57);
  assert.deepEqual(b.yo.niveles[102], { n: 2, t: 50 });
  assert.deepEqual((await gana(ana.llave, { nivel: 102, vasos: 2, segundos: 41 })).yo.niveles[102], { n: 2, t: 41 });
  // Los récords de los niveles cortos de antes quedan aparte.
  const viejo = await gana(ana.llave, { nivel: 2, vasos: 3, segundos: 20 });
  assert.deepEqual([viejo.yo.niveles[102], viejo.yo.maximo], [{ n: 2, t: 41 }, 102]);
});

test('una carrera paga al ganar y también algo al perder, y no cuenta como nivel más alto', async () => {
  const ana = await persona('Corre');
  const a = await gana(ana.llave, { nivel: 203, vasos: 3, segundos: 180 });
  assert.deepEqual([a.premio.monedas, a.premio.xp, a.yo.energia, a.yo.maximo, a.yo.niveles[203]], [60, 35, 9, 0, { n: 1, t: 180 }]);
  const b = await gana(ana.llave, { nivel: 203, gana: false, segundos: 190 });
  assert.deepEqual([b.premio.monedas, b.premio.xp, b.yo.energia, b.yo.perdidas, b.yo.niveles[203].t], [20, 15, 8, 1, 180]);
  assert.equal((await gana(ana.llave, { nivel: 203, segundos: 170 })).yo.niveles[203].t, 170);
});

test('la misma partida no se cuenta dos veces', async () => {
  const ana = await persona('Doble'), p = { clave: 'igual', jugados: 30, nivel: 101, gana: true, vasos: 3, segundos: 40 };
  const a = await llama('lm_partida', { llave: ana.llave, p }), b = await llama('lm_partida', { llave: ana.llave, p });
  assert.equal(b.yo.monedas, a.yo.monedas);
  assert.equal(b.yo.ganadas, 1);
  // Tampoco si entre las dos llegó otra, por ejemplo de otro dispositivo.
  await gana(ana.llave);
  assert.equal((await llama('lm_partida', { llave: ana.llave, p })).yo.ganadas, 2);
  for (let i = 0; i < 25; i++) await gana(ana.llave);
  const [{ ultima }] = await sql('select ultima from limonymora.jugadores where id = $1', [ana.id]);
  assert.equal(ultima.split(' ').length, 20);
});

test('lo que se guarda para frenar intentos no se acumula', async () => {
  const viejas = () => sql(`select 1 from limonymora.frenos where ventana < 1000`).then(r => r.length);
  await sql(`insert into limonymora.frenos (que, ventana) select 'entra:' || n || ':x/900', 5 from generate_series(1, 90) n`);
  assert.equal(await viejas(), 90);
  await llama('lm_entra', { id: 12345678, clave: 'x' }, '10.5.5.5');
  assert.equal(await viejas(), 0);
  // Lo de ahora sigue contando.
  assert.ok((await sql(`select 1 from limonymora.frenos where que like 'entra:12345678:%'`)).length > 0);
});

test('perder suma a las perdidas y no gasta energía; el tiempo suelto solo suma tiempo', async () => {
  const ana = await persona('Pierde');
  const a = await gana(ana.llave, { gana: false, nivel: 104 });
  assert.deepEqual([a.yo.perdidas, a.yo.energia, a.yo.monedas, a.yo.maximo, a.premio.xp], [1, 10, 100, 104, 2]);
  const b = await llama('lm_partida', { llave: ana.llave, p: { clave: 't', jugados: 15, nivel: 105 } });
  assert.deepEqual([b.yo.perdidas, b.yo.ganadas, b.yo.maximo, b.yo.segundos, b.premio], [1, 0, 105, 75, null]);
});

test('sin energía se guarda el avance pero no hay monedas, y se recarga con el tiempo', async () => {
  const ana = await persona('Cansada');
  await sql(`update limonymora.jugadores set energia = 0, energia_desde = now() - interval '100 seconds' where id = $1`, [ana.id]);
  const a = await gana(ana.llave, { nivel: 106, vasos: 3 });
  assert.deepEqual([a.premio.monedas, a.premio.sin_energia, a.yo.energia, a.yo.niveles[106].n], [0, true, 0, 3]);
  await sql(`update limonymora.jugadores set energia_desde = energia_desde - interval '900 seconds' where id = $1`, [ana.id]);
  const { yo } = await llama('lm_yo', { llave: ana.llave });
  assert.equal(yo.energia, 2);
  assert.ok(yo.energia_en > 430 && yo.energia_en <= 441, String(yo.energia_en));
  await sql(`update limonymora.jugadores set energia_desde = now() - interval '3 days' where id = $1`, [ana.id]);
  const lleno = (await llama('lm_yo', { llave: ana.llave })).yo;
  assert.deepEqual([lleno.energia, lleno.energia_en], [10, null]);
});

test('subir de rango da 50 monedas', async () => {
  const ana = await persona('Sube');
  await sql('update limonymora.jugadores set xp = 45 where id = $1', [ana.id]);
  const { premio, yo } = await gana(ana.llave);
  assert.deepEqual([premio.rango, premio.extra, yo.rango, yo.xp, yo.xp_meta], [2, 50, 2, 26, 100]);
  assert.equal(yo.monedas, 100 + premio.monedas + 50);
});

test('en la tienda se compra una sola vez, con monedas, y lo comprado se puede usar', async () => {
  const ana = await persona('Compra'), compra = cosa => llama('lm_compra', { llave: ana.llave, cosa });
  assert.equal((await compra('gorro:corona')).error, 'sin-monedas');
  assert.equal((await compra('gorro:gorra')).error, 'ya-la-tienes');
  assert.equal((await compra('gorro:nada')).error, 'datos');
  const { yo } = await compra('gorro:flor');
  assert.deepEqual([yo.monedas, yo.cosas], [20, ['gorro:flor']]);
  assert.equal((await compra('gorro:flor')).error, 'ya-la-tienes');
  const avatar = { ...AVATAR, gorro: 'flor' };
  assert.deepEqual((await llama('lm_cambia', { llave: ana.llave, avatar })).yo.avatar, avatar);
  assert.equal((await llama('lm_cambia', { llave: ana.llave, avatar: { ...AVATAR, gorro: 'mago' } })).error, 'avatar');
  assert.equal((await llama('lm_cambia', { llave: ana.llave, nombre: ' Ana  María ' })).yo.nombre, 'Ana María');
  assert.equal((await llama('lm_cambia', { llave: ana.llave, nombre: '  ' })).error, 'nombre');
});

test('la energía se puede llenar con monedas', async () => {
  const ana = await persona('Llena');
  assert.equal((await llama('lm_compra', { llave: ana.llave, cosa: 'energia' })).error, 'llena');
  await sql('update limonymora.jugadores set energia = 3 where id = $1', [ana.id]);
  const { yo } = await llama('lm_compra', { llave: ana.llave, cosa: 'energia' });
  assert.deepEqual([yo.energia, yo.monedas], [10, 40]);
});

test('el regalo se recibe una vez al día y crece con los días seguidos', async () => {
  const ana = await persona('Regalo'), pide = () => llama('lm_regalo', { llave: ana.llave });
  const corre = dias => sql('update limonymora.jugadores set regalo_dia = regalo_dia - $2::int where id = $1', [ana.id, dias]);
  assert.deepEqual(ana.yo.regalo.listo, true);
  const premios = [];
  for (let i = 0; i < 8; i++) { const r = await pide(); premios.push(r.premio.monedas); assert.equal((await pide()).error, 'ya-cobrado'); await corre(1); }
  assert.deepEqual(premios, [20, 25, 30, 40, 50, 60, 100, 20]);
  await corre(1);
  assert.equal((await pide()).premio.monedas, 20);
});

test('cada día hay tres misiones y se cobran al completarlas', async () => {
  const dias = await sql(`select d::text, (select array_agg(id) from limonymora.misiones_de('2026-12-20'::date + d)) as m from generate_series(0, 11) d`);
  assert.ok(dias.every(d => new Set(d.m).size === 3));
  assert.equal(new Set(dias.flatMap(d => d.m)).size, 6);

  const ana = await persona('Mision');
  const [una] = ana.yo.misiones;
  assert.equal((await llama('lm_mision', { llave: ana.llave, mision: una.id })).error, 'datos');
  await gana(ana.llave);
  await sql('update limonymora.dias set ganadas = 9, calcos = 99, juntos = 9, vasos = 99, segundos = 9999, perfectas = 9 where jugador = $1', [ana.id]);
  const antes = (await llama('lm_yo', { llave: ana.llave })).yo;
  assert.ok(antes.misiones.every(m => m.avance === m.meta && !m.cobrada));
  const { yo } = await llama('lm_mision', { llave: ana.llave, mision: una.id });
  assert.equal(yo.monedas, antes.monedas + una.premio);
  assert.equal(yo.misiones[0].cobrada, true);
  assert.equal((await llama('lm_mision', { llave: ana.llave, mision: una.id })).error, 'ya-cobrado');
  assert.equal((await llama('lm_mision', { llave: ana.llave, mision: 'otra' })).error, 'datos');
});

test('hacerse amigos: buscar, pedir, aceptar y avisar', async () => {
  const ana = await persona('AnaA'), leo = await persona('LeoA');
  const ve = await llama('lm_busca', { llave: ana.llave, otro: leo.id });
  assert.deepEqual([ve.ficha.nombre, ve.estado, 'clave' in ve.ficha, 'buzon' in ve.ficha], ['LeoA', null, false, false]);
  assert.equal((await llama('lm_busca', { llave: ana.llave, otro: ana.id })).error, 'eres-tu');
  assert.equal((await llama('lm_busca', { llave: ana.llave, otro: 12 })).error, 'no-existe');

  avisos = [];
  const pide = await llama('lm_amigo', { llave: ana.llave, otro: leo.id, que: 'pide' });
  assert.deepEqual(pide.pedidos.map(p => p.nombre), ['LeoA']);
  assert.deepEqual(avisos, [[`buzon:${leo.yo.buzon}`, 'aviso', { que: 'amigos' }]]);
  // Quien pidió no se puede aceptar a sí mismo.
  assert.equal((await llama('lm_amigo', { llave: ana.llave, otro: leo.id, que: 'acepta' })).amigos.length, 0);
  assert.equal((await llama('lm_late', { llave: leo.llave })).solicitudes, 1);
  const acepta = await llama('lm_amigo', { llave: leo.llave, otro: ana.id, que: 'acepta' });
  assert.deepEqual([acepta.amigos[0].nombre, acepta.solicitudes], ['AnaA', 0]);
  assert.ok(acepta.amigos[0].hace < 5);
  assert.equal((await llama('lm_amigos', { llave: ana.llave })).amigos[0].id, leo.id);
});

test('si las dos personas se piden, quedan amigas; bloquear deja por fuera y borra la charla', async () => {
  const ana = await persona('AnaB'), leo = await persona('LeoB'), hace = (de, a, que) => llama('lm_amigo', { llave: de.llave, otro: a.id, que });
  await hace(ana, leo, 'pide');
  assert.equal((await hace(leo, ana, 'pide')).amigos.length, 1);
  await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: 'hola' });
  const b = await hace(leo, ana, 'bloquea');
  assert.deepEqual([b.amigos.length, b.bloqueados[0].nombre, b.sin_leer], [0, 'AnaB', 0]);
  assert.equal((await hace(ana, leo, 'pide')).error, 'no-existe');
  assert.equal((await llama('lm_busca', { llave: ana.llave, otro: leo.id })).error, 'no-existe');
  assert.equal((await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: 'hola' })).error, 'no-son-amigos');
  // Quien fue bloqueado no puede quitar ni voltear el bloqueo.
  await hace(ana, leo, 'desbloquea'); await hace(ana, leo, 'quita'); await hace(ana, leo, 'bloquea');
  assert.equal((await hace(leo, ana, 'pide')).error, 'bloqueado');
  await hace(leo, ana, 'desbloquea');
  assert.equal((await hace(ana, leo, 'pide')).pedidos.length, 1);
  assert.equal((await hace(leo, ana, 'quita')).piden.length, 0);
});

test('la charla: escribir, leer, sin leer y solo lo nuevo', async () => {
  const ana = await persona('AnaC'), leo = await persona('LeoC'), eva = await persona('EvaC');
  await amigas(ana, leo);
  avisos = [];
  const { mensaje } = await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: '  hola\n\nLeo <b>😀</b> ' });
  assert.deepEqual([mensaje.texto, mensaje.mio, mensaje.tipo], ['hola Leo <b>😀</b>', true, 'texto']);
  assert.deepEqual(avisos.map(a => a[2].que), ['texto']);
  const lista = await llama('lm_amigos', { llave: leo.llave });
  assert.deepEqual([lista.amigos[0].sin_leer, lista.amigos[0].ultimo.texto, lista.amigos[0].ultimo.mio, lista.sin_leer], [1, 'hola Leo <b>😀</b>', false, 1]);
  const charla = await llama('lm_charla', { llave: leo.llave, otro: ana.id });
  assert.deepEqual([charla.mensajes.length, charla.mensajes[0].mio, charla.sin_leer], [1, false, 0]);
  await llama('lm_escribe', { llave: leo.llave, otro: ana.id, texto: 'juguemos' });
  const nuevo = await llama('lm_charla', { llave: ana.llave, otro: leo.id, desde: mensaje.id });
  assert.deepEqual(nuevo.mensajes.map(m => m.texto), ['juguemos']);

  assert.equal((await llama('lm_charla', { llave: eva.llave, otro: ana.id })).error, 'no-son-amigos');
  assert.equal((await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: '   ' })).error, 'datos');
  assert.equal((await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: 'x'.repeat(900) })).mensaje.texto.length, 200);
  for (let i = 0; i < 40; i++) await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: `m${i}` });
  assert.equal((await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: 'otro' })).error, 'espera');
});

test('invitar a jugar manda el código y la invitación se vence', async () => {
  const ana = await persona('AnaD'), leo = await persona('LeoD');
  await amigas(ana, leo);
  assert.equal((await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: '<img>', tipo: 'sala' })).error, 'datos');
  await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: 'K7QM', tipo: 'sala' });
  const { invita } = await llama('lm_late', { llave: leo.llave });
  assert.deepEqual([invita.codigo, invita.de.nombre], ['K7QM', 'AnaD']);
  await sql(`update limonymora.mensajes set creado = now() - interval '4 minutes' where para = $1`, [leo.id]);
  assert.equal((await llama('lm_late', { llave: leo.llave })).invita, null);
});

test('borrar la cuenta pide la clave y no deja nada', async () => {
  const ana = await persona('AnaE'), leo = await persona('LeoE');
  await amigas(ana, leo);
  await gana(ana.llave);
  await llama('lm_escribe', { llave: ana.llave, otro: leo.id, texto: 'chao' });
  assert.equal((await llama('lm_borra', { llave: ana.llave, clave: 'mala' })).error, 'no-coincide');
  assert.deepEqual(await llama('lm_borra', { llave: ana.llave, clave: 'clave-AnaE' }), {});
  assert.equal((await llama('lm_yo', { llave: ana.llave })).error, 'sesion');
  const lista = await llama('lm_amigos', { llave: leo.llave });
  assert.deepEqual([lista.amigos, lista.sin_leer], [[], 0]);
  for (const [tabla, campo] of [['niveles', 'jugador'], ['dias', 'jugador'], ['sesiones', 'jugador'], ['mensajes', 'de']]) {
    assert.equal((await sql(`select 1 from limonymora.${tabla} where ${campo} = $1`, [ana.id])).length, 0, tabla);
  }
});
