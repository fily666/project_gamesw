// © 2026 FilyRincon. Todos los derechos reservados.
// Junta de dos a cuatro jugadores con un código. Usa Supabase Realtime: cada sala es un canal, y la lista de
// presentes dice quién está y en qué puesto. No hay tablas: cuando todos se van, la sala deja de existir.
//
// Cada persona se enlaza con cada una de las otras. Primero se intenta la conexión directa; si su red no la permite,
// lo de esas dos pasa por Supabase.
import { avatarBueno } from '../avatar/catalogo.js';
import { limpiaNombre } from '../perfil.js';
import { azar, codigoNuevo } from './codigo.js';
import { clienteDeSupabase } from './cliente.js';
import { crearDirecto, hayDirecto } from './directo.js';
import { modoBueno, MODOS } from './modos.js';

const PLAZO_DIRECTO = 7000;     // ms para lograr la conexión directa
const SIN_SEÑAL = 7000;         // ms sin oír nada para darla por caída
const MEMORIA = 'limon-y-mora:sala';
/** Súbele uno si cambian los niveles, la física o los mensajes entre dispositivos: dos versiones distintas no pueden jugar juntas. */
export const VERSION = 2;

// La ficha permite volver al mismo puesto si la página se recarga.
const memoriaDeSesion = {
  lee() { try { return JSON.parse(sessionStorage.getItem(MEMORIA)); } catch { return null; } },
  guarda(ficha) { try { sessionStorage.setItem(MEMORIA, JSON.stringify(ficha)); } catch { /* modo privado */ } },
  borra() { try { sessionStorage.removeItem(MEMORIA); } catch { /* modo privado */ } },
};

/** Lo que cuenta de sí otra persona, revisado antes de usarlo. */
const quienEs = ({ nombre, avatar, cuenta }) => ({
  nombre: limpiaNombre(nombre), avatar: avatarBueno(avatar), id: Number.isInteger(cuenta) && String(cuenta).length === 8 ? cuenta : null,
});
const esPuesto = p => Number.isInteger(p) && p >= 0 && p < 4;

/**
 * Sin `codigo` crea una sala nueva de ese `modo`; con él, entra a la que haya. `puesto` solo se da si ya lo repartió el
 * emparejamiento. `yoSoy` { nombre, avatar, id } es lo que verán las demás personas. `avisa(que, dato, puesto)` cuenta lo que pasa:
 *   'codigo' c   ya hay puesto y la sala espera          'juntas' p       llegó la persona del puesto p
 *   'lista' via  ya se puede jugar con esa persona       'mensaje' m      algo que mandó
 *   'caida' p    se perdió el contacto con ella          'llena' | 'sin-red'   no se pudo entrar
 *   'otra-version' nueva   la persona de ese puesto tiene otra versión del juego, más nueva o más vieja
 */
export function abreSala({ codigo = '', modo = 'pareja', puesto = null, yoSoy = {}, avisa, creaCliente = clienteDeSupabase, memoria = memoriaDeSesion, plazoDirecto = PLAZO_DIRECTO, version = VERSION }) {
  const antes = memoria.lee(), vuelve = codigo && antes?.codigo === codigo, abro = !codigo || puesto !== null;
  const yo = vuelve ? antes : { id: azar(4).join('-'), puesto: puesto ?? (codigo ? null : 0), desde: Date.now(), codigo, modo: abro ? modoBueno(modo) : null };
  let cliente, canal, cerrada = false, entro = false, duda = null, listo = false;
  const enlaces = new Map();                             // id → enlace con esa persona
  const conocidas = new Map();                           // puesto → quién es; se recuerda aunque se vaya
  const ignoradas = new Set(), pidieron = new Set();     // las que se acaban de despedir, y las que saludaron antes de verlas
  const distintas = new Set();                           // las de otra versión
  const camino = new Map();                              // id → por dónde se logró: 'directo' si alguna vez se pudo

  /* ── Entrar ── */

  async function entra() {
    if (!yo.codigo) yo.codigo = codigoNuevo();
    listo = false;
    const mio = canal = cliente.channel(`sala:${yo.codigo}`, {
      config: { broadcast: { self: false }, presence: { key: yo.id } },
    });
    canal.on('presence', { event: 'sync' }, () => { if (canal === mio) mira(); });
    canal.on('broadcast', { event: 'x' }, ({ payload }) => { if (canal === mio) llega(payload); });
    canal.subscribe(estado => {
      if (cerrada || canal !== mio) return;
      if (estado === 'SUBSCRIBED') {
        listo = true;
        if (yo.puesto !== null) return sienta();
        // Primero hay que ver qué puestos están libres. La lista llega enseguida.
        setTimeout(() => { if (!cerrada && canal === mio && yo.puesto === null) busca(); }, 500);
      } else if (!entro && estado !== 'CLOSED') { cierra(); avisa('sin-red'); }
    });
  }
  const sienta = () => canal.track({ v: version, puesto: yo.puesto, desde: yo.desde, modo: yo.modo, nombre: yoSoy.nombre, avatar: yoSoy.avatar, cuenta: yoSoy.id });

  const gente = () => Object.entries(canal.presenceState()).map(([id, datos]) => ({ id, ...datos.at(-1) })).filter(g => esPuesto(g.puesto));
  /** En cada puesto vale quien llegó primero. */
  const primero = (lista, puesto) => lista.filter(g => g.puesto === puesto).sort((a, b) => a.desde - b.desde || (a.id < b.id ? -1 : 1))[0];
  /** El modo lo pone quien crea la sala y las demás lo repiten, por si esa persona se va. */
  function dicen(lista) {
    const sabe = lista.filter(g => g.modo).sort((a, b) => a.puesto - b.puesto)[0];
    return sabe ? modoBueno(sabe.modo) : null;
  }

  /** Toma el primer puesto libre, o avisa que no hay. */
  function busca() {
    // Si quien creó la sala no está (salió a mandar el código por WhatsApp), nadie sabe de cuántas es: se entra y se espera.
    const lista = gente().filter(g => g.id !== yo.id), { cupo } = MODOS[yo.modo ?? dicen(lista) ?? 'grupo'];
    const toma = p => { clearTimeout(duda); duda = null; yo.puesto = p; yo.modo ??= dicen(lista); sienta(); };
    for (let p = 1; p < cupo; p++) if (!primero(lista, p)) return toma(p);
    // Puede que alguien justo esté saliendo. El puesto de quien creó la sala se guarda un momento, por si vuelve.
    duda ??= setTimeout(() => {
      duda = null;
      if (cerrada || entro) return;
      if (cupo > 2 && !primero(gente(), 0)) return toma(0);
      cierra(); avisa('llena');
    }, 1200);
  }

  /** Revisa quién está. */
  function mira() {
    if (cerrada || !listo) return;
    const lista = gente();
    if (yo.puesto === null) return busca();
    if (!lista.some(g => g.id === yo.id)) return;
    if (!yo.modo && dicen(lista)) { yo.modo = dicen(lista); sienta(); }
    if (yo.modo && yo.puesto >= MODOS[yo.modo].cupo) { cierra(); return avisa('llena'); }
    if (primero(lista, yo.puesto).id !== yo.id) {
      if (yo.puesto > 0 || codigo) return busca();
      const vieja = canal;                               // el código ya estaba en uso: se busca otro
      yo.codigo = '';
      entra();
      cliente.removeChannel(vieja);
      return;
    }
    clearTimeout(duda); duda = null;
    if (!entro) { entro = true; memoria.guarda(yo); avisa('codigo', yo.codigo); }

    for (const id of ignoradas) if (!lista.some(g => g.id === id)) ignoradas.delete(id);
    for (const e of [...enlaces.values()]) {
      const sigue = lista.find(g => g.id === e.id);
      e.presente = !!sigue;
      if ((!sigue && e.via !== 'directo') || (sigue && sigue.puesto !== e.puesto)) pierde(e);
    }
    for (let p = 0; p < 4; p++) {
      const hallado = p !== yo.puesto && primero(lista, p);
      if (!hallado || ignoradas.has(hallado.id) || enlaces.has(hallado.id)) continue;
      if (hallado.v !== version) {
        if (distintas.has(hallado.id)) continue;
        distintas.add(hallado.id); conocidas.set(p, quienEs(hallado));
        avisa('otra-version', hallado.v > version, p);
        continue;
      }
      for (const viejo of [...enlaces.values()]) if (viejo.puesto === p) { viejo.suelta(); enlaces.delete(viejo.id); }
      const e = enlaza(hallado);
      enlaces.set(e.id, e); conocidas.set(p, e.quien);
      e.empieza();
    }
  }

  /* ── Enlazar con cada persona ── */

  // Quien tiene el puesto mayor saluda y el otro ofrece la conexión. El saludo se repite hasta que respondan, porque
  // cada lado se entera de que el otro está en un momento distinto.
  function enlaza({ id, puesto: suyo, ...datos }) {
    const ofrezco = yo.puesto < suyo;
    let directo = null, ronda = 0, plazo = 0, oido = 0, dicho = 0;
    const e = {
      id, puesto: suyo, quien: quienEs(datos), presente: true, via: null,
      empieza() {
        avisa('juntas', suyo, suyo);
        clearTimeout(plazo);
        if (!ofrezco) saluda();
        else if (pidieron.delete(id)) ofrece();
        else plazo = setTimeout(ofrece, 1500);
      },
      atiende({ s, r, pide }) {
        if (e.via) { e.suelta(); avisa('caida', suyo, suyo); avisa('juntas', suyo, suyo); }        // está enlazando de nuevo
        if (ofrezco) {
          if (pide) ofrece();
          else if (directo?.ronda === r) { if (s) directo.recibe(s); else porSupabase(); }
        } else if (r) {
          if (!hayDirecto()) return grita({ s: null, r }, id);
          directo = nuevoDirecto(r, false);
          directo.recibe(s);
        }
      },
      abre(texto, por) {
        let m;
        try { m = JSON.parse(texto); } catch { return; }
        if (m?.t === 'chao') { ignoradas.add(id); setTimeout(() => { ignoradas.delete(id); mira(); }, 1500); return pierde(e); }
        if (!ofrezco) quedaLista(por);
        if (e.via === por && m && m.t !== 'lista' && m.t !== 'vivo') avisa('mensaje', m, suyo);
      },
      envia(texto) { dicho = performance.now(); directo?.envia(texto); },
      suelta() {
        clearTimeout(plazo);
        const d = directo;
        directo = null; e.via = null;
        d?.cierra();
      },
      vigila(ahora) {
        if (e.via !== 'directo') return;
        if (ahora - oido > (e.presente ? SIN_SEÑAL : 2500)) return pierde(e);
        if (ahora - dicho > 1500) e.envia('{"t":"vivo"}');
      },
    };
    function saluda() {
      if (cerrada || enlaces.get(id) !== e || e.via) return;
      if (!directo) grita({ pide: true }, id);
      plazo = setTimeout(saluda, 3000);
    }
    function ofrece() {
      clearTimeout(plazo);
      if (!hayDirecto() || camino.get(id) === 'supabase') return porSupabase();       // ya se vio que directo no se puede: así vuelve más rápido
      plazo = setTimeout(porSupabase, plazoDirecto);
      directo = nuevoDirecto(++ronda + Date.now(), true);
    }
    function nuevoDirecto(r, inicia) {
      directo?.cierra();
      const este = crearDirecto({
        inicia,
        manda: s => grita({ s, r }, id),
        alAbrir() { if (inicia && directo === este) { clearTimeout(plazo); quedaLista('directo'); e.envia('{"t":"lista"}'); } },
        alMensaje(texto) { if (directo === este) { oido = performance.now(); e.abre(texto, 'directo'); } },
        alCaer() { if (directo === este) { directo = null; if (e.via === 'directo') pierde(e); } },
      });
      este.ronda = r;
      return este;
    }
    function porSupabase() {
      clearTimeout(plazo);
      directo?.cierra(); directo = null;
      if (enlaces.get(id) !== e) return;
      quedaLista('supabase');
      grita({ m: '{"t":"lista"}' }, id);
    }
    function quedaLista(por) {
      if (e.via === por) return;
      e.via = por; oido = dicho = performance.now();
      if (camino.get(id) !== 'directo') camino.set(id, por);
      if (por === 'supabase') { directo?.cierra(); directo = null; }
      avisa('lista', por, suyo);
    }
    return e;
  }

  function pierde(e) {
    if (enlaces.get(e.id) !== e) return;
    e.suelta(); enlaces.delete(e.id);
    avisa('caida', e.puesto, e.puesto);
    setTimeout(() => { if (!cerrada && listo) mira(); }, 600);      // si sigue en la sala, se vuelve a enlazar
  }

  /* ── Mensajes ── */

  /** Por Supabase todos en el canal oyen, así que cada mensaje dice de quién y para quién es (uno o varios). */
  function grita(datos, para) {
    if (cerrada || !cliente.isConnected() || canal.state !== 'joined') return;
    canal.send({ type: 'broadcast', event: 'x', payload: { ...datos, de: yo.id, para } });
  }
  function llega(datos) {
    if (cerrada || ![datos?.para].flat().includes(yo.id)) return;
    const e = enlaces.get(datos.de);
    if (datos.r || datos.pide) { if (e) e.atiende(datos); else if (datos.pide) pidieron.add(datos.de); } else e?.abre(datos.m, 'supabase');
  }
  /** A todas las personas enlazadas, o solo a la de ese puesto. */
  function manda(m, aQuien = null) {
    const texto = JSON.stringify(m), van = [...enlaces.values()].filter(e => e.via && (aQuien === null || e.puesto === aQuien));
    for (const e of van) if (e.via === 'directo') e.envia(texto);
    const porAlla = van.filter(e => e.via === 'supabase').map(e => e.id);
    if (porAlla.length) grita({ m: texto }, porAlla);
  }

  const vigila = setInterval(() => { const ahora = performance.now(); for (const e of [...enlaces.values()]) e.vigila(ahora); }, 1000);
  const alVolver = () => { if (!cerrada && !document.hidden && cliente && !cliente.isConnected()) cliente.connect(); };
  const alCerrar = () => manda({ t: 'chao' });
  globalThis.document?.addEventListener('visibilitychange', alVolver);
  globalThis.window?.addEventListener('pagehide', alCerrar);

  function cierra() {
    if (cerrada) return;
    manda({ t: 'chao' });
    for (const e of enlaces.values()) e.suelta();
    enlaces.clear();
    cerrada = true;
    clearTimeout(duda);
    clearInterval(vigila);
    globalThis.document?.removeEventListener('visibilitychange', alVolver);
    globalThis.window?.removeEventListener('pagehide', alCerrar);
    // Un momento para que alcance a salir la despedida.
    setTimeout(() => { canal?.unsubscribe(); cliente?.disconnect(); }, 100);
  }

  creaCliente().then(c => { cliente = c; if (!cerrada) return entra(); })
    .catch(() => { cierra(); avisa('sin-red'); });

  const enOrden = () => [...enlaces.values()].sort((a, b) => a.puesto - b.puesto);
  return {
    get puesto() { return yo.puesto; },
    get codigo() { return yo.codigo; },
    /** O null, mientras no esté nadie que sepa de qué es la sala. */
    get modo() { return yo.modo; },
    /** Por dónde se juega: basta con que una pase por Supabase para cuidar el cupo de mensajes. */
    get via() { const vias = enOrden().map(e => e.via).filter(Boolean); return vias.includes('supabase') ? 'supabase' : vias[0] ?? null; },
    /** Las personas con las que ya se puede jugar: [{ puesto, nombre, avatar, id }]. */
    get presentes() { return enOrden().filter(e => e.via).map(e => ({ puesto: e.puesto, ...e.quien })); },
    /** Las que están en la sala, aunque todavía se estén enlazando. */
    get llegando() { return enOrden().filter(e => !e.via).map(e => ({ puesto: e.puesto, ...e.quien })); },
    /** Quién es la persona de ese puesto, aunque ya se haya ido. */
    quien: p => conocidas.get(p) ?? quienEs({}),
    manda,
    /** Sale del todo: ya no se podrá volver al mismo puesto. */
    sale() { memoria.borra(); cierra(); },
  };
}
