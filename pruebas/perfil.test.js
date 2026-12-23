// El nombre y las estadísticas de quien juega.
import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { conTecla } from '../publico/src/entrada/letras.js';
import { guardaMejor } from '../publico/src/guardado.js';
import { cuantoTiempo } from '../publico/src/interfaz/textos.js';
import { anota, cambiaNombre, leePerfil, limpiaNombre } from '../publico/src/perfil.js';

/** Un navegador de mentira. */
const guardado = new Map();
let lleno = false;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => { if (lleno) throw new Error('lleno'); guardado.set(k, String(v)); } },
});
beforeEach(() => guardado.clear());

describe('nombre', () => {
  test('acepta tildes, ñ y números, y quita lo demás', () => {
    assert.equal(limpiaNombre('  José   Peña 2 '), 'José Peña 2');
    assert.equal(limpiaNombre('<img src=x>'), 'img srcx');
    assert.equal(limpiaNombre('😀'), '');
    for (const nada of [undefined, null, '', '   ']) assert.equal(limpiaNombre(nada), '');
  });
  test('no pasa de 14 letras', () => assert.equal(limpiaNombre('a'.repeat(50)).length, 14));
  test('cambiarlo no toca las estadísticas, y uno vacío no lo borra', () => {
    assert.equal(cambiaNombre('Wil'), 'Wil');
    anota({ ganadas: 1, segundos: 30 });
    assert.equal(cambiaNombre('Mar'), 'Mar');
    assert.equal(cambiaNombre('  '), '');
    const { nombre, ganadas, segundos } = leePerfil();
    assert.deepEqual({ nombre, ganadas, segundos }, { nombre: 'Mar', ganadas: 1, segundos: 30 });
  });
  test('con las teclas en pantalla salen mayúsculas, tildes y espacios', () => {
    const escribe = teclas => [...teclas].reduce((texto, t) => conTecla(texto, t, 14), '');
    assert.equal(escribe('ANA MARIA'), 'Ana Maria');
    assert.equal(escribe('MARI´A'), 'María');
    assert.equal(escribe('MAR´IA'), 'María');
    assert.equal(escribe('´ALVARO'), 'Álvaro');
    assert.equal(escribe('JOSE´´'), 'Jose');
    assert.equal(escribe('NIÑO⌫⌫'), 'Ni');
    assert.equal(escribe('⌫'), '');
    assert.equal(escribe('X'.repeat(30)).length, 14);
  });
});

describe('estadísticas', () => {
  test('empiezan en cero', () => {
    assert.deepEqual(leePerfil(), { nombre: '', ganadas: 0, perdidas: 0, segundos: 0, maximo: 0 });
  });
  test('suman, y el nivel más alto no baja', () => {
    anota({ nivel: 7 }); anota({ nivel: 3 });
    anota({ segundos: 40, perdidas: 1 }); anota({ segundos: 20.5, ganadas: 1 }); anota({ perdidas: 1 });
    assert.deepEqual(leePerfil(), { nombre: '', ganadas: 1, perdidas: 2, segundos: 60.5, maximo: 7 });
  });
  test('quien ya había ganado niveles no empieza de cero', () => {
    guardaMejor(1, 3, 40); guardaMejor(4, 1, 100);
    assert.deepEqual(leePerfil(), { nombre: '', ganadas: 2, perdidas: 0, segundos: 140, maximo: 4 });
    cambiaNombre('Wil');
    guardaMejor(5, 2, 60);
    assert.equal(leePerfil().ganadas, 2, 'lo anterior se cuenta una sola vez');
  });
  test('un dato dañado no rompe el inicio', () => {
    for (const malo of ['{', '7', '"x"', '{"nombre":{},"ganadas":"muchas","segundos":-5,"maximo":null}']) {
      guardado.set('limon-y-mora:perfil', malo);
      const p = leePerfil();
      for (const c of ['ganadas', 'perdidas', 'segundos', 'maximo']) assert.ok(p[c] >= 0, `${c} con ${malo}`);
      assert.equal(typeof p.nombre, 'string');
    }
  });
  test('si el navegador no deja guardar, sirve mientras la página esté abierta', () => {
    lleno = true;
    cambiaNombre('Wil'); anota({ ganadas: 1 }); anota({ ganadas: 1 });
    const { nombre, ganadas } = leePerfil();
    lleno = false; anota({});
    assert.deepEqual({ nombre, ganadas }, { nombre: 'Wil', ganadas: 2 });
  });
  test('el tiempo se lee fácil', () => {
    assert.deepEqual([0, 45.9, 60, 3599, 5075, 468000].map(cuantoTiempo), ['0 s', '45 s', '1 min', '59 min', '1 h 24 min', '130 h']);
  });
});
