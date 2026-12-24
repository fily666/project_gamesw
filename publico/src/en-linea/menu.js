// © 2026 FilyRincon. Todos los derechos reservados.
// Los pasos para jugar en varios dispositivos: abrir o entrar a una sala, buscar gente al azar, esperar, jugar y volver si se corta.
import { imagenAvatar } from '../avatar/dibujo.js';
import { enLinea } from '../cuenta/amigos.js';
import { dibujoModo } from '../dibujo/modos.js';
import { esTactil } from '../entrada/tactil.js';
import { nota } from '../interfaz/avisos.js';
import { nivelQueToca } from '../interfaz/niveles.js';
import { comparte, nodo } from '../interfaz/nodos.js';
import { opcionesDeModo } from '../interfaz/opciones.js';
import { mantenEncendida } from '../interfaz/pantalla.js';
import * as textos from '../interfaz/textos.js';
import { NIVELES, PISTAS } from '../niveles/index.js';
import { partidaCarrera } from '../partida/carrera.js';
import { partidaEnLinea } from '../partida/en-linea.js';
import { suena } from '../sonido.js';
import { hayConfiguracion } from './cliente.js';
import { azar as numeros, codigoCompleto, limpiaCodigo } from './codigo.js';
import { equipoDe, MODOS } from './modos.js';
import { abreSala } from './sala.js';

const CABEN = 6;               // amigos que se muestran para invitar
const PREGUNTA = 2000;         // ms entre una pregunta y otra mientras se busca gente
const LLEGAN = 12;             // segundos para que entren todas las personas que se encontraron
const GRACIA = 12000;          // ms para que alguien vuelva a una carrera

/** `muestra` pone un cartel, `usa` cambia la partida que se ve y `alSalir` vuelve al inicio. `alDecir(puesto, n)` avisa que alguien mandó una frase. */
export function crearMenu({ cuenta, amigos, muestra, usa, avisa, alDecir, alSalir }) {
  let sala = null, partida = null, jugaron = false, invitado = null, gracia = 0;
  let busqueda = null;         // { ficha, modo } mientras se busca gente
  let encuentro = null;        // { modo, cuantos, nivel, suerte, enlaces } cuando ya hay sala pero falta que lleguen
  let alAzar = '';             // el modo, si la sala salió de una búsqueda

  const esCarrera = () => sala?.modo === 'carrera';
  const puestos = () => [sala.puesto, ...sala.presentes.map(p => p.puesto)].sort((a, b) => a - b);
  const completa = () => !!sala?.modo && puestos().length >= MODOS[sala.modo].minimo;
  /** El nombre de quien está en ese puesto, o el de su fruta si su juego no lo mandó. */
  const nombreDe = p => sala?.quien(p).nombre || textos.NOMBRES[Math.max(0, partida?.quienes.indexOf(p) ?? 0)];
  const salir = texto => ({ texto, al: sale, suave: true });
  const enlace = () => ({ texto: esTactil() ? 'Mandar enlace' : 'Copiar enlace', al: mandaEnlace });

  /* ── Entrar ── */

  function pideCodigo(error, valor = '') {
    if (!hayConfiguracion()) error = 'sin-configurar';
    muestra({ ...textos.CON_CODIGO, ...error && { texto: textos.ERRORES[error] }, entrada: { valor, al: entra }, botones: [salir('Volver')] });
  }
  function entra(texto) {
    const codigo = limpiaCodigo(texto);
    if (codigoCompleto(codigo)) conecta({ codigo }); else pideCodigo('corto', texto);
  }
  function noSePudo(error, reintenta, titulo = 'No se pudo abrir la sala') {
    muestra({ titulo, texto: textos.ERRORES[error] ?? textos.ERRORES['sin-red'], botones: [...error === 'sin-cuentas' ? [] : [{ texto: 'Reintentar', al: reintenta }], salir('Volver')] });
  }

  function conecta({ codigo = '', modo = 'pareja', puesto = null }) {
    if (!hayConfiguracion()) return codigo ? pideCodigo() : noSePudo('sin-configurar', () => conecta({ modo }));
    cierra();
    muestra({ ...textos.CONECTANDO, botones: [salir('Cancelar')] });
    const { nombre, avatar, id } = cuenta.yo;
    const esta = sala = abreSala({ codigo, modo, puesto, yoSoy: { nombre, avatar, id }, avisa: (que, dato, p) => { if (sala === esta) atiende[que]?.(dato, p); } });
    esta.pedido = { codigo, modo };
    mantenEncendida(true);           // si se apaga mientras espera, se cae la sala
  }
  /** La partida necesita saber el puesto, así que se arma cuando la sala ya lo tiene. */
  function creaPartida() {
    const esta = sala, comun = {
      puesto: esta.puesto, presentes: () => sala === esta ? puestos() : [esta.puesto], manda: esta.manda,
      // Por Supabase se manda menos seguido, y menos aún entre más gente haya, para cuidar el cupo de mensajes.
      latido: () => esta.via === 'supabase' ? 6 * puestos().length : 6,
      avisa(que, dato) { if (sala !== esta) return; if (que === 'juega') { jugaron = true; encuentro = null; } avisa(que, dato); },
    };
    partida = esCarrera() ? partidaCarrera({ ...comun, nivel: PISTAS[0] }) : partidaEnLinea({ ...comun, nivel: NIVELES[0] });
    usa(partida);
  }
  /** Si quien creó la sala no estaba, hasta ahora se sabe si es una carrera. */
  const revisaModo = () => { if (!jugaron && esCarrera() !== !!partida.carrera) creaPartida(); };

  /* ── La sala de espera ── */

  /** Les llega como un mensaje con el botón Entrar. */
  async function avisaleA(amigo) {
    try { await amigos.invita(amigo.id, sala.codigo); return true; } catch { return false; }
  }
  function paraInvitar() {
    const aqui = sala.presentes.map(p => p.id), todos = amigos.todos.amigos.filter(a => !aqui.includes(a.id)).slice(0, CABEN);       // vienen primero los que se vieron hace menos
    if (!todos.length) return [];
    return [nodo('ul.invita', {}, todos.map(a => nodo('li', { 'data-si': enLinea(a) }, imagenAvatar(a.avatar), nodo('span', {}, nodo('b', {}, a.nombre), enLinea(a) && nodo('small', {}, 'En línea')),
      nodo('button.suave', { async al(e) { const b = e.currentTarget; b.disabled = true; b.textContent = await avisaleA(a) ? 'Invitado' : 'Reintentar'; b.disabled = b.textContent === 'Invitado'; } }, 'Invitar'))))];
  }
  /** Quiénes están y qué fruta va a mover cada quien. */
  function gente() {
    const todas = [{ puesto: sala.puesto, nombre: cuenta.yo.nombre, avatar: cuenta.yo.avatar, soy: true }, ...sala.presentes, ...sala.llegando.map(p => ({ ...p, llega: true }))].sort((a, b) => a.puesto - b.puesto);
    const lista = van => nodo('ul.presentes', {}, van.map((p, i) => nodo('li', { 'data-llega': p.llega }, imagenAvatar(p.avatar),
      nodo('b', {}, p.soy ? 'Tú' : p.nombre || 'Invitado'), nodo('small', {}, p.llega ? 'Conectando…' : textos.NOMBRES[i]))));
    if (!esCarrera()) return [lista(todas)];
    return [nodo('div.parejas', {}, [0, 1].map(g => nodo('div', {}, nodo('b', {}, g === equipoDe(sala.puesto) ? 'Tu pareja' : textos.PAREJAS[1]), lista(todas.filter(p => equipoDe(p.puesto) === g)))))];
  }
  function pintaSala() {
    if (encuentro) return muestra({ ...textos.ENCONTRAMOS, extra: gente(), botones: [salir('Salir')] });
    const { modo, codigo } = sala, { cupo, minimo } = MODOS[modo] ?? {}, hay = puestos().length, viene = sala.llegando[0];
    if (hay === 1 && viene) return muestra({ ...textos.enlazando(viene.nombre || 'alguien'), extra: gente(), botones: [salir('Salir')] });
    if (!modo || (hay === 1 && sala.puesto > 0)) return muestra({ ...textos.buscando(codigo), botones: [salir('Cancelar')] });
    if (hay === 1) return esperaPrimera();
    if (modo === 'pareja') return eligen(textos.listos(sala.puesto, nombreDe(sala.puesto ? 0 : 1), esTactil()), salir('Salir'));
    const caben = hay < cupo;
    muestra({
      ...textos.sonVarias(hay, cupo, minimo), ...caben && { codigo }, extra: [...gente(), ...caben ? paraInvitar() : []],
      botones: [...hay >= minimo ? [{ texto: esCarrera() ? 'Elegir la pista' : 'Elegir el nivel', al: () => eligen(esCarrera() ? textos.ELIGE_PISTA : textos.ELIGE_NIVEL, { texto: 'Volver', al: pintaSala, suave: true }) }] : [],
        ...caben ? [{ ...enlace(), suave: hay >= minimo }] : [], salir('Salir')],
    });
  }
  function eligen(texto, ...botones) {
    muestra({ ...texto, niveles: { marcas: cuenta.yo.niveles, lista: esCarrera() ? PISTAS : NIVELES, al: n => { if (completa()) partida.elige(n); else pintaSala(); } }, botones });
  }
  /** Solo está quien abrió la sala: el código y a quién invitar. */
  async function esperaPrimera() {
    const esta = sala, quien = invitado, base = textos.SALA_ABIERTA[sala.modo] ?? textos.SALA_ABIERTA.grupo;
    const espera = (texto, extra) => muestra({ ...base, ...texto && { texto }, codigo: esta.codigo, extra, botones: [enlace(), salir('Cancelar')] });
    const sigue = () => sala === esta && puestos().length === 1 && !sala.llegando.length;
    if (!quien) {
      espera('', paraInvitar());
      // La lista puede llegar un momento después que el código.
      if (cuenta.activa && !amigos.todos.lista) amigos.refresca().then(() => { if (sigue()) espera('', paraInvitar()); }).catch(() => {});
      return;
    }
    invitado = null;
    espera(textos.invitaste(quien.nombre), []);
    if (!await avisaleA(quien) && sigue()) espera(`No pudimos avisarle a ${quien.nombre}. Pásale el código.`, []);
  }

  /* ── Con gente desconocida ── */

  async function azar(modo) {
    if (!hayConfiguracion()) return noSePudo('sin-configurar', () => azar(modo));
    cierra();
    const { cupo } = MODOS[modo], dice = nodo('p', { 'aria-live': 'polite' }, textos.cuantasBuscan(1, cupo, 0)), otro = nodo('button.suave', { hidden: true });
    const desde = Date.now(), esta = busqueda = { ficha: numeros(4).join('-'), modo };
    muestra({ ...textos.BUSCANDO, extra: [nodo('div.buscando', {}, dibujoModo(modo), dice, otro)], botones: [salir('Cancelar')] });
    mantenEncendida(true);
    for (let fallas = 0; busqueda === esta; await new Promise(listo => setTimeout(listo, PREGUNTA))) {
      let r;
      try { r = await cuenta.empareja({ ficha: esta.ficha, modo, nivel: nivelQueToca(cuenta.yo.niveles) + 1 }); fallas = 0; } catch ({ codigo }) {
        if (busqueda !== esta) return;
        if (codigo === 'sin-red' && ++fallas < 4) { dice.textContent = 'Sin conexión. Reintentando…'; continue; }
        busqueda = null;
        return noSePudo(codigo, () => azar(modo), 'No se pudo buscar');
      }
      if (busqueda !== esta) return;
      if (r.sala) {
        busqueda = null;
        suena({ tipo: 'llaman' });
        conecta({ codigo: r.sala, modo, puesto: r.puesto });
        alAzar = modo;
        encuentro = { modo, cuantos: r.cuantos, nivel: r.nivel, suerte: r.suerte, desde: Date.now(), enlaces: {}, listas: 0, pedido: false };
        muestra({ ...textos.ENCONTRAMOS, botones: [salir('Salir')] });
        return vigilaEncuentro(encuentro);
      }
      // Hay gente de sobra y no tocó sala: son personas que no pueden quedar juntas, porque alguna bloqueó a la otra.
      if (r.esperan >= cupo) r.esperan = 1;
      const texto = textos.cuantasBuscan(r.esperan, cupo, (Date.now() - desde) / 1000);
      if (dice.textContent !== texto) dice.textContent = texto;
      // Si en otro modo hay más gente esperando, se puede ir para allá.
      const [mejor] = Object.entries(r.buscan ?? {}).filter(([m, n]) => m !== modo && MODOS[m] && n > 0 && n >= r.esperan).sort((a, b) => b[1] - a[1]);
      otro.hidden = !mejor || r.esperan > 1;
      if (mejor) { otro.textContent = `Hay ${mejor[1]} en «${textos.AL_AZAR.modos[mejor[0]][0]}»: ir`; otro.onclick = () => azar(mejor[0]); }
    }
  }
  /** Empieza sola cuando están todas, o con las que haya si alguien no alcanzó a entrar. */
  function vigilaEncuentro(este) {
    const cada = setInterval(() => {
      if (encuentro !== este || !sala) return clearInterval(cada);
      const van = (Date.now() - este.desde) / 1000, hay = sala.puesto === null ? 0 : puestos().length, { minimo } = MODOS[este.modo];
      const otraVez = () => { clearInterval(cada); nota(textos.NO_LLEGO); azar(este.modo); };
      // Empieza cuando todas se pueden hablar con todas: en una carrera, si no, una pareja saldría después.
      const todas = hay >= este.cuantos && sala.presentes.every(p => este.enlaces[p.puesto] >= este.cuantos - 1);
      if (!todas && !(van > LLEGAN && hay >= minimo)) { este.listas = 0; if (van > LLEGAN + 2) otraVez(); return; }
      este.listas ||= Date.now();
      // Un momento para alcanzar a ver con quién toca.
      if (!este.pedido && Date.now() - este.listas > 1600 && puestos()[0] === sala.puesto) {
        este.pedido = true;
        partida.elige(esCarrera() ? PISTAS[este.suerte % PISTAS.length] : NIVELES[Math.max(1, Math.min(NIVELES.length, este.nivel)) - 1]);
      }
      if (van > LLEGAN * 2) otraVez();
    }, 400);
  }

  /* ── Lo que cuenta la sala ── */

  /** Ya terminaron: el cartel con lo que ganaron no se tapa. */
  const enElFinal = () => jugaron && (partida.resultado || partida.mundo.estado.fase === 'gana');
  const atiende = {
    codigo(codigo) {
      history.replaceState(null, '', `?sala=${codigo}`);
      creaPartida();
      if (!encuentro) pintaSala();
    },
    juntas() { revisaModo(); if (!jugaron) pintaSala(); },
    lista(_, p) {
      revisaModo();
      partida.saluda(p);
      if (encuentro) sala.manda({ t: 'enlaces', n: sala.presentes.length });
      if (!jugaron) return pintaSala();
      if (esCarrera()) {
        if (completa()) clearTimeout(gracia);
        if (p === (sala.puesto ^ 1)) partida.vuelve();
        return;
      }
      if (partida.jugando || enElFinal()) return nota(`${nombreDe(p)} entró a la partida`);
      muestra({ ...textos.VOLVIO, botones: [{ texto: 'Seguir', al: () => partida.seguir() }, salir('Salir')] });
    },
    mensaje(m, p) {
      if (m.t === 'enlaces') { if (encuentro) encuentro.enlaces[p] = m.n; return; }
      if (m.t !== 'frase') return partida.recibe(m, p);
      if (typeof textos.FRASES[m.n] === 'string' && (!esCarrera() || equipoDe(p) === equipoDe(sala.puesto))) alDecir(p, m.n);
    },
    caida(_, p) {
      if (!jugaron) return pintaSala();
      const quien = nombreDe(p);
      if (enElFinal()) return nota(`${quien} salió de la sala`);
      if (esCarrera()) {
        clearTimeout(gracia);
        gracia = setTimeout(() => partida.revisa(), GRACIA);
        if (p === (sala.puesto ^ 1)) { partida.detiene(); muestra({ ...textos.PAREJA_CAIDA(quien), botones: [salir('Salir')] }); }
        return;
      }
      partida.detiene();
      if (!completa()) return falta(quien);
      muestra({ ...textos.seFue(quien, sala.codigo), botones: [{ texto: 'Seguir sin esperar', al: () => partida.seguir() }, salir('Salir')] });
    },
    'otra-version'(nueva, p) {
      const texto = nueva ? textos.HAY_NUEVA : textos.versionVieja(nombreDe(p));
      if (jugaron) return nota(texto.titulo);
      muestra({ ...texto, botones: [...nueva ? [{ texto: 'Recargar', al: () => location.reload() }] : [], salir('Salir')] });
    },
    llena() { const era = alAzar; suelta(); if (era) azar(era); else pideCodigo('llena'); },
    'sin-red'() { const { codigo, modo } = sala.pedido, era = alAzar; suelta(); if (era) noSePudo('sin-red', () => azar(era)); else if (codigo) pideCodigo('sin-red', codigo); else noSePudo('sin-red', () => conecta({ modo })); },
  };
  /** Ya no alcanza la gente para jugar. */
  function falta(quien = '') {
    const texto = quien ? textos.seFue(quien, sala.codigo) : { ...textos.SIN_GENTE, codigo: sala.codigo };
    if (alAzar) return muestra({ titulo: texto.titulo, texto: 'Puedes esperar a que vuelva o buscar a alguien más.', botones: [{ texto: 'Buscar a alguien más', al: () => azar(alAzar) }, salir('Salir')] });
    muestra({ ...texto, botones: [{ ...enlace(), suave: true }, salir('Salir')] });
  }

  async function mandaEnlace(boton) {
    const como = await comparte({ texto: `${cuenta.yo.nombre} te invita a jugar Limón y Mora. Código ${sala.codigo}:`, enlace: `${location.origin}${location.pathname}?sala=${sala.codigo}` });
    if (como === 'copiado') boton.textContent = 'Enlace copiado';
  }

  function suelta() { sala = null; jugaron = false; encuentro = null; alAzar = ''; clearTimeout(gracia); }
  function cierra() {
    // Si no se avisa, a alguien le podría tocar una persona que ya se fue.
    if (busqueda) { cuenta.empareja({ ficha: busqueda.ficha, modo: '', nivel: 1 }).catch(() => {}); busqueda = null; }
    sala?.sale();
    suelta();
    mantenEncendida(false);
  }
  function sale() {
    cierra();
    history.replaceState(null, '', location.pathname);
    alSalir();
  }

  return {
    pideCodigo: () => pideCodigo(), entra, sale, nombreDe, falta, completa,
    /** Las demás personas de la sala, para poder agregarlas. */
    get otras() { return sala?.presentes ?? []; },
    /** Si a esta gente la juntó el azar. */
    get alAzar() { return alAzar; },
    /** Con quién se quiere jugar: abre la sala o empieza a buscar. */
    eligeAzar() { muestra({ titulo: textos.AL_AZAR.titulo, texto: textos.AL_AZAR.texto, extra: [opcionesDeModo(textos.AL_AZAR.modos, azar)], botones: [salir('Volver')] }); },
    eligeAmigos() { muestra({ titulo: textos.CON_AMIGOS.titulo, texto: textos.CON_AMIGOS.texto, extra: [opcionesDeModo(textos.CON_AMIGOS.modos, modo => conecta({ modo }))], botones: [salir('Volver')] }); },
    /** Abre una sala de dos y le avisa a ese amigo apenas esté lista. */
    crea(amigo) { invitado = amigo; conecta({ modo: 'pareja' }); },
    azar,
    dice(n) { sala?.manda({ t: 'frase', n }); },
    /** Los niveles o las pistas, desde una partida que ya empezó. */
    eligen,
    /** Llegó con un enlace ?sala=K7QM. */
    invita(texto) {
      const codigo = limpiaCodigo(texto);
      if (!codigoCompleto(codigo)) return false;
      muestra({ ...textos.invitacion(codigo), botones: [{ texto: 'Entrar', al: () => conecta({ codigo }) }, salir('Volver')] });
      return true;
    },
  };
}
