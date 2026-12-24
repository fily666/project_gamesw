// © 2026 FilyRincon. Todos los derechos reservados.
// Una fruta en cada dispositivo, de dos a cuatro. Quien tiene el puesto menor manda: decide cuándo empieza, en qué nivel y con
// qué estado; las demás personas se lo piden. Si esa persona se va, manda la que sigue.
import { mandos } from '../entrada/mandos.js';
import { crearSincronia } from '../en-linea/sincronia.js';
import { DT } from '../fisica/constantes.js';
import { crearMundo, MAXIMO, reiniciaTramo } from '../fisica/mundo.js';
import { nivelDe } from '../niveles/index.js';

const LEJOS = 1e5;                                // ningún número del juego llega a tanto, y con uno enorme la física no termina nunca
/** Lo que llega de afuera debe parecerse al estado de verdad antes de usarlo. */
function mismaForma(a, b) {
  if (b === null || typeof b !== 'object') return b === null ? a === null : typeof a === typeof b && (typeof a !== 'number' || Math.abs(a) < LEJOS);
  if (a === null || typeof a !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const claves = Object.keys(b);
  return Object.keys(a).length === claves.length && claves.every(k => mismaForma(a[k], b[k]));
}
const iguales = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * `puesto` es el de este dispositivo en la sala y `presentes()` los de quienes juegan, contando este. Cada partida guarda en
 * `quienes` qué puesto mueve cada fruta. Además de 'juega' y 'pausa', avisa 'pausa-ajena' con el puesto de quien la pidió.
 * `cuenta` son los segundos de cuenta regresiva.
 */
export function partidaEnLinea({ nivel, puesto, presentes, manda, avisa, latido, cuenta = 0 }) {
  const enOrden = () => [...presentes()].sort((a, b) => a - b);
  const alDia = new Map();                        // puesto → cuál es el último arranque que conoce
  /** Manda el puesto menor entre quienes saben cómo va la partida: alguien que recargó la página ya no lo sabe. */
  function manejo() {
    const van = enOrden(), sabe = p => p === puesto ? numero : alDia.get(p) ?? 0, tope = Math.max(...van.map(sabe));
    return van.find(p => sabe(p) === tope) === puesto;
  }
  const nuevo = (de, cuantos, tramo = 0) => crearMundo(de, { cuantos, tramo }).estado;
  function sirve(e, de, cuantos) {
    if (!Number.isInteger(e?.tramo) || e.tramo < 0 || e.tramo >= de.tramos.length) return false;
    if (!['juega', 'gana'].includes(e.fase) || (e.viaje > 0 && e.tramo + 1 === de.tramos.length)) return false;
    if (e.caida && !(mismaForma(e.caida, { fruta: 0, letra: '' }) && e.caida.letra.length < 9)) return false;
    return mismaForma({ ...e, caida: null }, nuevo(de, cuantos, e.tramo));
  }
  let quienes = enOrden(), yo = Math.max(0, quienes.indexOf(puesto));
  let mundo = crearMundo(nivel, { cuantos: Math.max(2, quienes.length) }), sinc = null, momento = 'lista';
  let numero = 0, orden = null, callado = 0;      // cada arranque lleva un número, para no mezclar mensajes
  let sobra = 0, pendientes = [], desvios = [];

  function arranca(estado) {
    sinc = crearSincronia({ nivel, estado, yo, latido, manda: m => manda({ ...m, p: numero }) });
    mundo = sinc.mundo;
    momento = 'juega'; sobra = 0; callado = 0; pendientes = [];
    desvios = estado.frutas.map(() => ({ x: 0, y: 0 }));
    avisa('juega');
  }
  function ordena(estado) {
    numero = Math.max(Date.now(), numero + 1);
    quienes = enOrden(); yo = quienes.indexOf(puesto);
    orden = { t: 'empieza', p: numero, v: nivel.id, q: quienes, e: { ...structuredClone(estado), fase: 'juega' } };
    for (const q of quienes) alDia.set(q, numero);
    manda(orden);
    arranca(orden.e);
  }
  /** Sigue donde iba. Si cambió el grupo, desde el inicio del tramo y con las calcomanías que ya había. */
  function sigue() {
    if (enOrden().length < 2) return;
    if (!sinc || momento === 'final') return cambia(nivel);
    const seguro = sinc.estadoSeguro(), ahora = enOrden();
    if (iguales(ahora, quienes)) return ordena(seguro);
    const { t, calcos, caidas, tramo } = seguro;
    ordena({ ...nuevo(nivel, ahora.length, tramo), t, calcos, caidas });
  }
  function cambia(otro) {
    if (enOrden().length < 2) return;
    nivel = otro;
    ordena({ ...nuevo(nivel, enOrden().length), cuenta });
  }
  function vuelveAlTramo() {
    if (!sinc || momento === 'final') return cambia(nivel);
    const estado = structuredClone(sinc.estadoSeguro());
    if (!iguales(enOrden(), quienes)) return sigue();
    if (!(estado.viaje > 0)) reiniciaTramo({ nivel, estado });       // por el pitillo ya van para el siguiente
    ordena(estado);
  }
  const pide = (q, v = nivel.id) => manda({ t: 'pide', q, v, p: numero });

  /** Al corregir una suposición la fruta puede brincar. Se guarda la diferencia y se borra de a poco. */
  function sinBrincos(cambia) {
    const antes = mundo.estado.frutas.map(({ x, y }) => ({ x, y })), eventos = cambia();
    mundo.estado.frutas.forEach((f, i) => {
      const d = desvios[i];
      d.x += antes[i].x - f.x; d.y += antes[i].y - f.y;
      if (Math.hypot(d.x, d.y) > 3) d.x = d.y = 0;
    });
    return eventos;
  }

  return {
    enLinea: true,
    /** Mi fruta, y el puesto de la persona que mueve cada una. */
    get yo() { return yo; },
    get quienes() { return quienes; },
    get mundo() { return mundo; },
    get jugando() { return momento === 'juega'; },
    get esperando() { return momento === 'juega' && sinc.esperando; },
    /** Los puestos de quienes no responden. */
    get faltan() { return sinc?.faltan.map(i => quienes[i]) ?? []; },
    get alfa() { return momento === 'juega' && !sinc.esperando ? sobra / DT : 1; },
    vista() {
      if (desvios.every(d => !d.x && !d.y)) return mundo;
      const frutas = mundo.estado.frutas.map((f, i) => {
        const { x, y } = desvios[i];
        return { ...f, x: f.x + x, px: f.px + x, y: f.y + y, py: f.py + y };
      });
      return { nivel, estado: { ...mundo.estado, frutas } };
    },

    avanza(dt) {
      if (momento !== 'juega') return [];
      const eventos = pendientes;
      pendientes = [];
      // Aquí solo se mueve una fruta: sirven tanto A, W, D como las flechas.
      const mando = {};
      for (const k of ['izq', 'der', 'salta']) mando[k] = mandos.some(m => m[k]);
      for (sobra += dt; sobra >= DT; sobra -= DT) {
        eventos.push(...sinc.avanza(mando));
        for (const d of desvios) for (const eje of ['x', 'y']) d[eje] = Math.abs(d[eje]) < .01 ? 0 : d[eje] * .85;
      }
      if (sinc.terminada) momento = 'final';
      // Si alguien nunca respondió, puede que no le haya llegado la orden de empezar.
      if (orden?.p === numero && sinc.esperando && !sinc.oyo && (callado += dt) > 1) { callado = 0; manda(orden); }
      return eventos;
    },
    /** `de` es el puesto de quien lo mandó. */
    recibe(m, de) {
      if (m.t === 'empieza') {
        const otro = nivelDe(m.v), { q } = m;
        const buena = Array.isArray(q) && q.length >= 2 && q.length <= MAXIMO && q.every(Number.isInteger) && q.includes(puesto) && (de === undefined || q.includes(de));
        if (!otro || !buena || !Number.isInteger(m.p) || m.p <= numero || !sirve(m.e, otro, q.length) || m.e.fase !== 'juega') return;
        numero = m.p; nivel = otro; quienes = q; yo = q.indexOf(puesto); orden = null;
        for (const p of q) alDia.set(p, numero);
        arranca(m.e);
        return;
      }
      if (m.t === 'voy') {
        alDia.set(de, Number.isInteger(m.p) ? m.p : 0);
        // Llegó alguien con la partida andando: entra desde el inicio del tramo.
        if (momento === 'juega' && (m.p !== numero || !quienes.includes(de)) && manejo()) sigue();
        return;
      }
      if (m.t === 'pide') {
        if (!manejo()) return;
        const otro = nivelDe(m.v) ?? nivel;
        if (m.q === 'nueva') cambia(otro);
        // Si este lado recargó la página ya no sabe en qué nivel iban: lo dicen las demás.
        else if (!sinc) cambia(otro);
        else if (m.q === 'tramo') vuelveAlTramo();
        // Si aquí se sigue jugando y quien lo pide va en este mismo arranque, el corte fue entre otras dos personas.
        else if (momento !== 'juega' || m.p === numero) sigue();
        return;
      }
      if (m.p !== numero || !sinc) return;
      if (m.t === 'pausa' && momento === 'juega') { momento = 'pausa'; avisa('pausa-ajena', de); return; }
      if (m.t === 'foto' && !sirve(m.e, nivel, quienes.length)) return;
      if ((m.t === 'm' || m.t === 'foto') && momento !== 'pausa') pendientes.push(...sinBrincos(() => sinc.recibe(m)));
    },
    /** Ya hay enlace con ese puesto: le cuenta hasta dónde sabe este lado. */
    saluda(p) { manda({ t: 'voy', p: numero }, p); },
    seguir() { if (manejo()) sigue(); else pide('sigue'); },
    reiniciar() { this.elige(nivel); },
    /** Vuelve al inicio del tramo, por si una caja quedó donde no era. */
    otraVezElTramo() { if (manejo()) vuelveAlTramo(); else pide('tramo'); },
    elige(otro) { if (manejo()) cambia(otro); else pide('nueva', otro.id); },
    pausa() { if (momento === 'juega') { momento = 'pausa'; manda({ t: 'pausa', p: numero }); avisa('pausa'); } },
    /** Se cayó la conexión: queda en pausa sin avisarle a nadie. */
    detiene() { if (momento === 'juega') momento = 'pausa'; },
  };
}
