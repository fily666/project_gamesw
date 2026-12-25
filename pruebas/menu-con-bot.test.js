// © 2026 FilyRincon. Todos los derechos reservados.
// Buscar gente al azar y terminar jugando con bots: cuándo entran, que una sala de verdad siempre gane si alcanza a llegar, y que los
// carteles sean los mismos con personas y con bots.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, afterEach, before, beforeEach, describe, mock, test } from 'node:test';
import { AVATAR } from '../publico/src/avatar/catalogo.js';
import { llama } from '../publico/src/cuenta/api.js';
import { SUPABASE } from '../publico/src/en-linea/config.js';
import { plazo, tocaConBots } from '../publico/src/en-linea/espera.js';
import { equipoDe, MODOS } from '../publico/src/en-linea/modos.js';
import * as textos from '../publico/src/interfaz/textos.js';
import { azarDe } from './ayudas/red-simulada.js';
import { supabaseSimulado } from './ayudas/supabase-simulado.js';

/* ── Una página de mentira, con lo poco que usa el menú ── */

/** Un lienzo en el que se puede pintar cualquier cosa y no pasa nada. */
const pincel = new Proxy({}, { get: () => () => {}, set: () => true });
class Nodo {
  hijos = []; atributos = {}; oyentes = {}; hidden = false; disabled = false; className = ''; onclick = null;
  constructor(etiqueta) { this.etiqueta = etiqueta; }
  append(...hijos) { this.hijos.push(...hijos); }
  replaceChildren(...hijos) { this.hijos = hijos; }
  setAttribute(clave, valor) { this.atributos[clave] = valor; }
  addEventListener(que, oye) { (this.oyentes[que] ??= []).push(oye); }
  get textContent() { return this.hijos.map(h => h instanceof Nodo ? h.textContent : String(h)).join(' '); }
  set textContent(texto) { this.hijos = [texto]; }
  getContext() { return pincel; }
  click() { const e = { currentTarget: this, target: this }; for (const oye of this.oyentes.click ?? []) oye(e); this.onclick?.(e); }
  todos(etiqueta) { return this.hijos.filter(h => h instanceof Nodo).flatMap(h => [...h.etiqueta === etiqueta ? [h] : [], ...h.todos(etiqueta)]); }
}
const pagina = Object.assign(new Nodo('document'), { createElement: e => new Nodo(e), createElementNS: (_, e) => new Nodo(e), getElementById: () => new Nodo('div'), removeEventListener() {}, conFoco: true, hasFocus() { return this.conFoco; } });
function oculta(si) { pagina.hidden = si; for (const oye of pagina.oyentes.visibilitychange ?? []) oye(); }

const direcciones = [], memoria = [], { WebSocket: deRed } = globalThis;
const DE_MENTIRA = {
  document: pagina, location: { pathname: '/', origin: 'http://prueba', search: '' }, history: { replaceState: (_, __, a) => direcciones.push(a) },
  matchMedia: () => ({ matches: false, addEventListener() {} }), Image: class extends Nodo { constructor() { super('img'); } },
  WebSocket: class { send() {} close() {} },          // nunca termina de conectar
  sessionStorage: { getItem: () => null, setItem: k => memoria.push(k), removeItem() {} },
};
const deAntes = Object.fromEntries(Object.keys(DE_MENTIRA).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)])), supabase = { ...SUPABASE };
for (const [k, value] of Object.entries(DE_MENTIRA)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
// Nunca el Supabase de verdad.
Object.assign(SUPABASE, { url: 'http://127.0.0.1:9', clave: 'prueba' });
after(() => {
  Object.assign(SUPABASE, supabase);
  for (const [k, d] of Object.entries(deAntes)) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
});

const { crearMenu } = await import('../publico/src/en-linea/menu.js');
const { salaConBots } = await import('../publico/src/en-linea/sala-con-bots.js');
const { NIVELES, PISTAS } = await import('../publico/src/niveles/index.js');

/* ── El juego, con el reloj en la mano ── */

const SOLO = { esperan: 1, buscan: { pareja: 1 } }, SALA = { sala: 'K7QM', puesto: 1, cuantos: 2, nivel: 1, suerte: 5 };
const falla = codigo => Object.assign(new Error(codigo), { codigo });
const descansa = setTimeout;                         // el de verdad, para lo que pasa por la red
/** `responde(modo, segundo, quien)` es lo que contesta la fila: un objeto, un error, o { tarda, r }. Con `suerte` siempre en .5 el plazo es de 40 s. */
let responde, suerte, juego, abiertos;
beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1.8e12 });
  direcciones.length = memoria.length = 0;
  responde = () => SOLO;
  suerte = () => .5;
  abiertos = [];
  juego = abreJuego();
});
afterEach(async () => {
  for (const j of abiertos) j.menu.sale();
  await pasan(3);
  mock.timers.reset(); pagina.hidden = false; pagina.conFoco = true; pagina.oyentes = {};
  for (const c of abiertos.flatMap(j => j.carteles)) assert.doesNotMatch(leido(c), /\bbots?\b/i);
});
/** Todo lo que se lee en un cartel. */
const leido = ({ titulo, texto = '', extra = [], botones }) => [titulo, texto, ...extra.map(e => e.textContent), ...botones.map(b => b.texto)].join(' | ');

function abreJuego(nombre = 'Ana', amigos = []) {
  const j = { carteles: [], pedidos: [], partidas: [], elegidos: [], frases: [], avisos: [], dichos: [], salidas: 0, pausas: 0, desde: Date.now() };
  j.seg = () => (Date.now() - j.desde) / 1000;
  const cuenta = {
    activa: false, yo: { nombre, avatar: AVATAR, id: null, niveles: { [NIVELES[0].id]: { n: 1, t: 300 }, [PISTAS[2].id]: { n: 1, t: 88 } } },
    async empareja({ ficha, modo }) {
      j.pedidos.push({ ficha, modo, a: j.seg() });
      if (!modo) return {};
      const dado = responde(modo, j.seg(), nombre), { tarda = .05, r = dado } = dado;
      await new Promise(listo => setTimeout(listo, tarda * 1000));
      if (r instanceof Error) throw r;
      return { ...r };
    },
  };
  j.yo = cuenta.yo;
  j.menu = crearMenu({
    cuenta, amigos: { todos: { amigos, lista: true } }, muestra: c => j.carteles.push({ ...c, a: j.seg() }), avisa: (...a) => j.avisos.push(a),
    alDecir: (...a) => j.dichos.push(a), alSalir() { j.salidas++; }, suerte: () => suerte(),
    usa(p) {
      j.partidas.push(p);
      if (p.conBot && !j.deVerdad) Object.assign(p, { elige: n => j.elegidos.push({ nivel: n, a: j.seg() }), oye: n => j.frases.push(n), pausa: () => { j.pausas++; } });
    },
  });
  /** Como quien juega: «Juego al azar» y el botón de ese modo. */
  j.busca = modo => { j.menu.eligeAzar(); j.cartel().extra[0].todos('button').find(b => b.atributos['data-modo'] === modo).click(); };
  j.cartel = () => j.carteles.at(-1);
  j.boton = texto => { const b = j.cartel().botones.find(b => b.texto === texto); assert.ok(b, `falta «${texto}» en ${j.cartel().botones.map(b => b.texto)}`); return b; };
  /** Lo que dice debajo del dibujo mientras se busca. */
  j.dice = () => j.cartel().extra[0].todos('p')[0].textContent;
  j.conBots = () => j.partidas.filter(p => p.conBot);
  j.preguntas = () => j.pedidos.filter(p => p.modo);
  j.despedidas = () => j.pedidos.filter(p => !p.modo);
  abiertos.push(j);
  return j;
}
/** Pasa el tiempo de a poco, para que lo pendiente alcance a ocurrir en orden. */
async function pasan(segundos) {
  for (let ms = Math.round(segundos * 1000); ms > 0; ms -= 50) { mock.timers.tick(Math.min(50, ms)); await new Promise(setImmediate); }
}
const cerca = (a, b, holgura = .2) => assert.ok(Math.abs(a - b) <= holgura, `${a} no está cerca de ${b}`);

/* ── La decisión sola ── */

describe('cuándo entran los bots', () => {
  test('el plazo cae siempre entre 36 y 44 segundos, o entre 56 y 64 si ya hay alguien esperando', () => {
    const azar = azarDe(7), salen = esperan => Array.from({ length: 5000 }, () => plazo(esperan, azar()));
    for (const [esperan, a, b] of [[1, 36, 44], [2, 56, 64], [3, 56, 64]]) {
      const van = salen(esperan);
      assert.ok(Math.min(...van) >= a && Math.max(...van) <= b);
      assert.ok(Math.min(...van) < a + .1 && Math.max(...van) > b - .1, 'y sale de todo');
    }
  });
  test('entran cuando se cumple, no antes', () => {
    assert.deepEqual([0, 39.9, 40, 300].map(van => tocaConBots({ van, esperan: 1, suerte: .5 })), [false, false, true, true]);
    assert.deepEqual([40, 59.9, 60].map(van => tocaConBots({ van, esperan: 2, suerte: .5 })), [false, false, true]);
  });
  test('con la pestaña oculta nunca entran', () => assert.ok([10, 40, 900].every(van => !tocaConBots({ van, esperan: 1, suerte: 0, oculta: true }))));
  test('una respuesta que viene en camino se espera un momento, no para siempre', () => {
    assert.deepEqual([0, 3.9, 4, 12].map(callada => tocaConBots({ van: 41, esperan: 1, suerte: .5, callada })), [false, false, true, true]);
  });
});

/* ── Buscando ── */

describe('mientras se busca', () => {
  test('a los 40 segundos, sin tocar nada, se deja la fila y empieza la partida', async () => {
    juego.busca('pareja');
    assert.deepEqual(juego.cartel().botones.map(b => b.texto), ['Cancelar']);
    assert.ok(juego.cartel().extra[0].todos('button').every(b => b.hidden), 'no hay nada que escoger');
    await pasan(39.5);
    assert.equal(juego.conBots().length, 0, 'a los 39,5 s todavía se busca');
    await pasan(1);
    assert.equal(juego.conBots().length, 1);
    const [adios] = juego.despedidas();
    assert.equal(juego.despedidas().length, 1);
    assert.equal(adios.ficha, juego.pedidos[0].ficha);
    cerca(juego.carteles.find(c => c.titulo === textos.ENCONTRAMOS.titulo).a, 40);
    assert.equal(juego.elegidos.length, 0, 'un momento para ver con quién toca');
    await pasan(3);
    assert.equal(juego.elegidos[0].nivel, NIVELES[1], 'el primer nivel sin ganar');
    const antes = juego.pedidos.length;
    await pasan(20);
    assert.deepEqual([juego.pedidos.length, juego.conBots().length, juego.elegidos.length], [antes, 1, 1], 'ya no se pregunta más');
    assert.deepEqual([direcciones, memoria], [[], []], 'no toca la dirección ni la memoria de sesión');
  });
  test('cada búsqueda sortea su plazo una sola vez', async () => {
    for (const [sorteo, a] of [[0, 36], [.25, 38], [.999, 44]]) {
      let sorteos = 0;
      suerte = () => sorteos++ ? 1 - sorteo : sorteo;
      juego.busca('pareja');
      const { a: desde } = juego.cartel(), hubo = juego.conBots().length;
      await pasan(a - .3); assert.deepEqual([juego.conBots().length, sorteos], [hubo, 1]);
      suerte = () => .5;
      await pasan(.8); assert.equal(juego.conBots().length, hubo + 1);
      cerca(juego.preguntas().at(-1).a - desde, a, .1);
    }
  });
  test('lo que dice mientras tanto', async () => {
    responde = () => ({ esperan: 1, buscan: { trio: 1 } });
    juego.busca('trio');
    await pasan(19.5); assert.equal(juego.dice(), 'Esto puede tardar un poco.');
    await pasan(1); assert.equal(juego.dice(), 'Todavía no hay nadie más buscando. Espera un momento: la partida empieza sola.');
    responde = () => ({ esperan: 2, buscan: { trio: 2 } });
    await pasan(2.5); assert.equal(juego.dice(), 'Ya hay 2 de 3. Falta 1.');
  });
  test('si la gente está en otro modo, no dice que no hay nadie', async () => {
    responde = () => ({ esperan: 1, buscan: { pareja: 1, carrera: 3 } });
    juego.busca('pareja');
    const dice = new Set();
    for (let k = 0; k < 60; k++) { await pasan(.5); dice.add(juego.dice()); }
    assert.deepEqual([...dice], ['Esto puede tardar un poco.', 'Espera un momento: la partida empieza sola.']);
    assert.equal(juego.cartel().extra[0].todos('button')[0].textContent, 'Hay 3 en «Carrera 2 contra 2»: ir');
  });
  test('si está en otra ventana, aunque el juego se vea, la partida empieza en pausa', async () => {
    juego.busca('pareja');
    pagina.conFoco = false;
    await pasan(44);
    assert.deepEqual([juego.elegidos.length, juego.pausas], [1, 1]);
  });

  test('si ya hay alguien esperando, entran a los 60 s', async () => {
    responde = () => ({ esperan: 2, buscan: { grupo: 2 } });
    juego.busca('grupo');
    await pasan(59.5); assert.equal(juego.conBots().length, 0);
    await pasan(1); assert.equal(juego.conBots().length, 1);
  });
  test('si esa persona se va, no hay que esperar hasta los 60', async () => {
    responde = (_, a) => a < 45 ? { esperan: 2, buscan: {} } : SOLO;
    juego.busca('trio');
    await pasan(44); assert.equal(juego.conBots().length, 0);
    await pasan(4); assert.equal(juego.conBots().length, 1);
  });

  test('cambiar de modo deja una sola búsqueda, con su propio tiempo', async () => {
    responde = modo => modo === 'pareja' ? { esperan: 1, buscan: { pareja: 1, carrera: 2 } } : { esperan: 3, buscan: { carrera: 3 } };
    juego.busca('pareja');
    await pasan(39);
    juego.cartel().extra[0].todos('button').find(b => b.textContent === 'Hay 2 en «Carrera 2 contra 2»: ir').click();
    await pasan(10);
    assert.equal(juego.conBots().length, 0);
    assert.equal(juego.despedidas()[0].ficha, juego.pedidos[0].ficha);
    assert.equal(new Set(juego.pedidos.filter(p => p.modo === 'carrera').map(p => p.ficha)).size, 1);
    await pasan(51);
    assert.equal(juego.conBots().length, 1);
    assert.equal(juego.conBots()[0].carrera, true);
  });
});

/* ── Todo pasa justo a los 40 segundos ── */

describe('una sala de verdad', () => {
  const real = () => { assert.equal(juego.conBots().length, 0); assert.equal(juego.cartel().titulo, '¡A jugar!'); assert.equal(juego.despedidas().length, 0); };
  test('gana si llega con la última pregunta, que sale justo a los 40', async () => {
    responde = (_, a) => a >= 39.9 ? SALA : SOLO;
    juego.busca('pareja');
    await pasan(40.5);
    cerca(juego.pedidos.at(-1).a, 40, .1);
    real();
    await pasan(1); real();
  });
  test('gana aunque esa respuesta se demore un poco', async () => {
    responde = (_, a) => a >= 37.9 ? { tarda: 3.5, r: SALA } : SOLO;
    juego.busca('pareja');
    await pasan(40.6);
    assert.equal(juego.conBots().length, 0);
    await pasan(2.5); real();
  });
  test('si la otra persona no alcanza a entrar, la búsqueda sigue donde iba y con el mismo plazo', async () => {
    let sorteos = 0;
    suerte = () => sorteos++ ? .999 : 0;
    responde = (_, a) => a >= 33 && a < 35 ? SALA : SOLO;
    juego.busca('pareja');
    // La conexión no abre en la prueba: es lo mismo que ver que la otra persona no llega.
    await pasan(35);
    assert.equal(juego.cartel().titulo, '¡A jugar!');
    for (let k = 0; juego.cartel().titulo === '¡A jugar!' && k < 60; k++) await pasan(.5);
    const { titulo, a, botones } = juego.cartel(), antes = juego.preguntas().length;
    assert.deepEqual([titulo, botones.map(b => b.texto)], ['Buscando con quién jugar', ['Cancelar']], 'sin cartel de error');
    await pasan(5.7);
    assert.equal(juego.conBots().length, 0);
    assert.ok(juego.preguntas().length - antes >= 2, 'pregunta otra vez antes de los bots');
    await pasan(.8);
    assert.equal(juego.conBots().length, 1, `llevaba 30 de 36 a los ${a} s`);
  });
  test('si dos salas seguidas no abren, la falla es de esta conexión: se deja la fila tranquila hasta el plazo', async () => {
    responde = () => SALA;
    juego.busca('pareja');
    await pasan(70);
    assert.equal(juego.preguntas().length, 2);
    assert.equal(juego.conBots().length, 1);
  });
  test('si la red no contesta, los bots entran igual, y lo que llegue tarde ya no cuenta', async () => {
    responde = (_, a) => a >= 37.9 ? { tarda: 11, r: SALA } : SOLO;
    juego.busca('pareja');
    await pasan(43);
    assert.equal(juego.conBots().length, 1);
    await pasan(12);
    assert.deepEqual([juego.elegidos.length, juego.partidas.length], [1, 1]);
  });
});

describe('cancelar', () => {
  test('con la última pregunta en camino: no entra nadie, y se vuelve a salir de la fila por si la pregunta llegó después', async () => {
    responde = (_, a) => a >= 39.9 ? { tarda: 1, r: SOLO } : SOLO;
    juego.busca('pareja');
    await pasan(40.3);
    juego.boton('Cancelar').al();
    const carteles = juego.carteles.length;
    await pasan(10);
    assert.deepEqual([juego.conBots().length, juego.carteles.length, juego.salidas], [0, carteles, 1]);
    assert.deepEqual(juego.despedidas().map(p => p.ficha), Array(2).fill(juego.pedidos[0].ficha));
  });
  test('cuando ya se ve con quién toca: la partida no empieza, ni sale nadie más', async () => {
    juego.busca('pareja');
    await pasan(40.5);
    let detenida = false;
    juego.conBots()[0].detiene = () => { detenida = true; };
    juego.boton('Salir').al();
    const carteles = juego.carteles.length;
    await pasan(5);
    assert.deepEqual([juego.elegidos.length, juego.salidas, detenida, juego.menu.otras.length, juego.carteles.length], [0, 1, true, 0, carteles]);
  });
});

test('con la pestaña oculta sigue buscando, y al volver pregunta otra vez antes de que entren los bots', async () => {
  juego.busca('pareja');
  await pasan(20);
  oculta(true);
  await pasan(60.7);
  assert.equal(juego.conBots().length, 0);
  assert.ok(juego.pedidos.at(-1).a > 77, 'no dejó de preguntar');
  const antes = juego.pedidos.length;
  oculta(false);
  await pasan(.3);
  assert.deepEqual([juego.pedidos.length - antes, juego.conBots().length], [2, 1], 'la última pregunta y la despedida');
});
test('al volver a la pestaña, una sala de verdad también gana', async () => {
  juego.busca('pareja');
  oculta(true);
  await pasan(90.7);
  responde = () => ({ tarda: 2, r: SALA });
  oculta(false);
  await pasan(3);
  assert.equal(juego.conBots().length, 0);
  assert.equal(juego.cartel().titulo, '¡A jugar!');
});

/* ── Cuando falla la búsqueda ── */

describe('si la búsqueda falla no hay cartel de error', () => {
  const SIN_SABER = 'Espera un momento: la partida empieza sola.';
  /** Busca hasta que entren los bots y devuelve lo que se fue leyendo debajo del dibujo. */
  async function hastaLosBots(modo = 'pareja') {
    const lee = new Set(), { length } = juego.carteles;
    juego.busca(modo);
    for (let k = 0; k < 82 && !juego.conBots().length; k++) { lee.add(juego.dice()); await pasan(.5); }
    assert.equal(juego.conBots().length, 1);
    cerca(juego.cartel().a, 40, .6);
    assert.deepEqual(juego.carteles.slice(length + 1).map(c => c.titulo), ['Buscando con quién jugar', '¡A jugar!']);
    return [...lee];
  }
  test('sin conexión se sigue intentando, y se dice', async () => {
    responde = () => falla('sin-red');
    assert.deepEqual(await hastaLosBots(), ['Esto puede tardar un poco.', 'Sin conexión. Reintentando…']);
    assert.ok(juego.preguntas().length >= 19);
  });
  test('si el servidor pide calma, se pregunta mucho menos', async () => {
    responde = () => falla('espera');
    assert.deepEqual(await hastaLosBots('carrera'), ['Esto puede tardar un poco.', SIN_SABER], 'no dice que no hay nadie, porque no se sabe');
    const son = juego.preguntas().map(p => p.a);
    assert.ok(son.length <= 8, `${son.length} preguntas`);
    // La fila olvida a quien lleva 7 segundos sin preguntar, y a otra persona le podría tocar justo con ella.
    son.slice(1).forEach((a, k) => assert.ok(a - son[k] < 6.5, `entre ${son[k]} y ${a}`));
    cerca(son.at(-1), 40, .1);
  });
  test('cuando deja de pedir calma, todo sigue como siempre', async () => {
    responde = (_, a) => a < 1 ? falla('espera') : a < 25 ? SOLO : SALA;
    juego.busca('pareja');
    await pasan(27);
    assert.deepEqual([juego.preguntas().length > 5, juego.cartel().titulo, juego.conBots().length], [true, '¡A jugar!', 0]);
  });
  test('si no hay con qué emparejar, se pregunta una sola vez y ni siquiera se despide', async () => {
    responde = () => falla('sin-cuentas');
    assert.deepEqual(await hastaLosBots('grupo'), ['Esto puede tardar un poco.', SIN_SABER]);
    assert.equal(juego.pedidos.length, 1);
  });
  test('sin configurar es lo mismo: ni sale a la red', async () => {
    const { url } = SUPABASE, { fetch } = globalThis;
    let pedidos = 0;
    try {
      SUPABASE.url = ''; globalThis.fetch = () => { pedidos++; };
      const error = await llama('lm_empareja').catch(e => e);
      assert.deepEqual([error.codigo, pedidos], ['sin-cuentas', 0]);
      responde = () => error;
      await hastaLosBots();
    } finally { SUPABASE.url = url; globalThis.fetch = fetch; }
  });
  test('un corte corto no reinicia el tiempo', async () => {
    responde = (_, a) => a > 20 && a < 25 ? falla('sin-red') : SOLO;
    juego.busca('pareja');
    await pasan(39.5); assert.equal(juego.conBots().length, 0);
    await pasan(1); assert.equal(juego.conBots().length, 1);
  });
  test('si se cae justo al final, los bots no esperan más intentos', async () => {
    responde = (_, a) => a > 39 ? falla('sin-red') : SOLO;
    juego.busca('pareja');
    await pasan(41);
    assert.equal(juego.conBots().length, 1);
  });
  test('con la pestaña oculta tampoco entran, aunque ya no se pregunte', async () => {
    responde = () => falla('sin-cuentas');
    juego.busca('pareja');
    oculta(true);
    await pasan(60); assert.equal(juego.conBots().length, 0);
    oculta(false);
    await pasan(.6); assert.equal(juego.conBots().length, 1);
  });
  test('las salas de amigos sí conservan su cartel', async () => {
    const { url } = SUPABASE;
    SUPABASE.url = '';
    juego.menu.crea(null);
    assert.deepEqual([juego.cartel().titulo, juego.cartel().botones.map(b => b.texto)], ['No se pudo abrir la sala', ['Reintentar', 'Volver']]);
    juego.menu.pideCodigo();
    assert.equal(juego.cartel().texto, textos.ERRORES['sin-configurar']);
    SUPABASE.url = url;
  });
});

/* ── La sala de mentira ── */

describe('la sala con bots', () => {
  for (const [modo, { cupo }] of Object.entries(MODOS)) test(`en «${modo}» cada puesto queda con alguien, y el de la persona cambia`, () => {
    const vistos = new Set();
    for (let k = 0; k < 40; k++) {
      const s = salaConBots({ modo, partida: () => null, suerte: () => (k + .5) / 40 });
      vistos.add(s.puesto);
      assert.deepEqual([s.puesto, ...s.presentes.map(b => b.puesto)].sort(), Array.from({ length: cupo }, (_, p) => p));
      assert.equal(new Set(s.presentes.map(b => b.nombre)).size, cupo - 1, 'sin repetir');
      for (const b of s.presentes) { assert.ok(b.nombre && b.avatar && b.id === null); assert.equal(s.quien(b.puesto), b); }
      assert.equal(s.juegan.length, modo === 'carrera' ? 1 : cupo - 1);
      assert.ok(modo !== 'carrera' || s.juegan.every(b => equipoDe(b.puesto) === equipoDe(s.puesto)));
      assert.deepEqual([s.modo, s.codigo, s.llegando], [modo, '', []]);
    }
    assert.deepEqual([...vistos].sort(), modo === 'carrera' ? [0, 1] : Array.from({ length: cupo }, (_, p) => p));
  });
  test('nadie se llama como quien juega, ni como alguien de su lista de amigos', async () => {
    const primeros = Array.from({ length: 20 }, () => salaConBots({ modo: 'pareja', partida: () => null, suerte: () => 0 }).presentes[0].nombre);
    // Con esa suerte, los que ya salieron hace rato vuelven a salir primero. Así se sabe cuáles tocarían.
    const [yo, ...amigos] = primeros, j = abreJuego(yo.toUpperCase(), amigos.map(nombre => ({ id: 1, nombre })));
    suerte = () => 0;
    for (let k = 0; k < 12; k++) {
      j.busca('grupo');
      await pasan(37);
      for (const { nombre } of j.menu.otras) assert.ok(!primeros.includes(nombre), nombre);
    }
  });
  test('las frases le llegan a la partida, y las de los bots salen por donde salen las de una persona', async () => {
    juego.busca('pareja');
    await pasan(44);
    juego.menu.dice(3);
    assert.deepEqual(juego.frases, [3]);
    const [otra] = juego.menu.otras;
    assert.equal(juego.menu.nombreDe(otra.puesto), otra.nombre);
    assert.ok(juego.menu.completa());
  });
});

test('lo que dice un bot sale por donde sale lo que dice una persona, y «¡Ven!» también, aunque sea la frase 0', async () => {
  juego.deVerdad = true;
  juego.yo.niveles = {};                                // el primer nivel: ahí al bot le hace falta la otra fruta desde el comienzo
  juego.busca('pareja');
  await pasan(44);
  const [p] = juego.conBots();
  for (let k = 0; k < 100 && !p.jugando; k++) await new Promise(listo => descansa(listo, 20));       // las rutas se leen del disco
  assert.ok(p.jugando);
  // Nadie la mueve, así que el bot termina por llamarla.
  for (let t = 0; t < 180 && !juego.dichos.some(([, n]) => n === 0); t += .1) p.avanza(.1);
  for (const [puesto, n] of juego.dichos) assert.ok(puesto === juego.menu.otras[0].puesto && typeof textos.FRASES[n] === 'string', `${puesto} ${n}`);
  assert.ok(juego.dichos.some(([, n]) => n === 0), `dijo ${juego.dichos}`);
  assert.ok(!juego.avisos.some(([que]) => que === 'dice'), 'main.js no tiene que distinguirlo');
});

/* ── Igual con personas que con bots ── */

describe('con personas de verdad', () => {
  let supabase;
  before(async () => { supabase = await supabaseSimulado(); });
  after(() => supabase.cierra());
  beforeEach(() => { globalThis.WebSocket = deRed; SUPABASE.url = supabase.url; });
  afterEach(() => { globalThis.WebSocket = DE_MENTIRA.WebSocket; SUPABASE.url = 'http://127.0.0.1:9'; });

  /** Aquí hay red de por medio: el reloj avanza despacio, para que alcance a llegar. */
  async function hasta(listo, que) {
    for (let k = 0; !listo(); k++) { assert.ok(k < 400, `no pasó: ${que}`); mock.timers.tick(50); await new Promise(sigue => descansa(sigue, 4)); }
  }
  const empezo = j => j.avisos.some(([que]) => que === 'juega');
  /** La fila juntó a Ana con Beto, y ya están jugando. */
  async function pareja(sala = 'K7QM') {
    const beto = abreJuego('Beto');
    responde = (_, __, quien) => ({ ...SALA, sala, puesto: quien === 'Ana' ? 0 : 1 });
    juego.busca('pareja'); beto.busca('pareja');
    await hasta(() => empezo(juego) && empezo(beto), 'empezar a jugar');
    return beto;
  }
  /** Todo lo que se puede ver de un nodo, menos la cara del avatar. */
  const pinta = n => n instanceof Nodo ? [n.etiqueta, n.className, n.className.includes('avatar') ? '' : { ...n.atributos }, ...n.hijos.map(pinta)] : n;
  /** Los carteles desde que se encontró con quién, sin los que salen repetidos. `otra` es el nombre que cambia. */
  function vistos(j, otra) {
    const van = j.carteles.slice(j.carteles.findIndex(c => c.titulo === '¡A jugar!')).map(({ a, extra = [], botones, ...c }) => JSON.stringify([c, extra.map(pinta), botones.map(b => [b.texto, b.suave])]).replaceAll(otra, 'X'));
    return van.filter((c, i) => c !== van[i - 1]);
  }

  test('el cartel es el mismo, letra por letra, y aparecen después de un momento', async () => {
    await pareja();
    const personas = vistos(juego, 'Beto'), j = abreJuego('Ana');
    responde = () => SOLO; suerte = () => .3;             // con esta también le toca el puesto 0
    j.busca('pareja');
    await pasan(43);
    assert.equal(j.conBots().length, 1);
    assert.deepEqual(vistos(j, j.menu.otras[0].nombre), personas);
    assert.equal(personas.length, 2, 'primero el cartel, y después quiénes están');
  });
  test('en un grupo de bots no aparecen todos a la vez', async () => {
    suerte = azarDe(4);
    juego.busca('grupo');
    await pasan(50);
    const cuantos = juego.carteles.filter(c => c.titulo === '¡A jugar!').map(c => [c.a, c.extra?.[0]?.todos('li').length ?? 0]);
    assert.deepEqual(cuantos.map(([, n]) => n), [0, 2, 3, 4]);
    assert.equal(new Set(cuantos.map(([a]) => a)).size, 4);
    const frutas = juego.cartel().extra[0].todos('small').map(n => n.textContent);
    assert.deepEqual(frutas, textos.NOMBRES);
    for (const c of juego.carteles.filter(c => c.extra?.[0]?.todos('li').length)) assert.ok(c.extra[0].todos('li').some(li => li.textContent.includes('Tú')));
  });
  test('una frase llega, también la 0', async () => {
    const beto = await pareja();
    juego.menu.dice(0);
    await hasta(() => beto.dichos.length, 'oír la frase');
    assert.deepEqual(beto.dichos, [[0, 0]]);
  });
  test('«Buscar otra partida» sale con personas, y a la otra le avisa igual que Salir', async () => {
    const finales = [];
    for (const [sala, como] of [['BCDF', () => juego.menu.otraPartida[0].al()], ['GHJK', () => juego.menu.sale()]]) {
      juego = abreJuego('Ana');
      const beto = await pareja(sala);
      assert.deepEqual([juego, beto].map(j => j.menu.otraPartida.map(b => b.texto)), [['Buscar otra partida'], ['Buscar otra partida']]);
      const { length } = beto.carteles;
      responde = () => SOLO;
      direcciones.length = 0;
      como();
      await hasta(() => beto.carteles.length > length, 'enterarse');
      assert.deepEqual([beto.menu.otras.length, direcciones[0]], [0, '/'], 'recargar no lleva a la sala vieja');
      finales.push(beto.carteles.slice(length).map(c => leido(c) + c.codigo));
      assert.equal(juego.cartel().titulo, finales.length === 1 ? 'Buscando con quién jugar' : '¡A jugar!');
    }
    assert.deepEqual(finales[0], finales[1]);
  });
  test('también sale con bots, y vuelve a la fila en el mismo modo', async () => {
    juego.busca('trio');
    await pasan(44);
    const [otra] = juego.menu.otraPartida, antes = juego.preguntas();
    assert.equal(otra.texto, 'Buscar otra partida');
    otra.al();
    await pasan(1);
    const nueva = juego.preguntas().at(-1);
    assert.deepEqual([juego.cartel().titulo, nueva.modo, antes.some(p => p.ficha === nueva.ficha), juego.menu.otras.length], ['Buscando con quién jugar', 'trio', false, 0]);
  });
  test('en una sala de amigos no sale', async () => {
    juego.menu.crea(null);
    await hasta(() => juego.cartel().codigo, 'abrir la sala');
    assert.deepEqual([juego.menu.alAzar, juego.menu.otraPartida], ['', []]);
  });
  test('si alguien recarga la página y vuelve a entrar, sigue siendo una partida al azar', async () => {
    const guardado = {}, { sessionStorage: antes } = globalThis;
    globalThis.sessionStorage = { getItem: k => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = v; }, removeItem: k => { delete guardado[k]; } };
    try {
      const beto = await pareja('MNPQ');
      juego.menu.sale(); beto.menu.sale();
      for (const [codigo, modo] of [['QRST', ''], ['MNPQ', 'pareja']]) {
        juego = abreJuego('Ana');                   // la página otra vez: solo se acuerda de lo guardado
        juego.menu.entra(codigo);
        await hasta(() => juego.partidas.length, 'entrar');
        assert.deepEqual([juego.menu.alAzar, juego.menu.otraPartida.length], [modo, modo ? 1 : 0], codigo);
      }
    } finally { globalThis.sessionStorage = antes; }
  });
});

/* ── Los textos ── */

// La excepción es aviso-legal.js, que está para decirlo.
test('ningún texto del juego nombra a un bot, ni promete que alguien es una persona', () => {
  const carpeta = new URL('../publico/src/', import.meta.url), dichos = [];
  const abre = de => readdirSync(new URL(de, carpeta), { withFileTypes: true }).flatMap(d => d.isDirectory() ? abre(`${de}${d.name}/`) : d.name.endsWith('.js') && !/^(rutas-datos|aviso-legal)\.js$/.test(d.name) ? [de + d.name] : []);
  for (const archivo of abre('./')) {
    const codigo = readFileSync(new URL(archivo, carpeta), 'utf8').replace(/^\s*(\/\/|\/?\*).*$/gm, '').replace(/ \/\/ .*$/gm, '');
    for (const [, , texto] of codigo.matchAll(/(['`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) if (/\bbots?\b/i.test(texto) && !/^\.\.?\//.test(texto)) dichos.push(`${archivo}: ${texto}`);
  }
  assert.deepEqual(dichos, []);
  const { AL_AZAR, BUSCANDO, ENCONTRAMOS, SIN_RUTAS } = textos;
  const [, letrero] = readFileSync(new URL('lobby/inicio.js', carpeta), 'utf8').match(/'Juego al azar', '([^']+)'/);
  assert.doesNotMatch(JSON.stringify([letrero, AL_AZAR, BUSCANDO, ENCONTRAMOS, SIN_RUTAS, ...[0, 1, 2, 3].flatMap(n => [0, 30].map(s => textos.cuantasBuscan(n, 4, s)))]), /persona|gente|alguien/i);
});

test('la burbuja deja el lienzo como estaba, y no pinta nada si no se ve', async () => {
  const { burbuja } = await import('../publico/src/dibujo/burbuja.js');
  const pinta = (cuanto, como) => {
    let abiertos = 0, trazos = 0;
    burbuja(new Proxy({}, { get: (_, que) => () => { if (que === 'save') abiertos++; if (que === 'restore') abiertos--; trazos += que === 'fill' || que === 'stroke'; }, set: () => true }), 100, 100, cuanto, 1, como);
    assert.equal(abiertos, 0);
    return trazos;
  };
  assert.deepEqual([pinta(0), pinta(undefined)], [0, 0]);
  assert.ok(pinta(1) > 5);
  assert.ok(pinta(.5, { revienta: true }) > pinta(.5), 'al irse salta en gotas');
  assert.equal(pinta(.5, { revienta: true, quieta: true }), pinta(.5), 'con menos movimiento, solo se apaga');
});
