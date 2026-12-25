// © 2026 FilyRincon. Todos los derechos reservados.
// Los bots juegan los 201 tramos con una persona de mentira. La medición completa, con otras personas y en los dos puestos, es más
// larga y va aparte: node herramientas/mide-bot.js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { huellaDe } from '../herramientas/rutas.js';
import { aplicaBurbuja } from '../publico/src/bot/burbuja.js';
import { crearCerebro } from '../publico/src/bot/cerebro.js';
import { ensaya, copia } from '../publico/src/bot/ensayo.js';
import { HUELLAS, RUTAS } from '../publico/src/bot/rutas-datos.js';
import { cargaRutas, claveDe } from '../publico/src/bot/rutas.js';
import { crearMundo, paso } from '../publico/src/fisica/mundo.js';
import { FRASES } from '../publico/src/interfaz/textos.js';
import { NIVELES, PISTAS } from '../publico/src/niveles/index.js';
import { crearPersona, juegaTramo } from './ayudas/persona.js';

const TODOS = [...NIVELES, ...PISTAS], QUIETA = { izq: false, der: false, salta: false };
const empieza = async (nivel, { tramo = 0, cuantos = 2, fruta = 1, semilla = 1 } = {}) => {
  const mundo = crearMundo(nivel, { cuantos, tramo });
  mundo.estado.fase = 'juega';
  return { mundo, bot: crearCerebro({ nivel, fruta, rutas: await cargaRutas(nivel), semilla }) };
};

test('las rutas salieron de las partidas grabadas de ahora', () => {
  assert.deepEqual(Object.keys(RUTAS), TODOS.map(claveDe));
  const viejas = TODOS.map(claveDe).filter(n => HUELLAS[n] !== huellaDe(n));
  assert.deepEqual(viejas, [], 'quedaron viejas: npm run rutas');
  for (const nivel of TODOS) assert.equal(RUTAS[claveDe(nivel)].length, nivel.tramos.length, claveDe(nivel));
});

test('los datos de las rutas solo se cargan con import(), y nada del bot toca la pantalla ni la red', () => {
  for (const archivo of ['cerebro', 'burbuja', 'ensayo', 'rutas']) {
    const texto = readFileSync(new URL(`../publico/src/bot/${archivo}.js`, import.meta.url), 'utf8');
    assert.doesNotMatch(texto, /^import .*rutas-datos/m, archivo);
    assert.doesNotMatch(texto, /\b(document|window|fetch|localStorage|Math\.random|Date\.now)\b/, archivo);
  }
});

/* ── Con la persona cuidadosa, los 201 tramos ── */

const cuenta = { tramos: 0, burbujas: 0, tandas: 0 }, PARTES = 8;
for (let parte = 0; parte < PARTES; parte++) test(`los bots terminan todos los tramos con una persona cuidadosa (${parte + 1} de ${PARTES})`, async () => {
  for (const nivel of TODOS.filter((_, n) => n % PARTES === parte)) {
    const rutas = await cargaRutas(nivel);
    nivel.tramos.forEach((_, tramo) => {
      const persona = (tramo + nivel.numero) % 2, cual = `${claveDe(nivel)}.${tramo}, la persona es la ${persona}`;
      const r = juegaTramo({ nivel, tramo, rutas, persona });
      assert.ok(r.ok, `${cual}: no se terminó. ${JSON.stringify(r.final)}`);
      assert.equal(r.caeBot, 0, `${cual}: cayó el bot`);
      assert.ok(r.espera < 12, `${cual}: se esperaron ${r.espera.toFixed(1)} s las dos`);
      if (!nivel.carrera && nivel.numero <= 5) assert.equal(r.burbujas, 0, `${cual}: hubo burbuja`);
      cuenta.tramos++; cuenta.burbujas += r.burbujas; cuenta.tandas += r.tandas;
    });
  }
});
test('la burbuja es rara: menos del 5 % de las tandas', () => {
  assert.equal(cuenta.tramos, 201);
  assert.ok(cuenta.burbujas < cuenta.tandas * .05, `${cuenta.burbujas} en ${cuenta.tandas}`);
});

/* ── Otras personas y más bots, en unos cuantos ── */

const algunos = async (casos, opciones) => {
  for (const [clave, tramo, persona, tipo = 'cuidadosa'] of casos) {
    const nivel = TODOS.find(n => claveDe(n) === clave), r = juegaTramo({ nivel, tramo, rutas: await cargaRutas(nivel), persona, tipo, ...opciones });
    assert.ok(r.ok, `${clave}.${tramo} con la persona ${tipo} en ${persona}: ${JSON.stringify(r.final)}`);
    assert.equal(r.caeBot, 0, `${clave}.${tramo} ${tipo}: cayó el bot`);
  }
};
test('también con quien va lento, se adelanta, se para donde no es o hace lo del bot', () => algunos([
  ['nivel-3', 2, 0, 'lenta'], ['nivel-12', 4, 1, 'lenta'], ['nivel-2', 1, 1, 'adelantada'], ['nivel-17', 2, 0, 'adelantada'],
  ['nivel-5', 3, 0, 'corrida'], ['nivel-20', 1, 1, 'corrida'], ['nivel-13', 1, 1, 'papel'], ['nivel-9', 2, 0, 'detras'], ['nivel-1', 2, 1, 'quieta'], ['nivel-8', 2, 1, 'tarda'], ['nivel-20', 2, 1, 'tarda'],
]));
test('con quien se queda quieta un minuto a mitad de tramo, lo que le sirve lo sostiene hasta que vuelva', async () => {
  for (const [clave, tramo] of [['nivel-12', 4], ['nivel-14', 2], ['nivel-30', 2], ['pista-5', 1]]) {        // en el 14 no es para la ruta de ella: ahí no hay que quedarse
    const nivel = TODOS.find(n => claveDe(n) === clave), r = juegaTramo({ nivel, tramo, rutas: await cargaRutas(nivel), persona: 1, tipo: 'quieta' });
    assert.ok(r.ok && !r.caeBot && r.espera < 12, `${clave}.${tramo}: ${r.ok ? '' : 'no se terminó, '}${r.espera.toFixed(1)} s esperándose, ${r.caeBot} caídas del bot`);
  }
});
test('una persona con dos y con tres bots', async () => {
  await algunos([['nivel-1', 2, 0], ['nivel-6', 1, 1], ['nivel-18', 3, 0]], { cuantos: 3 });
  await algunos([['nivel-4', 2, 0], ['nivel-14', 1, 1], ['nivel-24', 0, 2]], { cuantos: 4 });
});

test('dos bots no se quedan esperándose entre ellos, ni caen, si la persona se queda quieta o prefiere ir de última', async () => {
  for (const [clave, tramo, persona, cuantos, tipo, semilla] of [['nivel-28', 2, 0, 4, 'quieta', 2], ['nivel-28', 2, 0, 4, 'quieta', 15], ['nivel-10', 2, 1, 3, 'quieta', 3], ['nivel-22', 1, 1, 4, 'quieta', 3], ['nivel-21', 4, 0, 4, 'lenta', 3]]) {
    const nivel = TODOS.find(n => claveDe(n) === clave), r = juegaTramo({ nivel, tramo, rutas: await cargaRutas(nivel), persona, cuantos, tipo, semilla });
    assert.ok(r.ok && !r.caeBot && r.espera < 12, `${clave}.${tramo} con ${cuantos}, semilla ${semilla}: ${r.ok ? '' : 'no se terminó, '}${r.espera.toFixed(1)} s esperándose, ${r.caeBot} caídas de bots`);
  }
});
test('si la persona todavía está mirando el tramo, los otros tres no pasan flotando', async () => {
  for (const nivel of NIVELES.slice(0, 5)) for (const [tramo] of nivel.tramos.entries()) {
    const r = juegaTramo({ nivel, tramo, rutas: await cargaRutas(nivel), persona: 3, cuantos: 4, tipo: 'tarda', tope: 20 });
    assert.equal(r.burbujas, 0, `${claveDe(nivel)}.${tramo}`);
  }
});

/* ── Lo que promete `decide` ── */

test('decide no cambia el estado, y pide quedarse quieta cuando no se puede jugar', async () => {
  const { mundo, bot } = await empieza(NIVELES[6]), { estado } = mundo;
  for (let n = 0; n < 900; n++) {
    const antes = JSON.stringify(estado), d = bot.decide(estado);
    assert.equal(JSON.stringify(estado), antes);
    assert.deepEqual(Object.keys(d), ['mando', 'burbuja', 'dice']);
    assert.deepEqual(Object.keys(d.mando), ['izq', 'der', 'salta']);
    if (d.burbuja) aplicaBurbuja(mundo, 1, d.burbuja);
    paso(mundo, [QUIETA, d.mando]);
  }
  for (const no of [{ susto: .5 }, { viaje: 1 }, { cuenta: 3 }, { fase: 'gana' }, { fase: 'pausa' }]) {
    const { mundo: otro, bot: b } = await empieza(NIVELES[0]);
    for (let n = 0; n < 200; n++) assert.deepEqual(b.decide(Object.assign(otro.estado, no)), { mando: QUIETA, burbuja: null, dice: null }, JSON.stringify(no));
  }
});

test('se da cuenta sola de que cambió el tramo o de que volvió a empezar', async () => {
  const nivel = NIVELES[1], { mundo, bot } = await empieza(nivel);
  for (let n = 0; n < 300; n++) paso(mundo, [QUIETA, bot.decide(mundo.estado).mando]);
  const otro = crearMundo(nivel, { tramo: 2 }).estado;
  otro.fase = 'juega';
  Object.assign(mundo.estado, otro);
  bot.decide(mundo.estado);
  assert.deepEqual([bot.va.k, bot.va.s, bot.va.plan], [0, 0, false]);
});

test('con la misma semilla hace lo mismo, y con otra no', async () => {
  const juega = async semilla => {
    const { mundo, bot } = await empieza(NIVELES[2], { fruta: 0, semilla }), xs = [];
    for (let n = 0; n < 400; n++) { paso(mundo, [bot.decide(mundo.estado).mando, QUIETA]); xs.push(mundo.estado.frutas[0].x); }
    return xs.join();
  };
  assert.equal(await juega(4), await juega(4));
  assert.notEqual(await juega(4), await juega(9));
});

test('habla poco y con las frases de una persona: nunca dos en menos de 6 segundos, aunque le hablen sin parar', async () => {
  const { mundo, bot } = await empieza(NIVELES[3]), dichos = [];
  for (let n = 0; n < 7200; n++) {
    if (n % 40 === 0) bot.oye((n / 40) % 6);
    const { mando, burbuja, dice } = bot.decide(mundo.estado);
    if (burbuja) aplicaBurbuja(mundo, 1, burbuja);
    if (dice !== null) dichos.push([n, dice]);
    paso(mundo, [QUIETA, mando]);
  }
  assert.ok(dichos.length > 2);
  for (const [, n] of dichos) assert.ok([0, 4, 5].includes(n), `${n}: ${FRASES[n]}`);          // ¡Ven!, ¡Bien! y Perdón
  dichos.slice(1).forEach(([n], k) => assert.ok(n - dichos[k][0] >= 360, `${dichos[k]} y ${n}`));
});

/** Lo que hace en los primeros segundos un bot al que le dicen `frase`: en qué paso salió, y en cuál contestó qué. */
async function contesta(frase, semilla = 1, segundos = 10) {
  const { mundo, bot } = await empieza(NIVELES[0], { semilla }), r = { salio: segundos * 60, dichos: [] };
  if (frase !== null) bot.oye(frase);
  for (let n = 0; n < segundos * 60; n++) {
    const { mando, dice } = bot.decide(mundo.estado);
    if (dice !== null) r.dichos.push([n, dice]);
    if (mando.izq || mando.der || mando.salta) r.salio = Math.min(r.salio, n);
    paso(mundo, [QUIETA, mando]);
  }
  return r;
}
test('¡Espérame! lo detiene unos segundos y ¡Ven! lo pone en camino', async () => {
  const sola = await contesta(null), espera = await contesta(1), ven = await contesta(0);
  assert.ok(espera.salio > 240, `salió en ${espera.salio}`);
  assert.ok(ven.salio <= sola.salio);
  assert.ok(sola.dichos.length < 2, 'si nadie le habla, casi no dice nada');
});
test('contesta a su tiempo y no siempre: entre medio segundo y segundo y medio, cada bot distinto', async () => {
  for (const frase of [0, 1, 4, 5]) {
    const son = [];
    for (let semilla = 1; semilla <= 30; semilla++) son.push(await contesta(frase, semilla, 2.5));
    const tardan = son.flatMap(r => r.dichos.map(([n]) => n));
    assert.ok(son.every(r => r.dichos.length < 2 && r.dichos.every(([, n]) => n === 4)), FRASES[frase]);
    assert.ok(tardan.length >= 10 && tardan.length <= 26, `${FRASES[frase]}: contestaron ${tardan.length} de 30`);
    assert.ok(Math.min(...tardan) >= 30 && Math.max(...tardan) <= 96, `${FRASES[frase]}: ${tardan}`);
    assert.ok(new Set(tardan).size > 6, `${tardan}`);
  }
});
test('cada bot tiene su ritmo: no arrancan a la vez, y unos se toman más tiempo que otros', async () => {
  const salen = [];
  for (let semilla = 1; semilla <= 30; semilla++) salen.push((await contesta(null, semilla)).salio);
  assert.ok(Math.min(...salen) >= 8 && Math.max(...salen) <= 75, `${salen}`);
  assert.ok(new Set(salen).size > 12, `${salen}`);
  // Lo mismo al azar, y otro carácter: cambia lo que se demora, no lo que hace.
  const nivel = NIVELES[0], rutas = await cargaRutas(nivel), media = caracter => {
    let suma = 0;
    for (let semilla = 1; semilla <= 12; semilla++) {
      const { estado } = crearMundo(nivel), bot = crearCerebro({ nivel, fruta: 1, rutas, semilla, caracter });
      estado.fase = 'juega';
      for (let n = 0; n < 90; n++) if (bot.decide(estado).mando.der) { suma += n; break; }
    }
    return suma / 12;
  }, medias = Array.from({ length: 12 }, (_, n) => media(n + 1));
  assert.ok(Math.max(...medias) > Math.min(...medias) * 1.3, `${medias.map(Math.round)}`);
});

/* ── Una persona que hace lo que no está en las rutas ── */

/** Un tramo con el bot y con lo que haga la prueba: `da` es un paso con esas teclas de la persona. */
async function junto(cual, persona, semilla = 14) {
  const [clave, tramo] = cual.split('.'), nivel = TODOS.find(n => claveDe(n) === clave), rutas = await cargaRutas(nivel), bot = 1 - persona;
  const mundo = crearMundo(nivel, { tramo: Number(tramo) }), { estado } = mundo, cerebro = crearCerebro({ nivel, fruta: bot, rutas, semilla });
  estado.fase = 'juega';
  const j = { nivel, rutas, tramo: Number(tramo), estado, ella: estado.frutas[persona], bot: estado.frutas[bot], burbujas: [], dichos: [], salticos: [], cae: 0, pasos: 0, fin: false, dice: n => cerebro.oye(n, persona) };
  j.da = mando => {
    const { mando: suyo, burbuja, dice } = cerebro.decide(estado), mandos = [];
    if (burbuja) { j.burbujas.push(burbuja); aplicaBurbuja(mundo, bot, burbuja); }
    if (dice !== null) j.dichos.push(dice);
    const { x, y, suelo } = estado.frutas[bot];
    if (suyo.salta && suelo && !cerebro.va?.plan) j.salticos.push({ x, y });          // no va para ninguna parte
    mandos[bot] = suyo; mandos[persona] = mando;
    j.cae += paso(mundo, mandos).filter(e => e.tipo === 'cae' && e.fruta === bot).length;
    j.pasos++; j.fin ||= estado.viaje > 0 || estado.fase === 'gana';
  };
  j.quieta = segundos => { for (let n = 0; n < segundos * 60; n++) j.da(QUIETA); };
  j.juega = segundos => { const gente = crearPersona({ nivel, fruta: persona, rutas }); for (let n = 0; n < segundos * 60 && !j.fin; n++) j.da(gente.decide(estado)); return j.fin; };
  j.va = () => cerebro.va;
  j.lejos = () => Math.hypot(j.ella.x - j.bot.x, j.ella.y - j.bot.y);
  return j;
}

test('no le echa la caja encima a quien se metió al hoyo del botón', async () => {
  // En estos la tapaba antes: en unos porque va empujando cuando ella entra, y en otros porque llega después.
  const casos = [['nivel-3.4', 0], ['nivel-7.5', 0], ['nivel-12.3', 0], ['nivel-15.4', 0], ['nivel-17.5', 0], ['nivel-18.1', 1], ['nivel-19.0', 0], ['nivel-23.5', 0], ['nivel-26.3', 1], ['nivel-28.1', 1], ['pista-1.2', 0], ['pista-2.0', 0], ['pista-6.0', 1]];
  for (const [cual, persona] of casos) {
    const j = await junto(cual, persona), { cajas } = j.nivel.tramos[j.tramo], [, x, y] = j.rutas.tramos[j.tramo].tandas.flatMap(t => t.cajas).find(([n, , y]) => y > cajas[n].y + .5);
    j.quieta(4);
    Object.assign(j.ella, { x, y, px: x, py: y, vx: 0, vy: 0, suelo: true });
    j.quieta(45);
    assert.ok(!j.estado.cajas.some(c => Math.abs(c.y - (y - 1.35)) < .05 && Math.abs(c.x - j.ella.x) < 1.2), `${cual}: quedó tapada`);
    assert.equal(j.cae, 0, `${cual}: cayó el bot`);
  }
});

test('si la persona mira el tramo un buen rato antes de moverse, el bot casi no se adelanta y al final se termina', async () => {
  for (const [cual, persona] of [['nivel-3.2', 0], ['nivel-8.2', 1]]) for (const espera of [30, 60]) {
    const j = await junto(cual, persona);
    j.quieta(espera);
    assert.ok(j.burbujas.length <= 2, `${cual}: ${j.burbujas.length} burbujas sin que nadie se moviera`);
    assert.ok(j.juega(120), `${cual}: no se terminó después de ${espera} s quieta`);
  }
});

test('si se va unos minutos a mitad de tramo, no va y viene en burbuja, y al volver se termina', async () => {
  for (const [cual, persona] of [['nivel-12.4', 1], ['nivel-5.3', 1], ['nivel-3.2', 0]]) {
    const j = await junto(cual, persona);
    j.juega(12);
    const antes = j.burbujas.length;
    j.quieta(300);
    assert.ok(j.burbujas.length - antes <= 6, `${cual}: ${j.burbujas.length - antes} burbujas`);
    assert.ok(j.juega(180), cual);
  }
});

test('mientras la espera da algún saltico, pero nunca donde sostiene algo', async () => {
  let salticos = 0, burbujas = 0;
  for (const [n, nivel] of TODOS.entries()) {
    const j = await junto(`${claveDe(nivel)}.${n % nivel.tramos.length}`, n % 2), { botones, palancas } = nivel.tramos[j.tramo];
    j.juega(12);
    const antes = j.burbujas.length;
    if (!j.fin) j.quieta(60);
    for (const { x, y } of j.salticos) assert.ok(![...botones, ...palancas].some(b => Math.abs(b.x - x) < 1.5 && Math.abs(b.y - y) < 1.4), `${claveDe(nivel)}.${j.tramo}: saltó junto a un botón`);
    assert.equal(j.cae, 0, `${claveDe(nivel)}.${j.tramo}: cayó el bot`);
    salticos += j.salticos.length; burbujas += j.burbujas.length - antes;
  }
  assert.ok(burbujas <= 45, `${burbujas} burbujas en ${TODOS.length} minutos con ella quieta`);
  assert.ok(salticos > 38 && salticos < 38 * 6, `${salticos} salticos`);
});

test('esperando sobre un botón tampoco se queda como una estatua: da pasitos sin soltarlo', async () => {
  for (const [cual, persona, b] of [['nivel-2.1', 0, 0], ['nivel-12.4', 1, 1]]) {
    const j = await junto(cual, persona);
    j.quieta(9);
    assert.ok(j.estado.botones[b], `${cual}: debía estar sobre el botón`);
    let pasitos = 0;
    for (let n = 0, x = j.bot.x, iba = 0; n < 3600; n++, x = j.bot.x) {
      j.da(QUIETA);
      const va = Math.sign(Math.round((j.bot.x - x) * 1e3));
      if (va && !iba) pasitos++;
      iba = va;
      assert.ok(j.estado.botones[b], `${cual}: lo soltó`);
    }
    assert.ok(pasitos > 1, `${cual}: ${pasitos} pasitos en un minuto`);
  }
});

test('¡Salta! no lo hace soltar un botón que nadie más sostiene', async () => {
  for (const [cual, persona, b] of [['nivel-2.1', 0, 0], ['nivel-12.4', 1, 1]]) {
    const j = await junto(cual, persona);
    j.quieta(9);
    for (let n = 0; n < 600; n++) {
      if (n % 60 === 0) j.dice(2);
      j.da(QUIETA);
      assert.ok(j.estado.botones[b], `${cual}: lo soltó`);
    }
  }
});

test('no salta siempre en el mismo punto', async () => {
  const puntos = [];
  for (let semilla = 1; semilla <= 20; semilla++) {
    const j = await junto('nivel-6.0', 0, semilla);
    let x = null;
    while (x === null) { const { x: de, suelo } = j.bot; j.da(QUIETA); if (suelo && j.bot.vy < 0 && j.va().plan) x = de; }
    puntos.push(x.toFixed(1));
  }
  assert.ok(new Set(puntos).size > 3, `${puntos}`);
});

test('si a la persona le sale lo suyo tal como está, la espera: no se le va en burbuja ni le trae nada', async () => {
  for (const [cual, persona] of [['nivel-2.3', 0], ['nivel-3.1', 1], ['nivel-4.2', 1], ['nivel-7.0', 1], ['nivel-9.4', 1], ['nivel-10.1', 0], ['nivel-13.0', 0], ['nivel-30.3', 1]]) {
    const j = await junto(cual, persona);
    j.juega(12);
    const antes = j.burbujas.length;
    j.quieta(60);
    assert.equal(j.burbujas.length, antes, `${cual}: hubo burbuja`);
    assert.ok(j.juega(180), `${cual}: no se terminó`);
  }
});

test('¡Ven! nunca lo aleja: si va adelante se queda o se devuelve', async () => {
  for (const [cual, persona] of [['nivel-1.0', 0], ['nivel-2.0', 0], ['nivel-3.0', 0], ['nivel-4.0', 0], ['nivel-6.0', 0], ['nivel-9.0', 0], ['nivel-14.0', 1]]) for (const frase of [0, 3]) {
    const j = await junto(cual, persona);
    j.quieta(9);
    j.dice(frase);
    j.quieta(1);                                 // se demora un momento en darse cuenta, y si iba en el aire termina de pasar
    for (let n = 0; n < 240 && j.va().plan; n++) j.da(QUIETA);
    const antes = j.lejos();
    j.quieta(5);
    assert.ok(j.lejos() < antes + 2, `${cual}: de ${antes.toFixed(1)} a ${j.lejos().toFixed(1)}`);
  }
});

test('¡Ven! en mal momento no lo hace caer: donde descansa mira que no llegue una mosca', async () => {
  for (const [cual, semilla] of [['nivel-14.1', 7920], ['pista-5.0', 7919], ['nivel-12.2', 7921]]) for (const cuando of [4, 4.8, 5.5, 7]) {
    const j = await junto(cual, 0, semilla), gente = crearPersona({ nivel: j.nivel, fruta: 0, rutas: j.rutas });
    for (let n = 0; n < (cuando + 10) * 60 && !j.fin; n++) { if (n === cuando * 60) j.dice(0); j.da(gente.decide(j.estado)); }
    assert.equal(j.cae, 0, `${cual}, a los ${cuando} s`);
  }
});

test('¡Ven! también lo mueve cuando ya terminó: vuelve a lo último que le servía a ella', async () => {
  const j = await junto('nivel-3.2', 0);
  const vaso = j.nivel.tramos[2].vasos[1], llego = () => Math.abs(j.bot.x - vaso.x) < 1 && Math.abs(j.bot.y - vaso.y) < .1;
  j.juega(12);
  for (let n = 0; n < 60 && !llego(); n++) j.quieta(1);
  j.quieta(1);
  assert.ok(llego(), 'debía estar en su vaso');
  const { x, y } = j.bot;
  j.dice(0); j.quieta(8);
  assert.ok(Math.hypot(j.bot.x - x, j.bot.y - y) > 4, 'no se movió');
  assert.ok(j.juega(120), 'no se terminó');
});

test('el ensayo ve la caída propia aunque otra caiga en el mismo paso', () => {
  const nivel = NIVELES[29], tramo = nivel.tramos[4], { estado } = crearMundo(nivel, { tramo: 4, cuantos: 4 });          // un charco que la 1 y la 3 no pueden pisar
  estado.fase = 'juega';
  for (const q of [1, 3]) Object.assign(estado.frutas[q], { x: 278.4, y: 23.3, vx: 0, vy: 0, suelo: true });
  for (const q of [1, 3]) assert.equal(ensaya(tramo, copia(estado), q, Uint8Array.from([0, ...Array(12).fill(5)]), null), 'cae', `la ${q}`);
});

/* ── La burbuja ── */

test('la burbuja deja la fruta quieta en su sitio, con lo que habría movido', () => {
  const nivel = NIVELES.find(n => n.tramos.some(t => t.cajas.length && t.palancas.length)), tramo = nivel.tramos.findIndex(t => t.cajas.length && t.palancas.length);
  const mundo = crearMundo(nivel, { tramo }), { estado } = mundo, forma = JSON.stringify(Object.keys(estado)), deFruta = Object.keys(estado.frutas[1]);
  const { x, y } = estado.frutas[0];
  estado.fase = 'juega';
  Object.assign(estado.frutas[1], { vx: 5, vy: -9, suelo: false });
  aplicaBurbuja(mundo, 1, { x, y, cajas: [[0, estado.cajas[0].x + .5, estado.cajas[0].y]], palancas: [[0, true]] });
  assert.equal(JSON.stringify(Object.keys(estado)), forma);
  assert.deepEqual(Object.keys(estado.frutas[1]), deFruta);
  assert.equal(estado.palancas[0], true);
  assert.equal(estado.cajas[0].x, nivel.tramos[tramo].cajas[0].x + .5);
  for (let n = 0; n < 30; n++) paso(mundo, [QUIETA, QUIETA]);
  assert.ok(Math.abs(estado.frutas[1].x - x) < .01 && Math.abs(estado.frutas[1].y - y) < .01);
});

test('una fruta que quedó lejos de todo pide burbuja, y a un sitio donde se puede quedar', async () => {
  const nivel = NIVELES[0], { mundo, bot } = await empieza(nivel), { estado } = mundo, { cuadro } = nivel.tramos[0];
  let burbuja = null;
  for (let n = 0; n < 1200 && !burbuja; n++) {
    ({ burbuja } = bot.decide(estado));                  // no se le hace caso a lo que presiona: está trabada
    Object.assign(estado.frutas[1], { vx: 0, vy: 0 });
    estado.tt += 1 / 60;
  }
  assert.ok(burbuja, 'no pidió ayuda en 20 segundos');
  assert.ok(burbuja.x > cuadro.x && burbuja.x < cuadro.x + cuadro.ancho && burbuja.y > cuadro.y && burbuja.y <= cuadro.y + cuadro.alto);
  aplicaBurbuja(mundo, 1, burbuja);
  assert.notEqual(ensaya(nivel.tramos[0], copia(estado), 1, new Uint8Array(0), null, { cola: 120 }), 'cae');
});
