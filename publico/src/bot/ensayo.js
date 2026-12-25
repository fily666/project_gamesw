// © 2026 FilyRincon. Todos los derechos reservados.
// Ensayar: ver qué pasaría si una fruta aprieta unas teclas, con la física de verdad y sin tocar la partida. Es barato (cerca de
// 2 millonésimas de segundo por paso), así que un bot ensaya cada movimiento antes de hacerlo.
import { DT, FRENO, FRUTA, ACELERACION, CAJA, GIRO, VELOCIDAD } from '../fisica/constantes.js';
import { casilla } from '../fisica/colisiones.js';
import { barcaEn, galletaEntera, peligroPara } from '../fisica/moviles.js';
import { jugoDe, paso } from '../fisica/mundo.js';

/** Las teclas van en un número: 1 izquierda, 2 derecha, 4 salta. */
export const MANDOS = Array.from({ length: 8 }, (_, b) => Object.freeze({ izq: !!(b & 1), der: !!(b & 2), salta: !!(b & 4) }));
export const QUIETA = MANDOS[0];

/** '2o 66 01c' → las teclas de cada paso: qué se aprieta y cuántos pasos, en base 36. */
export function suelta(texto) {
  const tandas = texto.split(' ').map(t => [+t[0], parseInt(t.slice(1), 36)]);
  const teclas = new Uint8Array(tandas.reduce((n, [, k]) => n + k, 0));
  let n = 0;
  for (const [b, k] of tandas) { teclas.fill(b, n, n + k); n += k; }
  return teclas;
}

export const copia = e => ({
  ...e,
  frutas: e.frutas.map(f => ({ ...f })), ascensores: e.ascensores.map(a => ({ ...a })), cajas: e.cajas.map(c => ({ ...c })),
  calcos: [...e.calcos], persianas: [...e.persianas], botones: [...e.botones], relojes: [...e.relojes], palancas: [...e.palancas], vasos: [...e.vasos], galletas: [...e.galletas],
});

/** Sobre qué está parada: 'piso', 'caja', el número de un ascensor, o null si va en el aire, en una barca o en una galleta. */
export function apoyo(tramo, e, f) {
  if (!f.suelo) return null;
  for (let k = 0; k < e.ascensores.length; k++) {
    const { x0, x1 } = tramo.ascensores[k];
    if (Math.abs(f.y - e.ascensores[k].y) < .03 && f.x + FRUTA.medio > x0 && f.x - FRUTA.medio < x1) return k;
  }
  const y = Math.floor(f.y + .45), firme = x => {
    const letra = casilla(tramo, Math.floor(x), y);
    return letra !== '.' && !(letra === '=' && Math.abs(f.y - y) > .03);
  };
  if (firme(f.x) || firme(f.x - FRUTA.medio + .01) || firme(f.x + FRUTA.medio - .01)) return 'piso';
  return e.cajas.some(c => Math.abs(f.y - c.y + CAJA.alto) < .03 && Math.abs(f.x - c.x) < CAJA.medio + FRUTA.medio) ? 'caja' : null;
}
/** Parada en algo que se la lleva o se quiebra. */
export const enAlgoMovil = (tramo, e, f) => f.suelo && ((tramo.barcas ?? []).some(b => { const { x, y } = barcaEn(b, e.tt); return Math.abs(f.y - y) < .03 && f.x > x - .4 && f.x < x + b.ancho + .4; })
  || (tramo.galletas ?? []).some((g, i) => galletaEntera(e.galletas[i]) && Math.abs(f.y - g.y) < .03 && f.x > g.x - .4 && f.x < g.x + g.ancho + .4));

/** ¿Está en ese sitio? Un sitio es { x, y, asc? }: con `asc` la altura es la que lleve ese ascensor. */
export function enSitio(tramo, e, f, { x, y, asc }, r = .35) {
  if (!f.suelo || Math.abs(f.x - x) > r) return false;
  return asc === undefined ? Math.abs(f.y - y) < .04 : Math.abs(f.y - e.ascensores[asc].y) < .03;
}

/** Un número que cambia si cambia algo de lo que las demás pueden mover: botones, palancas, persianas, ascensores, cajas y galletas. */
export function marca(e) {
  let m = 0;
  for (let k = 0; k < e.botones.length; k++) m = m * 4 % 1e9 + e.botones[k] * 2 + (e.relojes[k] > 0);
  for (const p of e.palancas) m = m * 2 % 1e9 + p;
  for (const p of e.persianas) m += p * 3.7;
  for (const a of e.ascensores) m = m * 1.3 % 1e9 + a.y;
  for (const c of e.cajas) m = m * 1.7 % 1e9 + c.x + c.y * .31;
  for (const g of e.galletas) m = m * 1.1 % 1e9 + (g > 0) * (1 + g);
  return m;
}

const HOLGURA = 60, CADA_TRAZA = 6;

/** ¿Tiene los pies en un jugo que no es el suyo? Es lo mismo que mira la física, que en cada paso solo anota una caída. */
function seMoja(tramo, f, yo) {
  const piso = casilla(tramo, Math.floor(f.x), Math.floor(f.y + .02));
  return (piso === 'J' || piso === (jugoDe(yo) ? 'L' : 'M')) && f.y % 1 > .12;
}

/**
 * La fruta `yo` aprieta `teclas` (desde la `de`) y luego suelta, con las demás quietas. Devuelve 'bien' si queda parada en `sitio`, 'cae'
 * si se arruina o 'lejos'. `e` es una copia y queda como terminó. Con `traza` anota cada seis pasos por dónde iba, para comparar después.
 */
export function ensaya(tramo, e, yo, teclas, sitio, { de = 0, cola = HOLGURA, traza = null } = {}) {
  const mundo = { nivel: tramo, estado: e }, mandos = e.frutas.map(() => QUIETA), f = e.frutas[yo], total = teclas.length - de;
  for (const o of e.frutas) if (o !== f) o.vx = 0;
  let parada = 0, pasos = 0;
  for (let c = 0; c < total + cola; c++) {
    if (traza && c % CADA_TRAZA === 0) traza.push(f.x, f.y, marca(e));
    mandos[yo] = c < total ? MANDOS[teclas[de + c]] : QUIETA;
    paso(mundo, mandos); pasos++;
    if (e.fase === 'gana') return salio('bien');
    if (e.fase === 'pierde') {
      if (e.caida.fruta === yo) return salio('cae');
      if (peligroPara(mundo, f) || seMoja(tramo, f, yo)) return salio('cae');          // cayó en el mismo paso que la otra
      // Se arruinó otra: aquí no cuenta. Sigue desde donde no estorbe.
      const o = e.frutas[e.caida.fruta], v = tramo.vasos[e.caida.fruta % 2];
      Object.assign(o, { x: v.x, y: v.y, px: v.x, py: v.y, vx: 0, vy: 0, suelo: true });
      e.fase = 'juega'; e.caida = null;
    }
    if (c < total - 1 || !f.suelo || Math.abs(f.vx) > .02) { parada = 0; continue; }
    if (sitio && enSitio(tramo, e, f, sitio)) return salio('bien');
    // Quieta en el piso ya no va a pasar nada, salvo que solo se quiera saber si ahí corre peligro: una mosca se puede demorar en llegar.
    if (++parada > 12 && !e.ascensores.length && (sitio || !tramo.moscas?.length) && !enAlgoMovil(tramo, e, f)) break;
  }
  return salio(sitio ? 'lejos' : 'bien');

  function salio(como) { ensaya.pasos += pasos; return como; }
}
/** Cuántos pasos se han ensayado: sirve para medir lo que cuesta. */
ensaya.pasos = 0;

/* ── Caminar hasta un punto exacto ── */

const TOPE = VELOCIDAD, IMPULSO = ACELERACION * DT, RESBALA = DT * FRENO / (1 - FRENO);
function rueda(vx, sentido) {
  if (!sentido) return vx * FRENO;
  return Math.max(-TOPE, Math.min(TOPE, vx + sentido * IMPULSO * (vx * sentido < 0 ? GIRO : 1)));
}
const LARGO = 7;
/** Lo que corre cada manera de dar siete toques cortos, de menor a mayor: [el resto de velocidad con que se empieza][el que queda]. */
const TOQUES = [-1, 1].map(resto => {
  const todos = Array.from({ length: 3 ** LARGO }, (_, n) => {
    const toques = Array.from({ length: LARGO }, (_, k) => Math.floor(n / 3 ** k) % 3 - 1);
    let v = resto * 1e-9, x = 0;
    for (const s of toques) { v = rueda(v, s); x += v * DT; }
    return { x: x + v * RESBALA, v, toques, cuantos: toques.filter(Boolean).length };
  }).sort((a, b) => a.x - b.x);
  return [todos.filter(t => t.v < 0 && t.cuantos), todos.filter(t => t.v > 0 && t.cuantos)];
});
/** Los toques que más se acercan a correrla `x` si va a `vx`, y le dejan ese signo. Entre los que sirven igual, los más cortos. */
function toca(x, vx, signo) {
  let mejor = null, menos = Infinity;
  for (const s of signo ? [signo] : [-1, 1]) {
    const tabla = TOQUES[vx < 0 ? 0 : 1][s < 0 ? 0 : 1];
    let a = 0, b = tabla.length;
    while (a < b) { const c = (a + b) >> 1; if (tabla[c].x < x - vx * RESBALA) a = c + 1; else b = c; }
    for (let k = Math.max(0, a - 12); k < Math.min(tabla.length, a + 12); k++) {
      const { toques, cuantos } = tabla[k];
      let v = vx, corre = 0;                       // con la velocidad que lleva de verdad: la tabla supone que es casi cero
      for (const t of toques) { v = rueda(v, t); corre += v * DT; }
      const falta = Math.max(.0004, Math.abs(corre + v * RESBALA - x)) + cuantos * 2e-5 + (v * s < 0 ? 1 : 0);
      if (falta < menos) { menos = falta; mejor = toques; }
    }
  }
  return mejor;
}

/** El primer lado al que van esas teclas: -1, 1, o 0 si a ninguno. */
export function haciaDonde(teclas) {
  for (const t of teclas) if (t & 3 && (t & 3) !== 3) return t & 1 ? -1 : 1;
  return 0;
}

/**
 * Teclas para correrse de `f.x` a `x` por un piso parejo y quedar quieta a una milésima. `signo` es hacia dónde debe quedarle el
 * resto de la velocidad, o 0 si da lo mismo. Aunque ya esté en el punto da algún toque: un resto demasiado chiquito se pierde en los
 * redondeos cuando una ruta pasa justo por velocidad cero, y ahí el signo lo es todo.
 */
export function corrida(f, x, signo = 0) {
  const teclas = [], bit = s => s < 0 ? 1 : s > 0 ? 2 : 0;
  let { vx } = f, aqui = f.x;
  const da = s => { vx = rueda(vx, s); aqui += vx * DT; teclas.push(bit(s)); }, frena = resto => { while (Math.abs(vx) * RESBALA > resto) da(0); };
  // Para que le quede ese signo, el último toque tiene que ser hacia allá: primero se arrima al otro lado.
  const antes = x - signo * .08, sentido = Math.sign(antes - f.x);
  if (Math.abs(antes - f.x) > (signo ? .12 : .25)) {
    for (let n = 0; n < 200; n++) {
      const luego = rueda(vx, sentido);
      if (n && (aqui + luego * DT + luego * RESBALA - antes) * sentido > 0) break;
      da(sentido);
    }
  }
  for (let n = 0; n < 3 && (!n || Math.abs(x - aqui - vx * RESBALA) > .001); n++) {
    frena(.004);
    toca(x - aqui, vx, signo).forEach(da);
  }
  frena(.0008);
  return teclas;
}

/** Lo que lleva corrido, y a cuánto va, quien arranca quieta y no suelta la tecla: un dato por paso. */
const ARRANQUE = (() => { const v = [{ x: 0, vx: 0 }]; while (v.length < 60) { const { x, vx } = v.at(-1), luego = rueda(vx, 1); v.push({ x: x + luego * DT, vx: luego }); } return v; })();
const LANZADA = ARRANQUE.findIndex(p => p.vx > TOPE - .05);

/**
 * Se quedó a mitad de una tanda: maneras de volver a tomarla sin devolverse hasta el comienzo. Busca en lo que recorre la tanda por dónde
 * pasa corriendo por este mismo piso, toma impulso para llegar ahí igual de rápido, y sigue con lo que falta. Hay que ensayarlas.
 */
export function* retoma(tramo, e, yo, t) {
  const f = e.frutas[yo];
  for (const m of t.tramitos) {
    if (m.teclas.length < 60) continue;
    const g = copia(e), y = g.frutas[yo], o = t.sitios[m.de], mandos = e.frutas.map(() => QUIETA), grupos = [];
    Object.assign(y, { x: o.x, y: o.asc === undefined ? o.y : g.ascensores[o.asc].y, vx: o.signo * 1e-7, vy: 0, suelo: true, enAire: 0 });
    for (let c = 0, seguidos = null; c < m.teclas.length && g.fase === 'juega'; c++) {
      mandos[yo] = MANDOS[m.teclas[c]]; paso({ nivel: tramo, estado: g }, mandos); ensaya.pasos++;
      const sirve = y.suelo && Math.abs(y.y - f.y) < .05 && Math.abs(y.vx) > TOPE - .05;
      if (!sirve) seguidos = null; else if (seguidos) seguidos.push({ c, x: y.x, lado: Math.sign(y.vx) }); else grupos.push(seguidos = [{ c, x: y.x, lado: Math.sign(y.vx) }]);
    }
    const hay = [];
    for (const puntos of grupos) {
      const { lado } = puntos[0], bien = puntos.find(p => (p.x - f.x) * lado >= ARRANQUE[LANZADA].x) ?? puntos.at(-1);
      let n = LANZADA; while (n < ARRANQUE.length - 1 && ARRANQUE[n + 1].x <= (bien.x - f.x) * lado) n++;
      const x = bien.x - lado * ARRANQUE[n].x;
      if (Math.abs(x - f.x) < 12) hay.push({ ...bien, n, desde: x });
    }
    for (const { c, lado, n, desde } of hay.sort((a, b) => Math.abs(a.desde - f.x) - Math.abs(b.desde - f.x) || b.c - a.c))
      yield { a: m.a, teclas: Uint8Array.from([...corrida(f, desde, lado), ...Array(n).fill(lado < 0 ? 1 : 2), ...m.teclas.slice(c + 1)]) };
  }
}
