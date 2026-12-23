// Una fruta en cada dispositivo. Limón (0) decide cuándo empieza, en qué nivel y con qué estado; Mora (1) se lo pide.
import { mandos } from '../entrada/mandos.js';
import { crearSincronia } from '../en-linea/sincronia.js';
import { DT } from '../fisica/constantes.js';
import { crearMundo } from '../fisica/mundo.js';
import { nivelDe } from '../niveles/index.js';

/** Lo que llega de afuera debe parecerse al estado de verdad antes de usarlo. */
function mismaForma(a, b) {
  if (b === null || typeof b !== 'object') return b === null ? a === null : typeof a === typeof b;
  if (a === null || typeof a !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const claves = Object.keys(b);
  return Object.keys(a).length === claves.length && claves.every(k => mismaForma(a[k], b[k]));
}

/** Además de 'juega' y 'pausa', avisa 'pausa-ajena' cuando la pide el otro lado. */
export function partidaEnLinea({ nivel, yo, manda, avisa, latido }) {
  const nuevo = (de = nivel) => crearMundo(de).estado;
  const sirve = (e, de) => mismaForma(e && { ...e, caida: null }, nuevo(de));
  let mundo = crearMundo(nivel), sinc = null, momento = 'lista';
  let numero = 0, orden = null, callado = 0;      // cada arranque lleva un número, para no mezclar mensajes
  let sobra = 0, pendientes = [];
  const desvios = [{ x: 0, y: 0 }, { x: 0, y: 0 }];

  function arranca(estado) {
    sinc = crearSincronia({ nivel, estado, yo, latido, manda: m => manda({ ...m, p: numero }) });
    mundo = sinc.mundo;
    momento = 'juega'; sobra = 0; callado = 0; pendientes = [];
    for (const d of desvios) d.x = d.y = 0;
    avisa('juega');
  }
  function ordena(estado) {
    numero = Math.max(Date.now(), numero + 1);
    orden = { t: 'empieza', p: numero, v: nivel.id, e: { ...structuredClone(estado), fase: 'juega' } };
    manda(orden);
    arranca(orden.e);
  }
  const sigue = () => ordena(sinc && momento !== 'final' ? sinc.estadoSeguro() : nuevo());
  const cambia = otro => { nivel = otro; ordena(nuevo()); };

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
    enLinea: true, yo,
    get mundo() { return mundo; },
    get jugando() { return momento === 'juega'; },
    get esperando() { return momento === 'juega' && sinc.esperando; },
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
      for (const k of ['izq', 'der', 'salta']) mando[k] = mandos[0][k] || mandos[1][k];
      for (sobra += dt; sobra >= DT; sobra -= DT) {
        eventos.push(...sinc.avanza(mando));
        for (const d of desvios) for (const eje of ['x', 'y']) d[eje] = Math.abs(d[eje]) < .01 ? 0 : d[eje] * .85;
      }
      if (sinc.terminada) momento = 'final';
      // Si el otro lado nunca respondió, puede que no le haya llegado la orden de empezar.
      if (yo === 0 && sinc.esperando && !sinc.oyo && (callado += dt) > 1) { callado = 0; manda(orden); }
      return eventos;
    },
    recibe(m) {
      if (m.t === 'empieza' && yo === 1) {
        const de = nivelDe(m.v);
        if (de && m.p !== numero && Number.isInteger(m.p) && sirve(m.e, de)) { numero = m.p; nivel = de; arranca(m.e); }
        return;
      }
      if (m.t === 'pide' && yo === 0) {
        const de = nivelDe(m.v) ?? nivel;
        if (m.q === 'nueva') cambia(de);
        // Si este lado recargó la página ya no sabe en qué nivel iban: lo dice Mora.
        else if (!sinc) cambia(de);
        else if (momento !== 'juega') sigue();
        return;
      }
      if (m.p !== numero || !sinc) return;
      if (m.t === 'pausa' && momento === 'juega') { momento = 'pausa'; avisa('pausa-ajena'); return; }
      if (m.t === 'foto' && !sirve(m.e)) return;
      if ((m.t === 'm' || m.t === 'foto') && momento !== 'pausa') pendientes.push(...sinBrincos(() => sinc.recibe(m)));
    },
    seguir() { if (yo === 0) sigue(); else manda({ t: 'pide', q: 'sigue', v: nivel.id }); },
    reiniciar() { this.elige(nivel); },
    elige(otro) { if (yo === 0) cambia(otro); else manda({ t: 'pide', q: 'nueva', v: otro.id }); },
    pausa() { if (momento === 'juega') { momento = 'pausa'; manda({ t: 'pausa', p: numero }); avisa('pausa'); } },
    /** Se cayó la conexión: queda en pausa sin avisarle a nadie. */
    detiene() { if (momento === 'juega') momento = 'pausa'; },
  };
}
