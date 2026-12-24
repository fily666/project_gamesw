// © 2026 FilyRincon. Todos los derechos reservados.
// Juego al azar: la base junta a quienes buscan partida, sin que se conozcan.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { AVATAR } from '../publico/src/avatar/catalogo.js';
import { codigoCompleto, limpiaCodigo } from '../publico/src/en-linea/codigo.js';
import { equipoDe, MODOS } from '../publico/src/en-linea/modos.js';
import { baseDeDatos } from './ayudas/base-de-datos.js';

let base;
before(async () => { base = await baseDeDatos(); });
after(() => base.cierra());
beforeEach(() => base.db.exec('delete from limonymora.cola; delete from limonymora.frenos'));

const busca = (quien, modo = 'pareja', mas = {}) => base.llama('lm_empareja', { ficha: `ficha-de-${quien}`, modo, ...mas });
/** Hace que alguien lleve esos segundos esperando, o que hace ese rato no dé señales. */
const lleva = segundos => base.db.query(`update limonymora.cola set llego = now() - make_interval(secs => ${segundos})`);
const callada = (quien, segundos) => base.db.query(`update limonymora.cola set visto = now() - make_interval(secs => ${segundos}) where ficha = encode(extensions.digest('colaficha-de-${quien}', 'sha256'), 'hex')`);

for (const [modo, { cupo }] of Object.entries(MODOS)) test(`en «${modo}» junta a ${cupo} y les reparte puestos distintos`, async () => {
  const gente = Array.from({ length: cupo }, (_, i) => `p${i}`);
  for (const [i, p] of gente.slice(0, -1).entries()) assert.deepEqual(await busca(p, modo), { esperan: i + 1, buscan: { [modo]: i + 1 } });
  await busca(gente.at(-1), modo);
  const tocan = await Promise.all(gente.map(p => busca(p, modo)));
  assert.equal(new Set(tocan.map(t => t.sala)).size, 1);
  assert.ok(codigoCompleto(tocan[0].sala) && limpiaCodigo(tocan[0].sala) === tocan[0].sala, `el código ${tocan[0].sala} sirve para la sala`);
  assert.deepEqual(tocan.map(t => t.puesto).sort(), gente.map((_, i) => i));
  assert.ok(tocan.every(t => t.cuantos === cupo && t.suerte === tocan[0].suerte && Number.isInteger(t.suerte)));
  // La siguiente persona ya no entra en esa sala.
  assert.equal((await busca('tarde', modo)).sala, undefined);
});

test('la carrera hace dos parejas', () => assert.deepEqual([0, 1, 2, 3].map(equipoDe), [0, 0, 1, 1]));

test('nadie queda con quien busca otra cosa, y se dice cuántas hay en cada modo', async () => {
  await busca('ana', 'pareja'); await busca('leo', 'carrera');
  assert.deepEqual(await busca('sol', 'carrera'), { esperan: 2, buscan: { pareja: 1, carrera: 2 } });
});

test('cambiar de modo no deja a nadie en dos filas', async () => {
  await busca('ana', 'pareja'); await busca('ana', 'grupo');
  assert.equal((await busca('leo', 'pareja')).sala, undefined);
  assert.deepEqual((await busca('leo', 'pareja')).buscan, { pareja: 1, grupo: 1 });
});

test('quien deja de buscar o se desconecta ya no le toca a nadie', async () => {
  await busca('ana'); await busca('ana', '');
  assert.equal((await busca('leo')).sala, undefined);
  await callada('leo', 8);
  assert.equal((await busca('sol')).sala, undefined);
  assert.equal((await busca('sol')).esperan, 1);
});

test('en grupo, después de un rato empiezan con quienes haya; en pareja y en carrera no', async () => {
  for (const modo of ['trio', 'grupo']) {
    await base.db.exec('delete from limonymora.cola');
    await busca('ana', modo); await busca('leo', modo);
    await lleva(20);
    assert.equal((await busca('ana', modo)).sala, undefined);
    await lleva(26);
    assert.equal((await busca('ana', modo)).cuantos, 2);
    assert.equal((await busca('leo', modo)).cuantos, 2);
  }
  await base.db.exec('delete from limonymora.cola');
  for (const p of ['ana', 'leo', 'sol']) await busca(p, 'carrera');
  await lleva(300);
  assert.equal((await busca('ana', 'carrera')).esperan, 3);
});

test('juegan el nivel que le toca a quien va más atrás', async () => {
  await busca('ana', 'pareja', { nivel: 12 });
  assert.equal((await busca('leo', 'pareja', { nivel: 4 })).nivel, 4);
  await busca('sol', 'pareja', { nivel: 999 });
  assert.equal((await busca('mar', 'pareja', { nivel: 500 })).nivel, 30);
});

test('desde una conexión no se puede llenar la fila de gente inventada, pero quien ya busca sigue', async () => {
  await busca('ana', 'grupo');
  for (let i = 0; i < 29; i++) await busca(`falsa-${i}`, 'pareja');
  assert.deepEqual(await busca('otra-falsa', 'pareja'), { error: 'espera' });
  assert.equal((await busca('ana', 'grupo')).esperan, 1);
});

test('datos raros no entran', async () => {
  for (const d of [{ ficha: '', modo: 'pareja' }, { ficha: 'corta', modo: 'pareja' }, { ficha: 'x'.repeat(90), modo: 'pareja' }, { ficha: 'ficha-buena', modo: 'todos' }]) {
    assert.deepEqual(await base.llama('lm_empareja', d), { error: 'datos' });
  }
});

describe('con cuenta', () => {
  const crea = async nombre => { const r = await base.llama('lm_crea', { nombre, clave: 'secreta1', avatar: AVATAR }); return { llave: r.llave, id: r.yo.id }; };
  test('nadie queda con alguien que bloqueó, pero sí con las demás personas', async () => {
    const ana = await crea('Ana'), leo = await crea('Leo'), sol = await crea('Sol');
    await base.llama('lm_amigo', { llave: ana.llave, otro: leo.id, que: 'bloquea' });
    await busca('leo', 'pareja', { llave: leo.llave });
    await lleva(5);    // La base de pruebas solo cuenta milisegundos: sin esto, Leo y Ana pueden empatar.
    assert.equal((await busca('ana', 'pareja', { llave: ana.llave })).sala, undefined);
    assert.equal((await busca('leo', 'pareja', { llave: leo.llave })).sala, undefined);
    const { sala } = await busca('sol', 'pareja', { llave: sol.llave });
    assert.equal((await busca('leo', 'pareja', { llave: leo.llave })).sala, sala, 'le toca a quien llegó primero');
    assert.equal((await busca('ana', 'pareja', { llave: ana.llave })).sala, undefined);
  });
  test('una cuenta abierta en dos pestañas no juega consigo misma', async () => {
    const ana = await crea('Ana');
    await busca('una', 'pareja', { llave: ana.llave });
    assert.equal((await busca('otra', 'pareja', { llave: ana.llave })).sala, undefined);
  });
  test('una llave que ya no sirve juega como si no tuviera cuenta', async () => {
    await busca('ana', 'pareja', { llave: 'vieja' });
    assert.ok((await busca('leo', 'pareja', { llave: '' })).sala);
  });
});
