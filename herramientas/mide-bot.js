// © 2026 FilyRincon. Todos los derechos reservados.
// Pone a los bots a jugar con personas de mentira en los 201 tramos y cuenta cómo les fue. No cambia nada del juego.
//   node herramientas/mide-bot.js 1/4                  la persona cuidadosa: la cuarta parte de los tramos, en los dos puestos
//   node herramientas/mide-bot.js 1/4 torpe,lenta      esas personas. `todas` son todas menos la propia, y así conviene partirlo en 40
//   node herramientas/mide-bot.js 1/40 propia          la que busca su propio camino: va aparte porque tarda mucho más, y solo con un bot
//   node herramientas/mide-bot.js 1/8 cuidadosa 3      con tres frutas: una persona y dos bots. También 4
//   node herramientas/mide-bot.js junta a.txt b.txt    suma lo que imprimieron varias partes
// Al final también puede ir: semilla=2, busca (las que se pierden encuentran su propio camino: tarda más), frases, solo=nivel-3 o
// solo=nivel-3.1, y tope=300, los segundos que se le dan a cada tramo.
import { readFileSync } from 'node:fs';
import { crearAzar } from '../publico/src/niveles/lamina.js';
import { NIVELES, PISTAS } from '../publico/src/niveles/index.js';
import { cargaRutas, claveDe } from '../publico/src/bot/rutas.js';
import { juegaTramo, PERSONAS } from '../pruebas/ayudas/persona.js';

const SEÑA = '@@ ', ESPERA = 12;                   // segundos que pueden estar esperándose las dos
const vacio = () => ({ jugados: 0, termina: 0, caeBot: 0, caePersona: 0, burbujas: 0, tandas: 0, espera: 0, calcos: 0, deCalcos: 0, cpu: 0, pasos: 0, dichos: 0, duran: {}, tramos: [], ms: [], fallan: [] });

/** Junta dos cuentas de la misma persona. Los tiempos de decisión van en una tabla de cajones para poder sumarlos. */
function suma(a, b) {
  for (const k of ['jugados', 'termina', 'caeBot', 'caePersona', 'burbujas', 'tandas', 'calcos', 'deCalcos', 'cpu', 'pasos', 'dichos']) a[k] += b[k];
  a.espera = Math.max(a.espera, b.espera);
  a.tramos = [...new Set([...a.tramos, ...b.tramos])];
  b.ms.forEach((n, k) => { a.ms[k] = (a.ms[k] ?? 0) + n; });
  a.fallan.push(...b.fallan); Object.assign(a.duran, b.duran);
  return a;
}
/** Cajones de tiempo cada vez más anchos: el k va hasta 1.15^k millonésimas de segundo. */
const cajon = ms => Math.max(0, Math.ceil(Math.log(ms * 1000) / Math.log(1.15))), hasta = k => 1.15 ** k / 1000;
function percentil(cajones, p) {
  const total = cajones.reduce((s, n) => s + (n ?? 0), 0);
  let va = 0;
  for (let k = 0; k < cajones.length; k++) { va += cajones[k] ?? 0; if (va >= total * p) return hasta(k); }
  return 0;
}

function imprime(cuentas) {
  for (const [nombre, c] of Object.entries(cuentas)) {
    const media = c.cpu / Math.max(1, c.pasos) / 1000, duran = Object.values(c.duran).sort((a, b) => a - b), total = duran.reduce((s, x) => s + x, 0);
    console.log(`\n${nombre}: ${c.tramos.length} de 201 tramos, ${c.jugados} partidas`);
    console.log(`  terminan ${c.termina}, caídas de bots ${c.caeBot}, de la persona ${c.caePersona}`);
    console.log(`  burbujas ${c.burbujas} en ${c.tandas} tandas (${(100 * c.burbujas / Math.max(1, c.tandas)).toFixed(2)} %), calcomanías ${c.calcos} de ${c.deCalcos}`);
    console.log(`  la espera más larga de las dos: ${c.espera.toFixed(1)} s; pensar: ${media.toFixed(3)} ms por paso${c.ms.length ? `, y el 1 % más lento desde ${percentil(c.ms, .99).toFixed(2)} ms` : ''}`);
    console.log(`  una parte dura ${(duran[duran.length >> 1] ?? 0).toFixed(1)} s (la de la mitad) y todas, ${(total / 60).toFixed(0)} minutos; hablan ${(c.dichos / Math.max(1, total) * 60).toFixed(1)} veces por minuto`);
    for (const f of c.fallan) console.log(`  FALLA ${f}`);
  }
}

async function mide(parte, cuales, cuantos, opciones) {
  const [n, de] = parte.split('/').map(Number), semilla = Number(opciones.find(o => o.startsWith('semilla='))?.slice(8) ?? 1), solo = opciones.find(o => o.startsWith('solo='))?.slice(5), tope = Number(opciones.find(o => o.startsWith('tope='))?.slice(5) ?? 300);
  if (!(n >= 1 && n <= de)) throw new Error('La parte va así: 1/4, 2/4…');
  const tipos = cuales === 'todas' ? Object.keys(PERSONAS).filter(t => t !== 'propia') : cuales.split(',');
  for (const t of tipos) if (!PERSONAS[t]) throw new Error(`No hay una persona ${t}. Hay: ${Object.keys(PERSONAS).join(', ')}`);
  const trabajos = [];
  for (const nivel of [...NIVELES, ...PISTAS]) nivel.tramos.forEach((_, tramo) => tipos.forEach(tipo => { for (const persona of [0, 1]) trabajos.push({ nivel, tramo, tipo, persona }); }));
  // Barajados, para que cada parte tarde parecido.
  const azar = crearAzar(7), orden = trabajos.map(t => [azar(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t), cuentas = {};
  for (const { nivel, tramo, tipo, persona } of orden.filter((_, k) => k % de === n - 1)) {
    const clave = claveDe(nivel), nombre = `${clave}.${tramo}`;
    if (solo && solo !== clave && solo !== nombre) continue;
    const rutas = await cargaRutas(nivel), ms = [], antes = process.cpuUsage().user;
    const r = juegaTramo({ nivel, tramo, rutas, persona, cuantos, tipo, semilla, conBusca: tipo === 'propia' || opciones.includes('busca'), frases: opciones.includes('frases'), tope, mide: ms });
    const c = cuentas[cuantos > 2 ? `${tipo} y ${cuantos - 1} bots` : tipo] ??= vacio(), mal = [];
    c.jugados++; c.tramos = [...new Set([...c.tramos, nombre])];
    c.termina += r.ok;
    for (const k of ['caeBot', 'caePersona', 'burbujas', 'tandas', 'calcos', 'deCalcos', 'dichos']) c[k] += r[k];
    c.duran[`${nombre} ${persona} ${semilla}`] = r.segundos;
    c.espera = Math.max(c.espera, r.espera);
    c.cpu += ms.reduce((s, x) => s + x, 0) * 1000; c.pasos += ms.length;
    for (const x of ms) { const k = cajon(x); c.ms[k] = (c.ms[k] ?? 0) + 1; }
    if (!r.ok) mal.push(`no se termina en ${r.segundos.toFixed(0)} s${r.caePersona ? `, y la persona cae ${r.caePersona} veces` : ''}`);
    if (r.caeBot) mal.push(`${r.caeBot} caídas de bots`);
    if (r.espera > ESPERA) mal.push(`${r.espera.toFixed(1)} s esperándose`);
    if (mal.length) c.fallan.push(`${nombre} ${nivel.tramos[tramo].cuarto ?? nivel.tramos[tramo].tipo}, la persona es la ${persona}, semilla ${semilla}: ${mal.join(', ')}`);
    if (process.env.VER) console.log(nombre, tipo, persona, ((process.cpuUsage().user - antes) / 1e6).toFixed(2));
  }
  return cuentas;
}

const [que = '1/4', ...resto] = process.argv.slice(2);
if (que === 'junta') {
  const todas = {};
  for (const archivo of resto) for (const linea of readFileSync(archivo, 'utf8').split('\n')) if (linea.startsWith(SEÑA)) for (const [k, c] of Object.entries(JSON.parse(linea.slice(SEÑA.length)))) todas[k] = suma(todas[k] ?? vacio(), c);
  imprime(todas);
} else {
  const opcion = resto.filter(o => /^(semilla=|solo=|tope=|busca$|frases$)/.test(o)), [cuales = 'cuidadosa', cuantos = '2'] = resto.filter(o => !opcion.includes(o));
  const cuentas = await mide(que, cuales, Number(cuantos), opcion);
  imprime(cuentas);
  console.log(SEÑA + JSON.stringify(cuentas));
}
