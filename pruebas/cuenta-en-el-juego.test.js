// La cuenta vista desde el juego: qué guarda en el navegador, qué manda y qué pasa si no hay internet.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { AVATAR } from '../publico/src/avatar/catalogo.js';
import { crearAmigos, enLinea } from '../publico/src/cuenta/amigos.js';
import { Falla } from '../publico/src/cuenta/api.js';
import { crearCuenta } from '../publico/src/cuenta/cuenta.js';
import { baseDeDatos } from './ayudas/base-de-datos.js';

/** Un navegador de mentira por dispositivo. */
let guardado = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: k => guardado.delete(k) },
});

let base, hayRed = true, ip = 0, llamadas = [];
before(async () => { base = await baseDeDatos(); });
after(() => base.cierra());
beforeEach(() => { guardado = new Map(); hayRed = true; llamadas = []; ip++; });

async function llama(funcion, datos) {
  llamadas.push(funcion);
  if (!hayRed) throw new Falla('sin-red');
  const r = await base.llama(funcion, datos, `10.2.0.${ip}`);
  if (r.error) throw new Falla(r.error);
  return structuredClone(r);
}
const nueva = () => crearCuenta({ llama });
async function inscrita(nombre = 'Ana') {
  const c = nueva();
  await c.inscribe({ nombre, clave: 'secreta1', avatar: AVATAR });
  return c;
}
const gana = (mas = {}) => ({ nivel: 1, gana: true, vasos: 2, segundos: 50, calcos: 6, juntos: false, ...mas });
const falla = codigo => e => e.codigo === codigo;

describe('sin cuenta', () => {
  test('el avance queda en el navegador', async () => {
    const c = nueva();
    assert.equal(c.activa, false);
    await c.cambia({ nombre: 'Leo', avatar: { ...AVATAR, fruta: 'mora' } });
    c.tiempo(30, 4);
    assert.deepEqual(c.termina(gana()), { esRecord: true, mejor: { n: 2, t: 50 }, premio: null });
    assert.equal(c.termina(gana({ vasos: 1 })).esRecord, false);
    c.termina({ nivel: 2, gana: false });
    const { id, nombre, avatar, segundos, ganadas, perdidas, maximo, niveles } = nueva().yo;
    assert.deepEqual({ id, nombre, fruta: avatar.fruta, segundos, ganadas, perdidas, maximo, niveles },
      { id: null, nombre: 'Leo', fruta: 'mora', segundos: 30, ganadas: 2, perdidas: 1, maximo: 4, niveles: { 1: { n: 2, t: 50 } } });
    assert.deepEqual(llamadas, []);
  });
  test('sabe si las cuentas ya están instaladas', async () => {
    assert.equal(await nueva().revisa(), 'si');
    assert.equal(await crearCuenta({ llama: async () => { throw new Falla('sin-cuentas'); } }).revisa(), 'no');
    hayRed = false;
    assert.equal(await nueva().revisa(), 'sin-red');
  });
});

describe('con cuenta', () => {
  test('al inscribirse, lo jugado sin cuenta pasa a la cuenta y se quita del navegador', async () => {
    const c = nueva();
    await c.cambia({ nombre: 'Leo' }); c.tiempo(100, 2); c.termina(gana({ vasos: 3 }));
    await c.inscribe({ nombre: 'Leo', clave: 'secreta1', avatar: AVATAR });
    assert.match(String(c.yo.id), /^\d{8}$/);
    assert.deepEqual([c.yo.ganadas, c.yo.segundos, c.yo.niveles[1].n, c.yo.monedas], [1, 100, 3, 130]);
    assert.deepEqual([...guardado.keys()].sort(), ['limon-y-mora:cola', 'limon-y-mora:cuenta']);
  });

  test('cada partida se anota con su premio y se ve en otro dispositivo', async () => {
    const c = await inscrita();
    c.tiempo(20, 1); c.tiempo(15, 1);
    const { esRecord, premio } = c.termina(gana());
    assert.equal(esRecord, true);
    assert.equal((await premio).premio.monedas, 71);
    const { id } = c.yo;
    guardado = new Map();
    const otro = nueva();
    await assert.rejects(otro.entra(id, 'nada'), falla('no-coincide'));
    await otro.entra(id, 'secreta1');
    assert.deepEqual([otro.yo.monedas, otro.yo.ganadas, otro.yo.segundos, otro.yo.niveles[1]], [171, 1, 35, { n: 2, t: 50 }]);
  });

  test('sin internet se sigue jugando, se ve el avance y se manda al volver', async () => {
    const c = await inscrita();
    hayRed = false;
    c.tiempo(40, 2);
    const a = c.termina(gana()), b = c.termina(gana({ nivel: 2, vasos: 3 }));
    assert.deepEqual([await a.premio, await b.premio], [{ falla: 'sin-red' }, { falla: 'sin-red' }]);
    c.termina({ nivel: 3, gana: false });
    // Aunque se cierre la página.
    const d = nueva();
    assert.deepEqual([d.yo.ganadas, d.yo.perdidas, d.yo.segundos, d.yo.maximo, d.yo.niveles[2].n, d.yo.monedas, d.pendientes], [2, 1, 40, 3, 3, 100, 3]);
    hayRed = true;
    await d.envia();
    assert.deepEqual([d.yo.ganadas, d.yo.perdidas, d.yo.segundos, d.pendientes], [2, 1, 40, 0]);
    assert.ok(d.yo.monedas > 200);
  });

  test('si la respuesta se pierde, la partida no se cuenta doble', async () => {
    let corta = false;
    const c = crearCuenta({ llama: async (f, d) => { const r = await llama(f, d); if (corta) throw new Falla('sin-red'); return r; } });
    await c.inscribe({ nombre: 'Ana', clave: 'secreta1', avatar: AVATAR });
    corta = true;
    assert.deepEqual(await c.termina(gana()).premio, { falla: 'sin-red' });
    corta = false;
    await c.envia();
    assert.deepEqual([c.yo.ganadas, c.pendientes], [1, 0]);
  });

  test('salir a mitad de una partida manda solo el tiempo', async () => {
    const c = await inscrita();
    c.tiempo(.4, 1);
    await c.suelta();
    assert.ok(!llamadas.includes('lm_partida'));
    c.tiempo(25, 6);
    assert.equal(c.yo.segundos, 25.4);
    await c.suelta();
    assert.deepEqual([c.yo.segundos, c.yo.maximo, c.yo.ganadas, c.yo.perdidas], [25.4, 6, 0, 0]);
  });

  test('si cambian la clave en otro lado, esta sesión se cierra y al entrar se recupera lo pendiente', async () => {
    const c = await inscrita(), { id } = c.yo, avisos = [];
    c.escucha(que => avisos.push(que));
    const aqui = guardado;
    guardado = new Map();
    const otro = nueva();
    await otro.entra(id, 'secreta1');
    await otro.clave('distinta');
    guardado = aqui;
    assert.deepEqual(await c.termina(gana()).premio, { falla: 'sesion' });
    assert.equal(c.activa, false);
    assert.ok(avisos.includes('sesion'));
    await c.entra(id, 'distinta');
    await c.envia();
    assert.deepEqual([c.yo.ganadas, c.pendientes], [1, 0]);
  });

  test('lo pendiente de una cuenta no se le suma a otra', async () => {
    const otra = await inscrita('Leo'), { id } = otra.yo;
    await otra.sale();
    const c = await inscrita();
    hayRed = false;
    await c.termina(gana()).premio;
    await c.sale();
    hayRed = true;
    await c.entra(id, 'secreta1');
    await c.envia();
    assert.equal(c.yo.ganadas, 0);
  });

  test('comprar, ponerse algo y cobrar el regalo actualiza lo que se ve', async () => {
    const c = await inscrita();
    let avisos = 0;
    c.escucha(() => avisos++);
    assert.equal((await c.regalo()).premio.monedas, 20);
    await c.compra('gorro:flor');
    await c.cambia({ avatar: { ...AVATAR, gorro: 'flor' } });
    assert.deepEqual([c.yo.monedas, c.yo.avatar.gorro, c.yo.regalo.listo, avisos], [40, 'flor', false, 3]);
    await assert.rejects(c.compra('gorro:corona'), falla('sin-monedas'));
    await assert.rejects(c.borra('mala'), falla('no-coincide'));
    await c.borra('secreta1');
    assert.deepEqual([c.activa, guardado.size], [false, 0]);
  });
});

test('dos personas se agregan, charlan y se invitan', async () => {
  const ana = await inscrita(), casaDeAna = guardado;
  guardado = new Map();
  const leo = await inscrita('Leo');
  const deAna = crearAmigos(ana), deLeo = crearAmigos(leo);
  assert.equal((await deAna.busca(leo.yo.id)).ficha.nombre, 'Leo');
  await deAna.hace(leo.yo.id, 'pide');
  await leo.late();
  assert.equal(leo.yo.solicitudes, 1);
  await deLeo.hace(ana.yo.id, 'acepta');
  await deAna.refresca();
  assert.ok(enLinea(deAna.de(leo.yo.id)));
  const hola = await deAna.escribe(leo.yo.id, 'hola');
  await deAna.invita(leo.yo.id, 'K7QM');
  await leo.late();
  assert.deepEqual([leo.yo.sin_leer, leo.yo.invita.codigo], [2, 'K7QM']);
  assert.deepEqual((await deLeo.charla(ana.yo.id, hola.id)).map(m => [m.tipo, m.texto, m.mio]), [['sala', 'K7QM', false]]);
  await deLeo.hace(ana.yo.id, 'bloquea');
  assert.equal(deLeo.todos.bloqueados[0].nombre, 'Ana');
  guardado = casaDeAna;
});
