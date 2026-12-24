// © 2026 FilyRincon. Todos los derechos reservados.
// Une los tramos de un nivel en un solo mapa grande. Cada tramo queda en su propio cuadro, a la derecha, encima o debajo de lo
// que ya había, y el pitillo lleva a las frutas de uno al otro.
import { crearLamina, tramoDeLamina } from './lamina.js';
import { armaPozo, armaTorre } from './piezas-alto.js';
import { armaLlano } from './piezas-llano.js';
import { volteado } from './voltear.js';

const FORMAS = {
  llano: { arma: armaLlano, alto: 20, y: 16 },
  torre: { arma: armaTorre, alto: 90, y: 88 },
  pozo: { arma: armaPozo, alto: 110, y: 6 },
};

/** Un recorrido suelto: { tipo, piezas, semilla, d, marea? }. */
export function armaRecorrido({ tipo, piezas, semilla, d, marea }) {
  const { arma, alto, y } = FORMAS[tipo], p = crearLamina({ semilla, d, alto, y });
  const hecho = arma(p, piezas), tramo = tramoDeLamina(p, hecho);
  if (tipo === 'llano') return tramo;
  // De las torres y los pozos se quita lo que sobró del alto.
  const de = tipo === 'torre' ? p.y - 6 : 0, hasta = tipo === 'pozo' ? p.y + 2 : alto;
  const corto = muevelo({ ...tramo, mapa: tramo.mapa.slice(de, hasta) }, 0, -de);
  if (marea) corto.marea = { y: corto.mapa.length + 1, sube: marea, espera: 6, hasta: corto.vasos[0].y + 1.6 };
  return corto;
}

/** El mismo tramo, corrido. El mapa no cambia: solo dónde están las cosas. */
function muevelo(tramo, dx, dy) {
  const mueve = o => {
    const n = { ...o };
    for (const k of ['x', 'x0', 'x1']) if (k in n) n[k] += dx;
    for (const k of ['y', 'abajo', 'arriba']) if (k in n) n[k] += dy;
    return n;
  };
  const salida = { ...tramo };
  for (const k of ['inicio', 'vasos', 'calcos', 'botones', 'palancas', 'persianas', 'ascensores', 'ventiladores', 'cajas', 'barcas', 'galletas', 'moscas', 'pasos']) {
    if (tramo[k]) salida[k] = tramo[k].map(mueve);
  }
  if (tramo.marea) salida.marea = { ...tramo.marea, y: tramo.marea.y + dy, hasta: tramo.marea.hasta + dy };
  return salida;
}

/** `partes` son tramos sueltos con `hacia`: 'der', 'arriba' o 'abajo', según dónde queda respecto al anterior. */
export function unir(partes) {
  const cuadros = [];
  let izq = 0, der = 0, arriba = 0, abajo = 0, antes = null;
  for (const { tramo, hacia } of partes) {
    const ancho = tramo.mapa[0].length, alto = tramo.mapa.length, [i] = tramo.inicio;
    let x = 0, y = 0;
    if (antes) {
      const { vasos: [v] } = antes.tramo, vx = antes.x + v.x, vy = antes.y + v.y;
      if (hacia === 'der') { x = der + 1; y = Math.round(vy - i.y); }
      else { x = Math.round(vx - i.x); y = hacia === 'arriba' ? arriba - alto - 1 : abajo + 1; }
    }
    antes = { tramo, x, y, ancho, alto };
    cuadros.push(antes);
    izq = Math.min(izq, x); der = Math.max(der, x + ancho); arriba = Math.min(arriba, y); abajo = Math.max(abajo, y + alto);
  }
  const mapa = Array.from({ length: abajo - arriba }, () => Array(der - izq).fill('#'));
  for (const c of cuadros) {
    c.x -= izq; c.y -= arriba;
    c.tramo.mapa.forEach((fila, y) => [...fila].forEach((letra, x) => { mapa[c.y + y][c.x + x] = letra; }));
  }
  const filas = mapa.map(f => f.join('')), calcos = [], tramos = [];
  for (const { tramo, x, y, ancho, alto } of cuadros) {
    const { decorado, id, nombre, metaSegundos, ...resto } = muevelo(tramo, x, y);
    tramos.push({ ...resto, mapa: filas, desdeCalco: calcos.length, cuadro: { x, y, ancho, alto }, ...tramo.tipo ? {} : { tipo: 'cuarto', cuarto: id, decorado } });
    calcos.push(...tramos.at(-1).calcos);
  }
  return { mapa: filas, tramos, calcos };
}

/** Un cuarto como tramo. Con `gira` se juega volteado; `moscas` se le suman. */
export const armaCuarto = (cuarto, { gira = false, moscas = [] } = {}) => ({ ...gira ? volteado(cuarto) : cuarto, ...moscas.length && { moscas } });
