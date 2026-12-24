// © 2026 FilyRincon. Todos los derechos reservados.
// Qué trae cada nivel, en orden. Un nivel es un viaje: recorridos que se van corriendo hacia la derecha, hacia arriba o hacia abajo,
// y cuartos con acertijo. Cada nivel estrena o repasa unas piezas y es un poco más difícil que el anterior.
import { crearAzar } from './lamina.js';

/** Desde qué nivel aparece cada pieza. */
const LLANO = {
  charcos: 1, escalones: 1, islas: 1, relevo: 1, moscas: 2, dosVias: 2, caja: 3, tunel: 3, barca: 4, elevador: 4, trampolin: 5, piedras: 5,
  galletas: 6, reloj: 7, viento: 8, balsas: 9, geiser: 10,
};
const TORRE = { repisas: 4, brincos: 4, montacargas: 6, soplo: 8, columpios: 10, migas: 12 };
const POZO = { chapuzon: 7, compuerta: 7, ronda: 9, caidaLibre: 11, crocante: 12 };
const PIEZAS = { llano: LLANO, torre: TORRE, pozo: POZO };
const HACIA = { llano: 'der', torre: 'arriba', pozo: 'abajo' };

/** Lo que más se ve en cada nivel. */
const LLEVA = [
  ['charcos', 'relevo'], ['dosVias', 'moscas'], ['tunel', 'caja'], ['barca', 'elevador', 'repisas'], ['trampolin', 'piedras', 'brincos'],
  ['galletas', 'relevo', 'montacargas'], ['reloj', 'moscas', 'compuerta'], ['viento', 'islas', 'soplo'], ['balsas', 'dosVias', 'ronda'], ['geiser', 'barca', 'columpios'],
  ['caja', 'piedras', 'caidaLibre'], ['galletas', 'tunel', 'migas', 'crocante'], ['elevador', 'islas', 'soplo'], ['relevo', 'reloj', 'montacargas', 'compuerta'], ['trampolin', 'geiser', 'brincos'],
  ['barca', 'balsas', 'columpios'], ['caja', 'dosVias', 'chapuzon'], ['viento', 'galletas', 'soplo', 'caidaLibre'], ['tunel', 'moscas', 'ronda'], ['geiser', 'piedras', 'migas', 'crocante'],
  ['balsas', 'islas', 'columpios'], ['caja', 'reloj', 'montacargas'], ['elevador', 'trampolin', 'brincos', 'caidaLibre'], ['relevo', 'viento', 'soplo', 'compuerta'], ['trampolin', 'moscas', 'brincos', 'ronda'],
  ['barca', 'elevador', 'columpios'], ['galletas', 'balsas', 'migas', 'crocante'], ['geiser', 'piedras', 'soplo', 'caidaLibre'], ['viento', 'reloj', 'montacargas', 'ronda'], ['relevo', 'geiser', 'columpios', 'compuerta'],
];

/** La forma del viaje: C es el cuarto propio, G otro cuarto volteado y lo demás son recorridos. */
const FORMAS = [
  ['llano', 'llano', 'C', 'llano', 'llano'],
  ['llano', 'llano', 'C', 'llano', 'llano'],
  ['llano', 'llano', 'C', 'llano', 'llano'],
  ['llano', 'torre', 'C', 'llano', 'torre', 'llano'],
  ['llano', 'torre', 'llano', 'C', 'torre', 'llano'],
];
const LARGAS = [
  ['llano', 'G', 'torre', 'llano', 'C', 'torre'],
  ['llano', 'G', 'pozo', 'llano', 'C', 'llano'],
  ['torre', 'llano', 'G', 'pozo', 'C', 'llano'],
  ['llano', 'pozo', 'G', 'llano', 'torre', 'C'],
  ['pozo', 'llano', 'G', 'torre', 'llano', 'C'],
];
export const formaDe = n => FORMAS[n - 1] ?? LARGAS[(n - 6) % LARGAS.length];
/** El cuarto que se repite volteado: uno de cinco niveles atrás. */
export const giradoDe = n => n - 5;
/** En qué torres sube la espuma: desde el nivel 13, uno sí y uno no. */
export const conMarea = (n, tipo) => tipo === 'torre' && n > 12 && n % 2 === 1;
export const dificultad = n => Math.round((.04 + .96 * (n - 1) / 29) * 100) / 100;

/** `cuantas` piezas al azar entre las que ya se conocen, sin repetir seguidas y con las que llevan el nivel. */
function escoge(tipo, n, cuantas, azar, lleva = LLEVA[n - 1]) {
  const conocidas = Object.keys(PIEZAS[tipo]).filter(k => PIEZAS[tipo][k] <= n), fijas = lleva.filter(k => conocidas.includes(k));
  const lista = [...fijas], sueltas = conocidas.filter(k => !fijas.includes(k));
  while (lista.length < cuantas) {
    const faltan = sueltas.filter(k => !lista.includes(k)), de = faltan.length ? faltan : conocidas.filter(k => lista.at(-1) !== k);
    lista.push(de[Math.floor(azar() * de.length)]);
  }
  for (let vuelta = 0; vuelta < 20; vuelta++) {
    for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; }
    if (lista.every((k, i) => k !== lista[i + 1])) break;
  }
  return lista;
}

/**
 * Los tramos del nivel `n`: { cuarto, gira } o la receta de un recorrido para armar.js. `semillas` y `mareas` traen una por
 * recorrido: las buscó herramientas/graba.js, que comprueba que cada uno se pueda terminar.
 */
export function viajeDe(n, { semillas = [], mareas = [] } = {}) {
  const d = dificultad(n);
  let cual = 0;
  return formaDe(n).map((que, k) => {
    if (que === 'C') return { cuarto: n, hacia: 'der' };
    if (que === 'G') return { cuarto: giradoDe(n), gira: true, hacia: 'der' };
    const marea = mareas[cual], semilla = semillas[cual++] ?? n * 1000 + k * 100, azar = crearAzar(semilla);
    const cuantas = que === 'llano' ? 6 + Math.round(d) : 5 + Math.round(d * .7);
    return { tipo: que, hacia: HACIA[que], d, semilla, piezas: escoge(que, n, cuantas, azar), ...marea && { marea } };
  });
}

/** Las pistas de las carreras de pareja contra pareja: cortas, con un acertijo en la mitad. */
export const PISTAS = [
  { nombre: 'La vuelta del puesto', cuarto: 2, d: .1, formas: ['llano', 'llano'] },
  { nombre: 'Rampa de cajas', cuarto: 26, d: .2, formas: ['llano', 'torre'] },
  { nombre: 'Salto a la feria', cuarto: 25, d: .3, formas: ['torre', 'llano'] },
  { nombre: 'Vagón de carga', cuarto: 27, d: .4, formas: ['llano', 'pozo'] },
  { nombre: 'La bajada', cuarto: 12, d: .45, formas: ['pozo', 'llano'] },
  { nombre: 'Noche de estrellas', cuarto: 28, d: .55, formas: ['llano', 'torre'] },
  { nombre: 'Cuenta regresiva', cuarto: 29, d: .65, formas: ['torre', 'llano'] },
  { nombre: 'Gravedad cero', cuarto: 30, d: .8, formas: ['llano', 'llano'] },
];
export function viajeDePista(n, { semillas = [] } = {}) {
  const { cuarto, d, formas } = PISTAS[n - 1], nivel = 1 + Math.round(d * 29);
  const recorridos = formas.map((tipo, k) => {
    const semilla = semillas[k] ?? 90000 + n * 1000 + k * 100;
    return { tipo, hacia: HACIA[tipo], d, semilla, piezas: escoge(tipo, Math.max(nivel, 8), tipo === 'llano' ? 6 : 4, crearAzar(semilla), []) };
  });
  return [recorridos[0], { cuarto, gira: n % 2 === 0, hacia: 'der' }, recorridos[1]];
}
