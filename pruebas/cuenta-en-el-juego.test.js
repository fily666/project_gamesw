// © 2026 FilyRincon. Todos los derechos reservados.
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
const gana = (mas = {}) => ({ nivel: 101, gana: true, vasos: 2, segundos: 350, calcos: 6, juntos: false, ...mas });
const falla = codigo => e => e.codigo === codigo;

describe('sin cuenta', () => {
  test('el avance queda en el navegador', async () => {
    const c = nueva();
    assert.equal(c.activa, false);
    await c.cambia({ nombre: 'Leo', avatar: { ...AVATAR, fruta: 'mora' } });
    c.tiempo(30, 104);
    assert.deepEqual(c.termina(gana()), { esRecord: true, mejor: { n: 2, t: 350 }, premio: null });
    assert.equal(c.termina(gana({ vasos: 1 })).esRecord, false);
    c.termina({ nivel: 102, gana: false });
    const { id, nombre, avatar, segundos, ganadas, perdidas, maximo, niveles } = nueva().yo;
    assert.deepEqual({ id, nombre, fruta: avatar.fruta, segundos, ganadas, perdidas, maximo, niveles },
      { id: null, nombre: 'Leo', fruta: 'mora', segundos: 30, ganadas: 2, perdidas: 1, maximo: 104, niveles: { 101: { n: 2, t: 350 } } });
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
    await c.cambia({ nombre: 'Leo' }); c.tiempo(100, 102); c.termina(gana({ vasos: 3 }));
    guardado.set('limon-y-mora:7', '{"n":2,"t":48}');                    // de cuando los niveles eran cortos
    await c.inscribe({ nombre: 'Leo', clave: 'secreta1', avatar: AVATAR });
    assert.match(String(c.yo.id), /^\d{8}$/);
    assert.deepEqual([c.yo.ganadas, c.yo.segundos, c.yo.niveles[101].n, c.yo.niveles[7].n, c.yo.monedas], [1, 100, 3, 2, 150]);
    assert.deepEqual([...guardado.keys()].sort(), ['limon-y-mora:cola', 'limon-y-mora:cuenta']);
  });

  test('lo que la cuenta nueva no recibió no se borra del navegador', async () => {
    const vieja = crearCuenta({ llama: async (f, datos) => { const r = await llama(f, datos); if (f === 'lm_crea') delete r.yo.niveles[7]; return r; } });
    guardado.set('limon-y-mora:7', '{"n":2,"t":48}'); guardado.set('limon-y-mora:101', '{"n":1,"t":400}');
    await vieja.inscribe({ nombre: 'Leo', clave: 'secreta1', avatar: AVATAR });
    assert.deepEqual([guardado.has('limon-y-mora:7'), guardado.has('limon-y-mora:101')], [true, false]);
  });

  test('cada partida se anota con su premio y se ve en otro dispositivo', async () => {
    const c = await inscrita();
    c.tiempo(20, 101); c.tiempo(15, 101);
    const { esRecord, premio } = c.termina(gana());
    assert.equal(esRecord, true);
    assert.equal((await premio).premio.monedas, 116);
    const { id } = c.yo;
    guardado = new Map();
    const otro = nueva();
    await assert.rejects(otro.entra(id, 'nada'), falla('no-coincide'));
    await otro.entra(id, 'secreta1');
    assert.deepEqual([otro.yo.monedas, otro.yo.ganadas, otro.yo.segundos, otro.yo.niveles[101]], [216, 1, 35, { n: 2, t: 350 }]);
  });

  test('sin internet se sigue jugando, se ve el avance y se manda al volver', async () => {
    const c = await inscrita();
    hayRed = false;
    c.tiempo(40, 102);
    const a = c.termina(gana()), b = c.termina(gana({ nivel: 102, vasos: 3 }));
    assert.deepEqual([await a.premio, await b.premio], [{ falla: 'sin-red' }, { falla: 'sin-red' }]);
    c.termina({ nivel: 103, gana: false });
    // Aunque se cierre la página.
    const d = nueva();
    assert.deepEqual([d.yo.ganadas, d.yo.perdidas, d.yo.segundos, d.yo.maximo, d.yo.niveles[102].n, d.yo.monedas, d.pendientes], [2, 1, 40, 103, 3, 100, 3]);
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

  test('con el juego en dos pestañas no se pierde ni se repite ninguna partida', async () => {
    const una = await inscrita(), otra = nueva();
    hayRed = false;
    await una.termina(gana()).premio;
    await otra.termina(gana({ nivel: 102 })).premio;
    const vieja = nueva();                            // se abrió cuando faltaban las dos por mandar
    hayRed = true;
    await una.envia(); await otra.envia();
    vieja.tiempo(5, 101);
    await vieja.suelta();
    await una.refresca();
    assert.deepEqual([una.yo.ganadas, Object.keys(una.yo.niveles), una.yo.segundos, una.pendientes], [2, ['101', '102'], 5, 0]);
  });

  test('si en otra pestaña se cierra la sesión o entra otra persona, esta se entera', async () => {
    const oyen = [];
    globalThis.addEventListener = (que, oye) => { if (que === 'storage') oyen.push(oye); };
    try {
      const c = await inscrita('Ana'), avisos = [];
      c.escucha(que => avisos.push(que));
      const cambia = ficha => { guardado.set('limon-y-mora:cuenta', JSON.stringify(ficha)); oyen[0]({ key: 'limon-y-mora:cuenta' }); };
      const mia = JSON.parse(guardado.get('limon-y-mora:cuenta'));
      cambia({ ...mia, yo: { ...mia.yo, monedas: 777 } });
      assert.deepEqual([c.yo.monedas, avisos], [777, ['late']]);
      cambia({ llave: 'otra', yo: { ...mia.yo, id: 12345678, nombre: 'Leo' } });
      assert.deepEqual([c.yo.nombre, avisos.at(-1)], ['Leo', 'cambio']);
      guardado.delete('limon-y-mora:cuenta'); oyen[0]({ key: 'limon-y-mora:cuenta' });
      assert.deepEqual([c.activa, avisos.at(-1)], [false, 'sesion']);
    } finally { delete globalThis.addEventListener; }
  });

  test('si falta pegar otra vez instalar.sql, la partida espera y se manda cuando esté', async () => {
    let actual = false;
    // Un Supabase de antes no dice hasta qué nivel conoce.
    const c = crearCuenta({ llama: async (f, d) => { const r = await llama(f, d); if (r.yo && !actual) delete r.yo.tope; return r; } });
    await c.inscribe({ nombre: 'Ana', clave: 'secreta1', avatar: AVATAR });
    assert.deepEqual(await c.termina(gana()).premio, { falla: 'vieja' });
    assert.ok(!llamadas.includes('lm_partida'));
    assert.deepEqual([c.pendientes, c.yo.ganadas, c.yo.monedas], [1, 1, 100]);
    actual = true;
    await c.envia();
    assert.deepEqual([c.pendientes, c.yo.ganadas, c.yo.monedas], [0, 1, 216]);
  });

  test('salir a mitad de una partida manda solo el tiempo', async () => {
    const c = await inscrita();
    c.tiempo(.4, 101);
    await c.suelta();
    assert.ok(!llamadas.includes('lm_partida'));
    c.tiempo(25, 106);
    assert.equal(c.yo.segundos, 25.4);
    await c.suelta();
    assert.deepEqual([c.yo.segundos, c.yo.maximo, c.yo.ganadas, c.yo.perdidas], [25.4, 106, 0, 0]);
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
