// © 2026 FilyRincon. Todos los derechos reservados.
// Los pasos para jugar en varios dispositivos: abrir o entrar a una sala, buscar gente al azar, esperar, jugar y volver si se corta.
import { imagenAvatar } from '../avatar/dibujo.js';
import { cargaRutas } from '../bot/rutas.js';
import { enLinea } from '../cuenta/amigos.js';
import { dibujoModo } from '../dibujo/modos.js';
import { esTactil } from '../entrada/tactil.js';
import { nota } from '../interfaz/avisos.js';
import { nivelQueToca, SIN_TIEMPO } from '../interfaz/niveles.js';
import { comparte, nodo } from '../interfaz/nodos.js';
import { opcionesDeModo } from '../interfaz/opciones.js';
import { mantenEncendida } from '../interfaz/pantalla.js';
import * as textos from '../interfaz/textos.js';
import { NIVELES, PISTAS } from '../niveles/index.js';
import { partidaCarreraConBot } from '../partida/carrera-con-bot.js';
import { partidaCarrera } from '../partida/carrera.js';
import { partidaConBot } from '../partida/con-bot.js';
import { partidaEnLinea } from '../partida/en-linea.js';
import { suena } from '../sonido.js';
import { hayConfiguracion } from './cliente.js';
import { azar as numeros, codigoCompleto, limpiaCodigo } from './codigo.js';
import { plazo, tocaConBots } from './espera.js';
import { equipoDe, MODOS } from './modos.js';
import { salaConBots } from './sala-con-bots.js';
import { abreSala } from './sala.js';

const CABEN = 6;               // amigos que se muestran para invitar
const PREGUNTA = 2000;         // ms entre una pregunta y otra mientras se busca gente
const CALMA = 6000;            // lo mismo, si el servidor pidió no preguntar tanto. Con 7 segundos callada, la saca de la fila
const LLEGAN = 12;             // segundos para que entren todas las personas que se encontraron
const LLEVABA = 30;            // si el encuentro falla, lo más que se cuenta de lo ya esperado: que alcance a preguntar otra vez antes de los bots
const GRACIA = 12000;          // ms para que alguien vuelva a una carrera
const ASOMA = 1200;            // ms que se demora en aparecer un bot en el cartel, más o menos
const PRESENTA = 2000;         // ms para alcanzar a ver con quién toca, desde que aparecen los que faltaban
const MEMORIA = 'limon-y-mora:al-azar';

/** La última sala que juntó el azar, y en qué modo: si se recarga la página y se vuelve a entrar, sigue siendo una partida al azar. */
const delAzar = {
  guarda(sala, modo) { try { sessionStorage.setItem(MEMORIA, JSON.stringify([sala, modo])); } catch { /* modo privado */ } },
  modoDe(codigo) { try { const [sala, modo] = JSON.parse(sessionStorage.getItem(MEMORIA)); return sala === codigo && MODOS[modo] ? modo : ''; } catch { return ''; } },
};

/**
 * `muestra` pone un cartel, `usa` cambia la partida que se ve y `alSalir` vuelve al inicio. `alDecir(puesto, n)` avisa que alguien mandó una frase.
 * `suerte` da números de 0 a 1 para lo que tiene que ver con los bots.
 */
export function crearMenu({ cuenta, amigos, muestra, usa, avisa, alDecir, alSalir, suerte = Math.random }) {
  let sala = null, partida = null, jugaron = false, invitado = null, gracia = 0;
  let busqueda = null;         // { ficha, modo, desde, … } mientras se busca gente
  let encuentro = null;        // { modo, cuantos, nivel, suerte, enlaces } cuando ya hay sala pero falta que lleguen
  let alAzar = '';             // el modo, si la sala salió de una búsqueda

  const esCarrera = () => sala?.modo === 'carrera';
  const puestos = () => [sala.puesto, ...sala.presentes.map(p => p.puesto)].sort((a, b) => a - b);
  const completa = () => !!sala?.modo && puestos().length >= MODOS[sala.modo].minimo;
  /** El nombre de quien está en ese puesto, o el de su fruta si su juego no lo mandó. */
  const nombreDe = p => sala?.quien(p).nombre || textos.NOMBRES[Math.max(0, partida?.quienes.indexOf(p) ?? 0)];
  const salir = texto => ({ texto, al: sale, suave: true });
  /** La mejor marca en una pista, en segundos, o null si no la ha terminado. */
  const marcaEn = ({ id }) => { const t = cuenta.yo.niveles[id]?.t; return t < SIN_TIEMPO ? t : null; };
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
  const noSePudo = (error, reintenta) => muestra({ titulo: 'No se pudo abrir la sala', texto: textos.ERRORES[error], botones: [{ texto: 'Reintentar', al: reintenta }, salir('Volver')] });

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
  /** Quiénes están y qué fruta va a mover cada quien. `seVe` deja por fuera a quien todavía no debe aparecer. */
  function gente(seVe = () => true) {
    // En un encuentro al azar no se dice quién se está conectando: ese cartel es igual para todo el mundo.
    const todas = [{ puesto: sala.puesto, nombre: cuenta.yo.nombre, avatar: cuenta.yo.avatar, soy: true }, ...sala.presentes, ...sala.llegando.map(p => ({ ...p, llega: !encuentro }))].sort((a, b) => a.puesto - b.puesto);
    const lista = van => nodo('ul.presentes', {}, van.map((p, i) => seVe(p) && nodo('li', { 'data-llega': p.llega }, imagenAvatar(p.avatar),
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

  /**
   * Si no llega nadie, o si la búsqueda falla, entran los bots al cumplirse el plazo. Cuando se había encontrado gente y no se pudo jugar,
   * se sigue la misma búsqueda: con los segundos que `llevaba`, su `sorteo` del plazo y los `cortes`, que son las salas que no abrieron.
   */
  async function azar(modo, { llevaba = 0, sorteo = suerte(), cortes = 0 } = {}) {
    // Que recargar la página no lleve a la sala de donde se viene.
    if (sala?.codigo) history.replaceState(null, '', location.pathname);
    cierra();
    const { cupo } = MODOS[modo], dice = nodo('p', { 'aria-live': 'polite' }), otro = nodo('button.suave', { hidden: true });
    // `muda` es que ya no se pregunta más. Con dos salas que no abren, la falla está en esta conexión: volver a la fila le dañaría el encuentro a alguien.
    const esta = busqueda = { ficha: numeros(4).join('-'), modo, desde: Date.now() - llevaba * 1000, sorteo, esperan: 1, pregunto: 0, falla: '', muda: cortes > 1, despierta() {} };
    const van = () => (Date.now() - esta.desde) / 1000;
    function pinta() {
      const texto = esta.falla === 'sin-red' ? 'Sin conexión. Reintentando…' : textos.cuantasBuscan(esta.falla || esta.muda || !otro.hidden ? 0 : esta.esperan, cupo, van());
      if (dice.textContent !== texto) dice.textContent = texto;
    }
    /** Devuelve si ya entraron los bots. Se mira después de cada respuesta, y también con el reloj por si la red se queda callada. */
    function miraBots(callada) {
      const toca = tocaConBots({ van: van(), esperan: esta.esperan, suerte: sorteo, oculta: document.hidden, callada });
      if (toca) empiezaConBots(modo); else pinta();
      return toca;
    }
    // La última pregunta sale justo cuando se cumple el plazo: si trae una sala de verdad, gana la sala.
    const duerme = () => new Promise(listo => {
      const cada = esta.falla && esta.falla !== 'sin-red' ? CALMA : PREGUNTA, falta = Math.ceil(plazo(esta.esperan, sorteo) * 1000 - (Date.now() - esta.desde));
      esta.despierta = listo;
      setTimeout(listo, falta > 0 ? Math.min(cada, falta) : cada);
    });
    pinta();
    muestra({ ...textos.BUSCANDO, extra: [nodo('div.buscando', {}, dibujoModo(modo), dice, otro)], botones: [salir('Cancelar')] });
    mantenEncendida(true);
    const reloj = setInterval(() => { if (busqueda !== esta) clearInterval(reloj); else miraBots(esta.muda ? undefined : esta.pregunto ? (Date.now() - esta.pregunto) / 1000 : 0); }, 500);
    for (; busqueda === esta && !esta.muda; await duerme()) {
      let r;
      esta.pregunto = Date.now();
      try { r = await cuenta.empareja({ ficha: esta.ficha, modo, nivel: nivelQueToca(cuenta.yo.niveles) + 1 }); esta.falla = ''; } catch ({ codigo }) {
        if (busqueda !== esta) return;
        esta.pregunto = 0; esta.falla = codigo; otro.hidden = true;
        esta.muda = codigo === 'sin-cuentas';          // el servidor no sabe emparejar, o el juego no tiene servidor
        if (miraBots()) return;
        continue;
      }
      // Se canceló con la pregunta en camino, que pudo llegar después de la despedida: hay que salir otra vez de la fila.
      if (busqueda !== esta) { if (!r.sala) dejaLaFila(esta); return; }
      esta.pregunto = 0;
      if (r.sala) {
        busqueda = null;
        suena({ tipo: 'llaman' });
        conecta({ codigo: r.sala, modo, puesto: r.puesto });
        alAzar = modo;
        encuentro = { modo, cuantos: r.cuantos, nivel: r.nivel, suerte: r.suerte, desde: Date.now(), llevaba: van(), sorteo, cortes, enlaces: {}, listas: 0, pedido: false };
        muestra({ ...textos.ENCONTRAMOS, botones: [salir('Salir')] });
        return vigilaEncuentro(encuentro);
      }
      // Hay gente de sobra y no tocó sala: son personas que no pueden quedar juntas, porque alguna bloqueó a la otra.
      if (r.esperan >= cupo) r.esperan = 1;
      esta.esperan = r.esperan;
      // Si en otro modo hay más gente esperando, se puede ir para allá.
      const [mejor] = Object.entries(r.buscan ?? {}).filter(([m, n]) => m !== modo && MODOS[m] && n > 0 && n >= r.esperan).sort((a, b) => b[1] - a[1]);
      otro.hidden = !mejor || r.esperan > 1;
      if (mejor) { otro.textContent = `Hay ${mejor[1]} en «${textos.AL_AZAR.modos[mejor[0]][0]}»: ir`; otro.onclick = () => azar(mejor[0]); }
      if (miraBots()) return;
    }
  }
  const dejaLaFila = ({ ficha }) => cuenta.empareja({ ficha, modo: '', nivel: 1 }).catch(() => {});
  // La pestaña estaba oculta: antes de que entren los bots se pregunta otra vez, o se le da un momento a la respuesta que venía.
  document.addEventListener('visibilitychange', () => { if (document.hidden || !busqueda) return; busqueda.pregunto &&= Date.now(); busqueda.despierta(); });

  /** No llegó nadie: lo que falta de la sala lo mueve el juego. Por fuera pasa lo mismo que cuando llega gente. */
  function empiezaConBots(modo) {
    cierra();
    const carrera = modo === 'carrera', nivel = carrera ? PISTAS[numeros(1)[0] % PISTAS.length] : NIVELES[nivelQueToca(cuenta.yo.niveles)];
    // Tampoco se llaman como alguien de la lista de amigos: parecería que es esa persona.
    const esta = sala = salaConBots({ modo, partida: () => partida, suerte, evita: [cuenta.yo.nombre, ...amigos.todos.amigos.map(a => a.nombre)] });
    const comun = {
      nivel, puesto: esta.puesto, bots: esta.juegan.map(b => b.puesto),
      avisa(que, dato) {
        if (sala !== esta) return;
        if (que === 'dice') return alDecir(partida.quienes[dato.fruta], dato.n);
        if (que === 'juega') jugaron = true;
        avisa(que, dato);
      },
    };
    alAzar = modo;
    partida = carrera ? partidaCarreraConBot({ ...comun, marca: marcaEn }) : partidaConBot(comun);
    usa(partida);
    mantenEncendida(true);
    suena({ tipo: 'llaman' });
    cargaRutas(nivel).catch(() => {});       // que vaya llegando mientras se lee el cartel; si falla, avisa la partida
    const cartel = extra => muestra({ ...textos.ENCONTRAMOS, extra, botones: [salir('Salir')] }), estan = new Set([esta.puesto]);
    cartel();
    const demoras = esta.presentes.map(b => {
      const demora = ASOMA * (.5 + suerte());
      setTimeout(() => { if (sala !== esta) return; estan.add(b.puesto); cartel(gente(p => estan.has(p.puesto))); }, demora);
      return demora;
    });
    setTimeout(() => {
      if (sala !== esta) return;
      partida.elige(nivel);
      if (document.hidden || !document.hasFocus()) partida.pausa();          // está en otra ventana, aunque esta se vea
    }, Math.max(...demoras) + PRESENTA);
  }
  /** Lo que ya llevaba la búsqueda, si se había encontrado a alguien y no se pudo jugar: la espera no empieza de cero. */
  const loQueIba = () => encuentro ? { llevaba: Math.min(LLEVABA, encuentro.llevaba + (Date.now() - encuentro.desde) / 1000), sorteo: encuentro.sorteo, cortes: encuentro.cortes } : {};
  /** Empieza sola cuando están todas, o con las que haya si alguien no alcanzó a entrar. */
  function vigilaEncuentro(este) {
    const cada = setInterval(() => {
      if (encuentro !== este || !sala) return clearInterval(cada);
      const van = (Date.now() - este.desde) / 1000, hay = sala.puesto === null ? 0 : puestos().length, { minimo } = MODOS[este.modo];
      const otraVez = () => { clearInterval(cada); nota(textos.NO_LLEGO); azar(este.modo, loQueIba()); };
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
      if (encuentro) delAzar.guarda(codigo, alAzar); else alAzar = delAzar.modoDe(codigo);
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
    llena() { const era = alAzar, iba = loQueIba(); suelta(); if (era) azar(era, iba); else pideCodigo('llena'); },
    'sin-red'() {
      const { codigo, modo } = sala.pedido, era = alAzar, iba = loQueIba();
      suelta();
      if (era) azar(era, { ...iba, cortes: iba.cortes + 1 }); else if (codigo) pideCodigo('sin-red', codigo); else noSePudo('sin-red', () => conecta({ modo }));
    },
  };
  /** Ya no alcanza la gente para jugar. */
  function falta(quien = '') {
    const texto = quien ? textos.seFue(quien, sala.codigo) : { ...textos.SIN_GENTE, codigo: sala.codigo };
    if (alAzar) return muestra({ titulo: texto.titulo, texto: 'Puedes esperar a que vuelva o buscar a alguien más.', botones: [{ texto: 'Buscar a alguien más', al: () => azar(alAzar) }, salir('Salir')] });
    muestra({ ...texto, botones: [{ ...enlace(), suave: true }, salir('Salir')] });
  }

  async function mandaEnlace(boton) {
    const como = await comparte({ texto: `${cuenta.yo.nombre} te invita a jugar Salpicón. Código ${sala.codigo}:`, enlace: `${location.origin}${location.pathname}?sala=${sala.codigo}` });
    if (como === 'copiado') boton.textContent = 'Enlace copiado';
  }

  function suelta() { sala = null; jugaron = false; encuentro = null; alAzar = ''; clearTimeout(gracia); }
  function cierra() {
    // Si no se avisa, a alguien le podría tocar una persona que ya se fue.
    if (busqueda) { if (!busqueda.muda) dejaLaFila(busqueda); busqueda = null; }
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
    /** El botón para el final de una partida al azar: otra vez a la fila, en el mismo modo. Las demás personas se enteran igual que con Salir. */
    get otraPartida() { return alAzar ? [{ texto: 'Buscar otra partida', al: () => azar(alAzar), suave: true }] : []; },
    /** Con quién se quiere jugar: abre la sala o empieza a buscar. */
    eligeAzar() { muestra({ titulo: textos.AL_AZAR.titulo, texto: textos.AL_AZAR.texto, extra: [opcionesDeModo(textos.AL_AZAR.modos, azar)], botones: [salir('Volver')] }); },
    eligeAmigos() { muestra({ titulo: textos.CON_AMIGOS.titulo, texto: textos.CON_AMIGOS.texto, extra: [opcionesDeModo(textos.CON_AMIGOS.modos, modo => conecta({ modo }))], botones: [salir('Volver')] }); },
    /** Abre una sala de dos y le avisa a ese amigo apenas esté lista. */
    crea(amigo) { invitado = amigo; conecta({ modo: 'pareja' }); },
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
