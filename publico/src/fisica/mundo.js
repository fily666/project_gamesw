// © 2026 FilyRincon. Todos los derechos reservados.
// El mundo es { nivel, estado }. `nivel` no cambia; `estado` son datos planos que se pueden guardar.
// Esta carpeta no toca el navegador: por eso las pruebas corren en Node.
//
// Un nivel es una cadena de tramos: { mapa, tramos: [{ inicio, vasos, botones… }] }. Solo se mueve el tramo donde están las
// frutas. Al llenar los vasos pasan por el pitillo al siguiente, y si alguien cae vuelven al inicio de ese tramo.
// Un tramo también sirve solo, sin la cadena: así lo juega el bot de las pruebas, y ahí caer sí es perder.
import { DT, FRUTA, LLENAR_VASO, SUSTO, VIAJE } from './constantes.js';
import { casilla } from './colisiones.js';
import { mueveFruta } from './frutas.js';
import {
  leeBotones, leePalancas, mueveAscensores, mueveCajas, muevePersianas, señalesActivas,
} from './mecanismos.js';
import { mueveBarcas, peligroPara, rompeGalletas } from './moviles.js';

export const MAXIMO = 4;
/** Limón y Naranja caminan por el jugo de limón (0); Mora y Fresa, por el de mora (1). */
export const jugoDe = fruta => fruta % 2;

/** `cuantos` son las frutas, de 2 a 4, y `tramo` por dónde empieza. */
export const crearMundo = (nivel, { cuantos = 2, tramo = 0 } = {}) => ({ nivel, estado: estadoInicial(nivel, cuantos, tramo) });

/** El pedazo del nivel donde están las frutas, con sus mecanismos. */
export const tramoDe = ({ nivel, estado }) => nivel.tramos ? nivel.tramos[estado.tramo] : nivel;

function estadoInicial(nivel, cuantos, n) {
  const tramo = nivel.tramos ? nivel.tramos[n] : nivel;
  return {
    fase: 'listo',                 // listo → juega ⇄ pausa → gana | pierde
    t: 0,
    calcos: Array(nivel.tramos ? nivel.calcos.length : (nivel.desdeCalco ?? 0) + nivel.calcos.length).fill(false),
    caidas: 0,
    cuenta: 0,                     // segundos de cuenta regresiva, en las carreras
    ...alEntrar(tramo, n, cuantos),
  };
}

/** Un tramo recién empezado. */
function alEntrar(tramo, n, cuantos) {
  return {
    tramo: n,
    tt: 0,                         // segundos en este tramo
    susto: 0,                      // lo que falta para volver a empezar el tramo después de una caída
    viaje: 0,                      // lo que falta para salir del pitillo
    frutas: Array.from({ length: cuantos }, (_, i) => {
      const { x, y } = tramo.inicio[i] ?? tramo.inicio[jugoDe(i)];
      return {
        x, y, px: x, py: y,        // px, py: posición del paso anterior, para dibujar suave
        vx: 0, vy: 0, suelo: true, dir: tramo.inicio[jugoDe(i)].x > tramo.inicio[1 - jugoDe(i)].x ? -1 : 1,
        enAire: 0, saltoPedido: 0, solto: true,
        zancada: 0, escalon: 0, empuja: 0,
      };
    }),
    persianas: tramo.persianas.map(() => 0),     // 0 cerrada, 1 abierta
    ascensores: tramo.ascensores.map(a => ({ y: a.abajo, py: a.abajo, destino: a.abajo, aviso: 0, retroceso: 0 })),
    botones: tramo.botones.map(() => false),
    relojes: tramo.botones.map(() => 0),         // segundos que le quedan a un botón con reloj
    palancas: tramo.palancas.map(() => false),
    cajas: tramo.cajas.map(({ x, y }) => ({ x, y, px: x, py: y, vy: 0 })),
    galletas: (tramo.galletas ?? []).map(() => 0),   // segundos desde que la pisaron
    vasos: tramo.vasos.map(() => 0),             // 0 vacío, 1 lleno
    caida: null,                                 // { fruta, letra } de quien se arruinó
  };
}

/** Vuelve al inicio del tramo, con las calcomanías que ya se tenían. */
export function reiniciaTramo({ nivel, estado }, n = estado.tramo) {
  Object.assign(estado, alEntrar(nivel.tramos ? nivel.tramos[n] : nivel, n, estado.frutas.length));
}

/**
 * Avanza la partida DT segundos.
 * `mandos` es [{ izq, der, salta }, { … }], uno por fruta.
 * Devuelve los eventos ocurridos, para que otros pongan sonido y efectos.
 */
export function paso(mundo, mandos) {
  const { estado } = mundo, eventos = [];
  if (estado.fase !== 'juega') return eventos;
  if (estado.cuenta > 0) {
    const antes = estado.cuenta;
    estado.cuenta = Math.max(0, antes - DT);
    if (!estado.cuenta) eventos.push({ tipo: 'arranca' }); else if (Math.ceil(estado.cuenta) < Math.ceil(antes)) eventos.push({ tipo: 'tic' });
    return eventos;
  }
  estado.t += DT;
  for (const o of [...estado.frutas, ...estado.cajas, ...estado.ascensores]) { o.px = o.x; o.py = o.y; }
  if (estado.susto > 0) {
    if ((estado.susto -= DT) <= 0) { reiniciaTramo(mundo); eventos.push({ tipo: 'vuelve' }); }
    return eventos;
  }
  if (estado.viaje > 0) { viaja(mundo, eventos); return eventos; }

  estado.tt += DT;
  const aqui = { nivel: tramoDe(mundo), estado }, señales = señalesActivas(aqui);
  muevePersianas(aqui, señales);
  mueveAscensores(aqui, señales);
  mueveBarcas(aqui);
  estado.frutas.forEach((_, i) => mueveFruta(aqui, i, mandos[i], señales, eventos));
  mueveCajas(aqui, eventos);
  rompeGalletas(aqui, eventos);
  leeBotones(aqui, eventos);
  leePalancas(aqui, eventos);
  recogeCalcos(aqui, eventos);
  revisaPeligros(aqui, eventos, !!mundo.nivel.tramos);
  llenaVasos(aqui, eventos);
  if (estado.fase === 'juega' && !estado.susto && estado.vasos.every(v => v === 1)) {
    if (estado.tramo + 1 < (mundo.nivel.tramos?.length ?? 0)) {
      estado.viaje = duraViaje(mundo);
      eventos.push({ tipo: 'viaja' });
    } else {
      estado.fase = 'gana';
      eventos.push({ tipo: 'gana' });
    }
  }
  return eventos;
}

/* ── El pitillo entre tramos ── */

/** De dónde sale y a dónde llega: los dos jugos van por el mismo. */
export function pitillo(nivel, n) {
  const { vasos } = nivel.tramos[n], { inicio } = nivel.tramos[n + 1];
  return { x0: (vasos[0].x + vasos[1].x) / 2, y0: vasos[0].y - 1.5, x1: inicio[0].x, y1: inicio[0].y - .2 };
}
/** Dónde va quien ya recorrió `p` (0 a 1) del pitillo. Es una curva que sube un poco y luego baja. */
export function puntoDelPitillo({ x0, y0, x1, y1 }, p) {
  const arriba = (y0 < y1 ? y0 : y1) - VIAJE.arco, medio = 2 * arriba - (y0 + y1) / 2, q = 1 - p;
  return { x: x0 + (x1 - x0) * p, y: q * q * y0 + 2 * q * p * medio + p * p * y1 };
}
export function duraViaje({ nivel, estado }) {
  const { x0, y0, x1, y1 } = pitillo(nivel, estado.tramo), largo = Math.abs(x1 - x0) + Math.abs(y1 - y0);
  return Math.max(VIAJE.minimo, Math.min(VIAJE.maximo, largo / VIAJE.rapidez));
}
function viaja(mundo, eventos) {
  const { nivel, estado } = mundo, total = duraViaje(mundo), camino = pitillo(nivel, estado.tramo);
  estado.viaje -= DT;
  if (estado.viaje <= 0) {
    reiniciaTramo(mundo, estado.tramo + 1);
    eventos.push({ tipo: 'llega' });
    return;
  }
  estado.frutas.forEach((f, i) => {
    const p = Math.max(0, Math.min(1, 1 - estado.viaje / total - i * .04));
    Object.assign(f, puntoDelPitillo(camino, p), { vx: 0, vy: 0, suelo: false });
  });
}

function recogeCalcos({ nivel, estado }, eventos) {
  nivel.calcos.forEach(({ fruta, x, y }, i) => {
    const k = (nivel.desdeCalco ?? 0) + i;
    if (estado.calcos[k]) return;
    const quien = estado.frutas.findIndex((f, n) => jugoDe(n) === fruta && Math.abs(f.x - x) < .85 && y > f.y - FRUTA.alto - .45 && y < f.y + .45);
    if (quien < 0) return;
    estado.calcos[k] = true;
    eventos.push({ tipo: 'calco', fruta: quien, x, y });
  });
}

/** Del piso solo cuentan los pies. En un nivel, el susto pasa y se vuelve al inicio del tramo; en un tramo suelto se pierde. */
function revisaPeligros({ nivel, estado }, eventos, enNivel) {
  estado.frutas.forEach((f, i) => {
    if (estado.fase !== 'juega' || estado.susto) return;
    const piso = casilla(nivel, Math.floor(f.x), Math.floor(f.y + .02));
    const moja = (piso === 'J' || piso === (jugoDe(i) ? 'L' : 'M')) && f.y % 1 > .12;
    const letra = moja ? piso : peligroPara({ nivel, estado }, f);
    if (!letra) return;
    estado.caida = { fruta: i, letra };
    if (enNivel) { estado.susto = SUSTO; estado.caidas++; } else estado.fase = 'pierde';
    eventos.push({ tipo: 'cae', fruta: i, x: f.x, y: f.y });
  });
}

/** Un vaso se llena mientras todas las frutas de ese jugo estén enfrente, y se vacía si alguna se va. */
function llenaVasos({ nivel, estado }, eventos) {
  nivel.vasos.forEach((vaso, i) => {
    const antes = estado.vasos[i];
    const enfrente = estado.frutas.every((f, n) => jugoDe(n) !== vaso.fruta || (f.suelo && Math.abs(f.x - vaso.x) < .85 && Math.abs(f.y - vaso.y) < .05));
    estado.vasos[i] = Math.max(0, Math.min(1, antes + (enfrente ? DT : -DT) / LLENAR_VASO));
    if (antes < 1 && estado.vasos[i] === 1) eventos.push({ tipo: 'lleno', fruta: vaso.fruta });
  });
}

/* ── Cómo le fue ── */

/** Las calcomanías que hay que juntar para el tercer vaso: cuatro de cada cinco. */
export const metaCalcos = nivel => Math.ceil(nivel.calcos.length * .8);

/** Cuánto del nivel se ha recorrido, de 0 a 1, para la barra de arriba. */
export function avance({ nivel, estado }) {
  if (estado.fase === 'gana') return 1;
  const { vasos, inicio } = tramoDe({ nivel, estado }), total = nivel.tramos?.length ?? 1;
  const falta = f => Math.abs(f.x - vasos[0].x) + Math.abs(f.y - vasos[0].y), todo = falta(inicio[0]) || 1;
  const aqui = estado.viaje > 0 ? 1 : Math.max(0, 1 - estado.frutas.reduce((suma, f) => suma + falta(f), 0) / estado.frutas.length / todo);
  return (estado.tramo + Math.min(1, aqui)) / total;
}

/** Vasos ganados: terminar, llegar a tiempo y juntar las calcomanías. */
export function resultado({ nivel, estado }) {
  const segundos = Math.floor(estado.t);
  const logros = { terminar: true, aTiempo: segundos <= nivel.metaSegundos, calcos: estado.calcos.filter(Boolean).length >= metaCalcos(nivel) };
  return { segundos, logros, vasos: Object.values(logros).filter(Boolean).length };
}

/** Las de un jugo, contando todo el nivel. */
export const calcosDe = ({ nivel, estado }, jugo) => ({
  juntas: nivel.calcos.filter((c, i) => c.fruta === jugo && estado.calcos[i]).length,
  total: nivel.calcos.filter(c => c.fruta === jugo).length,
});
