// Mantiene la misma partida en dos navegadores. No toca la red ni la pantalla: por eso se prueba en Node.
//
// Los dos calculan el juego completo y solo se cuentan qué teclas presionan. Nadie espera al otro:
// cada uno mueve su fruta de una vez y supone que la otra sigue presionando lo mismo. Si al llegar
// el aviso resulta que no, vuelve a ese paso y recalcula desde ahí. Un «paso» es 1/60 de segundo.
import { paso } from '../fisica/mundo.js';

export const RETRASO = 2;        // pasos entre presionar y moverse: evita muchas correcciones y no se siente
const ESPERA = 90;               // pasos que se adelanta sin noticias antes de detenerse
const CADA_FOTO = 120;           // cada cuántos pasos se comprueba que ambos ven lo mismo
const REPETIDO = 10;             // un evento que reaparece así de cerca al recalcular es el mismo

const aBits = m => (m.izq ? 1 : 0) | (m.der ? 2 : 0) | (m.salta ? 4 : 0);
const aMando = b => ({ izq: !!(b & 1), der: !!(b & 2), salta: !!(b & 4) });
const clave = e => `${e.tipo} ${e.fruta ?? ''} ${e.tipo === 'calco' ? [e.x, e.y] : ''}`;

/**
 * `yo` es la fruta de este lado (0 o 1). `manda` recibe los mensajes para el otro lado:
 *   { t: 'm', d, b, c, h, s, a }  mis teclas desde el paso d hasta el h: empiezan en b y cambian según
 *                 c = [paso, teclas, paso, teclas…]. s es hasta dónde conozco las del otro.
 *   { t: 'foto', n, e }  el estado seguro en el paso n; solo lo manda la fruta 0
 * Cada mensaje repite lo que el otro aún no confirma, así que perder uno no daña nada.
 * `latido()` es cuántos pasos pueden pasar sin contar nada.
 */
export function crearSincronia({ nivel, estado, yo, manda, latido = () => 6 }) {
  const otro = 1 - yo;
  const mundo = { nivel, estado: structuredClone(estado) };
  const teclas = [[], []];                       // teclas[fruta][paso]
  const sabido = [RETRASO - 1, RETRASO - 1];     // último paso del que se conocen las teclas
  for (const t of teclas) for (let n = 0; n < RETRASO; n++) t[n] = 0;

  const fotos = new Map();                       // paso → estado justo antes de darlo
  const vistos = new Map();                      // evento → pasos en que ya se avisó
  let porConfirmar = [];                         // eventos de la otra fruta que aún son suposición
  let ahora = 0;                                 // siguiente paso por dar
  let revisar = Infinity;                        // paso cuyo final está por confirmar
  let mandado = RETRASO - 1, confirmado = RETRASO - 1, tics = 0;
  let miVentaja = 0, suVentaja = 0, fotoAjena = null, terminada = false;

  const teclasDe = (fruta, n) => teclas[fruta][Math.min(n, sabido[fruta])];
  const seguro = () => Math.min(ahora, sabido[otro] + 1);       // hasta aquí ya no hay suposiciones
  const estadoSeguro = () => seguro() === ahora ? mundo.estado : fotos.get(seguro());

  function da(n) {
    fotos.set(n, structuredClone(mundo.estado));
    let eventos = paso(mundo, [0, 1].map(f => aMando(teclasDe(f, n))));
    // Ganar o perder solo vale con teclas confirmadas. Si no, un salto que aún no llega parecería una caída.
    if (mundo.estado.fase !== 'juega' && fotos.get(n).fase === 'juega' && n > sabido[otro]) {
      mundo.estado.fase = 'juega';
      mundo.estado.caida = null;
      eventos = eventos.filter(e => e.tipo !== 'cae' && e.tipo !== 'gana');
      revisar = Math.min(revisar, n);
    }
    // Lo que hace mi fruta suena ya; lo de la otra, cuando se sepa que de verdad lo hizo.
    return eventos.filter(e => {
      if (e.fruta !== otro || n <= sabido[otro]) return esNuevo(e, n);
      porConfirmar.push({ n, e });
      return false;
    });
  }

  function esNuevo(evento, n) {
    const k = clave(evento), pasos = vistos.get(k) || [];
    const nuevo = !pasos.some(m => evento.tipo === 'calco' || Math.abs(m - n) <= REPETIDO);
    if (nuevo) pasos.push(n);
    vistos.set(k, pasos.slice(-20));
    return nuevo;
  }

  function recalcula(desde, base = fotos.get(desde)) {
    const eventos = [];
    porConfirmar = porConfirmar.filter(p => p.n < desde);
    mundo.estado = structuredClone(base);
    for (let n = desde; n < ahora; n++) eventos.push(...da(n));
    return eventos;
  }

  /** Cuenta mis teclas. Sin `ya`, solo si algo cambió o pasó mucho rato. */
  function cuenta(ya = false) {
    const mias = teclas[yo], h = sabido[yo];
    if (!ya && mias[h] === mias[mandado] && h - mandado < latido()) return;
    const c = [];
    for (let n = confirmado + 1; n <= h; n++) if (mias[n] !== mias[n - 1]) c.push(n, mias[n]);
    manda({ t: 'm', d: confirmado, b: mias[confirmado], c, h, s: sabido[otro], a: Math.round(miVentaja * 10) / 10 });
    mandado = h;
  }

  /** Lo que ya es seguro: comparar con el otro lado, ver si terminó y olvidar lo viejo. */
  function asienta() {
    const n = seguro();
    const eventos = porConfirmar.filter(p => p.n < n && esNuevo(p.e, p.n)).map(p => p.e);
    porConfirmar = porConfirmar.filter(p => p.n >= n);
    if (yo === 0) {
      for (let k = Math.ceil((asienta.hasta + 1) / CADA_FOTO) * CADA_FOTO; k <= n; k += CADA_FOTO) {
        cuenta(true);
        manda({ t: 'foto', n: k, e: k === ahora ? mundo.estado : fotos.get(k) });
      }
      asienta.hasta = n;
    } else if (fotoAjena && fotoAjena.n <= n) {
      const { n: k, e } = fotoAjena, mia = k === ahora ? mundo.estado : fotos.get(k);
      fotoAjena = null;
      if (mia && JSON.stringify(mia) !== JSON.stringify(e)) eventos.push(...recalcula(k, e));
    }
    if (!terminada && estadoSeguro().fase !== 'juega') { terminada = true; cuenta(true); }
    for (const k of fotos.keys()) { if (k >= n - 2 * CADA_FOTO) break; fotos.delete(k); }
    return eventos;
  }
  asienta.hasta = 0;

  return {
    mundo,
    /** Da un paso con las teclas de este lado. Devuelve los eventos para el sonido y los efectos. */
    avanza(mando) {
      tics++;
      if (terminada) return [];
      if (ahora - sabido[otro] > ESPERA) {
        if (tics % 20 === 0) cuenta(true);           // por si se perdió lo último que mandé
        return [];
      }
      // Si este lado va adelante, se salta un paso de vez en cuando para que el otro lo alcance.
      if ((miVentaja - suVentaja) / 2 > 1 && tics % 8 === 0) return [];
      sabido[yo] = ahora + RETRASO;
      teclas[yo][sabido[yo]] = aBits(mando);
      cuenta();
      const eventos = da(ahora++);
      return [...eventos, ...asienta()];
    },
    /** Recibe un mensaje del otro lado. También puede devolver eventos. */
    recibe({ t, d, b, c, h, s, a, n, e }) {
      if (t === 'foto') {
        if (yo === 1 && Number.isInteger(n) && e?.frutas?.length === 2) fotoAjena = { n, e };
        return asienta();
      }
      if (t !== 'm' || !Array.isArray(c) || ![d, b, h, s].every(Number.isInteger)) return [];
      if (s > confirmado && s <= sabido[yo]) confirmado = s;
      if (terminada && s < sabido[yo]) cuenta(true);        // al otro le falta algo para ver el final
      if (d > sabido[otro] || h <= sabido[otro] || h > ahora + 600) return [];
      const suposicion = teclas[otro][sabido[otro]];
      let desde = Infinity, bits = b & 7;
      for (let k = d + 1, i = 0; k <= h; k++) {
        if (c[i] === k) { bits = c[i + 1] & 7; i += 2; }
        if (k <= sabido[otro]) continue;
        teclas[otro][k] = bits;
        if (bits !== suposicion && desde === Infinity) desde = k;
      }
      sabido[otro] = h;
      miVentaja += (ahora - (h - RETRASO + 1) - miVentaja) * .2;
      suVentaja = Number(a) || 0;
      if (revisar <= h) { desde = Math.min(desde, revisar); revisar = Infinity; }
      const eventos = desde < ahora ? recalcula(desde) : [];
      return [...eventos, ...asienta()];
    },
    estadoSeguro,
    get terminada() { return terminada; },
    get esperando() { return !terminada && ahora - sabido[otro] > ESPERA; },
    get ahora() { return ahora; },
    get oyo() { return sabido[otro] >= RETRASO; },
  };
}
