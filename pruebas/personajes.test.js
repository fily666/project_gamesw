// © 2026 FilyRincon. Todos los derechos reservados.
// Los nombres y los avatares de los bots: que quepan, que existan, que no se repitan y que se parezcan a los de la gente.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avatarBueno, CAPAS, precio } from '../publico/src/avatar/catalogo.js';
import { APODOS, escogeBots } from '../publico/src/bot/personajes.js';
import { NOMBRES } from '../publico/src/interfaz/textos.js';
import { limpiaNombre } from '../publico/src/perfil.js';
import { azarDe } from './ayudas/red-simulada.js';

const letras = nombre => nombre.normalize('NFD').replace(/\P{L}/gu, '').toLowerCase();
const cuesta = avatar => Object.entries(avatar).reduce((suma, [capa, p]) => suma + precio(capa, p), 0);
const puestas = ({ gorro, gafas, marco }) => [gorro, gafas, marco].filter(Boolean).length;
const muchos = (partidas, azar = azarDe(5)) => Array.from({ length: partidas }, () => escogeBots(3, azar));

test('los nombres los aceptaría la inscripción, y no hay dos que suenen igual', () => {
  assert.ok(APODOS.length >= 80, `${APODOS.length}`);
  for (const a of APODOS) assert.ok(limpiaNombre(a) === a && letras(a).length > 1, a);
  assert.equal(new Set(APODOS.map(letras)).size, APODOS.length);
});

test('son apodos sueltos: ni nombre y apellido, ni frutas, ni palabras del juego, ni la edad de un niño', () => {
  const ajenos = [...NOMBRES, ...Object.values(CAPAS.fruta.piezas).map(([n]) => n), 'bot', 'robot', 'invitado', 'tú', 'salpicón'].map(letras);
  for (const a of APODOS) {
    assert.ok(!ajenos.includes(letras(a)), a);
    assert.doesNotMatch(a, /\p{Lu}\S* +\p{Lu}/u);
    const n = Number(a.match(/\d+/)?.[0] ?? 100);
    assert.ok(n < 3 || n > 17, a);
  }
});

test('unos van con mayúscula, otros no, y alguno con número', () => {
  const parte = cumple => APODOS.filter(cumple).length / APODOS.length, minuscula = parte(a => /^\p{Ll}/u.test(a)), numero = parte(a => /\d/.test(a));
  assert.ok(minuscula > .25 && minuscula < .6, `${minuscula}`);
  assert.ok(numero > .04 && numero < .2, `${numero}`);
});

test('en una partida no se repiten ni el nombre ni la fruta, aunque el azar dé siempre lo mismo', () => {
  for (const azar of [() => 0, () => .5, () => .99999, azarDe(3), undefined]) for (const n of [1, 2, 3]) {
    const van = escogeBots(n, azar);
    assert.equal(van.length, n);
    for (const que of [b => b.nombre, b => b.avatar.fruta]) assert.equal(new Set(van.map(que)).size, n);
  }
});

test('tampoco se repiten en las partidas que siguen, y con el tiempo salen todos', () => {
  for (const azar of [() => 0, azarDe(11)]) {
    const van = muchos(200, azar).flat().map(b => b.nombre);
    van.forEach((nombre, i) => assert.ok(!van.slice(Math.max(0, i - 36), i).includes(nombre), `${nombre} otra vez, muy pronto`));
  }
  assert.equal(new Set(muchos(1500).flat().map(b => b.nombre)).size, APODOS.length);
});

test('nunca salen los nombres que se piden evitar, se escriban como se escriban', () => {
  const evita = ['ANDRES', 'santi', 'Simon', ' Colibri ', 'Kathe', 'el  Capi', '', undefined, null], no = ['Andrés', 'Santi', 'simón', 'Colibrí', 'kathe22', 'el capi'];
  assert.ok(no.every(a => APODOS.includes(a)));
  const salen = new Set(Array.from({ length: 1500 }, () => escogeBots(3, Math.random, evita)).flat().map(b => b.nombre));
  assert.deepEqual(no.filter(a => salen.has(a)), []);
  assert.equal(salen.size, APODOS.length - no.length);
});

test('los avatares llevan piezas que existen: casi todos, pocas y baratas; alguno, más arreglado', () => {
  const van = muchos(1500).flat().map(b => b.avatar), parte = cumple => van.filter(cumple).length / van.length;
  for (const a of van) assert.deepEqual(a, avatarBueno(a));
  const datos = {
    gratis: parte(a => !cuesta(a)), hasta150: parte(a => cuesta(a) <= 150), caros: parte(a => cuesta(a) >= 600),
    pocas: parte(a => puestas(a) <= 1), frutaGratis: parte(a => !precio('fruta', a.fruta)),
  };
  const dice = JSON.stringify(datos);
  assert.ok(datos.gratis > .25 && datos.gratis < .6, dice);
  assert.ok(datos.hasta150 > .6 && datos.pocas > .7 && datos.frutaGratis > .7, dice);
  assert.ok(datos.caros > .02 && datos.caros < .15, dice);
  // Ninguna pieza se queda sin salir nunca.
  for (const [capa, { piezas }] of Object.entries(CAPAS)) for (const p of Object.keys(piezas)) assert.ok(van.some(a => a[capa] === p), `${capa}: ${p}`);
});

test('cada quien recibe su propio avatar: cambiarlo no daña el de otro', () => {
  const [a] = escogeBots(1, () => 0);
  a.avatar.fruta = 'cambiada';
  assert.ok(muchos(20, () => 0).flat().every(b => b.avatar.fruta !== 'cambiada'));
});
