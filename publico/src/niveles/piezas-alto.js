// © 2026 FilyRincon. Todos los derechos reservados.
// Las piezas de los recorridos hacia arriba (torres) y hacia abajo (pozos). Cada piso termina en una losa de lado a lado,
// así que resbalarse solo devuelve hasta el piso anterior.
export const ANCHO = 26;
const DENTRO = ANCHO - 2;                 // las columnas libres van de 1 a DENTRO

const otra = letra => letra === 'L' ? 'M' : 'L';
const de = letra => letra === 'L' ? 0 : 1;
const entre = (n, a, b) => Math.max(a, Math.min(b, n));

/* ── Torres ── */

/** Dónde poner un charco de `ancho` casillas en la losa: lejos de donde están paradas las frutas y sin tapar un botón. */
function lejos(p, ancho, sep = 3) {
  const izq = p.lado > ANCHO / 2, tapa = b => b.y === p.y && b.x > x - 1 && b.x < x + ancho + 1;
  let x = izq ? Math.floor(p.lado) - sep - ancho : Math.floor(p.lado) + sep;
  while (p.cosas.botones.some(tapa)) x += izq ? 1 : -1;
  return x;
}

/** Abre `alto` casillas encima de la losa donde se está. */
const abre = (p, alto) => p.pon(1, p.y - alto, '.', DENTRO, alto);
/** Cierra el piso con una losa que se atraviesa desde abajo por una tabla en `x`. `camino` son los apoyos para subir. */
function losa(p, x, alto, { ancho = 5, camino = [] } = {}) {
  p.y -= alto;
  p.pon(1, p.y, '#', DENTRO);
  const de = entre(Math.round(x), 1, DENTRO + 1 - ancho), cae = de + ancho / 2;
  p.pon(de, p.y, '=', ancho);
  p.lado = cae;
  for (const i of [0, 1]) {
    for (const apoyo of camino) p.por(i, apoyo);
    p.va(i, cae + (i ? .6 : -.6));
  }
}

/** Una escalera de apoyos en zigzag. `apoyo(x, y)` los pone y devuelve qué tan lejos del centro se puede pisar. */
function escalera(p, pasos, apoyo) {
  const alto = pasos.reduce((a, b) => a + b, 0), camino = [];
  abre(p, alto + 3);
  let x = p.lado, y = p.y, va = x > ANCHO / 2 ? -1 : 1;
  pasos.slice(0, -1).forEach((sube, k) => {
    y -= sube;
    if (x + va * 5 < 3 || x + va * 5 > DENTRO - 2) va = -va;
    x += va * p.entero(4, 5);
    const r = apoyo(x, y);
    camino.push({ x, y, r, calcos: k < 2 ? [p.calco(k, x, y - 2, true)] : [] });
  });
  losa(p, x - 4, alto, { ancho: 8, camino });
}
const alturas = (p, n) => Array.from({ length: n }, () => p.d > .6 && p.azar() < .5 ? 3 : 2);

const repisas = p => {
  const ancho = p.d > .55 ? 3 : 4;
  escalera(p, alturas(p, 4), (x, y) => { p.pon(entre(Math.round(x - ancho / 2), 1, DENTRO - ancho + 1), y, '=', ancho); return ancho / 2; });
  if (p.d > .4) p.mosca(3, p.y + 4.4, DENTRO - 4, 0, p.entre(4.4, 3), p.azar() * 4);
};
const migas = p => escalera(p, Array(4 + Math.round(p.d)).fill(2), (x, y) => { p.galleta(entre(Math.round(x - 1), 1, DENTRO - 2), y, 3); return 1.4; });

/** Barcas que cruzan el tiro de lado a lado. */
function columpios(p) {
  const n = 2 + Math.round(p.d * .8), alto = n * 3 + 2, ancho = p.d > .6 ? 3 : 4, dx = DENTRO - ancho - 1;
  const camino = [];
  abre(p, alto + 3);
  for (let k = 0; k < n; k++) {
    const barca = p.barca({ x: 1.5, y: p.y - 2 - k * 3, dx, ancho, dura: dx / p.entre(3.4, 4.4), para: .5, fase: k * 3.1 });
    camino.push({ barca, calcos: k < 2 ? [p.calco(k, p.entero(6, 18), p.y - 3.4 - k * 3, true)] : [] });
  }
  losa(p, p.entero(5, 13), alto, { ancho: 7, camino });
}

/** Un ventilador que sube hasta la losa. */
function soplo(p) {
  const alto = 8, x = p.lado > ANCHO / 2 ? 3 : DENTRO - 5;
  abre(p, alto + 3);
  p.ventilador({ x0: x, x1: x + 4, y: p.y, alto: alto - .5 });
  const letra = p.elige(['L', 'M']);
  const m = lejos(p, 3);
  p.pon(m, p.y, letra, 3);
  if (p.d > .2) p.mosca(x - .5, p.y - 5, 5, 0, p.entre(1.7, 1.1), 0, .4);
  p.calco(de(letra), m + 1.5, p.y - .9); p.calco(1 - de(letra), x + 2, p.y - 6.5);
  losa(p, x - .5, alto, { camino: [{ x: p.lado > ANCHO / 2 ? x + 5.6 : x - 1.6, y: p.y, r: .8, calcos: [] }] });
}

/** Gelatinas para llegar a la losa de un brinco. */
function brincos(p) {
  const x = p.lado > ANCHO / 2 ? 4 : DENTRO - 6;
  abre(p, 8);
  p.pon(x, p.y, 'G', 3);
  const m = lejos(p, 3);
  p.pon(m, p.y, 'J', 3);
  if (p.d > .35) p.mosca(8, p.y - 2.8, 9, 0, p.entre(2.4, 1.6), 1);
  p.calco(0, m + 1.5, p.y - 2.6); p.calco(1, x + 1.5, p.y - 4);
  losa(p, x - 1, 6);
}

/** Un ascensor que una le maneja a la otra. */
function montacargas(p) {
  const señal = p.señal(), primera = p.entero(0, 1), alto = 6, abajo = p.y, arriba = p.y - alto, izq = p.lado > ANCHO / 2;
  const x = izq ? 4 : DENTRO - 6, a = izq ? 15.5 : 9.5;
  abre(p, alto); abre(p, alto + 4);
  p.pon(1, arriba, '#', DENTRO); p.pon(x, arriba, '.', 3); p.pon(x, abajo, '_', 3);
  p.boton(a, abajo, señal); p.boton(a, arriba, señal);
  const letra = p.elige(['L', 'M']), m = izq ? 9 : 14;
  p.pon(m, abajo, letra, 3);
  const n = p.ascensor({ x0: x, x1: x + 3, abajo, arriba, oye: señal }), cx = x + 1.5;
  p.va(1 - primera, cx); p.va(primera, a); p.espera(n, arriba);
  p.y = arriba;
  p.calco(1 - primera, a, arriba - 2.4); p.calco(primera, m + 1.5, abajo - (primera === de(letra) ? .9 : 2.4));
  p.va(1 - primera, a + (izq ? 3 : -3)); p.va(primera, m + (izq ? 4.5 : -1.5), abajo); p.espera(n, abajo);
  p.va(primera, cx, abajo); p.va(1 - primera, a); p.espera(n, arriba);
  p.lado = izq ? 10.5 : 14.5;                    // lejos del hueco, para que lo que sigue no lo tape
  p.va(primera, p.lado);
}

export const TORRE = { repisas, migas, columpios, soplo, brincos, montacargas };

export function armaTorre(p, piezas) {
  p.lado = 4;
  const inicio = [{ x: 2.6, y: p.y }, { x: 4.8, y: p.y }];
  p.pon(1, p.y, '#', DENTRO);
  for (const nombre of piezas) TORRE[nombre](p);
  abre(p, 5);
  const x = p.lado > ANCHO / 2 ? 5 : DENTRO - 5, vasos = [{ fruta: 0, x: x - 1.3, y: p.y }, { fruta: 1, x: x + 1.3, y: p.y }];
  p.va(0, vasos[0].x); p.va(1, vasos[1].x);
  return { tipo: 'torre', inicio, vasos };
}

/* ── Pozos ── */

/** El siguiente piso, `alto` más abajo. Se entra por un hueco en el lado `p.lado` (0 izquierda, 1 derecha) y se sale por el otro. */
function baja(p, alto, ultimo = false) {
  p.y += alto;
  p.pon(1, p.y - alto + 1, '.', DENTRO, alto - 1);
  p.pon(1, p.y, '#', DENTRO);
  p.entrada = p.lado; p.lado = 1 - p.lado;
  if (!ultimo) p.salida = p.lado ? DENTRO - 3 : 1;
}
/** De la entrada hacia la salida: 0 es donde se cae y 20 el borde del otro hueco. */
const en = (p, n, ancho = 0) => p.entrada ? DENTRO + 1 - n - ancho : 1 + n;
function sale(p) {
  p.pon(p.salida, p.y, '.', 4);
  const borde = p.lado ? p.salida - 1.4 : p.salida + 5.4;
  p.va(0, borde); p.va(1, borde + (p.lado ? -1.2 : 1.2));
}

/** El piso con charcos, y jabón justo debajo de un lado del hueco. */
function chapuzon(p) {
  baja(p, 5);
  if (p.d > .3) p.pon(en(p, 0, 1), p.y, 'J', 1);
  const letra = p.elige(['L', 'M']);
  p.pon(en(p, 5, 4), p.y, letra, 4);
  p.pon(en(p, 11, 3), p.y, p.d > .4 ? 'J' : otra(letra), 3);
  p.pon(en(p, 15, 2), p.y, otra(letra), 2);
  p.calco(de(letra), en(p, 5, 4) + 2, p.y - .9); p.calco(1 - de(letra), en(p, 11, 3) + 1.5, p.y - 2.6);
  sale(p);
}

/** Moscas de ronda por todo el piso. */
function ronda(p) {
  baja(p, 5);
  const x = en(p, 5.5), va = p.entrada ? -1 : 1;
  p.mosca(x, p.y - .7, 10.5 * va, 0, p.entre(3.4, 2.2), p.azar() * 3);
  if (p.d > .45) p.mosca(x + 6 * va, p.y - 3.6, 0, 2.2, p.entre(1.4, 1), 0, .3);
  p.calco(0, en(p, 9, 0), p.y - 2.6); p.calco(1, en(p, 14, 0), p.y - 2.6);
  sale(p);
}

/** Una caída larga con repisas de jabón a los lados: hay que ir corrigiendo. */
function caidaLibre(p) {
  const alto = 13;
  baja(p, alto);
  const e = p.entrada;
  p.pon(e ? DENTRO - 9 : 9, p.y - alto + 1, '#', 2, alto - 5);
  for (const [k, y] of [[0, 4], [1, 8]].slice(0, p.d > .35 ? 2 : 1)) {
    const dentro = (k === 0) === !e, x = dentro ? (e ? DENTRO - 7 : 1) : e ? DENTRO - 3 : 5;
    p.pon(e ? (k ? DENTRO - 3 : DENTRO - 7) : (k ? 1 : 5), p.y - alto + 1 + y, 'J', 4);
    p.calco(k, x + 2, p.y - alto + 1 + y - (k ? 1.8 : 1.4));
  }
  p.pon(en(p, 10, 3), p.y, p.elige(['J', 'L', 'M']), 3);
  sale(p);
}

/** Una puerta a mitad del piso: una la sostiene y la otra le abre desde el otro lado. */
function compuerta(p) {
  baja(p, 6);
  const señal = p.señal(), primera = p.entero(0, 1), a = en(p, 6), b = en(p, 17.5);
  p.pon(en(p, 10, 1), p.y - 5, '#', 1);
  p.cosas.persianas.push({ x: en(p, 10, 1) + .5, y: p.y - 4, alto: 4, oye: señal });
  p.boton(a, p.y, señal); p.boton(b, p.y, señal);
  if (p.d > .4) p.pon(en(p, 13, 2), p.y, 'J', 2);
  p.calco(primera, en(p, 4), p.y - 2.6); p.calco(1 - primera, en(p, 14, 0), p.y - 2.6);
  p.va(primera, a); p.va(1 - primera, b); p.va(primera, en(p, 19));
  sale(p);
}

/** Un piso de galletas sobre jabón. */
function crocante(p) {
  baja(p, 6);
  p.pon(en(p, 5, 12), p.y, '.', 12); p.pon(en(p, 5, 12), p.y + 1, 'J', 12);
  for (const [k, n] of [7, 10, 14].entries()) p.galleta(en(p, n, 2), p.y - (k === 1 ? 1 : 0));
  p.calco(0, en(p, 8), p.y - 1.4); p.calco(1, en(p, 15), p.y - 1.4);
  sale(p);
  p.y += 1;
  p.pon(p.salida, p.y, '.', 4);
}

export const POZO = { chapuzon, ronda, caidaLibre, compuerta, crocante };

export function armaPozo(p, piezas) {
  p.pon(1, 1, '.', DENTRO, p.y - 1);
  p.pon(1, p.y, '#', DENTRO);
  p.entrada = 0; p.lado = 1; p.salida = DENTRO - 3;
  const inicio = [{ x: 2.6, y: p.y }, { x: 4.8, y: p.y }];
  p.pon(11, p.y, p.elige(['L', 'M']), 3);
  sale(p);
  for (const nombre of piezas) POZO[nombre](p);
  baja(p, 5, true);
  const x = en(p, 14), vasos = [{ fruta: 0, x: x - 1.3, y: p.y }, { fruta: 1, x: x + 1.3, y: p.y }];
  p.va(0, vasos[0].x); p.va(1, vasos[1].x);
  return { tipo: 'pozo', inicio, vasos };
}
