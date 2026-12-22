// Junta a dos jugadores con un código. Usa Supabase Realtime: cada sala es un canal, y la lista de
// presentes dice quién está. No hay tablas: cuando los dos se van, la sala deja de existir.
//
// Una vez juntos se intenta la conexión directa. Si su red no la permite, la partida pasa por Supabase.
import { SUPABASE } from './config.js';
import { crearDirecto, hayDirecto } from './directo.js';

// Sin vocales, para que no salgan palabras, y sin 0/O ni 1/I/L, que se confunden al dictarlas.
const LETRAS = 'BCDFGHJKMNPQRSTVWXYZ23456789';
const LARGO = 4;
const PLAZO_DIRECTO = 7000;     // ms para lograr la conexión directa
const SIN_SEÑAL = 7000;         // ms sin oír nada para darla por caída
const MEMORIA = 'limon-y-mora:sala';

export const hayConfiguracion = () => /^https?:\/\//.test(SUPABASE.url) && !!SUPABASE.clave;
export const limpiaCodigo = texto => [...String(texto).toUpperCase()].filter(l => LETRAS.includes(l)).slice(0, LARGO).join('');
export const codigoCompleto = codigo => codigo.length === LARGO;

const azar = cuantos => [...crypto.getRandomValues(new Uint32Array(cuantos))];
const codigoNuevo = () => azar(LARGO).map(n => LETRAS[n % LETRAS.length]).join('');

// La ficha permite volver al mismo puesto si la página se recarga.
const memoriaDeSesion = {
  lee() { try { return JSON.parse(sessionStorage.getItem(MEMORIA)); } catch { return null; } },
  guarda(ficha) { try { sessionStorage.setItem(MEMORIA, JSON.stringify(ficha)); } catch { /* modo privado */ } },
  borra() { try { sessionStorage.removeItem(MEMORIA); } catch { /* modo privado */ } },
};

async function clienteDeSupabase() {
  const { RealtimeClient } = await import('../../vendor/supabase-realtime.js');
  return new RealtimeClient(`${SUPABASE.url.replace(/\/+$/, '').replace(/^http/, 'ws')}/realtime/v1`, {
    params: { apikey: SUPABASE.clave }, accessToken: async () => SUPABASE.clave,
  });
}

/**
 * Sin `codigo` crea una sala nueva; con él, entra. `avisa(que, dato)` cuenta lo que pasa:
 *   'codigo' c   la sala está abierta y espera         'juntas'       llegó la otra persona
 *   'lista' via  ya se puede jugar                     'mensaje' m    algo que mandó el otro lado
 *   'caida'      se perdió el contacto                 'llena' | 'sin-red'   no se pudo entrar
 */
export function abreSala({ codigo = '', avisa, creaCliente = clienteDeSupabase, memoria = memoriaDeSesion, plazoDirecto = PLAZO_DIRECTO }) {
  const antes = memoria.lee(), vuelve = codigo && antes?.codigo === codigo;
  const yo = vuelve ? antes : { id: azar(4).join('-'), puesto: codigo ? 1 : 0, desde: Date.now(), codigo };
  let cliente, canal, cerrada = false, entro = false, duda = null;
  let otro = null, presente = false, ignora = null;      // la otra persona
  let via = null, directo = null, ronda = 0, plazo = 0, pedido = null;
  let oido = 0, dicho = 0;                               // último mensaje recibido y mandado, en ms

  /* ── Entrar ── */

  async function entra() {
    if (!codigo && !yo.codigo) yo.codigo = codigoNuevo();
    const mio = canal = cliente.channel(`sala:${yo.codigo}`, {
      config: { broadcast: { self: false }, presence: { key: yo.id } },
    });
    canal.on('presence', { event: 'sync' }, () => { if (canal === mio) mira(); });
    canal.on('broadcast', { event: 'x' }, ({ payload }) => { if (canal === mio) llega(payload); });
    canal.subscribe(estado => {
      if (cerrada || canal !== mio) return;
      if (estado === 'SUBSCRIBED') canal.track({ puesto: yo.puesto, desde: yo.desde });
      else if (!entro && estado !== 'CLOSED') { cierra(); avisa('sin-red'); }
    });
  }

  /** Revisa quién está. En cada puesto vale quien llegó primero. */
  function mira() {
    if (cerrada) return;
    const gente = Object.entries(canal.presenceState()).map(([id, datos]) => ({ id, ...datos.at(-1) }));
    if (!gente.some(g => g.id === yo.id)) return;
    const primero = puesto => gente.filter(g => g.puesto === puesto)
      .sort((a, b) => a.desde - b.desde || (a.id < b.id ? -1 : 1))[0];

    if (primero(yo.puesto).id !== yo.id) {
      if (yo.puesto === 1) {                             // puede que la otra persona justo esté saliendo
        duda ??= setTimeout(() => { cierra(); avisa('llena'); }, 1200);
        return;
      }
      const vieja = canal;                               // el código ya estaba en uso: se busca otro
      yo.codigo = '';
      entra();
      cliente.removeChannel(vieja);
      return;
    }
    clearTimeout(duda); duda = null;
    if (!entro) { entro = true; memoria.guarda(yo); avisa('codigo', yo.codigo); }

    const hallado = primero(1 - yo.puesto);
    presente = !!hallado;
    if (!presente) { ignora = null; if (via !== 'directo' && otro) cae(); return; }
    if (hallado.id === ignora) return;
    if (hallado.id !== otro?.id) { if (otro) suelta(); otro = hallado; enlaza(); }
  }

  /* ── Enlazar ── */

  // Mora saluda y Limón ofrece la conexión. Mora repite el saludo hasta que le respondan, porque
  // cada lado se entera de que el otro está en un momento distinto.
  function enlaza() {
    avisa('juntas');
    clearTimeout(plazo);
    if (yo.puesto === 1) saluda();
    else if (pedido === otro.id) ofrece();
    else plazo = setTimeout(ofrece, 1500);
  }
  function saluda() {
    if (cerrada || !otro || via) return;
    if (!directo) grita({ pide: true });
    plazo = setTimeout(saluda, 3000);
  }
  function ofrece() {
    clearTimeout(plazo);
    pedido = null;
    if (!hayDirecto()) return porSupabase();
    plazo = setTimeout(porSupabase, plazoDirecto);
    directo = nuevoDirecto(++ronda + Date.now(), true);
  }

  function nuevoDirecto(r, inicia) {
    directo?.cierra();
    const este = crearDirecto({
      inicia,
      manda: s => grita({ s, r }),
      alAbrir() { if (inicia && directo === este) { clearTimeout(plazo); quedaLista('directo'); manda({ t: 'lista' }); } },
      alMensaje(texto) { if (directo === este) { oido = performance.now(); abre(texto, 'directo'); } },
      alCaer() { if (directo === este) { directo = null; if (via === 'directo') cae(); } },
    });
    este.ronda = r;
    return este;
  }

  function porSupabase() {
    clearTimeout(plazo);
    directo?.cierra(); directo = null;
    if (!otro) return;
    quedaLista('supabase');
    manda({ t: 'lista' });
  }

  function quedaLista(por) {
    if (via === por) return;
    via = por; oido = dicho = performance.now();
    if (por === 'supabase') { directo?.cierra(); directo = null; }
    avisa('lista', por);
  }

  function atiende({ s, r, pide }) {
    if (via) { suelta(); avisa('caida'); avisa('juntas'); }        // el otro lado está enlazando de nuevo
    if (yo.puesto === 0) {
      if (pide) ofrece();
      else if (directo?.ronda === r) { if (s) directo.recibe(s); else porSupabase(); }
    } else if (r) {
      if (!hayDirecto()) return grita({ s: null, r });
      directo = nuevoDirecto(r, false);
      directo.recibe(s);
    }
  }

  /* ── Mensajes ── */

  /** Por Supabase todos en el canal oyen, así que cada mensaje dice de quién y para quién es. */
  function grita(datos) {
    if (!otro || cerrada || !cliente.isConnected() || canal.state !== 'joined') return;
    canal.send({ type: 'broadcast', event: 'x', payload: { ...datos, de: yo.id, para: otro.id } });
  }
  function llega(datos) {
    if (cerrada || datos?.para !== yo.id) return;
    if (datos.r || datos.pide) {
      if (datos.de === otro?.id) atiende(datos); else if (datos.pide) pedido = datos.de;
    } else if (datos.de === otro?.id) abre(datos.m, 'supabase');
  }
  function abre(texto, por) {
    let m;
    try { m = JSON.parse(texto); } catch { return; }
    if (m?.t === 'chao') { ignora = otro.id; setTimeout(() => { ignora = null; mira(); }, 1500); cae(); return; }
    if (yo.puesto === 1) quedaLista(por);
    if (via === por && m && m.t !== 'lista' && m.t !== 'vivo') avisa('mensaje', m);
  }
  function manda(m) {
    const texto = JSON.stringify(m);
    dicho = performance.now();
    if (via === 'directo') directo?.envia(texto);
    else if (via === 'supabase') grita({ m: texto });
  }

  /* ── Perder el contacto ── */

  function suelta() {
    clearTimeout(plazo);
    const d = directo;
    directo = null; via = null; pedido = null;
    d?.cierra();
  }
  function cae() {
    suelta(); otro = null;
    avisa('caida');
    setTimeout(() => { if (!otro && presente) mira(); }, 600);      // si sigue en la sala, se vuelve a enlazar
  }
  const vigila = setInterval(() => {
    if (via !== 'directo') return;
    const ahora = performance.now();
    if (ahora - oido > (presente ? SIN_SEÑAL : 2500)) return cae();
    if (ahora - dicho > 1500) manda({ t: 'vivo' });
  }, 1000);

  const alVolver = () => { if (!cerrada && !document.hidden && cliente && !cliente.isConnected()) cliente.connect(); };
  const alCerrar = () => manda({ t: 'chao' });
  globalThis.document?.addEventListener('visibilitychange', alVolver);
  globalThis.window?.addEventListener('pagehide', alCerrar);

  function cierra() {
    if (cerrada) return;
    manda({ t: 'chao' });
    suelta();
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

  return {
    puesto: yo.puesto,
    get codigo() { return yo.codigo; },
    get via() { return via; },
    manda,
    /** Sale del todo: ya no se podrá volver al mismo puesto. */
    sale() { memoria.borra(); cierra(); },
  };
}
