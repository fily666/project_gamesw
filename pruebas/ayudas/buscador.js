// Encuentra solo qué teclas llevan una fruta a donde se le pida, probando con la física de verdad.
import { paso } from '../../publico/src/fisica/mundo.js';

const TRAMO = 6;                 // pasos que se mantiene cada combinación de teclas
const ACCIONES = [];
for (const salta of [false, true]) for (const lado of [1, -1, 0]) ACCIONES.push({ izq: lado < 0, der: lado > 0, salta });
const QUIETA = { izq: false, der: false, salta: false };

export const copia = e => ({
  ...e,
  frutas: e.frutas.map(f => ({ ...f })), ascensores: e.ascensores.map(a => ({ ...a })), cajas: e.cajas.map(c => ({ ...c })),
  calcos: [...e.calcos], persianas: [...e.persianas], botones: [...e.botones], relojes: [...e.relojes], palancas: [...e.palancas], vasos: [...e.vasos],
});

/** Dos estados con la misma huella se toman por iguales. */
function huella(e, i) {
  const f = e.frutas[i], r = Math.round;
  let k = `${r(f.x * 4)},${r(f.y * 3)},${r(f.vx / 3)},${r(f.vy / 4)},${+f.suelo}${+f.solto}`;
  for (const c of e.cajas) k += `,${r(c.x * 3)},${r(c.y * 2)}`;
  for (const p of e.palancas) k += +p;
  for (const p of e.persianas) k += p > .5 ? 1 : 0;
  for (const a of e.ascensores) k += `,${r(a.y * 2)}`;
  for (const t of e.relojes) if (t) k += `,${r(t * 2)}`;
  return k;
}

/**
 * Devuelve los mandos de la fruta `i`, paso a paso, hasta que `listo(estado)`. La otra queda quieta.
 * `falta(estado)` son los segundos que cree que faltan: con eso prueba primero lo que acerca.
 */
export function busca(mundo, i, listo, falta = () => 0, tope = 60000) {
  const { nivel } = mundo, colas = [];                       // colas[prioridad] → nodos
  const mete = (nodo, n) => (colas[n] ??= []).push(nodo);
  const vistos = new Set();
  mete({ e: copia(mundo.estado), g: 0, padre: null, a: null }, 0);
  for (let n = 0, vueltas = 0; n < colas.length && vueltas < tope; n++) {
    for (const nodo of colas[n] ?? []) {
      if (++vueltas > tope) break;
      for (const a of ACCIONES) {
        const e = copia(nodo.e), aqui = { nivel, estado: e }, mandos = i ? [QUIETA, a] : [a, QUIETA];
        for (let k = 0; k < TRAMO && e.fase === 'juega'; k++) paso(aqui, mandos);
        if (e.fase === 'pierde') continue;
        const k = huella(e, i);
        if (vistos.has(k)) continue;
        vistos.add(k);
        const hijo = { e, g: nodo.g + 1, padre: nodo, a };
        if (listo(e)) {
          const salida = [];
          for (let h = hijo; h.a; h = h.padre) salida.unshift(...Array(TRAMO).fill(h.a));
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
