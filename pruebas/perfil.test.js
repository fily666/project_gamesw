// © 2026 FilyRincon. Todos los derechos reservados.
// El nombre y las estadísticas de quien juega.
import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { guardaMejor } from '../publico/src/guardado.js';
import { cuantoTiempo, lineaPremio } from '../publico/src/interfaz/textos.js';
import { anota, borraPerfil, cambiaPerfil, leePerfil, limpiaNombre } from '../publico/src/perfil.js';

/** Un navegador de mentira. */
const guardado = new Map();
let lleno = false;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => { if (lleno) throw new Error('lleno'); guardado.set(k, String(v)); }, removeItem: k => guardado.delete(k) },
});
beforeEach(() => guardado.clear());

const estadisticas = () => { const { segundos, ganadas, perdidas, maximo } = leePerfil(); return { ganadas, perdidas, segundos, maximo }; };

describe('nombre', () => {
  test('acepta tildes, ñ y números, y quita lo demás', () => {
    assert.equal(limpiaNombre('  José   Peña 2 '), 'José Peña 2');
    assert.equal(limpiaNombre('<img src=x>'), 'img srcx');
    assert.equal(limpiaNombre('😀'), '');
    for (const nada of [undefined, null, '', '   ']) assert.equal(limpiaNombre(nada), '');
  });
  test('no pasa de 14 letras', () => assert.equal(limpiaNombre('a'.repeat(50)).length, 14));
  test('cambiarlo no toca las estadísticas, y uno vacío no lo borra', () => {
    cambiaPerfil({ nombre: 'Wil' });
    anota({ ganadas: 1, segundos: 30 });
    cambiaPerfil({ nombre: ' Mar ' });
    cambiaPerfil({ nombre: '  ' });
    const { nombre, ganadas, segundos } = leePerfil();
    assert.deepEqual({ nombre, ganadas, segundos }, { nombre: 'Mar', ganadas: 1, segundos: 30 });
  });
  test('el avatar queda siempre con piezas que existen', () => {
    cambiaPerfil({ avatar: { fruta: 'mora', gorro: 'corona', gafas: 7, fondo: '<svg>', marco: '' } });
    assert.deepEqual(leePerfil().avatar, { fruta: 'mora', gesto: 'feliz', gorro: 'corona', gafas: '', fondo: 'coral', marco: '' });
    borraPerfil();
    assert.equal(leePerfil().avatar.fruta, 'limon');
  });
});

describe('estadísticas', () => {
  test('empiezan en cero', () => {
    assert.deepEqual(estadisticas(), { ganadas: 0, perdidas: 0, segundos: 0, maximo: 0 });
  });
  test('suman, y el nivel más alto no baja', () => {
    anota({ nivel: 7 }); anota({ nivel: 3 });
    anota({ segundos: 40, perdidas: 1 }); anota({ segundos: 20.5, ganadas: 1 }); anota({ perdidas: 1 });
    assert.deepEqual(estadisticas(), { ganadas: 1, perdidas: 2, segundos: 60.5, maximo: 7 });
  });
  test('quien ya había ganado niveles no empieza de cero', () => {
    guardaMejor(101, 3, 340); guardaMejor(104, 1, 500); guardaMejor(201, 1, 160);
    assert.deepEqual(estadisticas(), { ganadas: 3, perdidas: 0, segundos: 1000, maximo: 104 }, 'las pistas de carrera no son el nivel más alto');
    cambiaPerfil({ nombre: 'Wil' });
    guardaMejor(105, 2, 360);
    assert.equal(leePerfil().ganadas, 3, 'lo anterior se cuenta una sola vez');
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
    cambiaPerfil({ nombre: 'Wil' }); anota({ ganadas: 1 }); anota({ ganadas: 1 });
    const { nombre, ganadas } = leePerfil();
    lleno = false; anota({});
    assert.deepEqual({ nombre, ganadas }, { nombre: 'Wil', ganadas: 2 });
  });
  test('el tiempo se lee fácil', () => {
    assert.deepEqual([0, 45.9, 60, 3599, 5075, 468000].map(cuantoTiempo), ['0 s', '45 s', '1 min', '59 min', '1 h 24 min', '130 h']);
  });
});

test('el sonido se queda como lo dejaron, aunque se cierre el juego', async () => {
  const abre = n => import(`../publico/src/sonido.js?vez=${n}`);
  const primera = await abre(1);
  assert.equal(primera.suenaActivo(), true);
  primera.alterna();
  assert.equal((await abre(2)).suenaActivo(), false);
});

test('si las monedas no llegan de una vez, dice la razón de verdad', () => {
  assert.match(lineaPremio({ falla: 'sin-red' }).texto, /^Sin conexión/);
  assert.match(lineaPremio({ falla: 'sesion' }).texto, /sesión/);
  assert.doesNotMatch(lineaPremio({ falla: 'espera' }).texto, /conexión/);
});
