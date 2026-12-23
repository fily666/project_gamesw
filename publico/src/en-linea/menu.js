// Los pasos para jugar en dos dispositivos: crear o entrar a una sala, esperar, jugar y volver si se corta.
import { imagenAvatar } from '../avatar/dibujo.js';
import { enLinea } from '../cuenta/amigos.js';
import { esTactil } from '../entrada/tactil.js';
import { comparte, nodo } from '../interfaz/nodos.js';
import * as textos from '../interfaz/textos.js';
import { mantenEncendida } from '../interfaz/pantalla.js';
import { NIVELES } from '../niveles/index.js';
import { partidaEnLinea } from '../partida/en-linea.js';
import { hayConfiguracion } from './cliente.js';
import { codigoCompleto, limpiaCodigo } from './codigo.js';
import { abreSala } from './sala.js';

const CABEN = 6;               // amigos que se muestran para invitar

/**
 * `muestra` pone un cartel, `usa` cambia la partida que se ve y `alSalir` vuelve al inicio. `alEntrar` avisa que ya están las
 * dos personas y `alDecir(fruta, n)` que la otra mandó una frase.
 */
export function crearMenu({ cuenta, amigos, muestra, usa, avisa, alEntrar, alDecir, alSalir }) {
  let sala = null, partida = null, jugaron = false, invitado = null;

  /** El nombre de la otra persona, o el de su fruta si su juego no lo mandó. */
  const companero = () => sala?.companero.nombre || textos.NOMBRES[1 - (sala?.puesto ?? 0)];
  const salir = texto => ({ texto, al: sale, suave: true });

  function pideCodigo(error, valor = '') {
    if (!hayConfiguracion()) error = 'sin-configurar';
    muestra({ ...textos.CON_CODIGO, ...error && { texto: textos.ERRORES[error] }, entrada: { valor, al: entra }, botones: [salir('Volver')] });
  }
  function entra(texto) {
    const codigo = limpiaCodigo(texto);
    if (codigoCompleto(codigo)) conecta(codigo); else pideCodigo('corto', texto);
  }
  /** No se pudo abrir la sala propia. */
  function noSePudo(error) { muestra({ titulo: 'No se pudo abrir la sala', texto: textos.ERRORES[error], botones: [{ texto: 'Reintentar', al: () => conecta('') }, salir('Volver')] }); }

  function conecta(codigo) {
    if (!hayConfiguracion()) return codigo ? pideCodigo() : noSePudo('sin-configurar');
    cierra();
    muestra({ ...textos.CONECTANDO, botones: [salir('Cancelar')] });
    const { nombre, avatar, id } = cuenta.yo;
    const esta = sala = abreSala({ codigo, yoSoy: { nombre, avatar, id }, avisa: (que, dato) => { if (sala === esta) atiende[que]?.(dato); } });
    const yo = esta.puesto;
    partida = partidaEnLinea({
      nivel: NIVELES[0], yo, manda: esta.manda,
      // Por Supabase se manda menos seguido, para cuidar el cupo de mensajes.
      latido: () => esta.via === 'supabase' ? 12 : 6,
      avisa(que) { if (que === 'juega') jugaron = true; avisa(que); },
    });
    usa(partida);
    mantenEncendida(true);           // si se apaga mientras espera, se cae la sala
  }

  /** Les llega como un mensaje con el botón Entrar. */
  async function avisaleA(amigo) {
    try { await amigos.invita(amigo.id, sala.codigo); return true; } catch { return false; }
  }
  function paraInvitar() {
    const todos = amigos.todos.amigos.slice(0, CABEN);       // vienen primero los que se vieron hace menos
    if (!todos.length) return [];
    return [nodo('ul.invita', {}, todos.map(a => nodo('li', { 'data-si': enLinea(a) }, imagenAvatar(a.avatar), nodo('span', {}, nodo('b', {}, a.nombre), enLinea(a) && nodo('small', {}, 'En línea')),
      nodo('button.suave', { async al(e) { const b = e.currentTarget; b.disabled = true; b.textContent = await avisaleA(a) ? 'Invitado' : 'Reintentar'; b.disabled = b.textContent === 'Invitado'; } }, 'Invitar'))))];
  }

  const atiende = {
    async codigo(codigo) {
      history.replaceState(null, '', `?sala=${codigo}`);
      if (sala.puesto === 1) return muestra({ ...textos.buscando(codigo), botones: [salir('Cancelar')] });
      const esta = sala, quien = invitado;
      const espera = (texto, extra) => muestra({ ...textos.SALA_ABIERTA, ...texto && { texto }, codigo, extra, botones: [{ texto: esTactil() ? 'Mandar enlace' : 'Copiar enlace', al: mandaEnlace }, salir('Cancelar')] });
      if (!quien) {
        espera('', paraInvitar());
        // La lista puede llegar un momento después que el código.
        if (cuenta.activa && !amigos.todos.lista) amigos.refresca().then(() => { if (sala === esta && !esta.via && !esta.companero.nombre) espera('', paraInvitar()); }).catch(() => {});
        return;
      }
      espera(textos.invitaste(quien.nombre), []);
      if (!await avisaleA(quien) && sala === esta) espera(`No pudimos avisarle a ${quien.nombre}. Pásale el código.`, []);
    },
    juntas() { muestra({ ...textos.enlazando(companero()), extra: [imagenAvatar(sala.companero.avatar)], botones: [salir('Salir')] }); },
    lista() {
      alEntrar(sala.puesto, sala.companero);
      if (jugaron) muestra({ ...textos.VOLVIO, botones: [{ texto: 'Seguir', al: () => partida.seguir() }, salir('Salir')] });
      else muestra({ ...textos.listos(sala.puesto, companero(), esTactil()), niveles: { marcas: cuenta.yo.niveles, al: n => partida.elige(n) }, botones: [salir('Salir')] });
    },
    mensaje(m) {
      if (m.t !== 'frase') return partida.recibe(m);
      if (textos.FRASES[m.n]) alDecir(1 - sala.puesto, m.n);
    },
    caida() {
      partida.detiene();
      muestra({ ...textos.seFue(companero(), sala.codigo), botones: [salir('Salir')] });
    },
    llena() { sala = null; pideCodigo('llena'); },
    'sin-red'() { const codigo = sala.puesto === 1; sala = null; if (codigo) pideCodigo('sin-red'); else noSePudo('sin-red'); },
  };

  async function mandaEnlace(boton) {
    const como = await comparte({ texto: `${cuenta.yo.nombre} te invita a jugar Limón y Mora. Código ${sala.codigo}:`, enlace: `${location.origin}${location.pathname}?sala=${sala.codigo}` });
    if (como === 'copiado') boton.textContent = 'Enlace copiado';
  }

  function cierra() {
    sala?.sale();
    sala = null; jugaron = false;
    mantenEncendida(false);
  }
  function sale() {
    cierra();
    history.replaceState(null, '', location.pathname);
    alSalir();
  }

  return {
    pideCodigo: () => pideCodigo(), entra, sale, companero,
    /** Quién es la otra persona, para poder agregarla. */
    get otro() { return sala?.companero ?? null; },
    /** Abre una sala. Con `amigo`, le avisa apenas esté lista. */
    crea(amigo = null) { invitado = amigo; conecta(''); },
    dice(n) { sala?.manda({ t: 'frase', n }); },
    /** Llegó con un enlace ?sala=K7QM. */
    invita(texto) {
      const codigo = limpiaCodigo(texto);
      if (!codigoCompleto(codigo)) return false;
      muestra({ ...textos.invitacion(codigo), botones: [{ texto: 'Entrar', al: () => conecta(codigo) }, salir('Volver')] });
      return true;
    },
  };
}
