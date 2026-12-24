// © 2026 FilyRincon. Todos los derechos reservados.
// Donde se dibuja un recorrido, pieza por pieza. Todo está lleno de pared y cada pieza abre su espacio.
// La misma semilla da siempre el mismo recorrido: en línea cada navegador lo arma por su cuenta.

const SEÑALES = ['turquesa', 'tomate', 'lima', 'azul'];

/** Números al azar que se repiten con la misma semilla (mulberry32). */
export function crearAzar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * `d` es la dificultad, de 0 a 1. `x` es la siguiente columna libre y `y` el piso donde se está.
 * `pasos` dice por dónde se pasa: con eso el bot de las pruebas comprueba que el recorrido se puede terminar.
 */
export function crearLamina({ semilla, d, alto, y }) {
  const azar = crearAzar(semilla), filas = Array.from({ length: alto }, () => []);
  const cosas = { botones: [], palancas: [], persianas: [], ascensores: [], ventiladores: [], cajas: [], barcas: [], galletas: [], moscas: [], calcos: [] };
  const porTomar = [[], []];
  let señales = 0;

  const p = {
    d, x: 0, y, techo: 1, pasos: [], cosas, filas,
    azar,
    entero: (de, hasta) => de + Math.floor(azar() * (hasta - de + 1)),
    elige: lista => lista[Math.floor(azar() * lista.length)],
    /** Va de `a` cuando es fácil a `b` cuando es difícil. */
    entre: (a, b) => a + (b - a) * d,
    señal: () => SEÑALES[señales++ % 4],

    pon(x, y, letra, ancho = 1, alto = 1) {
      for (let f = y; f < y + alto; f++) for (let k = x; k < x + ancho; k++) filas[f][k] = letra;
    },
    /** `n` casillas de piso. Devuelve dónde empiezan. */
    suelo(n, letra = '#') {
      const x = p.x;
      p.pon(x, p.techo, '.', n, p.y - p.techo);
      p.pon(x, p.y, letra, n);
      p.x += n;
      return x;
    },
    /** Un hueco de `n` casillas con jabón en el fondo. */
    foso(n, fondo = 18) {
      const x = p.x;
      p.pon(x, p.techo, '.', n, fondo - p.techo);
      p.pon(x, fondo, 'J', n);
      p.x += n;
      return x;
    },

    mosca: (x, y, dx, dy, dura, fase = 0, para = 0) => { cosas.moscas.push({ x, y, dx, dy, dura, para, fase }); },
    barca: datos => cosas.barcas.push(datos) - 1,
    galleta: (x, y, ancho = 2) => { cosas.galletas.push({ x, y, ancho }); },
    boton: (x, y, da, dura) => cosas.botones.push(dura ? { x, y, da, dura } : { x, y, da }) - 1,
    ascensor: datos => cosas.ascensores.push(datos) - 1,
    ventilador: datos => { cosas.ventiladores.push(datos); },
    /** Una puerta de lado a lado: lo que hay encima queda cerrado. */
    puerta(x, oye, alto = 4) {
      p.pon(x, p.techo, '#', 1, p.y - alto - p.techo);
      cosas.persianas.push({ x: x + .5, y: p.y - alto, alto, oye });
    },
    /** Queda para el siguiente paso de esa fruta. Con `aparte` lo dice quien la pone: devuelve su número. */
    calco(fruta, x, y, aparte = false) {
      const k = cosas.calcos.push({ fruta, x, y }) - 1;
      if (!aparte) porTomar[fruta].push(k);
      return k;
    },

    /** Por dónde se pasa: la fruta `i` va hasta (x, y) y toma lo que le quede en el camino. */
    va(i, x, y = p.y) { p.pasos.push({ i, x, y, calcos: porTomar[i].splice(0) }); },
    /** De paso, sin detenerse: pisa cerca de (x, y), o se monta en la barca `barca`. */
    por(i, { x, y, r, barca, calcos = [] }) { p.pasos.push({ i, ...barca === undefined ? { x, y, r } : { barca }, calcos: calcos.filter(k => cosas.calcos[k].fruta === i) }); },
    espera(ascensor, y) { p.pasos.push({ ascensor, y }); },
    /** Un piso seguro donde las dos se juntan antes de seguir. */
    descanso(n = 3, orden = p.elige([[0, 1], [1, 0]])) {
      const x = p.suelo(n);
      for (const i of orden) p.va(i, x + n / 2 + (i ? .5 : -.5));
      return x;
    },
  };
  return p;
}

/** Lo dibujado, ya como un tramo que se puede jugar. */
export function tramoDeLamina(p, { inicio, vasos, marea, tipo }) {
  const ancho = Math.max(...p.filas.map(f => f.length)) + 1;
  const mapa = p.filas.map(fila => Array.from({ length: ancho }, (_, x) => fila[x] ?? '#').join(''));
  return { tipo, mapa, inicio, vasos, pasos: p.pasos, ...p.cosas, ...marea && { marea } };
}
