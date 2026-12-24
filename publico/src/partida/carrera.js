// © 2026 FilyRincon. Todos los derechos reservados.
// Pareja contra pareja. Cada pareja juega la misma pista en su propia partida, y entre las dos solo viaja cuánto llevan: gana la
// que llegue primero. Cada cinco calcomanías se le lanza espuma a la pantalla de la otra pareja.
import { equipoDe } from '../en-linea/modos.js';
import { avance } from '../fisica/mundo.js';
import { nivelDe } from '../niveles/index.js';
import { partidaEnLinea } from './en-linea.js';

const CUENTA = 3.2, CADA = .25, PARA_ESPUMA = 5;
// Segundos que se espera al llegar, por si el aviso de la otra pareja viene en camino; los que se le dan a quien pierde, por si
// también está llegando; y los que espera la segunda persona de una pareja a que la primera le diga cómo quedó.
const GRACIA = 1.2, CASI = .5, PALABRA = 1.5;
const AL_REVES = { solos: 'retiro', retiro: 'solos' };
const tiempo = s => s > 0 && s < 36000 ? Number(s) : null;

/** Igual que partidaEnLinea, y además avisa 'espuma' cuando la lanza la otra pareja y 'resultado' cuando se sabe quién ganó. */
export function partidaCarrera({ nivel, puesto, presentes, manda, avisa, latido }) {
  const mio = equipoDe(puesto), deEquipo = g => presentes().filter(p => equipoDe(p) === g);
  const nuestra = { avance: 0, segundos: null, juntas: 0, caidas: 0 }, rival = { ...nuestra };
  let numero = 0, orden = null, espera = 0, reloj = 0, resultado = null, corriendo = false, menu = false;
  const pareja = partidaEnLinea({
    nivel, puesto, presentes: () => deEquipo(mio), latido, cuenta: CUENTA,
    // Con la orden de empezar va también cómo sigue la carrera, por si quien la recibe acaba de recargar la página.
    manda: m => manda({ ...m, g: mio, ...m.t === 'empieza' && { c: numero, l: rival.segundos } }, puesto ^ 1),
    // Al reanudar se cierra el cartel de pausa que tuviera abierto.
    avisa(que, dato) { if (que === 'juega') { corriendo = true; menu = false; } avisa(que, dato); },
  });
  const capitana = () => Math.min(...deEquipo(mio)) === puesto;

  function prepara(n, otro) {
    // La otra pareja ya pidió la revancha y a esta aún no le había salido el resultado: primero se anota.
    if (corriendo && (rival.segundos ?? nuestra.segundos) !== null) termina(nuestra.segundos !== null && vamosPrimero(), 'tiempo');
    numero = n; nivel = otro; resultado = null; espera = 0; menu = false;
    for (const e of [nuestra, rival]) Object.assign(e, { avance: 0, segundos: null, juntas: 0, caidas: 0 });
  }
  function empieza(n, otro) {
    prepara(n, otro);
    if (capitana()) pareja.elige(nivel);
  }
  function llama(otro) {
    if (presentes().length < 4) return;
    orden = { t: 'corre', c: Math.max(Date.now(), numero + 1), v: otro.id };
    manda(orden);
    empieza(orden.c, otro);
  }
  function termina(gana, porque) {
    if (resultado || !numero) return;
    resultado = { gana, porque, nuestra: { ...nuestra }, rival: { ...rival } };
    corriendo = false;
    pareja.detiene();
    // A las dos personas de una pareja les tiene que salir lo mismo. Y si quedó incompleta, la otra ya no corre contra nadie.
    if (porque === 'solos') dice(); else if (capitana()) dice(puesto ^ 1);
    avisa('resultado', resultado);
  }
  const dice = (para = null) => manda({ t: 'fin', c: numero, g: mio, gana: resultado.gana, porque: resultado.porque, s: nuestra.segundos, l: rival.segundos }, para);
  /** Alguien ya sabe cómo quedó esta carrera y aquí todavía no: a veces es porque se fue la conexión un rato. */
  function entera({ g, gana, porque, s, l }) {
    const igual = g === mio;
    nuestra.segundos ??= tiempo(igual ? s : l); rival.segundos ??= tiempo(igual ? l : s);
    termina(igual === (gana === true), !Object.hasOwn(AL_REVES, porque) ? 'tiempo' : igual ? porque : AL_REVES[porque]);
  }
  /** Si las dos llegaron casi al tiempo, decide el reloj de cada una. En un empate exacto, la primera pareja. */
  const vamosPrimero = () => rival.segundos === null || nuestra.segundos < rival.segundos || (nuestra.segundos === rival.segundos && mio === 0);

  return {
    enLinea: true, carrera: true,
    get yo() { return pareja.yo; },
    get quienes() { return pareja.quienes; },
    get mundo() { return pareja.mundo; },
    get jugando() { return pareja.jugando && !resultado; },
    get esperando() { return pareja.esperando; },
    get faltan() { return pareja.faltan; },
    get alfa() { return pareja.alfa; },
    get rival() { return rival; },
    get nuestra() { return nuestra; },
    vista: () => pareja.vista(),

    avanza(dt) {
      if (resultado) return [];
      const eventos = pareja.avanza(dt), { estado } = pareja.mundo;
      if (!corriendo) return eventos;
      const juntas = estado.calcos.filter(Boolean).length;
      if (capitana()) {
        if (Math.floor(juntas / PARA_ESPUMA) > Math.floor(nuestra.juntas / PARA_ESPUMA)) manda({ t: 'espuma', c: numero, g: mio });
        if ((reloj += dt) > CADA) { reloj = 0; manda({ t: 'va', c: numero, g: mio, a: Math.round(avance(pareja.mundo) * 1000) / 1000, k: juntas, x: estado.caidas }); }
      }
      Object.assign(nuestra, { avance: avance(pareja.mundo), juntas, caidas: estado.caidas });
      if (estado.fase === 'gana' && nuestra.segundos === null && !pareja.jugando) {
        nuestra.segundos = estado.t;
        if (capitana()) manda({ t: 'llego', c: numero, g: mio, s: estado.t });
        if (rival.segundos === null) espera = GRACIA;
      }
      if ((nuestra.segundos ?? rival.segundos) !== null && (espera -= dt) <= (capitana() ? 0 : -PALABRA)) termina(nuestra.segundos !== null && vamosPrimero(), 'tiempo');
      return eventos;
    },
    recibe(m, de) {
      if (m.t === 'corre') { const otro = nivelDe(m.v); if (de === Math.min(...presentes()) && otro?.carrera && Number.isInteger(m.c) && m.c > numero) empieza(m.c, otro); return; }
      if (m.t === 'pista') { const otro = nivelDe(m.v); if (otro?.carrera && Math.min(...presentes()) === puesto) llama(otro); return; }
      if (m.t === 'fin') { if (m.c === numero && corriendo) entera(m); return; }
      if (m.g === mio) {
        if (m.t === 'empieza' && Number.isInteger(m.c) && m.c > numero && nivelDe(m.v)?.carrera) {
          prepara(m.c, nivelDe(m.v));
          if (tiempo(m.l)) { Object.assign(rival, { segundos: tiempo(m.l), avance: 1 }); espera = CASI; }
          if (Array.isArray(m.e?.calcos)) nuestra.juntas = m.e.calcos.filter(Boolean).length;
        } else if (resultado && (m.t === 'voy' || m.t === 'empieza' || (m.t === 'pide' && m.q !== 'nueva'))) {
          dice(de);                               // cree que la carrera sigue
          if (m.t !== 'voy') return;
        }
        pareja.recibe(m, de);
        // Mi pareja recargó la página y no sabe cómo iban: hasta que lo dice, cada lado cree que manda el otro.
        if (m.t === 'voy' && corriendo && !resultado && !pareja.jugando) pareja.seguir();
        return;
      }
      if (m.c !== numero) return;
      if (resultado) { if (m.t === 'va') dice(de); return; }
      if (m.t === 'va' && m.a >= 0 && m.a <= 1) Object.assign(rival, { avance: m.a, juntas: Number(m.k) || 0, caidas: Number(m.x) || 0 });
      if (m.t === 'llego' && tiempo(m.s)) { rival.segundos = tiempo(m.s); rival.avance = 1; espera = nuestra.segundos === null ? CASI : 0; }
      if (m.t === 'espuma') avisa('espuma');
    },
    get resultado() { return resultado; },
    /** Alguien se fue y no volvió: la pareja que quedó incompleta se retiró. */
    revisa() {
      if (!corriendo || resultado) return;
      if (deEquipo(mio).length < 2) termina(false, 'solos'); else if (deEquipo(1 - mio).length < 2) termina(true, 'retiro');
    },
    /** Volvió alguien de este lado: siguen donde iban, que el reloj de la otra pareja no paró. */
    vuelve() { if (corriendo && !resultado) pareja.seguir(); },
    saluda(p) {
      if (p !== (puesto ^ 1)) return;
      pareja.saluda(p);
      // La salida se dio cuando estas dos personas todavía se estaban enlazando.
      if (numero && !corriendo && !resultado && capitana()) pareja.elige(nivel);
    },
    seguir() { if (menu) { menu = false; avisa('juega'); } else if (resultado || !numero) this.elige(nivel); else pareja.seguir(); },
    reiniciar() { this.otraVezElTramo(); },
    otraVezElTramo() { menu = false; pareja.otraVezElTramo(); },
    elige(otro) { if (Math.min(...presentes()) === puesto) llama(otro); else manda({ t: 'pista', v: otro.id }); },
    /** La carrera no se detiene: solo sale el cartel, y el reloj sigue. */
    pausa() { if (!menu && this.jugando) { menu = true; avisa('pausa'); } },
    detiene: () => pareja.detiene(),
  };
}
