// © 2026 FilyRincon. Todos los derechos reservados.
// Una carrera sin nadie más: el compañero es un bot que juega de verdad y la pareja rival, un avance simulado. Por fuera se maneja
// igual que carrera.js, pero aquí la pausa sí detiene el reloj, porque no hay a quién hacer esperar.
import { crearRival, PARA_ESPUMA } from '../bot/rival.js';
import { equipoDe } from '../en-linea/modos.js';
import { avance } from '../fisica/mundo.js';
import { partidaConBot } from './con-bot.js';

const CUENTA = 3.2;              // la cuenta regresiva, como en carrera.js
// Segundos que se alcanza a ver la llegada antes del cartel, y los que se le dan a quien pierde, por si también está llegando.
const LLEGADA = 1.2, CASI = .5;
// Cuánto más despacio que eso va el rival. La mejor marca es la de un día bueno, y se vuelve más difícil entre más se juega: por eso
// ahí es más. Sin marca se parte del tiempo que pide la pista.
const HOLGURA = 1.05, HOLGURA_MARCA = 1.2;

const entre = (n, a, b) => Math.max(a, Math.min(b, n));
const cero = () => ({ avance: 0, segundos: null, juntas: 0, caidas: 0 });
const cuatro = ({ avance, segundos, juntas, caidas }) => ({ avance, segundos, juntas, caidas });

/**
 * Igual que partidaConBot, y además avisa 'espuma' cuando la lanza la pareja rival y 'resultado' cuando se sabe quién ganó.
 * `marca` es la mejor marca de la persona en `nivel`, en segundos, o una función que la dice para cualquier pista.
 * El compañero es siempre quien completa la pareja: de `bots` no hace falta saber nada más.
 */
export function partidaCarreraConBot({ nivel, puesto, avisa, marca = null, azar = Math.random, creaRival = crearRival, ...comun }) {
  const mio = equipoDe(puesto), primera = nivel, bases = new Map();
  let nuestra = cero(), rival = null, corrida = null, resultado = null, fallo = false;
  let espera = null;                              // segundos para el cartel, desde que alguna pareja llegó
  let soltura = 1;                                // cuánto más lento (o más rápido) va el rival según cómo han quedado
  const pareja = partidaConBot({
    ...comun, nivel, puesto, bots: [puesto ^ 1], azar, cuenta: CUENTA,
    avisa(que, dato) {
      // Al reanudar sigue la misma carrera; con un mundo nuevo empieza otra.
      if (que === 'juega' && pareja.mundo !== corrida) prepara();
      if (que === 'sin-rutas') fallo = true;
      avisa(que, dato);
    },
  });

  function prepara() {
    corrida = pareja.mundo;
    nuestra = cero(); resultado = null; fallo = false; espera = null;
    rival = creaRival({ nivel: corrida.nivel, ritmo: ritmoDe(corrida.nivel), azar });
  }
  function ritmoDe(pista) {
    const { id, metaSegundos: meta } = pista;
    if (!bases.has(id)) {
      const suya = typeof marca === 'function' ? marca(pista) : pista === primera ? marca : null;
      // Una marca larguísima es la de una carrera que se ganó sin llegar: ver SIN_TIEMPO en interfaz/niveles.js.
      bases.set(id, suya > 0 && suya < meta * 4 ? entre(suya, meta * .35, meta * 2) * HOLGURA_MARCA : meta * HOLGURA);
    }
    return bases.get(id) * soltura;
  }
  /** El rival de la revancha se acerca a lo que tarda la persona, de a poco: más lento si perdió y más rápido si ganó. */
  function ajusta(gana) {
    const tardaria = nuestra.segundos ?? corrida.estado.t / Math.max(.1, nuestra.avance), cuanto = Math.sqrt(tardaria / ritmoDe(corrida.nivel));
    soltura = entre(soltura * (gana ? entre(cuanto, .85, .95) : entre(cuanto, 1.06, 1.18)), .4, 2.5);
  }
  /** Decide el reloj de cada pareja. En un empate exacto, la primera, como en línea. */
  const vamosPrimero = () => nuestra.segundos !== null && (rival.va.segundos === null || nuestra.segundos < rival.va.segundos || (nuestra.segundos === rival.va.segundos && mio === 0));
  function termina() {
    const gana = vamosPrimero();
    resultado = { gana, porque: 'tiempo', nuestra: cuatro(nuestra), rival: cuatro(rival.va) };
    pareja.detiene();
    ajusta(gana);
    avisa('resultado', resultado);
  }
  /** Con el resultado a la vista, seguir es la revancha. Si lo último fue una pista que no cargó, se intenta esa. */
  const seguir = hace => { if (resultado && !fallo) pareja.reiniciar(); else pareja[hace](); };

  return {
    enLinea: true, carrera: true, conBot: true, yo: pareja.yo, quienes: pareja.quienes, esperando: false, faltan: [],
    get mundo() { return pareja.mundo; },
    get jugando() { return pareja.jugando && !resultado; },
    get alfa() { return pareja.alfa; },
    get burbujas() { return pareja.burbujas; },
    get fallas() { return pareja.fallas; },
    get rival() { return rival?.va ?? cero(); },
    get nuestra() { return nuestra; },
    get resultado() { return resultado; },
    vista: () => pareja.vista(),

    avanza(dt) {
      if (resultado || !corrida) return [];
      const { t } = pareja.mundo.estado, seguia = pareja.jugando, eventos = pareja.avanza(dt), { estado } = pareja.mundo;
      if (!seguia && nuestra.segundos === null) return eventos;       // en pausa, o cargando otra pista
      // El rival va con el reloj de la partida: así tampoco corre en la cuenta regresiva. Cuando ya llegaron, con el de la pantalla.
      const lanza = rival.corre(nuestra.segundos === null ? estado.t - t : dt), juntas = estado.calcos.filter(Boolean).length;
      if (Math.floor(juntas / PARA_ESPUMA) > Math.floor(nuestra.juntas / PARA_ESPUMA)) rival.salpica();
      Object.assign(nuestra, { avance: avance(pareja.mundo), juntas, caidas: estado.caidas });
      if (estado.fase === 'gana') nuestra.segundos ??= estado.t;
      if ((nuestra.segundos ?? rival.va.segundos) === null) { if (lanza) avisa('espuma'); return eventos; }
      espera ??= nuestra.segundos === null ? CASI : LLEGADA;
      if ((espera -= dt) <= 0) termina();
      return eventos;
    },
    oye(n) { pareja.oye(n); },
    seguir: () => seguir('seguir'),
    /** La carrera completa, desde la salida: aquí no se le daña a nadie. */
    reiniciar() { pareja.reiniciar(); },
    otraVezElTramo: () => seguir('otraVezElTramo'),
    elige(otro) { fallo = false; pareja.elige(otro); },
    pausa() { pareja.pausa(); },
    detiene() { pareja.detiene(); },
    /** Esto solo pasa en línea. */
    saluda() {}, recibe() {}, revisa() {}, vuelve() {},
  };
}
