// © 2026 FilyRincon. Todos los derechos reservados.
// Saca de las partidas grabadas las rutas que siguen los bots. Hay que correrlo después de `npm run graba`:
//   npm run rutas          todas (tarda varios minutos, en cuatro procesos)
//   npm run rutas 6 7 p1   solo esos niveles; p1, p2… son las pistas de las carreras
// De cada nivel: corta la partida en tandas (lo que hace una fruta de corrido entre dos descansos), les busca más maneras a las que
// dependen del momento o de una caja, averigua qué necesita cada una de la otra fruta y escribe publico/src/bot/rutas-datos.js. Qué
// quiere decir cada dato está en publico/src/bot/rutas.js.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { señalesActivas } from '../publico/src/fisica/mecanismos.js';
import { barcaEn } from '../publico/src/fisica/moviles.js';
import { crearMundo, paso } from '../publico/src/fisica/mundo.js';
import { apoyo, corrida } from '../publico/src/bot/ensayo.js';
import { aMando } from '../publico/src/en-linea/sincronia.js';
import { claveDe } from '../publico/src/bot/rutas.js';
import { NIVELES, PISTAS } from '../publico/src/niveles/index.js';
import { busca, copia, rumbo } from '../pruebas/ayudas/buscador.js';
import { aprieta, archivoDe, leePartida } from '../pruebas/ayudas/partidas.js';

const DATOS = new URL('../publico/src/bot/rutas-datos.js', import.meta.url), YO = fileURLToPath(import.meta.url);
const QUIETA = { izq: false, der: false, salta: false }, JUNTAS = [QUIETA, QUIETA];
const FUTURO = 840, CADA = 4, HUECO = 120;        // hasta dónde se mira si una tanda sale, de a cuántos pasos, y cuánto se puede esperar

/** Cambia si cambia la partida grabada: así una prueba sabe si las rutas quedaron viejas. */
export const huellaDe = nombre => createHash('sha1').update(readFileSync(archivoDe(nombre), 'utf8').trim()).digest('hex').slice(0, 10);

const señales = (tramo, e) => [...señalesActivas({ nivel: tramo, estado: e })].sort().join();
const aprietaAlgo = m => m.izq || m.der || m.salta;
const seMueve = tramo => ['moscas', 'barcas', 'galletas'].some(c => tramo[c]?.length);
/** Quieta en `x`. El signo de la velocidad que le quedó importa: al salir hacia el otro lado, el primer paso empuja el triple. */
const quieta = (f, x, signo) => Object.assign(f, { x, px: x, vx: signo * 1e-7, vy: 0, suelo: true, enAire: 0, saltoPedido: 0, solto: true });
/** Pasa el tiempo con las dos quietas, hasta que `ya` o se arruine alguna. */
function espera(tramo, e, pasos, ya = () => false) { for (let c = 0; c < pasos && e.fase === 'juega' && !ya(); c++) paso({ nivel: tramo, estado: e }, JUNTAS); }
const cayendo = e => e.cajas.some(c => c.vy > .5);

function enMeta(tramo, e, f, m) {
  if (Math.abs(f.x - m.x) > (m.r ?? .3) || !f.suelo) return false;
  return m.asc !== undefined ? Math.abs(f.y - e.ascensores[m.asc].y) < .03 && apoyo(tramo, e, f) === m.asc : Math.abs(f.y - m.y) < .03;
}
/** La fruta `i` aprieta esas teclas desde `e`, que cambia, y luego suelta. ¿Queda quieta en la meta y todo como debía? */
function sale(tramo, e, i, teclas, meta, sirve = null) {
  const g = { nivel: tramo, estado: e }, mandos = [QUIETA, QUIETA], f = e.frutas[i];
  for (let c = 0; c < teclas.length + 90 + (sirve ? 60 : 0) && e.fase === 'juega'; c++) {
    mandos[i] = teclas[c] ?? QUIETA;
    paso(g, mandos);
    if (c >= teclas.length && f.suelo && Math.abs(f.vx) < .02 && enMeta(tramo, e, f, meta) && (!sirve || sirve(e))) return true;
  }
  return e.fase === 'gana';
}
/** Avanza `e` con esas teclas de la fruta `i`. */
function avanza(tramo, e, i, teclas) { const m = [QUIETA, QUIETA]; for (const t of teclas) { m[i] = t; paso({ nivel: tramo, estado: e }, m); } }

/* ── 1. Cortar la partida ── */

/** La partida repetida: de cada tramo, qué se apretó en cada paso y cómo estaba todo antes. */
function fotos(nivel) {
  const { teclas } = leePartida(claveDe(nivel)), mundo = crearMundo(nivel), tramos = nivel.tramos.map(() => ({ cuadros: [], foto: [] }));
  mundo.estado.fase = 'juega';
  for (let n = 0; n < teclas[0].length && mundo.estado.fase === 'juega'; n++) {
    const e = mundo.estado, mandos = [teclas[0][n], teclas[1][n]];
    if (!e.viaje) { tramos[e.tramo].cuadros.push(mandos); tramos[e.tramo].foto.push(copia(e)); }
    paso(mundo, mandos);
  }
  return tramos;
}
/** Las tandas: { i, n0, n1, nk }, entre los pasos `n0` y `n1`; `nk` es el último en que aprieta algo. */
function cortes(tramo, { cuadros, foto }) {
  const N = foto.length, fruta = (n, i) => foto[Math.min(n, N - 1)].frutas[i], lista = [];
  for (const i of [0, 1]) {
    const descansa = n => {
      if (aprietaAlgo(cuadros[n][i])) return false;
      const en = apoyo(tramo, foto[n], fruta(n, i));
      return en !== null && Math.abs(fruta(n, i).x - fruta(n + 1, i).x) < .004 && (typeof en === 'number' || Math.abs(fruta(n, i).y - fruta(n + 1, i).y) < .001);
    };
    const descansos = [];
    for (let n = 0; n < N;) {
      if (!descansa(n)) { n++; continue; }
      const a = n;
      while (n < N && descansa(n)) n++;
      if (n - a >= 6 || n === N) descansos.push([a, n]);
    }
    if (!descansos.length || descansos[0][0] > 0) descansos.unshift([0, 0]);
    descansos.forEach(([, n0], j) => {
      const n1 = descansos[j + 1]?.[0] ?? N - 1;
      if (n0 >= N) return;
      let nk = n0;
      for (let n = n0; n <= n1; n++) if (aprietaAlgo(cuadros[n][i])) nk = n;
      lista.push({ i, n0, n1, nk });
    });
  }
  // Si la otra empieza algo a mitad de una tanda, y ahí esta va casi quieta, también se corta.
  const parte = () => {
    for (const t of lista) for (const v of lista) {
      if (v.i === t.i || v.n0 <= t.n0 + 10 || v.n0 >= t.nk - 3) continue;
      const f = fruta(v.n0, t.i), n = v.n0;
      if (apoyo(tramo, foto[n], f) === null || Math.abs(f.vx) >= 2) continue;
      let ultima = t.n0;
      for (let k = t.n0; k < n; k++) if (aprietaAlgo(cuadros[k][t.i])) ultima = k;
      lista.push({ i: t.i, n0: n, n1: t.n1, nk: t.nk });
      t.n1 = n; t.nk = ultima;
      return true;
    }
    return false;
  };
  while (parte());
  lista.sort((a, b) => a.n0 - b.n0 || a.i - b.i);
  for (const t of lista) t.teclas = cuadros.slice(t.n0, t.nk + 1).map(c => c[t.i]);
  return lista;
}

/* ── 2. Que cada tanda salga sola, y con más de una manera si no siempre sale ── */

/** Dónde buscar camino: lo que encierra esos puntos, con margen. */
const zonaDe = (puntos, [x, arriba, abajo] = [4, 6, 4]) => ({ x0: Math.min(...puntos.map(p => p.x)) - x, x1: Math.max(...puntos.map(p => p.x)) + x, y0: Math.min(...puntos.map(p => p.y)) - arriba, y1: Math.max(...puntos.map(p => p.y)) + abajo });
/** Lo que falta para llegar a la meta pasando por las calcomanías que aún no se toman. */
function faltaPor(tramo, i, meta, calcos) {
  const llega = rumbo(tramo, meta.x, meta.y), hacia = calcos.map(k => { const c = tramo.calcos[k - tramo.desdeCalco]; return { k, c, falta: rumbo(tramo, c.x, c.y) }; });
  const falta = s => {
    let f = s.frutas[i], t = 0;
    for (const { k, c, falta } of hacia) if (!s.calcos[k]) { t += falta(f); f = c; }
    return t + llega(f);
  };
  return { falta, puntos: hacia.map(h => h.c) };
}
function camino(tramo, e, i, meta, calcos, tope, sirve = null) {
  const { falta, puntos } = faltaPor(tramo, i, meta, calcos);
  return busca({ nivel: tramo, estado: e }, i, s => enMeta(tramo, s, s.frutas[i], { ...meta, r: .25 }) && Math.abs(s.frutas[i].vx) < 2 && calcos.every(k => s.calcos[k]) && (!sirve || sirve(s)), falta, zonaDe([e.frutas[i], meta, ...puntos]), tope);
}
/** Como `camino`, pero montándose antes en esas barcas, una por una. */
function caminoPor(tramo, e, i, meta, calcos, barcas, tope) {
  const g = copia(e), todo = [];
  for (const n of barcas) {
    const b = tramo.barcas[n], f0 = g.frutas[i], aqui = s => { const f = s.frutas[i], { x, y } = barcaEn(b, s.tt); return { f, x, y }; };
    const zona = { x0: Math.min(f0.x, b.x) - 4, x1: Math.max(f0.x, b.x + b.dx || 0) + b.ancho + 4, y0: Math.min(f0.y, b.y + (b.dy ?? 0)) - 6, y1: Math.max(f0.y, b.y) + 4 };
    const c = busca({ nivel: tramo, estado: g }, i, s => { const { f, x, y } = aqui(s); return f.suelo && Math.abs(f.y - y) < .02 && f.x > x && f.x < x + b.ancho; },
      s => { const { f, x, y } = aqui(s); return Math.max(Math.abs(f.x - x - b.ancho / 2) / 7, Math.abs(f.y - y) / 4); }, zona, tope);
    if (!c) return null;
    todo.push(...c); avanza(tramo, g, i, c);
  }
  const c = camino(tramo, g, i, meta, calcos.filter(k => !g.calcos[k]), tope);
  return c && [...todo, ...c];
}
const enBarca = (tramo, e, f) => f.suelo ? (tramo.barcas ?? []).findIndex(b => { const { x, y } = barcaEn(b, e.tt); return Math.abs(f.y - y) < .02 && f.x > x - .2 && f.x < x + b.ancho + .2; }) : -1;

/** Cómo estará todo más adelante si nadie se mueve. */
function futuros(tramo, e) {
  const g = copia(e), v = [];
  for (let c = 0; c < FUTURO && g.fase === 'juega'; c++) { if (c % CADA === 0) v.push(copia(g)); paso({ nivel: tramo, estado: g }, JUNTAS); }
  return v;
}
const momentos = (tramo, F, i, claves, meta, sirve) => F.map(s => claves.some(k => sale(tramo, copia(s), i, k, meta, sirve)));
/** El rato más largo en que no sale: cuánto dura, dónde empieza y su mitad. */
function hueco(v) {
  let peor = 0, de = 0, seguidos = 0, ini = 0;
  v.forEach((bien, n) => { if (bien) { seguidos = 0; return; } if (!seguidos) ini = n; if (++seguidos > peor) { peor = seguidos; de = ini; } });
  return { largo: peor * CADA, medio: de + (peor >> 1), de };
}

const cerca = (a, b) => Math.abs(a.x - b.x) < .15 && Math.abs(a.y - b.y) < .05;

/** Cuánto corre esa tanda la caja `k`, y no la otra fruta. */
function loEmpuja(foto, { i, n0, n1 }, k) {
  let suma = 0;
  for (let n = n0; n < n1; n++) { const f = foto[n].frutas[i], a = foto[n].cajas[k], d = Math.abs(foto[n + 1].cajas[k].x - a.x); if (Math.abs(f.x - a.x) < 1.35 && Math.abs(f.y - a.y) < 1.4) suma += d; }
  return suma;
}
/** Las tandas de un tramo, cada una comprobada sola: con la otra quieta y desde donde terminó la anterior. */
function tandasDe(tramo, { cuadros, foto }, lista, nombre) {
  const donde = [0, 1].map(i => ({ x: tramo.inicio[i].x, signo: 0 }));
  const firme = n => { let k = n; while (k < foto.length - 1 && k < n + 90 && cayendo(foto[k])) k++; return foto[k]; };
  return lista.map((T, o) => {
    const { i } = T, S = copia(foto[T.n0]);
    // Empezó con el ascensor en camino: quien la repita puede llegar cuando ya paró, así que se parte de ahí.
    if (typeof apoyo(tramo, S, S.frutas[i]) === 'number') {
      const z = copia(S), alturas = () => z.ascensores.map(a => a.y).join();
      let c = 0, antes;
      do { antes = alturas(); espera(tramo, z, 1); c++; } while (z.fase === 'juega' && c < 400 && antes !== alturas());
      if (c > 3 && z.fase === 'juega') Object.assign(S, z);
    }
    // La otra venía empujando una caja: se parte de cuando la dejó quieta, que es como la va a encontrar quien espere su turno.
    const V = tramo.cajas.length && Math.abs(S.frutas[1 - i].vx) > .1 ? lista.find(v => v.i !== i && v.n0 < T.n0 && v.n1 > T.n0) : null;
    let asentada = false;
    if (V) {
      const z = copia(S);
      avanza(tramo, z, V.i, cuadros.slice(T.n0, Math.max(T.n0, V.nk + 1)).map(c => c[V.i])); espera(tramo, z, 30); espera(tramo, z, 60, () => !cayendo(z));
      if (z.fase === 'juega' && z.cajas.some((c, k) => Math.abs(c.x - S.cajas[k].x) > .1)) { Object.assign(S, z); asentada = true; if (donde[1 - i].corrida) quieta(S.frutas[1 - i], donde[1 - i].x, donde[1 - i].signo); }
    }
    const fin = firme(T.n1), ff = foto[T.n1].frutas[i], f0 = S.frutas[i], en = apoyo(tramo, foto[T.n1], ff), en0 = apoyo(tramo, S, f0);
    const meta = { x: ff.x, y: ff.y, ...typeof en === 'number' && { asc: en } };
    const calcos = foto[T.n1].calcos.map((c, k) => c && !foto[T.n0].calcos[k] && tramo.calcos[k - tramo.desdeCalco]?.fruta === i ? k : -1).filter(k => k >= 0);
    const otraMueve = cuadros.slice(T.n0, T.n1).some(c => aprietaAlgo(c[1 - i])), empuja = S.cajas.map((_, k) => loEmpuja(foto, T, k) > .6);
    const sirve = s => s.fase === 'gana' || (s.palancas.every((p, k) => p === fin.palancas[k] || (otraMueve && p === S.palancas[k]))
      && s.cajas.every((c, k) => cerca(c, fin.cajas[k]) || (otraMueve && !empuja[k] && cerca(c, S.cajas[k]))) && calcos.every(k => s.calcos[k]));
    const R = { i, o, n0: T.n0, n1: T.n1, nk: T.nk, y0: f0.y, asc0: typeof en0 === 'number' ? en0 : undefined, meta, calcos, claves: [], sitios: [], hueco: 0, dura: T.n1 - T.n0 };
    // Sirve también que la caja quede cerca y apretando lo mismo.
    const casi = s => s.fase === 'gana' || (s.palancas.every((p, k) => p === fin.palancas[k]) && s.cajas.every((c, k) => Math.abs(c.x - fin.cajas[k].x) < .6 && Math.abs(c.y - fin.cajas[k].y) < .1) && calcos.every(k => s.calcos[k]) && señales(tramo, s) === señales(tramo, fin));
    // Tal cual, desde donde quedó antes o desde donde estaba en la partida; si no, se le busca camino.
    let s = null, desde = null, basta = sirve;
    for (const d of donde[i].corrida ? [] : [donde[i], { x: f0.x, signo: Math.sign(f0.vx) }]) {
      const z = copia(S); quieta(z.frutas[i], d.x, d.signo);
      // Dejar quieta la caja corrió el reloj de las moscas: puede tocar esperar el mismo momento.
      const como = (asentada ? [sirve, casi] : [sirve]).find(bien => (asentada ? futuros(tramo, z) : [z]).some(g => sale(tramo, s = copia(g), i, T.teclas, meta, bien)));
      if (como) { desde = d; basta = como; R.claves.push(T.teclas); break; }
    }
    if (!desde) {
      desde = donde[i];
      for (const w of [0, 40, 100]) {
        const g = copia(S); quieta(g.frutas[i], desde.x, desde.signo); espera(tramo, g, w);
        if (g.fase !== 'juega') break;
        const c = camino(tramo, g, i, meta, calcos, 20000);
        s = copia(g);
        if (c && sale(tramo, s, i, c, meta, sirve)) { R.claves.push(c); break; }
        const otra = tramo.cajas.length ? camino(tramo, g, i, meta, calcos, 30000, casi) : null;
        s = copia(g);
        if (otra && sale(tramo, s, i, otra, meta, casi)) { R.claves.push(otra); basta = casi; break; }
      }
      if (!R.claves.length) s = copia(fin);
    }
    Object.assign(R, { x0: desde.x, s0: desde.signo });
    const lejos = s.fase !== 'gana' && meta.asc === undefined && R.claves.length ? seguro(tramo, s, i) : null;
    if (lejos) { avanza(tramo, s, i, lejos); R.claves = R.claves.map(c => [...c, ...Array(20).fill(QUIETA), ...lejos]); meta.x = s.frutas[i].x; }
    // Y que las demás tandas la encuentren ya corrida, no donde le pasaba algo por encima.
    if (lejos) for (let n = T.n1 + 1; n < foto.length && Math.abs(foto[n].frutas[i].x - ff.x) < .5; n++) quieta(foto[n].frutas[i], meta.x, 1);
    const g = s.fase === 'gana' ? ff : s.frutas[i];
    donde[i] = { x: g.x, signo: Math.sign(g.vx), corrida: !!lejos }; R.meta.x = g.x; R.s1 = donde[i].signo;
    R.efecto = { cajas: s.cajas.map((c, k) => cerca(c, S.cajas[k]) ? null : [k, c.x, c.y]).filter(Boolean), palancas: s.palancas.map((p, k) => p === S.palancas[k] ? null : [k, p]).filter(Boolean) };
    if (seMueve(tramo) || !R.claves.length) masManeras(tramo, R, S, T, foto, basta);
    if (!R.claves.length && !R.sitios.length) deGalletaEnGalleta(tramo, R, foto);
    if (!R.claves.length && !R.sitios.length) console.error(`${nombre} o${o}: esta tanda no sale sola, los bots la pasarán con burbuja`);
    return R;
  });
}
/** Si donde quedó le pasa algo por encima, las teclas para esperar un poco más allá; null si ahí está bien. La marea no cuenta: sube igual. */
function seguro(tramo, e, i) {
  const peligra = (teclas = []) => { const g = copia(e), y = g.frutas[i].y; avanza(tramo, g, i, teclas); espera(tramo, g, FUTURO); return g.fase === 'pierde' ? g.caida.letra !== 'marea' : Math.abs(g.frutas[i].y - y) > .05; };
  if (!peligra()) return null;
  for (let d = .5; d <= 4; d += .5) for (const lado of [-1, 1]) {
    const teclas = corrida(e.frutas[i], e.frutas[i].x + d * lado).map(aMando);
    if (!peligra(teclas)) return teclas;
  }
  return null;
}
/** Parte la tanda en pasitos entre pisos firmes y le busca más maneras, hasta que se espere poco. */
function masManeras(tramo, R, S, T, foto, sirve) {
  const { i, meta, calcos } = R;
  quieta(S.frutas[i], R.x0, R.s0);
  const F = futuros(tramo, S), v = momentos(tramo, F, i, R.claves, meta, sirve), h = hueco(v);
  R.hueco = h.largo;
  if (h.largo <= HUECO) return;
  // Por dónde pasa: los pisos donde podría quedarse, y las barcas que toma entre uno y otro.
  const n = v.indexOf(true), clave = n < 0 ? T.teclas : R.claves[0], e = n < 0 ? copia(foto[T.n0]) : copia(F[n]), pasa = [];
  let ultimo = -99, tomadas = [...e.calcos], barcas = [];
  for (let c = 0; c < T.teclas.length - 25; c++) {
    avanza(tramo, e, i, [clave[c] ?? QUIETA]);
    if (e.fase !== 'juega') break;
    const f = e.frutas[i], barca = enBarca(tramo, e, f);
    if (barca >= 0 && barcas.at(-1) !== barca) barcas.push(barca);
    if (c - ultimo < 28 || c < 25 || apoyo(tramo, e, f) !== 'piso') continue;
    const q = copia(e), fq = q.frutas[i];
    espera(tramo, q, 60);
    if (q.fase !== 'juega' || apoyo(tramo, q, fq) !== 'piso' || Math.abs(fq.x - f.x) > 1.2 || Math.abs(fq.y - f.y) > .5) continue;
    const z = copia(q); espera(tramo, z, FUTURO);
    if ((z.fase === 'pierde' && z.caida.letra !== 'marea') || Math.abs(z.frutas[i].x - fq.x) > .3) continue;          // ahí la alcanza algo, o se la lleva una barca
    pasa.push({ x: fq.x, y: fq.y, calcos: calcos.filter(k => e.calcos[k] && !tomadas[k]), barcas });
    barcas = []; tomadas = [...e.calcos]; ultimo = c;
  }
  // De sitio en sitio. Si a uno no se puede llegar, o de él no hay salida, se prueba sin ese.
  let lista = pasa, alFinal = barcas;
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    const { sitios, falla } = deSitioEnSitio(tramo, R, S, sirve, lista, alFinal);
    if (sitios) { R.sitios = sitios; R.hueco = Math.min(h.largo, Math.max(...sitios.map(s => s.h))); return; }
    if (!lista.length) return;
    const cual = falla < lista.length ? falla : lista.length - 1, q = lista[cual];
    lista = lista.filter(p => p !== q).map((p, n) => n === cual ? { ...p, barcas: [...q.barcas, ...p.barcas], calcos: [...q.calcos, ...p.calcos] } : p);
    if (cual === lista.length) alFinal = [...q.barcas, ...alFinal];
  }
}
function deSitioEnSitio(tramo, R, S, sirve, pasa, alFinal) {
  const { i, meta } = R, metas = [...pasa.map(p => ({ m: { x: p.x, y: p.y }, calcos: p.calcos, barcas: p.barcas })), { m: meta, fin: true, barcas: alFinal, calcos: R.calcos.filter(k => !pasa.some(p => p.calcos.includes(k))) }];
  let est = copia(S), aqui = { x: R.x0, s: R.s0 };
  const sitios = [];
  for (const [cual, p] of metas.entries()) {
    const bien = p.fin ? sirve : s => p.calcos.every(k => s.calcos[k]), F = futuros(tramo, est), claves = metas.length === 1 ? [...R.claves] : [], mirados = new Set();
    let v = claves.length ? momentos(tramo, F, i, claves, p.m, bien) : F.map(() => false), h = hueco(v);
    for (let intento = 0; intento < (p.barcas.length ? 9 : 6) && h.largo > HUECO * .75; intento++) {
      let n = claves.length ? h.medio : Math.min(F.length - 1, intento * 9);
      if (mirados.has(n)) n = Math.min(F.length - 1, h.de + 2 + intento * 3);
      mirados.add(n);
      const c = caminoPor(tramo, copia(F[n]), i, p.m, p.calcos, p.barcas, p.barcas.length ? 20000 : 8000), mas = c && momentos(tramo, F, i, [c], p.m, bien);
      if (!mas?.some(Boolean)) continue;
      claves.push(c); v = v.map((si, n) => si || mas[n]); h = hueco(v);
    }
    if (!claves.length) return { falla: cual };
    const n = v.findIndex(Boolean);
    claves.some(k => { const q = copia(F[n]); if (!sale(tramo, q, i, k, p.m, bien)) return false; est = q; return true; });
    const f = est.frutas[i];
    sitios.push({ s0: aqui.s, m: { ...p.m, x: p.fin ? meta.x : f.x }, claves, h: h.largo });
    aqui = { x: f.x, s: Math.sign(f.vx) };
    if (est.fase === 'juega') quieta(f, f.x, aqui.s);
  }
  return { sitios };
}
/** Sobre galletas no hay piso firme donde partirla: se busca el camino de una meta del nivel a la siguiente, sin parar en ninguna. */
function deGalletaEnGalleta(tramo, R, foto) {
  const pasos = (tramo.pasos ?? []).filter(p => p.i === R.i && p.x !== undefined), fin = pasos.findIndex(p => Math.abs(p.x - R.meta.x) < .7 && Math.abs(p.y - R.meta.y) < .1);
  const ini = pasos.slice(0, Math.max(0, fin)).findLastIndex(p => Math.abs(p.x - R.x0) < .9 && Math.abs(p.y - R.y0) < .1);
  if (fin < 0) return;
  const base = copia(foto[R.n0]);
  quieta(base.frutas[R.i], R.x0, R.s0);
  for (let w = 0; w < 700 && R.claves.length < 4; w += 45) {
    const e = copia(base), todo = [];
    espera(tramo, e, w);
    if (e.fase !== 'juega') break;
    const S = copia(e);
    const llega = [...pasos.slice(ini + 1, fin), null].every(p => {
      const { x, y } = p ?? R.meta, falta = rumbo(tramo, x, y), tomadas = s => R.calcos.every(k => s.calcos[k]);
      const c = busca({ nivel: tramo, estado: e }, R.i, s => { const f = s.frutas[R.i]; return f.suelo && Math.abs(f.x - x) < (p ? p.r ?? .5 : .25) && Math.abs(f.y - y) < .05 && (!!p || (Math.abs(f.vx) < 2 && tomadas(s))); }, s => falta(s.frutas[R.i]), zonaDe([e.frutas[R.i], { x, y }], [5, 7, 4]), p ? 9000 : 15000);
      if (c) { todo.push(...c); avanza(tramo, e, R.i, c); }
      return !!c;
    });
    if (llega && sale(tramo, S, R.i, todo, R.meta, s => R.calcos.every(k => s.calcos[k]))) { R.claves.push(todo); R.meta.x = S.frutas[R.i].x; }
  }
  if (R.claves.length) R.hueco = 0;
}

/* ── 3. Una caja nunca queda dos veces en el mismo centímetro ── */

/** De paradita en paradita, por donde pasaba la manera que ya se conoce. */
function guiado(tramo, base, S, R, teclas, sirve, cada, tope) {
  const { i, meta } = R, g = copia(base), e = copia(S), puntos = [], todo = [];
  let ultimo = 0, tenia = [...g.calcos];
  for (let c = 0; c < teclas.length; c++) {
    avanza(tramo, g, i, [teclas[c]]);
    const f = g.frutas[i];
    if (g.fase !== 'juega') break;
    if (f.suelo && c - ultimo >= cada && teclas.length - c > 25) { puntos.push({ x: f.x, y: f.y, calcos: R.calcos.filter(k => g.calcos[k] && !tenia[k]), cajas: g.cajas.map(c => ({ ...c })) }); tenia = [...g.calcos]; ultimo = c; }
  }
  for (const p of [...puntos, null]) {
    const { x, y } = p ?? meta, falta = rumbo(tramo, x, y);
    const c = busca({ nivel: tramo, estado: e }, i, s => {
      const f = s.frutas[i];
      if (!p) return enMeta(tramo, s, f, { ...meta, r: .25 }) && Math.abs(f.vx) < 2 && sirve(s);
      return f.suelo && Math.abs(f.x - x) < .8 && Math.abs(f.y - y) < .06 && p.calcos.every(k => s.calcos[k]) && s.cajas.every((c, j) => Math.abs(c.x - p.cajas[j].x) < .5 && Math.abs(c.y - p.cajas[j].y) < .3);
    }, s => falta(s.frutas[i]), zonaDe([e.frutas[i], { x, y }], [5, 7, 5]), p ? tope : tope * 2);
    if (!c) return null;
    todo.push(...c); avanza(tramo, e, i, c);
  }
  return todo;
}

/** Corre un poco cada caja: las tandas que ya no salen reciben otra manera que sí. */
function tolera(tramo, foto, tandas) {
  if (tramo.cajas?.length) for (const R of tandas) {
    if (R.sitios.length || !R.claves.length) continue;
    const { i, meta } = R, base = copia(foto[R.n0]), f = base.frutas[i];
    quieta(f, R.x0, R.s0); espera(tramo, base, 60, () => !cayendo(base));
    let fin = null;
    R.claves.some(q => { const g = copia(base); if (sale(tramo, g, i, q, meta)) fin = g; return fin; });
    if (!fin) continue;
    const movio = fin.cajas.map((c, j) => Math.abs(c.x - base.cajas[j].x) > .1 || Math.abs(c.y - base.cajas[j].y) > .1);
    base.cajas.forEach((_, j) => {
      let malas = 0;
      for (const dx of [-.05, .05, -.12, .12, -.2, .2]) {
        const S = copia(base), b = S.cajas[j], y0 = b.y;
        b.x += dx;
        const como = S.cajas.map((c, k) => movio[k] ? fin.cajas[k] : { ...c });
        const sirve = s => s.fase === 'gana' || (R.calcos.every(c => s.calcos[c]) && s.palancas.every((p, k) => p === fin.palancas[k]) && s.cajas.every((c, k) => Math.abs(c.x - como[k].x) < .15 && Math.abs(c.y - como[k].y) < .1));
        if (Math.abs(b.x - f.x) < 1.22 && Math.abs(b.y - f.y) < 1.5) continue;          // no cabe: queda encima de la fruta
        for (let c = 0; c < 20; c++) paso({ nivel: tramo, estado: S }, JUNTAS);
        if (Math.abs(b.y - y0) > .02 || Math.abs(b.x - base.cajas[j].x - dx) > .01) continue;
        quieta(S.frutas[i], R.x0, R.s0);
        // Si no se puede dejar la caja justo ahí, sirve que quede cerca y apretando lo mismo.
        const casi = s => s.fase === 'gana' || (R.calcos.every(c => s.calcos[c]) && s.cajas.every((c, k) => Math.abs(c.x - como[k].x) < .6 && Math.abs(c.y - como[k].y) < .1) && señales(tramo, s) === señales(tramo, fin));
        const vale = q => q && [sirve, casi].some(bien => sale(tramo, copia(S), i, q, meta, bien));
        if (R.claves.some(vale)) continue;
        let otra = null;
        for (const [bien, cada, tope] of [[sirve, 45, 4000], [sirve, 90, 5000], [casi, 45, 4000], [casi, 90, 5000]]) if (!vale(otra)) otra = guiado(tramo, base, S, R, R.claves[0], bien, cada, tope);
        if (!vale(otra) && !R.efecto.cajas.length) otra = busca({ nivel: tramo, estado: S }, i, s => enMeta(tramo, s, s.frutas[i], { ...meta, r: .25 }) && Math.abs(s.frutas[i].vx) < 2 && sirve(s), faltaPor(tramo, i, meta, R.calcos).falta, zonaDe([{ x: R.x0, y: f.y }, meta, b.x < R.x0 || b.x > meta.x ? { x: b.x, y: f.y } : meta, ...faltaPor(tramo, i, meta, R.calcos).puntos]), 8000);
        if (vale(otra)) R.claves.push(otra); else if (++malas > 1) break;
      }
    });
  }
}

/* ── 4. Qué necesita cada tanda de la otra fruta ── */

/** Los sitios de una tanda y las maneras de ir de uno a otro. */
function arma(R) {
  const sitios = [{ x: R.x0, y: R.y0, s: R.s0, asc: R.asc0 }], tramitos = [];
  if (R.sitios.length > 1) R.sitios.slice(0, -1).forEach((p, k) => sitios.push({ x: p.m.x, y: p.m.y, s: R.sitios[k + 1].s0 }));
  sitios.push({ x: R.meta.x, y: R.meta.y, s: R.s1, asc: R.meta.asc });
  for (const teclas of R.claves) tramitos.push({ de: 0, a: sitios.length - 1, teclas });
  R.sitios.forEach((p, k) => p.claves.forEach(teclas => { if (!(R.sitios.length === 1 && R.claves.includes(teclas))) tramitos.push({ de: k, a: k + 1, teclas }); }));
  return { sitios, tramitos };
}
/** La fruta de la tanda `R` la hace desde `e`, que cambia, esperando si hace falta. */
function logra(tramo, e, R, maximo = tramo.barcas?.length ? 760 : 420) {
  const { i, sitios, tramitos } = R, fin = sitios.length - 1, mueve = seMueve(tramo), f = () => e.frutas[i];
  let s = 0, quietos = 0, huella = '';
  for (let c = 0; c < maximo && e.fase === 'juega';) {
    const o = sitios[s];
    if (f().suelo && Math.abs(f().x - o.x) < .35 && Math.abs(f().y - o.y) < .03 && Math.abs(f().vx) < .3) {
      const listo = tramitos.some(t => {
        if (t.de !== s) return false;
        const q = copia(e);
        quieta(q.frutas[i], o.x, o.s);
        if (!sale(tramo, q, i, t.teclas, sitios[t.a])) return false;
        if (q.fase !== 'gana' && t.a === fin && Math.abs(R.x0 - R.meta.x) < 1.5 && !R.calcos.every(c => q.calcos[c])) return false;
        Object.assign(e, q); s = t.a;
        return true;
      });
      if (listo) { if (s === fin || e.fase === 'gana') return true; c += 10; continue; }
    }
    for (let k = 0; k < (mueve ? 6 : 12); k++, c++) paso({ nivel: tramo, estado: e }, JUNTAS);
    const ahora = [...e.ascensores.map(a => a.y), ...e.persianas, ...e.relojes, f().y, f().x.toFixed(2)].join();
    if (ahora === huella && !mueve) { if (++quietos > 5) return false; } else { quietos = 0; huella = ahora; }
  }
  return e.fase === 'gana';
}
function dependencias(tramo, { foto }, tandas, nombre) {
  for (const R of tandas) Object.assign(R, arma(R), { antes: null, pide: [], con: null });
  const pon = (e, R) => { const f = e.frutas[R.i]; if (Math.abs(f.x - R.x0) < .6 && (Math.abs(f.y - R.y0) < .05 || R.asc0 !== undefined)) quieta(f, R.x0, R.s0); };
  const haz = (e, R) => { pon(e, R); return logra(tramo, e, R); }, falla = (e, R) => e.fase === 'pierde' || !haz(e, R);
  /** Lo que aprieta la fruta `j` donde está parada. */
  const manos = (e, j) => tramo.botones.filter(b => { const f = e.frutas[j]; return f.suelo && Math.abs(f.y - b.y) < .06 && Math.abs(f.x - b.x) < .9; }).map(b => b.da);
  /** Quien queda en el borde de un botón no lo aprieta para siempre: puede quedar un pelo más allá. */
  const enElBorde = (e, i) => {
    for (const b of tramo.botones) {
      const f = e.frutas[i], d = f.x - b.x;
      if (f.suelo && Math.abs(f.y - b.y) < .06 && Math.abs(d) < .9 && Math.abs(d) > .8) { const g = copia(e); g.frutas[i].x = g.frutas[i].px = b.x + Math.sign(d) * .93; return g; }
    }
    return null;
  };
  /** ¿Esa fruta aprieta o mueve algo entre esos pasos? */
  const toca = (i, de, a) => {
    for (let c = de; c <= a && c < foto.length; c++) { const f = foto[c].frutas[i]; if (manos(foto[c], i).length || tramo.palancas.some(p => Math.abs(f.x - p.x) < .6 && Math.abs(f.y - p.y) < 1)) return true; }
    return false;
  };
  for (const T of tandas) {
    // La última de la otra que tiene que ir antes: porque sin ella no sale (necesita), o porque hacerla primero la deja sin paso (cede).
    for (const V of tandas.filter(V => V.i !== T.i && V.o < T.o).reverse().slice(0, 9)) {
      const previa = tandas.filter(R => R.i === V.i && R.o < V.o).at(-1), n = previa ? previa.nk + 1 : 0;          // desde que la otra quedó lista para V
      const S = copia(foto[n]), pend = tandas.filter(R => R.i === T.i && R.n0 >= n && R.o <= T.o);
      if (pend.at(-1) !== T) break;
      espera(tramo, S, 90, () => S.frutas.every(f => f.suelo && Math.abs(f.vx) <= .05));
      pon(S, V);
      // Si ninguna de las dos toca nada, lo que cambió fue la hora de la barca o de la mosca, y no lo que hizo la otra.
      const ajenas = seMueve(tramo) && !tramo.cajas?.length && !toca(T.i, pend[0].n0, T.n1) && !toca(V.i, V.n0, V.n1);
      const masTarde = pasos => { const D = copia(foto[n]); espera(tramo, D, Math.max(0, Math.round(pasos))); return D; };
      if (pend.some(R => !haz(S, R))) {
        const D = ajenas ? masTarde((foto[T.n0].tt - foto[n].tt) * 60) : null;
        if (D?.fase !== 'juega' || !pend.every(R => haz(D, R))) { T.antes = { o: V.o, cede: false }; break; }
        Object.assign(S, D);
      }
      if (S.fase === 'gana') continue;
      espera(tramo, S, 70);
      const borde = enElBorde(S, T.i), cuando = S.tt;
      if (falla(S, V) || (borde && falla(borde, V))) {
        if (ajenas && !borde && falla(masTarde((cuando - foto[n].tt) * 60), V)) continue;
        T.antes = { o: V.o, cede: true };
        break;
      }
      // Al revés también se puede, pero deja otra cosa: la otra le mueve la palanca o la caja al pasar.
      const D = copia(foto[n]);
      if (S.fase !== 'gana' && haz(D, V) && pend.every(R => haz(D, R)) && D.fase !== 'gana'
        && (D.palancas.some((p, k) => p !== S.palancas[k]) || D.cajas.some((c, k) => Math.abs(c.x - S.cajas[k].x) > .6 || Math.abs(c.y - S.cajas[k].y) > .6))) { T.antes = { o: V.o, cede: true }; break; }
    }
    T.pide = loQuePide(T);
    const alReves = primeroElla(T);
    aLaVez(T, alReves);
    if (T.antes?.cede) desdeDonde(T, alReves);
    // Lo que deja cambiado esta tanda, y no lo que ya iba cambiando solo.
    const S = copia(foto[T.n0]);
    pon(S, T);
    for (let c = 0; c < 90 && (cayendo(S) || Math.abs(S.frutas[1 - T.i].vx) > .05); c++) paso({ nivel: tramo, estado: S }, JUNTAS);
    const antes = copia(S);
    if (logra(tramo, S, T) && S.fase !== 'gana') T.efecto = {
      cajas: S.cajas.map((c, k) => Math.abs(c.x - antes.cajas[k].x) < .1 && Math.abs(c.y - antes.cajas[k].y) < .1 ? null : [k, c.x, c.y]).filter(Boolean),
      palancas: S.palancas.map((p, k) => p === antes.palancas[k] ? null : [k, p]).filter(Boolean),
    };
    // ¿Su final queda por donde ya había pasado? ¿Pasa por ahí a mitad de camino? ¿Termina donde empezó?
    const alli = (n, x, y) => { const f = foto[n].frutas[T.i]; return Math.abs(f.x - T.meta.x) < x && Math.abs(f.y - T.meta.y) < y; };
    T.repite = false; T.cruza = false;
    for (let n = 0; n < T.n0 && !T.repite; n += 3) T.repite = alli(n, 1.3, .7);
    for (let n = T.n0, dentro = false; n <= T.n1; n++) { if (alli(n, 1.1, .6)) dentro = true; else if (dentro && Math.abs(foto[n].frutas[T.i].x - T.meta.x) > 2) T.cruza = true; }
    T.vuelve = Math.abs(T.x0 - T.meta.x) < .6 && Math.abs(T.y0 - T.meta.y) < 1;
  }
  // Si la otra a su vez espera esta, no era al revés: queda como estaba.
  for (const T of tandas) if (T.era !== undefined) { const V = tandas[T.antes.o]; if (V.antes?.o >= T.o) T.antes = T.era; }
  for (const T of tandas) if (T.con) tandas[T.con].con = T.o;
  if (process.env.VE) for (const T of tandas) console.error(nombre, `o${T.o} i${T.i}`, JSON.stringify(T.antes), T.pide.join(), T.con ?? '');

  /** Las señales que la otra tiene que seguir sosteniendo mientras tanto. */
  function loQuePide(T) {
    const S = copia(foto[T.n0]), otra = 1 - T.i, hay = new Set(manos(S, otra));
    for (let n = T.n0; n <= T.n1; n++) tramo.botones.forEach((b, k) => { if (foto[n].relojes[k] > 0 || (manos(foto[n], otra).includes(b.da) && n < T.n0 + (T.n1 - T.n0) * .7)) hay.add(b.da); });
    const saldria = boton => {
      const D = copia(S), v = boton ?? tramo.vasos[otra], f = D.frutas[otra];
      Object.assign(f, { y: v.y, py: v.y }); quieta(f, v.x, 0);
      D.relojes = D.relojes.map(() => 0); pon(D, T);
      if (boton) for (let c = 0; c < 200; c++) paso({ nivel: tramo, estado: D }, JUNTAS);
      return D.fase === 'juega' && logra(tramo, D, T);
    };
    if (!hay.size || saldria(null)) return [];
    const solas = [...hay].filter(q => tramo.botones.some(b => b.da === q && saldria(b)));
    return solas.length ? solas.slice(0, 1) : [...new Set(manos(S, otra))];
  }
  /** La que sigue de la otra: si esta se va y ella se demora, ya no puede. Si también se puede antes, mejor que vaya ella primero. */
  function primeroElla(T) {
    const V = tandas.find(V => V.i !== T.i && V.o > T.o);
    if (!V || tramo.marea || tramo.barcas?.length || V.n0 - T.n1 >= 900) return null;
    const previas = tandas.filter(R => R.i === V.i && R.o < V.o && R.n1 > T.n0), ella = foto[T.n0].frutas[1 - T.i];
    if (previas.length === 1 && Math.abs(ella.x - previas[0].meta.x) < 1.5 && Math.abs(ella.y - previas[0].meta.y) < .1) previas.pop();
    const S = copia(foto[T.n0]);
    pon(S, T);
    if (!previas.length) espera(tramo, S, 30);
    if (!previas.every(R => haz(S, R)) || S.fase !== 'juega') return null;
    espera(tramo, S, 260); pon(S, V);
    const D = copia(S);
    if (S.fase !== 'juega' || !logra(tramo, S, V) || S.fase === 'gana') return null;
    espera(tramo, S, 70);
    if (falla(S, T) || !haz(D, T) || D.fase === 'gana') return null;
    espera(tramo, D, 260);
    if (!falla(D, V)) return null;
    const E = copia(foto[T.n0]);
    pon(E, T); previas.every(R => haz(E, R)); espera(tramo, E, 60);
    T.era = T.antes; T.antes = { o: V.o, cede: true };
    return E;
  }
  /** Las que se hacen a la vez: si la otra espera a que esta termine y se demora, ya no puede. */
  function aLaVez(T, alReves) {
    const V = tandas.find(V => V.i !== T.i && V.o > T.o);
    if (!V || tramo.marea || alReves) return;
    const S = copia(foto[T.n0]);
    pon(S, T); pon(S, V);
    if (!logra(tramo, S, T) || S.fase === 'gana') return;
    const Z = copia(S), casiJuntas = V.n0 < T.n0 + 20;
    pon(Z, V);
    const yaPuede = casiJuntas || logra(tramo, Z, V, 60);
    if (!casiJuntas) espera(tramo, S, 260);
    pon(S, V);
    if (yaPuede && S.fase === 'juega' && !logra(tramo, S, V)) T.con = V.o;
  }
  /** Por dónde va la otra cuando ya no le hace daño que esta se vaya. */
  function desdeDonde(T, alReves) {
    const V = tandas[T.antes.o], pend = alReves ? [T] : tandas.filter(R => R.i === T.i && R.n0 >= V.n0 && R.o <= T.o);
    const entera = R => R.tramitos.find(t => t.de === 0 && t.a === R.sitios.length - 1), larga = entera(V)?.teclas, mia = entera(T)?.teclas;
    if (pend.length !== 1 || !larga || !mia) return;
    const ruta = c => {
      const S = copia(alReves ?? foto[V.n0]), m = [QUIETA, QUIETA], por = [];
      pon(S, V); pon(S, T);
      for (let n = 0; n < Math.max(larga.length + 60, c + mia.length + 60) && S.fase === 'juega'; n++) {
        m[V.i] = larga[n] ?? QUIETA; m[T.i] = n >= c ? mia[n - c] ?? QUIETA : QUIETA;
        por.push([S.frutas[V.i].x, S.frutas[V.i].y]);
        paso({ nivel: tramo, estado: S }, m);
      }
      return S.fase === 'gana' || (S.fase !== 'pierde' && enMeta(tramo, S, S.frutas[V.i], V.sitios.at(-1))) ? por : null;
    };
    // Desde cuándo se puede ir en cualquier momento, y no solo en uno afortunado.
    let desde = null, por = null;
    if (tandas.some(R => R.con === T.o) || T.con != null) {
      for (let c = 10; c < larga.length && desde === null; c += 10) { por = ruta(c); if (por) desde = c; }
      if (desde !== null) T.antes.pasa = por[Math.min(por.length - 1, desde + 14)];
      return;
    }
    for (let c = larga.length; c >= 10; c -= 10) { const r = ruta(c); if (!r) break; desde = c; por = r; }
    for (let c = desde; desde !== null && c + 25 < larga.length; c += 10) {
      const p = por[c + 25];
      if (!p) return;
      // El punto sirve si la otra no había pasado por ahí antes de tiempo.
      if (por.findIndex(([x, y]) => Math.abs(x - p[0]) < 1.3 && Math.abs(y - p[1]) < 1) >= desde) { T.antes.pasa = p; return; }
    }
  }
}

/* ── 5. Escribir ── */

const corto = (n, d = 4) => +n.toFixed(d);
/** Una tanda en corto: [jugo, sitios, maneras, lo que dura, lo demás si hay]. Lo vuelve a abrir publico/src/bot/rutas.js. */
function enCorto(T, desdeCalco) {
  const mas = {};
  if (T.antes) { mas.v = T.antes.o; if (T.antes.cede) mas.c = 1; if (T.antes.pasa) mas.p = T.antes.pasa.map(x => corto(x, 1)); }
  if (T.pide.length) mas.s = T.pide;
  if (T.con != null) mas.j = T.con;
  if (T.repite) mas.r = 1;
  if (T.vuelve) mas.u = 1;
  if (T.cruza) mas.x = 1;
  if (T.efecto.cajas.length) mas.b = T.efecto.cajas.map(([k, x, y]) => [k, corto(x, 3), corto(y, 3)]);
  if (T.efecto.palancas.length) mas.l = T.efecto.palancas.map(([k, p]) => [k, +p]);
  if (T.calcos.length) mas.g = T.calcos.map(c => c - desdeCalco);
  if (T.hueco > 30) mas.h = T.hueco;
  const sitios = T.sitios.map(s => s.asc != null ? [corto(s.x), corto(s.y), s.s, s.asc] : s.s ? [corto(s.x), corto(s.y), s.s] : [corto(s.x), corto(s.y)]);
  return [T.i, sitios, T.tramitos.map(t => [t.de, t.a, aprieta(t.teclas)]), T.dura, ...Object.keys(mas).length ? [mas] : []];
}
export function rutasDe(nivel) {
  return fotos(nivel).map((grabado, k) => {
    const tramo = nivel.tramos[k], nombre = `${claveDe(nivel)}.${k}`, tandas = tandasDe(tramo, grabado, cortes(tramo, grabado), nombre);
    tolera(tramo, grabado.foto, tandas);
    dependencias(tramo, grabado, tandas, nombre);
    return tandas.map(T => enCorto(T, tramo.desdeCalco));
  });
}

function escribe(rutas, huellas) {
  const orden = [...NIVELES, ...PISTAS].map(claveDe).filter(n => rutas[n]), sinComillas = o => JSON.stringify(o).replace(/"([a-z])":/g, '$1:');
  const lineas = orden.map(n => `'${n}':${sinComillas(rutas[n])}`).join(',\n');
  writeFileSync(DATOS, `// © 2026 FilyRincon. Todos los derechos reservados.\n// Lo escribe herramientas/rutas.js: no se edita a mano.\n/** De qué partida salió cada una, para saber si quedaron viejas. */\nexport const HUELLAS = ${JSON.stringify(Object.fromEntries(orden.map(n => [n, huellas[n]])))};\nexport const RUTAS = {\n${lineas}};\n`);
  return orden.length;
}

if (process.argv[1] === YO) {
  const [, , ...pedidos] = process.argv, todos = [...NIVELES, ...PISTAS];
  if (pedidos[0] === '--uno') console.log(JSON.stringify(rutasDe(todos.find(n => claveDe(n) === pedidos[1]))));
  else {
    const nombres = pedidos.length ? pedidos.map(p => `${p[0] === 'p' ? 'pista' : 'nivel'}-${p.replace(/\D/g, '')}`) : todos.map(claveDe);
    const viejas = existsSync(DATOS) ? await import(DATOS.href) : {}, rutas = { ...viejas.RUTAS }, huellas = { ...viejas.HUELLAS };
    const uno = nombre => new Promise((bien, mal) => execFile(process.execPath, [YO, '--uno', nombre], { maxBuffer: 1e8 }, (error, dice, quejas) => {
      if (error) return mal(new Error(`${nombre}: ${quejas || error.message}`));
      if (quejas) console.log(quejas.trim());
      rutas[nombre] = JSON.parse(dice); huellas[nombre] = huellaDe(nombre);
      console.log(`${nombre}: ${rutas[nombre].flat().length} tandas`);
      bien();
    }));
    const cola = [...nombres];
    await Promise.all(Array.from({ length: 4 }, async () => { while (cola.length) await uno(cola.shift()); }));
    console.log(`Listo: ${escribe(rutas, huellas)} niveles en publico/src/bot/rutas-datos.js.`);
  }
}
