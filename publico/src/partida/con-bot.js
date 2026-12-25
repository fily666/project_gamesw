// © 2026 FilyRincon. Todos los derechos reservados.
// Una persona y uno o más bots, todo en este dispositivo. Por fuera se maneja igual que la partida en línea, pero no manda nada
// a nadie, y la pausa detiene todo de verdad porque no hay quién esté esperando.
import { aplicaBurbuja } from '../bot/burbuja.js';
import { crearCerebro } from '../bot/cerebro.js';
import { cargaRutas } from '../bot/rutas.js';
import { mandos } from '../entrada/mandos.js';
import { DT } from '../fisica/constantes.js';
import { crearMundo, paso, reiniciaTramo, tramoDe } from '../fisica/mundo.js';

const FLOTA = 60;                // pasos que se ve flotar una burbuja
const PACIENCIA = 20000;         // ms para que lleguen las rutas
const SE_VOLTEA = .1;            // casillas que tiene que caminar un bot hacia el otro lado para que se le voltee la cara
const INTENTOS = 3;              // cerebros nuevos que se le arman a un bot en un tramo antes de dejarlo sin cerebro
const QUIETA = { izq: false, der: false, salta: false };

/** Cuánto le falta por flotar en el paso `n`, de 1 a 0: arranca y llega despacio. */
const lejos = n => { const p = Math.min(1, Math.max(0, n / FLOTA)); return 1 - p * p * (3 - 2 * p); };

/**
 * `puesto` es el de la persona y `bots` los que mueve el juego. Avisa 'juega' y 'pausa' como las demás partidas, y además:
 *   'dice', { fruta, n }   habló un bot; `n` es el número en textos.FRASES, como cuando habla una persona
 *   'sin-rutas', nivel     no se pudo preparar ese nivel; seguir() lo vuelve a intentar
 * `cuenta` son los segundos de cuenta regresiva. Lo demás solo se cambia en las pruebas.
 */
export function partidaConBot({ nivel, puesto, bots, avisa, creaCerebro = crearCerebro, traeRutas = cargaRutas, ponBurbuja = aplicaBurbuja, cuenta = 0, azar = Math.random }) {
  const quienes = [puesto, ...bots].sort((a, b) => a - b), yo = quienes.indexOf(puesto);
  let mundo = crearMundo(nivel, { cuantos: quienes.length }), rutas = null;
  let momento = 'lista';                          // lista → juega ⇄ pausa → final
  let carga = null, fallo = null;                 // el nivel que se está preparando, y el último que no se pudo
  let sobra = 0, vuelos = [], fallas = 0;
  let cabezas = [];                               // una por bot: { fruta, cerebro, intentos, llevada }
  let caras = [];                                 // hacia dónde se ve mirar cada bot, y hasta dónde llegó mirando para allá: { dir, x }
  // Cada bot es de una manera, y así sigue toda la partida: aunque estrene cerebro, no se vuelve otro.
  const caracteres = quienes.map(() => 1 + Math.floor(azar() * 1e9));

  /* ── Empezar ── */

  /** Mientras llegan las rutas se queda como estaba. Si se pide otro nivel, o se sale, lo que llegue tarde ya no cuenta. */
  async function prepara(otro) {
    const esta = carga = { pausa: false };
    if (momento === 'juega') momento = 'pausa';
    let datos = null, reloj;
    try { datos = await Promise.race([traeRutas(otro), new Promise((_, no) => { reloj = setTimeout(no, PACIENCIA); })]); } catch { /* se avisa abajo */ }
    clearTimeout(reloj);
    if (carga !== esta) return;
    carga = null;
    if (!datos) { fallo = otro; avisa('sin-rutas', otro); return; }
    arranca(otro, datos);
    if (esta.pausa) pausa();                      // la pidieron mientras cargaba
  }
  function arranca(otro, datos) {
    nivel = otro; rutas = datos;
    mundo = crearMundo(nivel, { cuantos: quienes.length });
    mundo.estado.cuenta = cuenta;
    cabezas = quienes.flatMap((p, fruta) => p === puesto ? [] : [{ fruta, cerebro: null }]);
    alEntrar();
    juega();
  }
  function juega() { momento = mundo.estado.fase = 'juega'; sobra = 0; avisa('juega'); }
  function pausa() { if (momento === 'juega') { momento = 'pausa'; avisa('pausa'); } else if (carga) carga.pausa = true; }
  /** Todas quedaron al inicio de un tramo: nadie sigue flotando, y a cada bot se le vuelve a dar la oportunidad. */
  function alEntrar() {
    vuelos = quienes.map(() => null); caras = [];
    for (const c of cabezas) Object.assign(c, { intentos: 0, llevada: false });
  }
  /** Las rutas del nivel que se está jugando ya están aquí: repetirlo no espera, ni necesita conexión. */
  function elige(otro) {
    fallo = null;
    if (otro === nivel && rutas) { carga = null; arranca(nivel, rutas); } else prepara(otro);
  }

  /* ── Los bots ── */

  /** Un error en un cerebro no puede dañarle la partida a nadie: en ese paso el bot se queda quieto, y en el siguiente estrena cerebro. */
  function intenta(cabeza, hace) {
    try { return hace(); } catch { cabeza.cerebro = null; cabeza.intentos++; fallas++; return null; }
  }
  /** Con un número que no existe, o fuera del tramo, la física no termina nunca. */
  function cabe({ x, y }) {
    const { x: x0, y: y0, ancho, alto } = tramoDe(mundo).cuadro;
    return x > x0 && x < x0 + ancho && y > y0 && y < y0 + alto;
  }
  function piensa(cabeza) {
    if (cabeza.intentos >= INTENTOS) return { mando: QUIETA, burbuja: alVaso(cabeza) };
    return intenta(cabeza, () => {
      cabeza.cerebro ??= creaCerebro({ nivel, fruta: cabeza.fruta, persona: yo, rutas, semilla: 1 + Math.floor(azar() * 1e9), caracter: caracteres[cabeza.fruta] });
      const { mando: { izq, der, salta }, burbuja, dice } = cabeza.cerebro.decide(mundo.estado);
      if (burbuja && !cabe(burbuja)) throw new RangeError('burbuja fuera del tramo');
      return { mando: { izq: !!izq, der: !!der, salta: !!salta }, burbuja, dice };
    }) ?? { mando: QUIETA };
  }
  /** Se quedó sin cerebro: una burbuja lo deja en su vaso, una vez por tramo, para que al menos no falte ahí. */
  function alVaso(cabeza) {
    const { estado } = mundo;
    if (cabeza.llevada || estado.susto > 0 || estado.viaje > 0 || estado.cuenta > 0) return null;
    cabeza.llevada = true;
    const { x, y } = tramoDe(mundo).vasos.find(v => v.fruta === cabeza.fruta % 2);
    return { x, y };
  }
  /** La física la pone allá de una vez. A la vista le queda la diferencia, que se borra de a poco. */
  function flota(fruta, burbuja) {
    const f = mundo.estado.frutas[fruta], v = vuelos[fruta] ?? { dx: 0, dy: 0, n: 0 }, x = f.x + v.dx * lejos(v.n), y = f.y + v.dy * lejos(v.n);
    ponBurbuja(mundo, fruta, burbuja);
    vuelos[fruta] = { dx: x - f.x, dy: y - f.y, n: 0 };
    delete caras[fruta];
  }
  /** Para frenar o acomodarse un bot da toques cortos a los dos lados. Si la cara los siguiera, se vería temblar. */
  function mira(fruta) {
    const f = mundo.estado.frutas[fruta], cara = caras[fruta] ??= { dir: f.dir, x: f.x };
    if (f.dir === cara.dir) cara.x = f.x; else if ((f.x - cara.x) * f.dir > SE_VOLTEA) caras[fruta] = { dir: f.dir, x: f.x };
  }

  /** Todos los bots deciden mirando lo mismo, antes de que se mueva nada. */
  function da(mando) {
    if (mundo.estado.fase !== 'juega') return [];
    const van = cabezas.map(cabeza => ({ cabeza, ...piensa(cabeza) })), todos = quienes.map(() => mando);
    for (const { cabeza, mando: suyo, burbuja } of van) {
      todos[cabeza.fruta] = suyo;
      if (burbuja) intenta(cabeza, () => flota(cabeza.fruta, burbuja));
    }
    const eventos = paso(mundo, todos);
    if (eventos.some(e => e.tipo === 'vuelve' || e.tipo === 'llega')) alEntrar();
    for (const { cabeza: { fruta }, dice } of van) {
      mira(fruta);
      if (typeof dice === 'number') avisa('dice', { fruta, n: dice });          // el 0 también es una frase
    }
    return eventos;
  }

  return {
    enLinea: true, conBot: true, yo, quienes, esperando: false, faltan: [],
    get mundo() { return mundo; },
    get jugando() { return momento === 'juega'; },
    get alfa() { return momento === 'juega' ? sobra / DT : 1; },
    /** Cuánto se ve la burbuja de cada fruta, de 0 a 1. */
    get burbujas() { return vuelos.length ? vuelos.map(v => v ? Math.min(1, v.n / 8, (FLOTA - v.n) / 10) : 0) : quienes.map(() => 0); },
    /** Cuántas veces se equivocó un cerebro en toda la partida: debería ser 0, y las pruebas lo revisan. */
    get fallas() { return fallas; },
    vista() {
      const gira = (f, i) => !!caras[i] && caras[i].dir !== f.dir;
      if (!vuelos.some(Boolean) && !mundo.estado.frutas.some(gira)) return mundo;
      const frutas = mundo.estado.frutas.map((f, i) => {
        const v = vuelos[i], { dir } = caras[i] ?? f;
        if (!v) return gira(f, i) ? { ...f, dir } : f;
        const antes = lejos(v.n - 1), ahora = lejos(v.n);
        return { ...f, dir, x: f.x + v.dx * ahora, y: f.y + v.dy * ahora, px: f.px + v.dx * antes, py: f.py + v.dy * antes };
      });
      return { nivel, estado: { ...mundo.estado, frutas } };
    },

    avanza(dt) {
      if (momento !== 'juega' && momento !== 'final') return [];
      // Aquí la persona solo mueve una fruta: sirven tanto A, W, D como las flechas.
      const eventos = [], mando = {};
      for (const k of ['izq', 'der', 'salta']) mando[k] = mandos.some(m => m[k]);
      for (sobra += dt; sobra >= DT; sobra -= DT) {
        eventos.push(...da(mando));
        // La burbuja termina de llegar aunque con ella se haya ganado.
        vuelos = vuelos.map(v => v && ++v.n <= FLOTA ? v : null);
      }
      if (mundo.estado.fase === 'gana') momento = 'final';
      return eventos;
    },
    /** La persona dijo una frase: es el número en textos.FRASES. */
    oye(n) { if (momento === 'juega') for (const c of cabezas) if (c.cerebro) intenta(c, () => c.cerebro.oye(n, yo)); },
    seguir() {
      if (fallo) elige(fallo);
      else if (momento === 'final' || (momento === 'lista' && !carga)) elige(nivel);
      else if (momento === 'lista') carga.pausa = false;
      else if (momento === 'pausa') { carga = null; juega(); }
    },
    reiniciar() { elige(nivel); },
    /** Vuelve al inicio del tramo, por si una caja quedó donde no era. */
    otraVezElTramo() {
      if (momento === 'lista' || momento === 'final') { this.seguir(); return; }
      carga = fallo = null;
      if (!(mundo.estado.viaje > 0)) { reiniciaTramo(mundo); alEntrar(); }       // por el pitillo ya van para el siguiente
      juega();
    },
    elige, pausa,
    /** Queda en pausa sin avisar, y lo que estuviera cargando ya no empieza: así se sale. */
    detiene() { carga = null; if (momento === 'juega') momento = 'pausa'; },
    /** No hay nadie más conectado. */
    saluda() {}, recibe() {},
  };
}
