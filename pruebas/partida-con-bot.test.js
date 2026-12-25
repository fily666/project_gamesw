// © 2026 FilyRincon. Todos los derechos reservados.
// Las partidas y las carreras con bots. Casi todo se prueba con un cerebro de mentira: aquí importa que la partida funcione aunque el
// cerebro falle. Qué tan bien juega el de verdad lo revisa bot-cerebro.test.js.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { crearRival, PARA_ESPUMA } from '../publico/src/bot/rival.js';
import { mandos, sueltaTodo } from '../publico/src/entrada/mandos.js';
import { DT } from '../publico/src/fisica/constantes.js';
import { crearMundo, paso } from '../publico/src/fisica/mundo.js';
import { SIN_TIEMPO } from '../publico/src/interfaz/niveles.js';
import { textoCarrera } from '../publico/src/interfaz/textos.js';
import { NIVELES, PISTAS } from '../publico/src/niveles/index.js';
import { partidaCarreraConBot } from '../publico/src/partida/carrera-con-bot.js';
import { partidaCarrera } from '../publico/src/partida/carrera.js';
import { partidaConBot } from '../publico/src/partida/con-bot.js';
import { partidaEnLinea } from '../publico/src/partida/en-linea.js';
import { leePartida } from './ayudas/partidas.js';
import { azarDe, QUIETA } from './ayudas/red-simulada.js';

const RUTAS = { deMentira: true };
/** Que alcance a pasar todo lo que ya se podía resolver. */
const unRato = () => new Promise(listo => setImmediate(listo));
/** Como aplicaBurbuja, para no depender de la de verdad. */
function ponBurbuja({ estado }, fruta, { x, y }) { Object.assign(estado.frutas[fruta], { x, y, px: x, py: y, vx: 0, vy: 0, suelo: true }); }

/** Una partida con un cerebro de mentira: `decide(estado, fruta)` dice lo que cambia de quedarse quieto. */
function con({ crea = partidaConBot, nivel = NIVELES[0], puesto = 0, bots = [1], decide = () => ({}), oye = () => {}, ...datos } = {}) {
  const avisos = [], hechos = [], partida = crea({
    nivel, puesto, bots, azar: azarDe(7), traeRutas: async () => RUTAS, ponBurbuja, avisa: (que, dato) => avisos.push([que, dato]),
    creaCerebro(d) { hechos.push(d); return { decide: e => ({ mando: QUIETA, burbuja: null, dice: null, ...decide(e, d.fruta) }), oye }; }, ...datos,
  });
  return {
    partida, avisos, hechos,
    veces: que => avisos.filter(([q]) => q === que).length,
    corre(segundos) { const eventos = []; for (let n = Math.round(segundos * 60); n > 0; n--) eventos.push(...partida.avanza(DT)); return eventos; },
  };
}
async function andando(datos) { const g = con(datos); g.partida.elige(g.partida.mundo.nivel); await unRato(); assert.ok(g.partida.jugando); return g; }
afterEach(sueltaTodo);

/** Las teclas grabadas de una partida que se gana: la persona presiona las suyas y los bots, las de su fruta. */
function grabada(nombre) {
  const { teclas } = leePartida(nombre);
  let n = 0;
  return {
    pasos: teclas[0].length, decide: (e, fruta) => ({ mando: teclas[fruta % 2][n] ?? QUIETA }),
    juega(partida) { for (n = 0; n < teclas[0].length; n++) { Object.assign(mandos[0], teclas[partida.yo % 2][n]); partida.avanza(DT); } sueltaTodo(); },
  };
}
const sola = (nombre, nivel, cuantos) => {
  const { teclas } = leePartida(nombre), mundo = crearMundo(nivel, { cuantos });
  mundo.estado.fase = 'juega';
  for (let n = 0; n < teclas[0].length; n++) paso(mundo, mundo.estado.frutas.map((_, i) => teclas[i % 2][n]));
  return mundo.estado;
};

/* ── La partida ── */

test('por fuera tienen todo lo que tienen las partidas en línea', () => {
  const comun = { puesto: 0, bots: [1], presentes: () => [0, 1], manda() {}, avisa() {}, latido: () => 6 };
  for (const [suya, conBot, nivel] of [[partidaEnLinea, partidaConBot, NIVELES[0]], [partidaCarrera, partidaCarreraConBot, PISTAS[0]]]) {
    const a = suya({ ...comun, nivel }), b = conBot({ ...comun, nivel });
    assert.deepEqual(Object.keys(a).filter(k => !(k in b) || typeof a[k] !== typeof b[k]), []);
    assert.ok(b.enLinea && b.conBot && !b.jugando && !b.esperando && b.alfa === 1 && !b.faltan.length);
    assert.deepEqual(b.burbujas, [0, 0]);
    assert.deepEqual(b.avanza(DT), [], 'antes de empezar no pasa nada');
  }
});

for (const [nombre, nivel, puesto, bots] of [['nivel-1', NIVELES[0], 0, [1]], ['nivel-16', NIVELES[15], 1, [0]], ['nivel-7', NIVELES[6], 2, [0, 1]], ['nivel-8', NIVELES[7], 1, [0, 2, 3]]]) {
  test(`${nombre} completo con ${bots.length} ${bots.length > 1 ? 'bots' : 'bot'}: queda igual que con la física sola`, async () => {
    const cinta = grabada(nombre), g = await andando({ nivel, puesto, bots, decide: cinta.decide }), { partida } = g;
    assert.deepEqual([partida.quienes, partida.yo], [[puesto, ...bots].sort(), puesto]);
    assert.deepEqual(g.hechos, []);
    cinta.juega(partida);
    assert.equal(partida.mundo.estado.fase, 'gana');
    assert.deepEqual(partida.mundo.estado, sola(nombre, nivel, bots.length + 1));
    assert.ok(!partida.jugando && !partida.fallas);
    assert.deepEqual(g.hechos.map(h => [h.nivel, h.fruta, h.rutas, h.semilla > 0]), bots.map(b => [nivel, b, RUTAS, true]), 'un cerebro por bot y por partida');
    partida.seguir();
    assert.ok(partida.jugando && partida.mundo.estado.t === 0, 'repetir empieza de una vez');
    g.corre(.1);
    assert.equal(g.hechos.length, bots.length * 2, 'y con cerebros nuevos');
  });
}

test('cada bot decide una vez por paso y antes de que algo se mueva, sin importar los cuadros por segundo', async () => {
  for (const dt of [1 / 30, 1 / 60, 1 / 144, .1]) {
    const vio = [], g = await andando({ bots: [1, 2], decide: (e, fruta) => { vio.push([fruta, Math.round(e.t / DT)]); } });
    mandos[0].der = true;
    for (let s = 0; s < 1; s += dt) g.partida.avanza(dt);
    const pasos = Math.round(g.partida.mundo.estado.t / DT);
    assert.ok(pasos > 55, `${pasos}`);
    assert.deepEqual(vio, Array.from({ length: pasos }, (_, n) => [[1, n], [2, n]]).flat());
  }
});

test('la pausa detiene todo y los bots ni siquiera piensan', async () => {
  let piensan = 0;
  const g = await andando({ decide: () => { piensan++; return { mando: { der: true } }; } });
  g.corre(1); g.partida.pausa();
  const antes = JSON.stringify(g.partida.mundo.estado), hasta = piensan;
  g.partida.pausa(); g.partida.oye(0); g.corre(5);
  assert.deepEqual([JSON.stringify(g.partida.mundo.estado), piensan, g.veces('pausa'), g.partida.alfa], [antes, hasta, 1, 1]);
  g.partida.seguir(); g.corre(1);
  assert.ok(g.partida.jugando && piensan === hasta + 60 && g.veces('juega') === 2);
});

/* ── La burbuja ── */

/** En el paso `en` de cada tramo, la burbuja se lleva al bot `lejos` casillas. */
const burbujaEn = (en, lejos = 9) => ({ tt, frutas }, i) => Math.round(tt / DT) === en ? { burbuja: { x: frutas[i].x + lejos, y: frutas[i].y } } : {};

test('la burbuja lleva la fruta de una vez, pero se ve flotar cerca de un segundo y sin brincos', async () => {
  const g = await andando({ decide: burbujaEn(30) }), { partida } = g, x0 = partida.mundo.estado.frutas[1].x;
  let antes = x0, mayor = 0, visible = 0;
  for (let n = 0; n < 120; n++) {
    partida.avanza(DT);
    const f = partida.vista().estado.frutas[1], real = partida.mundo.estado.frutas[1].x, [mia, suya] = partida.burbujas;
    assert.ok(Math.abs(f.px - antes) < 1e-9, 'cada cuadro sale de donde quedó el anterior');
    assert.equal(mia, 0);
    assert.equal(suya > 0, n >= 30 && n < 89, `paso ${n}: ${suya}`);
    assert.ok(suya <= 1 && Math.abs(real - x0 - (n >= 30 ? 9 : 0)) < .01);
    mayor = Math.max(mayor, Math.abs(f.x - antes)); antes = f.x; visible += suya > 0;
  }
  assert.ok(Math.abs(antes - x0 - 9) < .01 && mayor < .3 && visible > 50, `el mayor paso fue de ${mayor}`);
  assert.equal(partida.vista(), partida.mundo);
});

test('al frenar o acomodarse da toques a los dos lados, y la cara no tiembla: solo se voltea si de verdad se devuelve', async () => {
  // Camina a la derecha, se acomoda con toques cortos y después se va para el otro lado.
  const g = await andando({ decide: ({ tt }) => { const n = Math.round(tt / DT); return { mando: n < 60 ? { der: true } : n < 90 ? {} : n < 150 ? { [n % 6 < 3 ? 'izq' : 'der']: true } : { izq: true } }; } }), { partida } = g, real = [], cara = [];
  for (let n = 0; n < 200; n++) { partida.avanza(DT); real.push(partida.mundo.estado.frutas[1].dir); cara.push(partida.vista().estado.frutas[1].dir); }
  const giros = ds => ds.filter((d, n) => n && d !== ds[n - 1]).length;
  assert.ok(giros(real) > 10, `${giros(real)}`);
  assert.equal(giros(cara), 1);
  assert.ok(cara[149] === 1 && cara[170] === -1);
});

test('una pausa a mitad de burbuja la deja donde iba, y al seguir termina de llegar', async () => {
  const g = await andando({ decide: burbujaEn(10) }), foto = () => [g.partida.burbujas, g.partida.vista().estado.frutas];
  g.corre(.6); g.partida.pausa();
  const antes = structuredClone(foto());
  assert.ok(antes[0][1] > 0);
  g.corre(3);
  assert.deepEqual(foto(), antes);
  g.partida.seguir();
  assert.deepEqual(foto(), antes);
  g.corre(1);
  assert.deepEqual(g.partida.burbujas, [0, 0]);
  assert.equal(g.partida.mundo.estado.frutas[1].x, g.partida.vista().estado.frutas[1].x);
});

test('una segunda burbuja antes de que llegue la primera sale de donde se veía', async () => {
  const g = await andando({ decide: (e, i) => ({ ...burbujaEn(5)(e, i), ...burbujaEn(35, -4)(e, i) }) });
  g.corre(35 / 60);
  const { x } = g.partida.vista().estado.frutas[1];
  g.corre(1 / 60);
  assert.ok(Math.abs(g.partida.vista().estado.frutas[1].x - x) < .1);
});

test('al reiniciar el tramo o al caer nadie queda flotando, y las calcomanías se conservan', async () => {
  const g = await andando({ decide: burbujaEn(20) }), { partida } = g, inicio = crearMundo(NIVELES[0]).estado.frutas.map(f => f.x);
  partida.mundo.estado.calcos[0] = true;
  g.corre(.6); partida.otraVezElTramo();
  const { estado } = partida.mundo;
  assert.deepEqual([partida.burbujas, estado.frutas.map(f => f.x), estado.tt, estado.calcos[0], g.veces('juega')], [[0, 0], inicio, 0, true, 2]);
  g.corre(.6);
  assert.ok(partida.burbujas[1] > 0, 'y el bot vuelve a jugar desde ahí');
  Object.assign(estado, { susto: .05, caidas: 1 });
  g.corre(.1);
  assert.deepEqual([partida.burbujas, estado.frutas.map(f => f.x)], [[0, 0], inicio]);
});

test('si se gana con la burbuja en camino, termina de llegar', async () => {
  const g = await andando({ decide: burbujaEn(10) });
  g.corre(.5); g.partida.mundo.estado.fase = 'gana'; g.corre(1);
  assert.ok(!g.partida.jugando && g.partida.burbujas[1] === 0 && g.partida.vista() === g.partida.mundo);
});

/* ── Mientras cargan las rutas ── */

/** Rutas que llegan cuando la prueba lo diga. */
function lentas() {
  const pedidas = [];
  return { pedidas, traeRutas: nivel => new Promise((si, no) => pedidas.push({ nivel, llega: () => { si(RUTAS); return unRato(); }, falla: () => { no(new Error('sin red')); return unRato(); } })) };
}

test('si se elige otro nivel mientras carga, gana el último, aunque el primero llegue después', async () => {
  const { pedidas, traeRutas } = lentas(), g = con({ traeRutas });
  g.partida.elige(NIVELES[3]); await unRato(); g.partida.elige(NIVELES[4]); await unRato();
  assert.ok(!g.partida.jugando && !g.avisos.length);
  await pedidas[1].llega(); await pedidas[0].llega();
  assert.deepEqual([g.partida.mundo.nivel, g.veces('juega'), g.avisos.length], [NIVELES[4], 1, 1]);
  g.corre(.2);
  assert.equal(g.hechos[0].nivel, NIVELES[4]);
});

test('si se sale mientras carga, no empieza ni avisa nada', async () => {
  for (const como of ['llega', 'falla']) {
    const { pedidas, traeRutas } = lentas(), g = con({ traeRutas });
    g.partida.elige(NIVELES[2]); await unRato(); g.partida.detiene();
    await pedidas[0][como]();
    assert.ok(!g.partida.jugando && !g.avisos.length);
    g.partida.seguir(); await unRato(); await pedidas[1].llega();
    assert.ok(g.partida.jugando, 'y todavía se puede empezar');
  }
});

test('con otro nivel en camino, volver a la partida en pausa lo cancela', async () => {
  const { pedidas, traeRutas } = lentas(), g = con({ traeRutas });
  g.partida.elige(NIVELES[0]); await unRato(); await pedidas[0].llega();
  g.corre(1); g.partida.elige(NIVELES[1]); await unRato();
  assert.ok(!g.partida.jugando, 'mientras carga no se sigue moviendo');
  const { t } = g.partida.mundo.estado;
  g.corre(1); assert.equal(g.partida.mundo.estado.t, t);
  g.partida.seguir(); await pedidas[1].llega(); g.corre(.1);
  assert.ok(g.partida.mundo.nivel === NIVELES[0] && g.partida.mundo.estado.t > t);
});

test('si las rutas no cargan lo avisa, y seguir lo vuelve a intentar', async () => {
  const { pedidas, traeRutas } = lentas(), g = con({ traeRutas });
  g.partida.elige(NIVELES[5]); await unRato(); await pedidas[0].falla();
  assert.deepEqual(g.avisos, [['sin-rutas', NIVELES[5]]]);
  g.partida.seguir(); await unRato();
  assert.equal(pedidas[1].nivel, NIVELES[5]);
  await pedidas[1].llega();
  assert.ok(g.partida.jugando && g.partida.mundo.nivel === NIVELES[5]);
});

test('una pausa mientras carga vale: empieza en pausa', async () => {
  const { pedidas, traeRutas } = lentas(), g = con({ traeRutas });
  g.partida.elige(NIVELES[0]); await unRato(); g.partida.pausa(); await pedidas[0].llega();
  assert.deepEqual([g.partida.jugando, g.avisos.map(a => a[0])], [false, ['juega', 'pausa']]);
  g.partida.seguir();
  assert.ok(g.partida.jugando);
});

/* ── Un cerebro con problemas ── */

const DAÑOS = {
  'falla al pensar': { decide() { throw new Error('daño'); } },
  'no se puede armar': { creaCerebro() { throw new Error('daño'); } },
  'no responde nada': { creaCerebro: () => ({ decide() {} }) },
  'pide una burbuja que no existe': { decide: () => ({ burbuja: { x: NaN, y: 3 } }) },
  'pide una burbuja fuera del tramo': { decide: () => ({ burbuja: { x: 5000, y: 3 } }) },
};
for (const [que, daño] of Object.entries(DAÑOS)) test(`si el cerebro ${que}, la partida sigue y el bot llega a su vaso`, async () => {
  const g = await andando(daño), { partida } = g, [, vaso] = NIVELES[0].tramos[0].vasos, x0 = partida.mundo.estado.frutas[0].x;
  mandos[0].der = true; g.corre(.5); sueltaTodo();
  assert.ok(partida.jugando && partida.mundo.estado.frutas[0].x > x0 + 1 && partida.burbujas[1] > 0);
  g.corre(1.5);
  const bot = partida.mundo.estado.frutas[1];
  assert.ok(Math.abs(bot.x - vaso.x) < .1 && Math.abs(bot.y - vaso.y) < .05 && partida.burbujas[1] === 0);
  assert.equal(partida.fallas, 3, 'no se queda intentando sin parar');
  partida.oye(0);
  partida.otraVezElTramo(); g.corre(1);
  assert.equal(partida.fallas, 6, 'en cada tramo se le da otra oportunidad');
});

test('de un solo error se repone con un cerebro nuevo', async () => {
  let n = 0;
  const g = await andando({ decide() { if (++n === 20) throw new Error('daño'); return { mando: { der: true } }; } }), { x } = g.partida.mundo.estado.frutas[1];
  g.corre(1);
  assert.deepEqual([g.partida.fallas, g.hechos.length], [1, 2]);
  assert.ok(g.partida.mundo.estado.frutas[1].x > x + 2);
});

test('lo que dice la persona les llega a todos los bots, y lo que dicen ellos se avisa', async () => {
  const oyen = [], g = await andando({ bots: [1, 2], oye(n) { oyen.push(n); if (oyen.length > 2) throw new Error('daño'); }, decide: ({ t }, fruta) => ({ dice: fruta === 2 && t === 0 ? 0 : null }) });
  g.corre(.5); g.partida.oye(1); g.partida.oye(4); g.corre(.5);
  assert.deepEqual([oyen, g.partida.fallas], [[1, 1, 4, 4], 2]);
  assert.deepEqual(g.avisos, [['juega', undefined], ['dice', { fruta: 2, n: 0 }]], 'la frase 0 también es una frase');
});

test('cada bot tiene su manera de ser, y no le cambia aunque estrene cerebro', async () => {
  let n = 0;
  const g = await andando({ bots: [1, 2], decide(e, fruta) { if (fruta === 1 && ++n === 20) throw new Error('daño'); } }), de = fruta => g.hechos.filter(h => h.fruta === fruta);
  g.corre(1); g.partida.elige(NIVELES[1]); await unRato(); g.corre(.1);
  assert.deepEqual([de(1).length, de(2).length], [3, 2]);
  for (const f of [1, 2]) assert.equal(new Set(de(f).map(h => h.caracter)).size, 1);
  assert.equal(new Set(de(1).map(h => h.semilla)).size, 3);
  assert.notEqual(de(1)[0].caracter, de(2)[0].caracter);
});

/* ── La pareja rival ── */

test('el rival avanza sin brincos, tarda lo que se le pide y lanza una espuma cada cinco calcomanías', () => {
  let caidas = 0;
  for (const nivel of PISTAS) for (const ritmo of [110, 240, 400]) {
    const semilla = nivel.id + ritmo, rival = crearRival({ nivel, ritmo, azar: azarDe(semilla) }), otro = crearRival({ nivel, ritmo, azar: azarDe(semilla) }), { va } = rival;
    let espumas = 0, t = 0, antes = { ...va };
    while (va.segundos === null && t < 1000) {
      espumas += rival.corre(DT); t += DT;
      assert.ok(va.avance >= 0 && va.avance <= 1 && va.avance - antes.avance < .01 && va.juntas >= antes.juntas);
      if (va.avance < antes.avance) assert.equal(va.caidas, antes.caidas + 1, 'solo retrocede si cae');
      antes = { ...va };
    }
    while (otro.va.segundos === null) otro.corre(.1);
    assert.ok(Math.abs(va.segundos / ritmo - 1) < .05 && Math.abs(va.segundos - t) <= DT + 1e-6, `${va.segundos} de ${ritmo}`);
    assert.ok(Math.abs(va.segundos - otro.va.segundos) < 1e-6, 'da igual en trozos de cuánto se cuente');
    assert.deepEqual([va.avance, espumas, rival.corre(5)], [1, Math.floor(va.juntas / PARA_ESPUMA), 0]);
    assert.ok(va.juntas > nivel.calcos.length / 2 && va.juntas <= nivel.calcos.length);
    caidas += va.caidas;
  }
  assert.ok(caidas > 5 && caidas < 48);
});

test('la espuma demora un poco al rival', () => {
  const llega = espumas => { const r = crearRival({ nivel: PISTAS[0], ritmo: 100, azar: azarDe(9) }); for (let i = 0; i < espumas; i++) r.salpica(); while (r.va.segundos === null) r.corre(DT); return r.va.segundos; };
  const demora = (llega(4) - llega(0)) / 4;
  assert.ok(demora >= .6 && demora <= 1.5, `${demora}`);
});

/* ── La carrera ── */

/** Un rival que llega cuando la prueba diga. */
function rivalQueLlega(cuando, espumas = []) {
  const de = { corre: 0, salpican: 0, ritmos: [] };
  return Object.assign(de, {
    creaRival({ ritmo }) {
      const va = { avance: 0, segundos: null, juntas: 0, caidas: 0 };
      let t = 0;
      de.ritmos.push(ritmo);
      return {
        va, salpica() { de.salpican++; },
        corre(dt) {
          const antes = t;
          t += dt; de.corre = t;
          va.avance = Math.min(1, t / cuando);
          if (va.segundos === null && t >= cuando) va.segundos = cuando;
          return espumas.filter(e => e > antes && e <= t).length;
        },
      };
    },
  });
}
const enCarrera = datos => andando({ crea: partidaCarreraConBot, nivel: PISTAS[0], ...datos });
const llegamos = g => { g.partida.mundo.estado.fase = 'gana'; };
const finales = g => g.avisos.filter(([que]) => que === 'resultado').map(([, r]) => r);
/** Lo mismo que entrega carrera.js, y con lo que textoCarrera arma el cartel. */
function comoEnLinea(r) {
  assert.deepEqual(Object.keys(r), ['gana', 'porque', 'nuestra', 'rival']);
  for (const p of [r.nuestra, r.rival]) assert.deepEqual(Object.keys(p), ['avance', 'segundos', 'juntas', 'caidas']);
  assert.doesNotMatch(textoCarrera(r).texto, /NaN|undefined|null/);
  assert.equal(textoCarrera(r).titulo, r.gana ? '¡Ganaron la carrera!' : 'Ganó la otra pareja');
}

test('el rival no corre en la cuenta regresiva ni en pausa', async () => {
  const de = rivalQueLlega(500), g = await enCarrera(de), { partida } = g;
  assert.deepEqual([partida.quienes, partida.carrera, partida.conBot], [[0, 1], true, true]);
  const tipos = g.corre(3).map(e => e.tipo);
  assert.deepEqual([tipos, de.corre, partida.mundo.estado.t], [['tic', 'tic', 'tic'], 0, 0]);
  assert.ok(g.corre(1.2).some(e => e.tipo === 'arranca'));
  assert.ok(Math.abs(de.corre - 1) < .05 && Math.abs(de.corre - partida.mundo.estado.t) < 1e-9);
  partida.pausa(); assert.ok(!partida.jugando && g.veces('pausa') === 1);
  const antes = [de.corre, partida.rival.avance];
  g.corre(10);
  assert.deepEqual([de.corre, partida.rival.avance], antes);
  partida.seguir(); g.corre(1);
  assert.ok(partida.jugando && Math.abs(de.corre - antes[0] - 1) < .05, 'y sigue la misma carrera');
  assert.equal(de.ritmos.length, 1);
});

test('gana o pierde según el tiempo de verdad, y el resultado sale una sola vez', async () => {
  for (const [llega, nosotros, gana, espera] of [[60, 5, true, 1.2], [5, 60, false, .5], [5, 5.3, false, .5], [5.4, 5, true, 1.2]]) {
    const g = await enCarrera(rivalQueLlega(llega));
    let cartel = null;
    for (let n = 0; n < 12 * 60; n++) {
      if (g.partida.mundo.estado.t >= nosotros && !g.partida.resultado) llegamos(g);
      g.partida.avanza(DT);
      if (g.partida.resultado) cartel ??= n * DT - 3.2;
    }
    const [r, ...mas] = finales(g);
    assert.deepEqual([r.gana, r.porque, mas.length, g.partida.jugando], [gana, 'tiempo', 0, false], `rival ${llega}, nosotros ${nosotros}`);
    comoEnLinea(r);
    assert.equal(r, g.partida.resultado);
    assert.equal(r.nuestra.segundos === null, nosotros === 60);
    assert.equal(r.rival.segundos === null, llega === 60);
    if (r.nuestra.segundos !== null) assert.ok(Math.abs(r.nuestra.segundos - nosotros) < .05);
    assert.ok(Math.abs(cartel - Math.min(llega, nosotros) - espera) < .1, `el cartel salió a los ${cartel}`);
  }
});

test('en un empate exacto gana la primera pareja, como en línea', async () => {
  const g = await enCarrera({ puesto: 1, creaRival: () => { const va = { avance: 0, segundos: null, juntas: 0, caidas: 0 }; return { va, salpica() {}, corre() { if (g.partida.mundo.estado.fase === 'gana') va.segundos ??= g.partida.mundo.estado.t; return 0; } }; } });
  g.corre(5); llegamos(g); g.corre(2);
  const [r] = finales(g);
  assert.ok(r.gana && r.nuestra.segundos === r.rival.segundos && r.nuestra.segundos > 0);
  assert.equal(g.partida.yo, 1);
  comoEnLinea(r);
});

test('una pausa justo cuando llega el rival no adelanta el resultado', async () => {
  const g = await enCarrera(rivalQueLlega(5));
  g.corre(3.2 + 5.2); assert.equal(g.partida.rival.segundos, 5);
  g.partida.pausa(); g.corre(3);
  assert.equal(finales(g).length, 0);
  g.partida.seguir(); g.corre(1);
  assert.equal(finales(g).length, 1);
});

test('la espuma va y viene', async () => {
  const de = rivalQueLlega(500, [1, 2]), g = await enCarrera(de);
  g.corre(4.7); assert.equal(g.veces('espuma'), 1);
  g.corre(1); assert.equal(g.veces('espuma'), 2);
  const { calcos } = g.partida.mundo.estado;
  for (const [juntas, van] of [[4, 0], [5, 1], [9, 1], [10, 2]]) { calcos.fill(true, 0, juntas); g.corre(.1); assert.equal(de.salpican, van); }
});

test('en la revancha el rival va más lento si perdió la persona, y más rápido si ganó', async () => {
  for (const [cuando, veces] of [[60, 1], [1, -1]]) {
    const de = rivalQueLlega(cuando), g = await enCarrera(de);
    for (let i = 0; i < 4; i++) {
      g.corre(3.3 + 2); if (veces > 0) { llegamos(g); g.corre(2); }
      assert.equal(g.partida.resultado.gana, veces > 0);
      g.partida.seguir();
      assert.ok(g.partida.jugando && !g.partida.resultado && g.partida.mundo.estado.cuenta > 3 && g.partida.nuestra.segundos === null && g.partida.rival.avance === 0);
    }
    assert.equal(de.ritmos.length, 5);
    de.ritmos.forEach((r, i) => { if (i) { const cambia = r / de.ritmos[i - 1]; assert.ok(veces > 0 ? cambia < 1 && cambia >= .84 : cambia > 1 && cambia <= 1.19, `${de.ritmos}`); } });
  }
});

test('el ritmo del rival sale de la mejor marca, o de lo que pide la pista', async () => {
  const ritmo = async (marca, otra) => {
    const de = rivalQueLlega(500), g = await enCarrera({ ...de, creaRival: de.creaRival, marca });
    if (otra) { g.partida.elige(otra); await unRato(); }
    return de.ritmos.at(-1);
  };
  const { metaSegundos: meta } = PISTAS[0], casi = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} y ${b}`);
  casi(await ritmo(null), meta * 1.05); casi(await ritmo(undefined), meta * 1.05);
  casi(await ritmo(150), 150 * 1.2);                                // la mejor marca es la de un día bueno: con menos, cada vez se ganaría menos
  casi(await ritmo(SIN_TIEMPO), meta * 1.05);                       // ganó sin llegar: eso no es una marca
  casi(await ritmo(1), meta * .35 * 1.2);
  casi(await ritmo(150, PISTAS[2]), PISTAS[2].metaSegundos * 1.05);  // esa marca es de la otra pista
  casi(await ritmo(p => p === PISTAS[2] ? 133 : null, PISTAS[2]), 133 * 1.2);
});

test('empezar de nuevo, otra pista y una que no carga, desde el cartel del resultado', async () => {
  const { pedidas, traeRutas } = lentas(), de = rivalQueLlega(1), g = con({ crea: partidaCarreraConBot, nivel: PISTAS[0], ...de, traeRutas }), { partida } = g;
  partida.elige(PISTAS[1]); await unRato(); await pedidas[0].llega();
  g.corre(1); partida.reiniciar(); assert.ok(partida.jugando && partida.mundo.estado.cuenta > 3.1 && de.ritmos[0] === de.ritmos[1]);
  g.corre(5.5); assert.ok(partida.resultado && !partida.jugando);
  partida.elige(PISTAS[3]); await unRato(); g.corre(1);
  assert.ok(partida.resultado && finales(g).length === 1, 'mientras carga sigue el resultado');
  await pedidas[1].falla(); assert.deepEqual(g.avisos.at(-1), ['sin-rutas', PISTAS[3]]);
  partida.seguir(); await unRato(); assert.equal(pedidas[2].nivel, PISTAS[3]); await pedidas[2].llega();
  assert.ok(partida.jugando && partida.mundo.nivel === PISTAS[3] && !partida.resultado);
  g.corre(5.5); partida.otraVezElTramo();
  assert.ok(partida.jugando && partida.mundo.nivel === PISTAS[3] && !partida.resultado, 'con el resultado a la vista, reiniciar también es la revancha');
  g.corre(3.5); partida.otraVezElTramo(); g.corre(.2);
  assert.ok(partida.mundo.estado.t > .3, 'reiniciar el tramo no devuelve el reloj');
});

for (const [ritmo, gana] of [[90, false], [150, true]]) test(`una pista completa contra un rival de ${ritmo} s: ${gana ? 'gana' : 'pierde'}`, async () => {
  const cinta = grabada('pista-1'), g = await enCarrera({ marca: ritmo / 1.2, puesto: 1, decide: cinta.decide }), { partida } = g;
  while (partida.mundo.estado.cuenta) partida.avanza(DT);
  assert.equal(partida.mundo.estado.t, 0);
  cinta.juega(partida); g.corre(2);
  const [r, ...mas] = finales(g);
  assert.deepEqual([r.gana, mas.length, partida.fallas], [gana, 0, 0]);
  comoEnLinea(r);
  if (gana) assert.equal(r.nuestra.segundos, sola('pista-1', PISTAS[0], 2).t);
  // Las cuatro espumas de la persona lo demoran, pero no tanto como para perder.
  else assert.ok(r.nuestra.segundos === null && r.nuestra.avance > .5 && r.rival.segundos > ritmo * .96 && r.rival.segundos < ritmo * 1.04 + 4 * 1.5, `${r.rival.segundos}`);
});

/* ── Con las piezas de verdad ── */

for (const [crea, nivel, puesto, bots] of [[partidaConBot, NIVELES[0], 0, [1]], [partidaConBot, NIVELES[10], 1, [0, 2, 3]], [partidaCarreraConBot, PISTAS[0], 1, [0]]]) {
  test(`con el cerebro de verdad: ${nivel.carrera ? 'una pista' : `el nivel ${nivel.numero}`} y ${bots.length} ${bots.length > 1 ? 'bots' : 'bot'}`, async () => {
    const avisos = [], partida = crea({ nivel, puesto, bots, azar: azarDe(4), avisa: que => avisos.push(que) });
    partida.elige(nivel);
    for (let i = 0; i < 500 && !avisos.length; i++) await new Promise(listo => setTimeout(listo, 10));
    assert.equal(avisos[0], 'juega');
    const antes = partida.mundo.estado.frutas.map(f => f.x);
    for (let n = 0; n < 15 * 60; n++) partida.avanza(DT);
    const { frutas, tramo } = partida.mundo.estado, bot = partida.quienes.indexOf(bots[0]);
    assert.equal(partida.fallas, 0, 'el cerebro no se equivoca');
    assert.ok(tramo > 0 || Math.abs(frutas[bot].x - antes[bot]) > 1, 'el bot se mueve');
  });
}
