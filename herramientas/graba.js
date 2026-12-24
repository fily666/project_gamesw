// © 2026 FilyRincon. Todos los derechos reservados.
// El bot juega los niveles largos y deja grabado cómo se ganan. Hay que correrlo si cambia la física, un cuarto o una pieza:
//   npm run graba          todos (tarda varios minutos)
//   npm run graba 6 7      solo esos niveles; p1, p2… son las pistas de las carreras
// Busca para cada recorrido una semilla que se pueda terminar, le mide la marea y las moscas, y guarda todo en
// pruebas/partidas/. Al final reúne en publico/src/niveles/medidas.js lo que necesita el juego.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { FRUTA, MOSCA } from '../publico/src/fisica/constantes.js';
import { moscaEn } from '../publico/src/fisica/moviles.js';
import { crearMundo, paso, resultado } from '../publico/src/fisica/mundo.js';
import { armaRecorrido } from '../publico/src/niveles/armar.js';
import { creaNivel, creaPista } from '../publico/src/niveles/index.js';
import { conMarea, dificultad, PISTAS, viajeDe, viajeDePista } from '../publico/src/niveles/viajes.js';
import { juega } from '../pruebas/ayudas/bot.js';
import { aprieta, archivoDe } from '../pruebas/ayudas/partidas.js';

const INTENTOS = 12, CARPETA = new URL('../pruebas/partidas/', import.meta.url);
const MEDIDAS = new URL('../publico/src/niveles/medidas.js', import.meta.url);

/** Una semilla con la que el bot termina ese recorrido y toma todas las calcomanías. */
function semillaPara(viaje, semillas, cual) {
  const primera = viaje(semillas).filter(t => t.tipo)[cual].semilla;
  for (let k = 0; k < INTENTOS; k++) {
    semillas[cual] = primera + k;
    const receta = viaje(semillas).filter(t => t.tipo)[cual];
    try {
      const alturas = [], { mundo } = juega(armaRecorrido(receta), ({ estado }) => alturas.push(Math.max(...estado.frutas.map(f => f.y))));
      if (mundo.estado.calcos.every(Boolean)) return { receta, alturas };
    } catch (e) { console.log(`  ${receta.piezas.join(' ')}: ${e.message}`); }
  }
  throw new Error(`Ninguna semilla sirvió para el recorrido ${cual}.`);
}

/** Lo más rápido que puede subir la espuma sin alcanzar a quien va atrás, con margen. */
function mareaPara(receta, alturas) {
  const { marea: { y, espera } } = armaRecorrido({ ...receta, marea: 1 });
  const tope = Math.min(...alturas.map((f, n) => n / 60 > espera + 1 ? (y - f - 1) / (n / 60 - espera) : 9));
  return Math.floor(Math.min(.32 + receta.d * .3, tope * .85) * 100) / 100;
}

/* ── Moscas en los cuartos repetidos ── */

/** Sitios con aire de sobra donde una mosca puede ir y venir sin estorbar a quien espera en un botón. */
function sitiosPara(tramo) {
  const { x: X, y: Y, ancho, alto } = tramo.cuadro, libre = (x, y) => tramo.mapa[y][x] === '.', sitios = [];
  const quietos = [...tramo.inicio, ...tramo.vasos, ...tramo.botones, ...tramo.palancas, ...tramo.cajas, ...tramo.ascensores.flatMap(a => [a.abajo, a.arriba].map(y => ({ x: (a.x0 + a.x1) / 2, y })))];
  for (let y = Y + 3; y < Y + alto - 1; y++) for (let x = X + 2; x < X + ancho - 2; x++) {
    if (libre(x, y) || !libre(x, y - 1)) continue;             // y es un piso
    let largo = 0;
    while (largo < 9 && x + largo < X + ancho - 2 && !libre(x + largo, y) && [1, 2, 3].every(k => libre(x + largo, y - k))) largo++;
    if (largo >= 6) sitios.push({ x: x + .8, y: y - .7, dx: largo - 1.6, dy: 0 });
    if (largo >= 3) sitios.push({ x: x + 1.5, y: y - .6, dx: 0, dy: -2.2 });
  }
  return sitios.filter(s => quietos.every(q => q.x < Math.min(s.x, s.x + s.dx) - 1.8 || q.x > Math.max(s.x, s.x + s.dx) + 1.8 || Math.abs(q.y - s.y) > 4));
}
/** De esos sitios, los que quedan cerca del camino del bot sin tocarlo. `camino` son las frutas en cada paso del tramo. */
function moscasPara(tramo, d, camino) {
  const buenas = [];
  for (const sitio of sitiosPara(tramo)) for (const fase of [0, .7, 1.4]) {
    const mosca = { ...sitio, dura: Math.round((Math.abs(sitio.dx || sitio.dy) / (sitio.dx ? 2.2 + d * 1.6 : 2 + d)) * 100) / 100, para: .3, fase };
    let cerca = 0, libre = true;
    camino.forEach((frutas, n) => {
      const { x, y } = moscaEn(mosca, n / 60);
      for (const f of frutas) {
        const dx = Math.abs(f.x - x) - FRUTA.medio - MOSCA.medio, dy = Math.abs(f.y - FRUTA.alto / 2 - y) - FRUTA.alto / 2 - MOSCA.alto;
        if (dx < .15 && dy < .15) libre = false;
        else if (dx < 2 && dy < 1) cerca++;
      }
    });
    if (libre && cerca > 20) buenas.push({ mosca, cerca });
  }
  const elegidas = [];
  for (const { mosca } of buenas.sort((a, b) => b.cerca - a.cerca)) {
    if (elegidas.length < 1 + Math.round(d * 2) && elegidas.every(o => Math.abs(o.x - mosca.x) > 5 || Math.abs(o.y - mosca.y) > 3)) elegidas.push(mosca);
  }
  return elegidas;
}

/* ── Grabar ── */

function graba(nombre) {
  const pista = nombre[0] === 'p', n = +nombre.replace(/\D/g, ''), d = pista ? PISTAS[n - 1].d : dificultad(n);
  const viaje = (semillas, mareas) => pista ? viajeDePista(n, { semillas, mareas }) : viajeDe(n, { semillas, mareas });
  const crea = medidas => pista ? creaPista(n, medidas) : creaNivel(n, medidas);
  const semillas = [], mareas = [];
  viaje([]).filter(t => t.tipo).forEach(({ tipo }, k) => {
    const { receta, alturas } = semillaPara(viaje, semillas, k);
    mareas.push(!pista && conMarea(n, tipo) ? mareaPara(receta, alturas) : 0);
  });
  let nivel = crea({ semillas, mareas });
  const caminos = nivel.tramos.map(() => []);
  const { teclas, tiempos } = juega(nivel, ({ estado }) => { if (!estado.viaje) caminos[estado.tramo].push(estado.frutas.map(({ x, y }) => ({ x, y }))); });
  const moscas = {};
  nivel.tramos.forEach((t, k) => {
    if (!t.espejo) return;
    const { x, y } = t.cuadro, suyas = moscasPara(t, d, caminos[k]).map(m => ({ ...m, x: Math.round((m.x - x) * 100) / 100, y: Math.round((m.y - y) * 100) / 100 }));
    if (suyas.length) moscas[k] = suyas;
  });
  // Lo grabado tiene que servir también con las moscas puestas.
  nivel = crea({ semillas, mareas, moscas });
  const mundo = crearMundo(nivel);
  mundo.estado.fase = 'juega';
  for (const m of teclas) paso(mundo, m);
  if (mundo.estado.fase !== 'gana' || mundo.estado.caidas) throw new Error(`Al repetir la partida de ${nombre} quedó en ${mundo.estado.fase}, tramo ${mundo.estado.tramo}.`);
  // El bot mueve una fruta a la vez: dos personas las mueven juntas, pero dudan y se caen.
  const segundos = resultado(mundo).segundos, meta = Math.ceil(segundos * 1.7 / 10) * 10;
  mkdirSync(CARPETA, { recursive: true });
  writeFileSync(archivoDe(pista ? `pista-${n}` : `nivel-${n}`), JSON.stringify({ meta, semillas, mareas, moscas, segundos, tiempos: tiempos.map(Math.round), teclas: [0, 1].map(i => aprieta(teclas.map(m => m[i]))) }, null, 1) + '\n');
  console.log(`${nombre}: el bot tardó ${segundos} s (${tiempos.map(Math.round).join(' + ')}); meta ${meta} s; ${nivel.calcos.length} calcomanías; ${Object.values(moscas).flat().length} moscas; mapa ${nivel.mapa[0].length} × ${nivel.mapa.length}`);
}

/** Lo que el juego necesita de las partidas grabadas. */
function reune() {
  const todas = readdirSync(CARPETA).filter(a => a.endsWith('.json')).map(a => ({ a: a.slice(0, -5), ...JSON.parse(readFileSync(new URL(a, CARPETA), 'utf8')) }));
  const lista = tipo => todas.filter(t => t.a.startsWith(tipo)).map(t => ({ n: +t.a.split('-')[1], ...t })).sort((a, b) => a.n - b.n)
    .map(({ n, meta, semillas, mareas, moscas }) => {
      const m = { meta, semillas, ...mareas.some(Boolean) && { mareas }, ...Object.keys(moscas).length && { moscas } };
      return `  ${n}: ${JSON.stringify(m).replace(/"(\w+)":/g, '$1: ').replaceAll(',', ', ')},`;
    }).join('\n');
  writeFileSync(MEDIDAS, `// © 2026 FilyRincon. Todos los derechos reservados.\n// Lo escribe herramientas/graba.js: no se edita a mano. Con estas semillas el bot terminó cada recorrido.\nexport const MEDIDAS = {\n${lista('nivel')}\n};\nexport const MEDIDAS_PISTAS = {\n${lista('pista')}\n};\n`);
}

const pedidos = process.argv.slice(2).filter(a => !a.startsWith('--'));
const fallas = [];
if (!process.argv.includes('--reune')) {
  for (const nombre of pedidos.length ? pedidos : [...Array.from({ length: 30 }, (_, i) => String(i + 1)), ...PISTAS.map((_, i) => `p${i + 1}`)]) {
    try { graba(nombre); } catch (e) { fallas.push(nombre); console.log(`${nombre}: ${e.message}`); }
  }
}
if (!process.argv.includes('--aparte')) reune();
if (fallas.length) { console.log(`Faltan: ${fallas.join(', ')}`); process.exitCode = 1; }
