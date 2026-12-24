// © 2026 FilyRincon. Todos los derechos reservados.
// Mantiene la misma partida en dos, tres o cuatro navegadores. No toca la red ni la pantalla: por eso se prueba en Node.
//
// Todos calculan el juego completo y solo se cuentan qué teclas presionan. Nadie espera a nadie:
// cada uno mueve su fruta de una vez y supone que las otras siguen presionando lo mismo. Si al llegar
// un aviso resulta que no, vuelve a ese paso y recalcula desde ahí. Un «paso» es 1/60 de segundo.
import { paso } from '../fisica/mundo.js';

export const RETRASO = 2;        // pasos entre presionar y moverse: evita muchas correcciones y no se siente
const ESPERA = 90;               // pasos que se adelanta sin noticias antes de detenerse
const CADA_FOTO = 120;           // cada cuántos pasos se comprueba que todos ven lo mismo
const REPETIDO = 10;             // un evento que reaparece así de cerca al recalcular es el mismo
const TRECHO = 900;              // pasos que puede contar un mensaje; uno armado a mano podría pedir millones y trabar la página

export const aBits = m => (m.izq ? 1 : 0) | (m.der ? 2 : 0) | (m.salta ? 4 : 0);
export const aMando = b => ({ izq: !!(b & 1), der: !!(b & 2), salta: !!(b & 4) });
// Una calcomanía se toma una sola vez, aunque al recalcular resulte que la tomó otra fruta.
const clave = e => e.tipo === 'calco' ? `calco ${e.x},${e.y}` : `${e.tipo} ${e.fruta ?? ''}`;

/**
 * `yo` es la fruta de este lado. `manda` recibe los mensajes, que van iguales para todos:
 *   { t: 'm', f, d, b, c, h, s, a }  las teclas de la fruta f desde el paso d hasta el h: empiezan en b y cambian según
 *                 c = [paso, teclas, paso, teclas…]. s[k] es hasta dónde conozco las de la fruta k, y a[k] cuánto le llevo.
 *   { t: 'foto', n, e }  el estado seguro en el paso n; solo lo manda la fruta 0
 * Cada mensaje repite lo que alguien aún no confirma, así que perder uno no daña nada.
 * `latido()` es cuántos pasos pueden pasar sin contar nada.
 */
export function crearSincronia({ nivel, estado, yo, manda, latido = () => 6 }) {
  const mundo = { nivel, estado: structuredClone(estado) }, cada = estado.frutas.map((_, i) => i);
  const otras = cada.filter(i => i !== yo), menor = lista => Math.min(...otras.map(i => lista[i]));
  const teclas = cada.map(() => []);             // teclas[fruta][paso]
  const sabido = cada.map(() => RETRASO - 1);    // último paso del que se conocen las teclas
  for (const t of teclas) for (let n = 0; n < RETRASO; n++) t[n] = 0;

  const fotos = new Map();                       // paso → estado justo antes de darlo
  const vistos = new Map();                      // evento → pasos en que ya se avisó
  let porConfirmar = [];                         // eventos de las otras frutas que aún son suposición
  let ahora = 0;                                 // siguiente paso por dar
  let revisar = Infinity;                        // paso cuyo final está por confirmar
  const confirmado = [...sabido];                // hasta dónde conoce cada una mis teclas
  const miVentaja = cada.map(() => 0), suVentaja = [...miVentaja];
  let mandado = RETRASO - 1, tics = 0, fotoAjena = null, terminada = false;

  const teclasDe = (fruta, n) => teclas[fruta][Math.min(n, sabido[fruta])];
  const seguro = () => Math.min(ahora, menor(sabido) + 1);      // hasta aquí ya no hay suposiciones
  const estadoSeguro = () => seguro() === ahora ? mundo.estado : fotos.get(seguro());

  function da(n) {
    fotos.set(n, structuredClone(mundo.estado));
    let eventos = paso(mundo, cada.map(f => aMando(teclasDe(f, n))));
    // Ganar o perder solo vale con teclas confirmadas. Si no, un salto que aún no llega parecería una caída.
    if (mundo.estado.fase !== 'juega' && fotos.get(n).fase === 'juega' && n > menor(sabido)) {
      mundo.estado.fase = 'juega';
      mundo.estado.caida = null;
      eventos = eventos.filter(e => e.tipo !== 'cae' && e.tipo !== 'gana');
      revisar = Math.min(revisar, n);
    }
    // Lo que hace mi fruta suena ya; lo de las otras, cuando se sepa que de verdad lo hicieron.
    return eventos.filter(e => {
      if (e.fruta === undefined || e.fruta === yo || n <= menor(sabido)) return esNuevo(e, n);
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
    const c = [], d = menor(confirmado);
    for (let n = d + 1; n <= h; n++) if (mias[n] !== mias[n - 1]) c.push(n, mias[n]);
    manda({ t: 'm', f: yo, d, b: mias[d], c, h, s: sabido, a: miVentaja.map(v => Math.round(v * 10) / 10) });
    mandado = h;
  }

  /** Lo que ya es seguro: comparar con los otros, ver si terminó y olvidar lo viejo. */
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
      if (ahora - menor(sabido) > ESPERA) {
        if (tics % 20 === 0) cuenta(true);           // por si se perdió lo último que mandé
        return [];
      }
      // Si este lado va adelante de alguien, se salta un paso de vez en cuando para que lo alcance.
      if (tics % 8 === 0 && otras.some(i => (miVentaja[i] - suVentaja[i]) / 2 > 1)) return [];
      sabido[yo] = ahora + RETRASO;
      teclas[yo][sabido[yo]] = aBits(mando);
      cuenta();
      const eventos = da(ahora++);
      return [...eventos, ...asienta()];
    },
    /** Recibe un mensaje de otro lado. También puede devolver eventos. */
    recibe({ t, f, d, b, c, h, s, a, n, e }) {
      if (t === 'foto') {
        if (yo && Number.isInteger(n) && e?.frutas?.length === cada.length) fotoAjena = { n, e };
        return asienta();
      }
      if (t !== 'm' || !otras.includes(f) || !Array.isArray(c) || !Array.isArray(s) || ![d, b, h, s[yo]].every(Number.isInteger)) return [];
      if (s[yo] > confirmado[f] && s[yo] <= sabido[yo]) confirmado[f] = s[yo];
      if (terminada && s[yo] < sabido[yo]) cuenta(true);    // le falta algo para ver el final
      if (d > sabido[f] || h <= sabido[f] || h > ahora + 600 || h - d > TRECHO) return [];
      const suposicion = teclas[f][sabido[f]];
      let desde = Infinity, bits = b & 7;
      for (let k = d + 1, i = 0; k <= h; k++) {
        if (c[i] === k) { bits = c[i + 1] & 7; i += 2; }
        if (k <= sabido[f]) continue;
        teclas[f][k] = bits;
        if (bits !== suposicion && desde === Infinity) desde = k;
      }
      sabido[f] = h;
      miVentaja[f] += (ahora - (h - RETRASO + 1) - miVentaja[f]) * .2;
      suVentaja[f] = Number(a?.[yo]) || 0;
      if (revisar <= menor(sabido)) { desde = Math.min(desde, revisar); revisar = Infinity; }
      const eventos = desde < ahora ? recalcula(desde) : [];
      return [...eventos, ...asienta()];
    },
    estadoSeguro,
    get terminada() { return terminada; },
    get esperando() { return !terminada && ahora - menor(sabido) > ESPERA; },
    /** Las frutas de las que hace rato no se sabe nada. */
    get faltan() { return otras.filter(i => ahora - sabido[i] > ESPERA); },
    get ahora() { return ahora; },
    get oyo() { return menor(sabido) >= RETRASO; },
  };
}
