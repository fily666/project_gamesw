// © 2026 FilyRincon. Todos los derechos reservados.
// Encuentra solo qué teclas llevan una fruta a donde se le pida, probando con la física de verdad.
import { paso } from '../../publico/src/fisica/mundo.js';

const TRAMO = 6;                 // pasos que se mantiene cada combinación de teclas
const ACCIONES = [];
for (const salta of [false, true]) for (const lado of [1, -1, 0]) ACCIONES.push({ izq: lado < 0, der: lado > 0, salta });
const QUIETA = { izq: false, der: false, salta: false };
const PACIENCIA = { ...QUIETA, dura: 20 };       // esperar quieta a que pase una mosca o llegue una barca
const CON_ESPERA = [...ACCIONES, PACIENCIA];

export const copia = e => ({
  ...e,
  frutas: e.frutas.map(f => ({ ...f })), ascensores: e.ascensores.map(a => ({ ...a })), cajas: e.cajas.map(c => ({ ...c })),
  calcos: [...e.calcos], persianas: [...e.persianas], botones: [...e.botones], relojes: [...e.relojes], palancas: [...e.palancas], vasos: [...e.vasos], galletas: [...e.galletas],
});

/**
 * Cuánto falta para llegar a (x, y) desde cualquier casilla, rodeando las paredes. Es a ojo: subir a saltos es más lento que
 * caminar o caer, y exagera un poco para que la búsqueda pruebe primero lo que acerca.
 */
export function rumbo(nivel, x, y) {
  const { x: X, y: Y, ancho, alto } = nivel.cuadro ?? { x: 0, y: 0, ancho: nivel.mapa[0].length, alto: nivel.mapa.length };
  const tiempos = new Float64Array(ancho * alto).fill(99), aqui = (cx, cy) => cy * ancho + cx;
  const cx = Math.floor(x) - X, cy = Math.floor(y - .1) - Y, cola = [[cx, cy]];
  tiempos[aqui(cx, cy)] = 0;
  while (cola.length) {
    const [a, b] = cola.shift(), t = tiempos[aqui(a, b)];
    // De dónde se pudo venir: de los lados, de arriba (cayendo) o de abajo (subiendo).
    for (const [da, db, cuesta] of [[1, 0, .21], [-1, 0, .21], [0, -1, .11], [0, 1, .5]]) {
      const m = a + da, n = b + db, letra = nivel.mapa[n + Y]?.[m + X];
      if (m < 0 || n < 0 || m >= ancho || n >= alto || (letra !== '.' && letra !== '=')) continue;
      if (db === -1 && nivel.mapa[b + Y][a + X] === '=') continue;       // las tablas no se atraviesan hacia abajo
      const k = aqui(m, n);
      if (t + cuesta < tiempos[k]) { tiempos[k] = t + cuesta; cola.push([m, n]); }
    }
  }
  return f => tiempos[aqui(Math.floor(f.x) - X, Math.floor(f.y - .1) - Y)] ?? 99;
}

/** Dos estados con la misma huella se toman por iguales. */
function huella(e, i, seMueve) {
  const f = e.frutas[i], r = Math.round;
  let k = `${r(f.x * 4)},${r(f.y * 3)},${r(f.vx / 3)},${r(f.vy / 2)},${+f.suelo}${+f.solto}`;
  for (const c of e.cajas) k += `,${r(c.x * 3)},${r(c.y * 2)}`;
  for (const p of [...e.palancas, ...e.calcos]) k += +p;
  for (const p of e.persianas) k += p > .5 ? 1 : 0;
  for (const a of e.ascensores) k += `,${r(a.y * 2)}`;
  for (const t of e.relojes) if (t) k += `,${r(t * 2)}`;
  if (seMueve) k += `,${Math.floor(e.tt * 5)}`;            // hay moscas, barcas o galletas: también importa el momento
  return k;
}

/** Si al soltar las teclas la fruta sigue a salvo: no sirve llegar resbalando hacia un charco. */
function aSalvo(nivel, e) {
  const luego = { nivel, estado: copia(e) };
  for (let k = 0; k < 30 && luego.estado.fase === 'juega'; k++) paso(luego, [QUIETA, QUIETA]);
  return luego.estado.fase !== 'pierde';
}

/** Si algo que se mueve pasa por esa zona. */
const estorba = ({ x, y, dx = 0, dy = 0, ancho = 0 }, { x0, x1, y0, y1 }) =>
  Math.max(x, x + dx) + ancho > x0 && Math.min(x, x + dx) < x1 && Math.max(y, y + dy) > y0 && Math.min(y, y + dy) < y1;

/**
 * Devuelve los mandos de la fruta `i`, paso a paso, hasta que `listo(estado)`. La otra queda quieta.
 * `falta(estado)` son los segundos que cree que faltan: con eso prueba primero lo que acerca. Lo que se mueve fuera de `zona` no cuenta.
 */
export function busca(mundo, i, listo, falta = () => 0, zona = null, tope = +(process.env.TOPE ?? 60000)) {
  const { nivel } = mundo, colas = [];                       // colas[prioridad] → nodos
  const mete = (nodo, n) => (colas[n] ??= []).push(nodo);
  const vistos = new Set(), seMueve = ['moscas', 'barcas', 'galletas'].some(k => (nivel[k] ?? []).some(o => !zona || estorba(o, zona)));
  mete({ e: copia(mundo.estado), g: 0, padre: null, a: null }, 0);
  for (let n = 0, vueltas = 0; n < colas.length && vueltas < tope; n++) {
    for (const nodo of colas[n] ?? []) {
      if (++vueltas > tope) break;
      for (const a of seMueve && nodo.e.frutas[i].suelo ? CON_ESPERA : ACCIONES) {
        const e = copia(nodo.e), aqui = { nivel, estado: e }, mandos = i ? [QUIETA, a] : [a, QUIETA];
        for (let k = 0; k < (a.dura ?? TRAMO) && e.fase === 'juega'; k++) paso(aqui, mandos);
        if (e.fase === 'pierde') continue;
        const k = huella(e, i, seMueve);
        if (vistos.has(k)) continue;
        vistos.add(k);
        const hijo = { e, g: nodo.g + (a.dura ?? TRAMO) / TRAMO, padre: nodo, a };
        if (listo(e) && aSalvo(nivel, e)) {
          const salida = [];
          for (let h = hijo; h.a; h = h.padre) salida.unshift(...Array(h.a.dura ?? TRAMO).fill(h.a));
          return salida;
        }
        mete(hijo, Math.max(n, Math.round(hijo.g + falta(e) * 60 / TRAMO)));
      }
      nodo.e = null;
    }
    colas[n] = null;
  }
  return null;
}
