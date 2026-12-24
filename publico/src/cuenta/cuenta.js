// © 2026 FilyRincon. Todos los derechos reservados.
// Quien juega. Con cuenta, todo vive en Supabase y aquí queda una copia para verlo sin internet. Sin cuenta, todo
// queda en este navegador (perfil.js y guardado.js). El resto del juego no tiene que saber cuál de los dos es.
import { azar } from '../en-linea/codigo.js';
import { borraMejores, guardaMejor, leeMejores, supera } from '../guardado.js';
import { anota, borraPerfil, cambiaPerfil, leePerfil } from '../perfil.js';
import { guarda, lee } from './almacen.js';
import { Falla, llama as porInternet } from './api.js';

const FICHA = 'limon-y-mora:cuenta', COLA = 'limon-y-mora:cola';
const VACIA = { de: null, partidas: [], suelto: { jugados: 0, nivel: 0 } };

/** Dos pestañas abiertas no deben mandar la misma partida a la vez. */
const porTurnos = hace => globalThis.navigator?.locks ? navigator.locks.request(COLA, hace) : hace();

export function crearCuenta({ llama = porInternet } = {}) {
  let ficha = lee(FICHA);                 // { llave, yo }
  let cola = lee(COLA) ?? structuredClone(VACIA);
  let enviando = null, otraVez = false, hay = '';
  const oyentes = new Set(), esperan = new Map();
  const avisa = que => { for (const oye of oyentes) oye(que); };

  /**
   * Cambia lo que falta por mandar. Otra pestaña pudo anotar o mandar algo mientras tanto, así que se parte de lo que está
   * guardado y no de lo que esta recuerda: si no, una le borraría partidas a la otra o las mandaría dos veces.
   */
  function enCola(cambia) {
    const guardada = lee(COLA);
    if (guardada?.de === cola.de) cola = guardada;
    cambia();
    guarda(COLA, cola);
  }
  // En otra pestaña cambió la cuenta: aquí se ve lo mismo.
  globalThis.addEventListener?.('storage', ({ key }) => {
    if (key !== FICHA) return;
    const nueva = lee(FICHA), misma = nueva?.llave === ficha?.llave;
    if (!nueva) { if (ficha) { ficha = null; avisa('sesion'); } return; }
    ficha = nueva;
    if (!misma) cola = lee(COLA) ?? { ...structuredClone(VACIA), de: nueva.yo.id };
    avisa(misma ? 'late' : 'cambio');
  });

  /* ── Lo que se sabe de quien juega ── */

  function pon(yo, que = 'cambio') {
    // `a` es cuándo llegó, para contar desde ahí lo que falta de la energía.
    ficha = { ...ficha, yo: { ...ficha.yo, ...yo, ...'energia' in yo && { a: Date.now() } } };
    guarda(FICHA, ficha);
    avisa(que);
  }
  function abre({ llave, yo }) {
    ficha = { llave, yo };
    if (cola.de !== yo.id) cola = { ...structuredClone(VACIA), de: yo.id };
    guarda(COLA, cola);
    pon(yo);
    envia();
  }
  /** La cuenta se cerró: por gusto, o porque cambiaron la clave en otro dispositivo. */
  function cierra(que) {
    ficha = null;
    guarda(FICHA, null);
    avisa(que);
  }
  /** Las partidas que faltan por mandar también se ven en las estadísticas. */
  function conLoPendiente(yo) {
    const todo = { ...yo, segundos: yo.segundos + cola.suelto.jugados, niveles: { ...yo.niveles }, maximo: Math.max(yo.maximo, cola.suelto.nivel) };
    for (const p of cola.partidas) {
      todo.segundos += p.jugados; todo.maximo = Math.max(todo.maximo, p.nivel);
      if (p.gana === false) todo.perdidas++;
      if (!p.gana) continue;
      todo.ganadas++;
      const marca = { n: p.vasos, t: p.segundos };
      if (supera(marca, todo.niveles[p.nivel])) todo.niveles[p.nivel] = marca;
    }
    return todo;
  }
  const invitado = () => ({ id: null, ...leePerfil(), niveles: leeMejores() });

  /** Llama con la llave. Si el servidor ya no la conoce, la cuenta se cierra aquí también. */
  async function pide(funcion, datos) {
    if (!ficha) throw new Falla('sesion');
    const { llave } = ficha;
    try {
      const r = await llama(funcion, { llave, ...datos });
      // Casi todas cuentan de paso los mensajes sin leer y las solicitudes.
      if (ficha && r.sin_leer !== undefined) pon({ sin_leer: r.sin_leer, solicitudes: r.solicitudes, invita: r.invita }, 'late');
      return r;
    } catch (falla) {
      if (falla.codigo === 'sesion' && ficha?.llave === llave) cierra('sesion');
      throw falla;
    }
  }
  /** Lo que cambia la cuenta responde con ella actualizada. */
  async function hace(funcion, datos) {
    const r = await pide(funcion, datos);
    if (r.yo && ficha) pon(r.yo);
    return r;
  }

  /* ── Partidas ── */

  function agrega(partida) {
    const clave = azar(4).join('-');
    enCola(() => {
      cola.partidas.push({ clave, jugados: Math.round(cola.suelto.jugados * 10) / 10, ...partida });
      cola.suelto = { jugados: 0, nivel: 0 };
    });
    return clave;
  }
  function listo(clave, resultado) { esperan.get(clave)?.(resultado); esperan.delete(clave); }

  /** Manda en orden lo que esté pendiente. Si no hay internet se queda para después. */
  function envia() {
    if (!ficha || !cola.partidas.length) return Promise.resolve();
    if (enviando) { otraVez = true; return enviando; }
    return enviando = (async () => {
      try { do { otraVez = false; await porTurnos(manda); } while (otraVez); } finally { enviando = null; }
    })();
  }
  async function manda() {
    enCola(() => {});                            // puede que otra pestaña ya haya mandado algo
    while (ficha && cola.partidas.length) {
      const [p] = cola.partidas;
      // Un Supabase sin actualizar no conoce estos niveles y los guardaría mal: la partida espera aquí a que se actualice.
      if (p.nivel > (ficha.yo.tope ?? 60)) {
        try { pon((await pide('lm_yo')).yo); } catch { /* se intenta después */ }
        if (p.nivel > (ficha?.yo.tope ?? 60)) { for (const clave of [...esperan.keys()]) listo(clave, { falla: 'vieja' }); return; }
      }
      let r = null;
      try { r = await pide('lm_partida', { p }); } catch ({ codigo }) {
        if (codigo !== 'datos') { for (const clave of [...esperan.keys()]) listo(clave, { falla: codigo }); return; }
      }
      enCola(() => { cola.partidas = cola.partidas.filter(otra => otra.clave !== p.clave); });
      if (r && ficha) pon(r.yo);
      listo(p.clave, { premio: r?.premio ?? null });
    }
  }

  return {
    get activa() { return !!ficha; },
    /** Los mismos datos con o sin cuenta. Sin cuenta, `id` es null y no hay monedas ni energía. */
    get yo() { return ficha ? conLoPendiente(ficha.yo) : invitado(); },
    get pendientes() { return cola.partidas.length; },
    escucha(oye) { oyentes.add(oye); return () => oyentes.delete(oye); },
    pide,

    /** Si ya se pueden crear cuentas: 'si', 'no' (falta correr el SQL) o 'sin-red'. */
    async revisa() {
      try { await llama('lm_yo', { llave: '' }); hay = 'si'; } catch ({ codigo }) { hay = codigo === 'sesion' ? 'si' : codigo === 'sin-cuentas' ? 'no' : 'sin-red'; }
      avisa('cambio');
      return hay;
    },
    /** Falta correr el SQL: no se ofrece inscribirse, porque no se puede. */
    get apagada() { return hay === 'no'; },
    /** Lo que ya se había jugado aquí sin cuenta pasa a la cuenta nueva. */
    async inscribe({ nombre, clave, avatar }) {
      const { segundos, ganadas, perdidas, maximo, niveles } = invitado();
      const r = await llama('lm_crea', { nombre, clave, avatar, antes: { segundos, ganadas, perdidas, maximo, niveles } });
      borraPerfil(); borraMejores(r.yo.niveles);
      abre(r);
    },
    async entra(id, clave) { abre(await llama('lm_entra', { id, clave })); },
    async sale() {
      const { llave } = ficha;
      cierra('sale');
      try { await llama('lm_sale', { llave }); } catch { /* se cierra igual en este dispositivo */ }
    },
    refresca: () => hace('lm_yo'),
    /** Busca gente para jugar, con o sin cuenta: { ficha, modo, nivel }. Con `modo` vacío deja de buscar. */
    empareja: datos => llama('lm_empareja', { ...datos, llave: ficha?.llave ?? '' }),
    /** Avisa que la persona sigue ahí y trae lo que esté pendiente por ver. */
    late: () => pide('lm_late'),
    async cambia(datos) { if (ficha) await hace('lm_cambia', datos); else { cambiaPerfil(datos); avisa('cambio'); } },
    compra: cosa => hace('lm_compra', { cosa }),
    regalo: () => hace('lm_regalo'),
    mision: mision => hace('lm_mision', { mision }),
    clave: nueva => pide('lm_clave', { nueva }),
    async borra(clave) { await pide('lm_borra', { clave }); cola = structuredClone(VACIA); guarda(COLA, null); cierra('sale'); },

    /* Lo que va contando el juego */

    /** `nivel` es el que se está jugando. Se junta aquí y viaja con la próxima partida. */
    tiempo(segundos, nivel = 0) {
      if (!ficha) return anota({ segundos, nivel });
      enCola(() => {
        cola.suelto.jugados += segundos;
        cola.suelto.nivel = Math.max(cola.suelto.nivel, nivel);
      });
    },
    /** Al volver al inicio se manda el tiempo de lo que quedó a medias. */
    suelta() {
      if (ficha && cola.suelto.jugados >= 1) agrega({ nivel: cola.suelto.nivel });
      return envia();
    },
    /**
     * Terminó una partida: { nivel, gana, vasos, segundos, calcos, juntos }. Devuelve si fue la mejor marca y una promesa con
     * { premio } o { falla }. Sin cuenta la promesa es null.
     */
    termina(partida) {
      const { nivel, gana, vasos, segundos } = partida, marca = { n: vasos, t: segundos };
      const antes = this.yo.niveles[nivel], record = gana && supera(marca, antes);
      const resultado = { esRecord: record, mejor: record ? marca : antes };
      if (!ficha) {
        anota(gana ? { ganadas: 1 } : { perdidas: 1 });
        if (record) guardaMejor(nivel, vasos, segundos);
        return { ...resultado, premio: null };
      }
      const clave = agrega(partida);
      const premio = new Promise(resolve => esperan.set(clave, resolve));
      envia();
      return { ...resultado, premio };
    },
    envia,
  };
}
