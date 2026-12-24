// © 2026 FilyRincon. Todos los derechos reservados.
// Las piezas de los recorridos hacia la derecha. Cada una abre su pedazo desde `p.x` y deja a las frutas en un piso firme.
// Entre pieza y pieza hay siempre un descanso, así que cualquiera puede ir después de cualquiera.
const FONDO = 18;                         // la fila del jabón en los huecos
const otra = letra => letra === 'L' ? 'M' : 'L';
const de = letra => letra === 'L' ? 0 : 1;

/** Charcos seguidos: cada fruta camina por el suyo y salta los demás. */
function charcos(p) {
  const n = 2 + Math.floor(p.entre(0, 2.9)), jabon = p.entero(1, n - 1);
  for (let k = 0; k < n; k++) {
    const letra = k === jabon ? 'J' : p.elige(['L', 'M']);
    const ancho = letra === 'J' ? p.entero(2, 3 + Math.round(p.d)) : p.entero(3, 4), x = p.suelo(ancho, letra);
    if (letra !== 'J' && k < 2) p.calco(p.azar() < .5 ? de(letra) : 1 - de(letra), x + ancho / 2, p.y - 2.6);
    if (k < n - 1) p.suelo(p.d > .6 ? 2 : 3);
  }
}

/** Sube por escalones con charco. */
function escalones(p) {
  const n = 2 + Math.round(p.d);
  for (let k = 0; k < n; k++) {
    p.y -= p.d > .55 && k === 1 ? 3 : 2;
    const letra = p.elige(['L', 'M', 'M', 'L', 'J']);
    p.suelo(1);
    const x = p.suelo(letra === 'J' ? 2 : 3, letra);
    if (k === n - 1) p.calco(p.entero(0, 1), x + 1, p.y - 2.5);
    p.suelo(k < n - 1 ? 1 : 0);
  }
}

/** Baja a saltos: hay que caer del lado correcto. */
function bajada(p) {
  while (p.y < 15) {
    p.y = Math.min(16, p.y + p.entero(2, 4));
    const letra = p.elige(['L', 'M', 'J']);
    p.suelo(2);
    const x = p.suelo(letra === 'J' ? 2 + Math.round(p.d) : 3, letra);
    if (p.y > 14) p.calco(p.entero(0, 1), x + 1, p.y - 2.6);
    p.suelo(2);
  }
}

/** Islas sobre el jabón. */
function islas(p) {
  const n = 2 + Math.round(p.entre(0, 2.4)), base = p.y;
  for (let k = 0, y = base; k < n; k++) {
    const salto = p.d > .5 ? p.entero(3, 4) : 3, ancho = p.d > .55 ? 2 : 3, x = p.foso(salto + ancho) + salto;
    y = Math.max(base - 4, Math.min(base + 1, y + p.elige([-2, -1, 1, 2])));
    p.pon(x, y, k % 2 ? '=' : '#', ancho);
    if (k === 1 || k === 2) p.calco(k - 1, x + ancho / 2, y - 2.2);
  }
  p.foso(3);
}

/** Una barca que va y viene. */
function barca(p) {
  const n = Math.round(p.entre(8, 13)), ancho = p.d > .6 ? 2.4 : 3, x = p.foso(n), dx = n - ancho - 1;
  p.barca({ x: x + .5, y: p.y, dx, ancho, dura: dx / p.entre(2.4, 3.6), para: .7, fase: p.azar() * 3 });
  p.calco(p.entero(0, 1), x + n / 2, p.y - 2.7);
  if (p.d > .45) p.mosca(x + n * .55, FONDO - 1, 0, -(FONDO - p.y + 2.6), 1.1, p.azar() * 2, 1.1);
}

/** Barcas que suben y bajan, una después de otra. */
function balsas(p) {
  const n = 2 + Math.round(p.d), ancho = p.d > .6 ? 2.2 : 2.6;
  for (let k = 0; k < n; k++) {
    const x = p.foso(5) + 2.2;
    p.barca({ x, y: p.y + 1, dy: -4, ancho, dura: p.entre(1.9, 1.5), para: .5, fase: k * 1.1 + p.azar() });
    if (k < 2) p.calco(k, x + ancho / 2, p.y - 4.4);
  }
  p.foso(2);
}

/** Galletas que se quiebran al pisarlas: no hay que quedarse. */
function galletas(p) {
  const n = 3 + Math.round(p.entre(0, 2)), base = p.y;
  for (let k = 0, y = base; k < n; k++) {
    const salto = p.d > .5 ? p.entero(2, 3) : 2, x = p.foso(salto + 2) + salto;
    y = Math.max(base - 3, Math.min(base, y + p.elige([-1, 0, 1, -1])));
    p.galleta(x, y);
    if (k && k < 3) p.calco(k - 1, x + 1, y - 2);
  }
  p.foso(2);
}

/** Moscas de la fruta que cierran el paso: subiendo y bajando, o de ronda por el piso. */
function moscas(p) {
  const n = 2 + Math.round(p.entre(0, 2)), dura = p.entre(1.15, .8);
  for (let k = 0; k < n; k++) {
    const x = p.suelo(5);
    p.mosca(x + 2.5, p.y - .6, 0, -3.6, dura, k * .7, .25);
    if (k < 2) p.calco(k, x + 2.5, p.y - 1.2);
    if (k + 1 < n) { p.va(0, x + 5.4); p.va(1, x + 4.6); }        // entre una y otra se puede descansar
  }
  if (p.d > .35) {
    p.suelo(2);
    const x = p.suelo(8);
    p.mosca(x + .5, p.y - .7, 7, 0, p.entre(2.2, 1.5));
  }
}

/** Moscas que saltan desde el jabón, entre isla e isla. */
function geiser(p) {
  const n = 2 + Math.round(p.entre(0, 2)), sube = FONDO - p.y + 2.8;
  for (let k = 0; k < n; k++) {
    const x = p.foso(3);
    p.mosca(x + 1.5, FONDO - .8, 0, -sube, p.entre(1, .75), k * .9, p.entre(1, .7));
    if (k < 2) p.calco(k, x + 1.5, p.y - 2.5);
    p.suelo(k < n - 1 ? (p.d > .6 ? 2 : 3) : 1);
  }
}

/** Dos caminos: el de arriba solo lo pasa una y el de abajo la otra. */
function dosVias(p) {
  const arriba = p.elige(['L', 'M']), abajo = otra(arriba), n = Math.round(p.entre(8, 13)), y = p.y;
  let x = p.suelo(4);
  p.pon(x + 1, y - 2, '=', 2);
  x = p.suelo(n + 2);
  p.pon(x, y - 4, '#', n + 2); p.pon(x + 1, y - 4, arriba, n);
  p.pon(x + 1, y, abajo, n);
  if (p.d > .3) { const m = x + Math.floor(n / 2); p.pon(m, y - 4, 'J', 3); p.pon(m, y, 'J', 2); }
  if (p.d > .65) p.mosca(x + 2, y - 6.5, 0, 1.8, .9);
  p.calco(de(arriba), x + 3, y - 5.2); p.calco(de(abajo), x + n - 1.5, y - 1.2);
  p.suelo(2);
}

/** Piedras de los dos jugos, intercaladas: cada una salta de la suya a la suya. */
function piedras(p) {
  const n = 4 + 2 * Math.round(p.entre(0, 1.4));
  let letra = p.elige(['L', 'M']);
  for (let k = 0; k < n; k++, letra = otra(letra)) {
    const x = p.foso(3) + 1;
    p.pon(x, p.y, letra, 2);
    if (k === 2 || k === 3) p.calco(de(letra), x + 1, p.y - 2.4);
  }
  p.foso(1);
}

/** Una le abre a la otra y la otra le abre desde el otro lado. */
function relevo(p) {
  const señal = p.señal(), primera = p.entero(0, 1), y = p.y, x = p.suelo(4), a = x + 1.5;
  p.boton(a, y, señal);
  p.suelo(2); p.puerta(p.x - 1, señal);
  const g = p.suelo(2);
  if (p.d > .25) { p.suelo(p.d > .7 ? 3 : 2, 'J'); p.suelo(1); }
  let b = p.suelo(5) + 2.5, yb = y;
  if (p.d > .5) { yb = y - 3; p.pon(b - 1.5, yb, '=', 3); }
  p.boton(b, yb, señal);
  p.va(primera, a);
  p.calco(1 - primera, b, yb - 2.2); p.calco(primera, g + 1, y - 2.4);
  p.va(1 - primera, b, yb);
  p.va(primera, b + 2, y);
}

/** Un muro alto con ascensor: abajo hay un botón y arriba otro. */
function elevador(p) {
  const señal = p.señal(), primera = p.entero(0, 1), abajo = p.y, arriba = p.y - 5, x = p.suelo(4), a = x + 1.5;
  p.boton(a, abajo, señal);
  const hueco = p.suelo(3, '_'), n = p.ascensor({ x0: hueco, x1: hueco + 3, abajo, arriba, oye: señal });
  p.y = arriba;
  const b = p.suelo(6) + 1.6;
  p.boton(b, arriba, señal);
  p.calco(primera, a, abajo - 2.4);
  p.va(1 - primera, hueco + 1.5, abajo); p.va(primera, a, abajo); p.espera(n, arriba);
  p.calco(1 - primera, b + 2, arriba - 2.4);
  p.va(1 - primera, b + 3, arriba); p.va(primera, x + 3, abajo); p.espera(n, abajo);
  p.va(primera, hueco + 1.5, abajo); p.va(1 - primera, b, arriba); p.espera(n, arriba);
  p.va(primera, b + 3, arriba);
}

/** La gelatina lanza por encima de un muro. */
function trampolin(p) {
  p.suelo(2);
  const x = p.suelo(2, 'G');
  p.calco(p.entero(0, 1), x + 1, p.y - 5.4);
  p.y -= 5;
  if (p.d > .4) { p.suelo(3); p.suelo(p.d > .7 ? 3 : 2, 'J'); }
  p.suelo(2);
}

/** Un ventilador por un tiro alto, con moscas que lo cruzan. */
function viento(p) {
  const x = p.suelo(4), alto = 7;
  p.ventilador({ x0: x + 1, x1: x + 4, y: p.y, alto: alto + 1 });
  if (p.d > .3) p.mosca(x + .6, p.y - 4.4, 2.8, 0, p.entre(1.4, 1), 0, .5);
  p.calco(p.entero(0, 1), x + 2.5, p.y - 5.6);
  p.y -= alto;
  p.suelo(2);
}

/** Techo bajo: los saltos salen cortos. */
function tunel(p) {
  const n = 2 + Math.round(p.entre(0, 2));
  p.techo = p.y - 3;
  p.suelo(2);
  for (let k = 0; k < n; k++) {
    const x = p.suelo(2, p.elige(['L', 'M', 'J']));
    if (k < 2) p.calco(k, x + 1, p.y - 1.4);
    p.suelo(p.d > .6 ? 2 : 3);
  }
  p.techo = 1;
}

/** Un botón con reloj: hay que llegar a la puerta antes de que se cierre. */
function reloj(p) {
  const señal = p.señal(), x = p.suelo(4), letra = p.elige(['L', 'M']);
  p.suelo(3, letra); p.suelo(2);
  let largo = 9;
  if (p.d > .4) { p.suelo(3, otra(letra)); p.suelo(2); largo += 5; }
  p.boton(x + 1.5, p.y, señal, Math.round(largo / 7 * p.entre(2.1, 1.5) * 10 + 8) / 10);
  p.suelo(1); p.puerta(p.x - 1, señal);
  const g = p.suelo(3);
  p.calco(de(letra), x + 5.5, p.y - 1.1); p.calco(1 - de(letra), g + 1.5, p.y - 1.1);
}

/** Una caja que hay que tirar al hueco del botón. */
function caja(p) {
  const señal = p.señal(), empuja = p.entero(0, 1);
  p.suelo(3, 'J');                        // si la llevan al revés cae aquí y vuelve a su lugar
  const x = p.suelo(7);
  p.cosas.cajas.push({ x: x + 3.6, y: p.y });
  const h = p.suelo(2);
  p.pon(h, p.y, '.', 2, 2);
  const n = p.boton(h + 1, p.y + 2, señal);
  p.suelo(3); p.puerta(p.x - 1, señal);
  const g = p.suelo(2);
  p.calco(empuja, x + 3.6, p.y - 3); p.calco(1 - empuja, g + 1, p.y - 1.2);
  p.va(empuja, x + 1.2); p.pasos.push({ i: empuja, boton: n });
}

export const LLANO = {
  charcos, escalones, bajada, islas, barca, balsas, galletas, moscas, geiser, dosVias, piedras, relevo, elevador, trampolin, viento, tunel, reloj, caja,
};
/** Estas dejan más arriba de donde empezaron, y necesitan espacio para eso. */
const SUBE = { escalones: 7, elevador: 5, trampolin: 5, viento: 7 };

/** `piezas` son nombres de arriba. Si no caben hacia arriba, antes hay una bajada. */
export function armaLlano(p, piezas) {
  p.x = 1;
  p.suelo(6);
  const inicio = [{ x: 2.2, y: p.y }, { x: 4.4, y: p.y }];
  for (const nombre of piezas) {
    if (p.y - (SUBE[nombre] ?? 0) < 7 || (!SUBE[nombre] && nombre !== 'bajada' && p.y < 11)) { bajada(p); p.descanso(); }
    LLANO[nombre](p);
    p.descanso(p.entero(3, 4));
  }
  const x = p.suelo(8), vasos = [{ fruta: 0, x: x + 3, y: p.y }, { fruta: 1, x: x + 5.6, y: p.y }];
  p.va(0, vasos[0].x); p.va(1, vasos[1].x);
  return { tipo: 'llano', inicio, vasos };
}
