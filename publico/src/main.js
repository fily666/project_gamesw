// © 2026 FilyRincon. Todos los derechos reservados.
// Arranque y ciclo del juego. Aquí se conectan las piezas; las reglas están en fisica/ y el inicio en lobby/.
import { imagenAvatar } from './avatar/dibujo.js';
import { crearEscena } from './dibujo/escena.js';
import { guarda, lee } from './cuenta/almacen.js';
import { crearCuenta } from './cuenta/cuenta.js';
import { crearMenu } from './en-linea/menu.js';
import { sueltaTodo } from './entrada/mandos.js';
import { escuchaTactil, esTactil, soloDedos } from './entrada/tactil.js';
import { escuchaTeclado, TECLAS } from './entrada/teclado.js';
import { metaCalcos, resultado, tramoDe } from './fisica/mundo.js';
import { avisaCambioLegal } from './interfaz/aviso-legal.js';
import { escuchaVentana } from './interfaz/avisos.js';
import { abreAyuda, ayudaAbierta, escuchaAyuda } from './interfaz/ayuda.js';
import { cartel } from './interfaz/cartel.js';
import { marcador } from './interfaz/marcador.js';
import { SIN_TIEMPO } from './interfaz/niveles.js';
import { icono, nodo, soloNumeros } from './interfaz/nodos.js';
import { selector } from './interfaz/opciones.js';
import { ponHorizontal, sueltaPantalla } from './interfaz/pantalla.js';
import { escuchaSinInternet } from './interfaz/sin-internet.js';
import * as textos from './interfaz/textos.js';
import { crearLobby } from './lobby/index.js';
import { falla } from './lobby/textos.js';
import { NIVELES, nivelDe, siguienteDe } from './niveles/index.js';
import { partidaLocal } from './partida/local.js';
import * as sonido from './sonido.js';

const A_MEDIAS = id => `limon-y-mora:a-medias:${id}`;

const $ = id => document.getElementById(id);
const lienzo = $('lienzo'), escena = crearEscena(lienzo);
const cuenta = crearCuenta();

let partida;                // la de este dispositivo o la de en línea: se manejan igual
let detenida = false;       // hay una partida en pausa o terminada, lista para seguir
let aviso = null;           // el cartel de esa partida, para volver a él desde los niveles
let ultimo = 0;             // marca del cuadro anterior
let paraFinal = 0;          // segundos que faltan para mostrar el cartel final
let jugados = 0;            // segundos de juego que aún no se han anotado
let acomodada = false;      // ya se intentó poner la pantalla horizontal en esta partida
let cuantas = null;         // las frutas de la partida en este dispositivo; mientras nadie elija son dos
let dicho = { texto: '', hasta: 0 };     // por qué cayó alguien o a qué parte llegaron

/* ── Del inicio al juego y de vuelta ── */

const enJuego = () => document.documentElement.dataset.vista === 'juego';
function ve(vista) {
  document.documentElement.dataset.vista = vista;
  $('css-celular').media = vista === 'juego' ? 'all' : 'not all';
}
function aJuego() {
  if (enJuego()) return;
  ve('juego');
  pintaSonido();                                     // se pudo cambiar en el perfil
  acomodada = false;
  lobby.esconde();
}
function aInicio() {
  anotaTiempo();
  detenida = false;
  cartel.oculta();
  frases(false);
  usa(aqui(partida?.mundo.nivel.carrera ? NIVELES[0] : partida?.mundo.nivel ?? NIVELES[0]));
  ve('lobby');
  sueltaPantalla();
  // Cerraron la cuenta desde otro dispositivo mientras jugaba.
  if (!cuenta.activa && !cuenta.yo.invitado) lobby.inscribe(); else lobby.ve('inicio');
  lobby.muestra();
}

/* ── Carteles ── */

function muestra(contenido, seguible = false) {
  detenida = seguible;
  frases(false);
  cartel.muestra(contenido);
}
const salir = { texto: 'Salir', al: () => partida.enLinea ? menu.sale() : aInicio(), suave: true };
/** En línea solo se puede seguir si todavía hay con quién. */
const conGente = hace => () => partida.enLinea && !menu.completa() ? menu.falta() : hace();
/** Un cartel con la partida detenida detrás: siempre deja ir a los niveles. */
function conSeguir(contenido, ...botones) {
  const { carrera } = partida;
  aviso = { ...contenido, botones: [...botones, ...carrera && partida.jugando ? [] : [{ texto: carrera ? 'Pistas' : 'Niveles', al: conGente(eligeNivel), suave: true }]] };
  muestra(aviso, true);
}
const seguir = texto => ({ texto, al: conGente(() => partida.seguir()) });

function eligeNivel() {
  const vuelve = { texto: 'Volver', al: () => muestra(aviso, true), suave: true };
  if (partida.enLinea) { menu.eligen(partida.carrera ? textos.ELIGE_PISTA : textos.ELIGE_NIVEL, vuelve, salir); detenida = true; return; }
  const botones = detenida ? [vuelve, salir] : [{ texto: 'Volver', al: aInicio, suave: true }];
  // Tres o cuatro personas en un mismo dispositivo solo caben con teclado.
  const frutas = soloDedos() ? [] : [selector('¿Cuántas personas?', [[2, '2'], [3, '3'], [4, '4']], cuantas ?? 2, n => { cuantas = n; })];
  muestra({ ...textos.ELIGE_NIVEL, extra: frutas, niveles: { marcas: cuenta.yo.niveles, al: empieza }, botones }, detenida);
}
const aqui = nivel => partidaLocal({ nivel, avisa: alCambiar, cuantos: cuantas ?? 2 });
/** En este dispositivo, un nivel que quedó a medias se puede seguir desde la parte donde iba. */
function empieza(nivel) {
  const ve = desde => { usa(aqui(nivel)); partida.elige(nivel, desde); }, iba = aMedias(nivel);
  if (!iba) return ve();
  muestra({ ...textos.A_MEDIAS(nivel.nombre, iba.tramo, nivel.tramos.length), botones: [{ texto: 'Seguir ahí', al() { if (!soloDedos()) cuantas ??= iba.cuantos; ve(iba); } }, { texto: 'Desde el comienzo', al: () => ve(), suave: true }, { texto: 'Volver', al: eligeNivel, suave: true }] }, detenida);
}
function aMedias(nivel) {
  const g = lee(A_MEDIAS(nivel.id));
  if (!(g?.tramo > 0 && g.tramo < nivel.tramos.length) || !(g.t >= 0) || !Array.isArray(g.calcos)) return null;
  return { tramo: g.tramo, cuantos: [3, 4].includes(g.cuantos) ? g.cuantos : 2, t: g.t, caidas: Number(g.caidas) || 0, calcos: nivel.calcos.map((_, i) => g.calcos.includes(i)) };
}
function anotaAMedias() {
  const { nivel, estado } = partida.mundo;
  if (!partida.enLinea) guarda(A_MEDIAS(nivel.id), { tramo: estado.tramo, cuantos: estado.frutas.length, t: estado.t, caidas: estado.caidas, calcos: estado.calcos.flatMap((si, i) => si ? [i] : []) });
}

const lobby = crearLobby({
  cuenta, ayuda: abreAyuda, alInscribir: abre,
  juega: { aqui: eligeNivel, alAzar: () => menu.eligeAzar(), conAmigos: () => menu.eligeAmigos(), codigo: () => menu.pideCodigo(), entra: codigo => menu.entra(codigo), invita: amigo => menu.crea(amigo) },
});
const menu = crearMenu({
  cuenta, amigos: lobby.amigos, muestra, usa, avisa: alCambiar, alSalir: aInicio,
  alDecir(puesto, n) { const fruta = partida.quienes.indexOf(puesto); if (fruta >= 0 && partida.jugando) { escena.dice(fruta, textos.FRASES[n]); sonido.suena({ tipo: 'mensaje' }); } },
});

function muestraFinal() {
  const { nivel, estado } = partida.mundo, siguiente = siguienteDe(nivel), r = resultado(partida.mundo), juntas = estado.calcos.filter(Boolean).length;
  anotaTiempo();
  if (!partida.enLinea) guarda(A_MEDIAS(nivel.id), null);
  const { premio, ...record } = cuenta.termina({ nivel: nivel.id, gana: true, vasos: r.vasos, segundos: Math.round(estado.t * 100) / 100, calcos: juntas, juntos: partida.enLinea && !partida.conBot });
  const datos = { juntas, total: nivel.calcos.length, piden: metaCalcos(nivel), meta: nivel.metaSegundos, caidas: estado.caidas };
  const texto = { ...textos.textoGana(r, datos, record, !!siguiente), extra: [premiado(premio), ...agregar()] };
  if (!siguiente) return conSeguir(texto, seguir('Jugar otra vez'), ...menu.otraPartida);
  conSeguir(texto, { texto: 'Siguiente nivel', al: conGente(() => partida.enLinea ? partida.elige(siguiente) : empieza(siguiente)) }, { ...seguir('Repetir'), suave: true }, ...menu.otraPartida);
}
function muestraCarrera(r) {
  const { nivel } = partida.mundo;
  anotaTiempo();
  sonido.suena({ tipo: r.gana ? 'gana' : 'pierde' });
  // Si la otra pareja se retiró no hay tiempo que anotar. Va el máximo: así cualquier tiempo de verdad lo reemplaza.
  const { premio } = cuenta.termina({ nivel: nivel.id, gana: r.gana, vasos: 1, segundos: Math.round((r.nuestra.segundos ?? SIN_TIEMPO) * 100) / 100, calcos: r.nuestra.juntas, juntos: !partida.conBot });
  conSeguir({ ...textos.textoCarrera(r), extra: [premiado(premio), ...agregar()] }, seguir('Revancha'), ...menu.otraPartida);
}

/** Lo que se ganó. Las monedas las confirma la cuenta, así que llegan un momento después. */
function premiado(promesa) {
  const fila = nodo('p.premiado', { 'aria-live': 'polite' }, promesa ? 'Contando tus monedas…' : '');
  const pinta = resultado => {
    const { monedas, xp, texto } = textos.lineaPremio(resultado, cuenta.apagada);
    fila.replaceChildren(...[monedas > 0 && nodo('b', {}, icono('moneda'), `+${monedas}`), xp > 0 && nodo('span', {}, `+${xp} de experiencia`), texto && nodo('span', {}, texto)].filter(Boolean));
    if (monedas > 0 && enJuego()) sonido.suena({ tipo: 'moneda' });
  };
  if (promesa) promesa.then(pinta); else pinta(null);
  return fila;
}
/** Con quienes todavía no son amigos: un botón para seguir en contacto y, si los juntó el azar, otro para no volver a verlos. */
function agregar() {
  if (!partida.enLinea || partida.conBot || !cuenta.activa) return [];
  const { amigos } = lobby, nuevas = menu.otras.filter(o => o.id && o.id !== cuenta.yo.id && !amigos.de(o.id));
  if (!nuevas.length) return [];
  const fila = o => {
    const caja = nodo('li', {}), hace = (que, dice) => async e => {
      for (const b of caja.querySelectorAll('button')) b.disabled = true;
      try { await amigos.hace(o.id, que); e.target.textContent = amigos.de(o.id) ? 'Ya son amigos' : dice; } catch (falta) { e.target.textContent = falla(falta); }
    };
    caja.append(imagenAvatar(o.avatar), nodo('span', {}, nodo('b', {}, o.nombre || 'Invitado')), nodo('button.suave', { al: hace('pide', 'Solicitud enviada') }, 'Agregar'));
    if (menu.alAzar) caja.append(nodo('button.suave', { al: hace('bloquea', 'Bloqueada'), 'aria-label': `Bloquear a ${o.nombre}: no les vuelve a tocar juntos` }, 'Bloquear'));
    return caja;
  };
  return [nodo('ul.invita', {}, nuevas.map(fila))];
}

/* ── Partida ── */

function usa(nueva) {
  partida = nueva;
  paraFinal = 0;
  sueltaTodo();
  dicho.hasta = 0;
  $('bfrase').hidden = !nueva.enLinea;
}
/** Qué fruta mueve cada quien puede cambiar al empezar: los botones táctiles y lo que lleva puesto cada una van según eso. */
function reparte() {
  const { yo, quienes } = partida, panel = $('tactil');
  panel.dataset.frutas = yo === null ? '01' : yo % 2;
  if (yo === null) delete panel.dataset.soy; else panel.dataset.soy = yo;
  // En un solo dispositivo, el gorro y las gafas los lleva Limón. En línea cada fruta trae los suyos.
  escena.viste(quienes ? quienes.map((p, i) => i === yo ? cuenta.yo.avatar : menu.otras.find(o => o.puesto === p)?.avatar ?? null) : [cuenta.yo.avatar, null, null, null]);
}

/** La partida avisa cuando empieza o se detiene, sin importar quién lo pidió. */
function alCambiar(que, dato) {
  if (que === 'espuma') return salpicaEspuma();
  sueltaTodo();
  anotaTiempo();
  if (que === 'resultado') return muestraCarrera(dato);
  if (que === 'sin-rutas') return muestra({ ...textos.SIN_RUTAS, botones: [{ texto: 'Reintentar', al() { muestra({ ...textos.CONECTANDO, botones: [salir] }); partida.seguir(); } }, salir] });
  if (que === 'pausa' || que === 'pausa-ajena') {
    return conSeguir(partida.carrera && !partida.conBot ? textos.PAUSA_EN_CARRERA : que === 'pausa' ? textos.PAUSA : textos.pausaAjena(menu.nombreDe(dato)), seguir('Seguir'),
      { texto: 'Reiniciar esta parte', al: reiniciar, suave: true },
      ...partida.carrera && !partida.conBot ? [] : [{ texto: 'Empezar de nuevo', al: conGente(() => partida.reiniciar()), suave: true }],
      // En el celular no está a la vista, para no tocarlo por error al jugar.
      { texto: textoSonido(), al: b => { alternaSonido(); b.textContent = textoSonido(); }, suave: true, celular: true },
      salir);
  }
  detenida = false;
  paraFinal = 0;
  aJuego();
  reparte();
  escena.limpia();
  const { id, numero, nombre, carrera } = partida.mundo.nivel;
  cuenta.tiempo(0, carrera ? 0 : id);
  lienzo.setAttribute('aria-label', `${carrera ? 'Pista' : 'Nivel'} ${numero}: ${nombre}`);
  cartel.oculta();
  if (ayudaAbierta()) $('ayuda').close();
  lienzo.focus({ preventScroll: true });
}

function pausa() { if (partida.jugando) partida.pausa(); else if (detenida) partida.seguir(); }
/** Solo la parte donde van: un nivel completo toma varios minutos y perderlo por una tecla sería cruel. */
function reiniciar() { if ((partida.jugando || detenida) && partida.mundo.estado.fase !== 'gana') conGente(() => partida.otraVezElTramo())(); }

const textoSonido = () => `Sonido: ${sonido.suenaActivo() ? 'sí' : 'no'}`;
function pintaSonido() { $('bsonido').textContent = textoSonido(); $('bsonido').setAttribute('aria-pressed', sonido.suenaActivo()); }
function alternaSonido() {
  sonido.alterna();
  pintaSonido();
  if (partida.jugando) lienzo.focus({ preventScroll: true });
}

/** Las frases para la otra persona se abren sin detener el juego. */
function frases(abre) {
  $('frases').hidden = !abre;
  $('bfrase').setAttribute('aria-expanded', abre);
}
function dice(n) {
  if (!partida.enLinea || !partida.jugando || !textos.FRASES[n]) return;
  frases(false);
  menu.dice(n);
  escena.dice(partida.yo, textos.FRASES[n]);
}

/* ── Ciclo ── */

function anotaTiempo() {
  if (jugados) cuenta.tiempo(jugados, partida.mundo.nivel.carrera ? 0 : partida.mundo.nivel.id);
  jugados = 0;
}

/** Un letrero corto sobre el juego, sin detenerlo. */
function di(texto, segundos = 2.4) { dicho = { texto, hasta: performance.now() + segundos * 1000 }; }

function atiende(evento) {
  const { tipo, fruta, x, y } = evento, { mundo } = partida, { nivel, estado } = mundo;
  sonido.suena(tipo === 'tic' && estado.cuenta ? { tipo: 'cuenta' } : evento);
  if (tipo === 'rebota') escena.tiembla(x, y);
  if (tipo === 'calco') escena.salpica('calco', fruta, x, y, 10, 170);
  if (tipo === 'quiebra') escena.salpica('migas', 0, x, y, 12, 120);
  if (tipo === 'arranca') di('¡Ya!', 1);
  if (tipo === 'cae') { escena.salpica('cae', fruta, x, y - .4, 34, 330); escena.sacude(); if (estado.caida) di(textos.porQueCayo(estado.caida)); }
  if (tipo === 'viaja' || tipo === 'gana') tramoDe(mundo).vasos.forEach(v => escena.salpica('gana', v.fruta, v.x, v.y - 2, 26, 300));
  if (tipo === 'llega') { di(textos.parte(estado.tramo, nivel.tramos.length)); anotaAMedias(); }
  if (tipo === 'gana' && !partida.carrera) paraFinal = 1.1;
}

/** La otra pareja juntó calcomanías y manda espuma: tapa un poco la pantalla mientras escurre. */
function salpicaEspuma() {
  sonido.suena({ tipo: 'espuma' });
  di('¡Espuma de la otra pareja!', 1.6);
  const manchas = Array.from({ length: 8 }, (_, i) => nodo('i', { style: `left:${6 + i * 11.5 + Math.random() * 6}%;top:${Math.random() * 62}%;--r:${11 + Math.random() * 9}%;--n:${i}` }));
  $('espuma').replaceChildren(...manchas);
  setTimeout(() => { if (manchas[0].isConnected) $('espuma').replaceChildren(); }, 3800);
}

function pistas() {
  if (partida.quienes) return partida.quienes.map((p, i) => [i === partida.yo ? 'Tú' : menu.nombreDe(p)]);
  return esTactil() ? null : TECLAS;
}
/** Lo que dice el letrero de abajo: a quién se espera o lo que acaba de pasar. */
function letrero(ahora) {
  if (partida.esperando) return textos.esperaA(partida.faltan.map(menu.nombreDe).join(' y ') || 'la otra persona');
  return ahora < dicho.hasta && partida.jugando ? dicho.texto : '';
}

function cuadro(ms) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.1, (ms - ultimo) / 1000 || 0);
  ultimo = ms;
  if (!enJuego()) return;                            // en el inicio no hay nada que mover ni dibujar
  if (partida.jugando && !partida.esperando && (jugados += dt) > 15) anotaTiempo();
  partida.avanza(dt).forEach(atiende);
  if (paraFinal > 0 && (paraFinal -= dt) <= 0) muestraFinal();
  escena.dibuja(partida.vista(), partida.alfa, dt, { pistas: pistas(), yo: partida.yo, burbujas: partida.burbujas });
  marcador(partida.mundo, partida.rival);
  const dice = letrero(performance.now());
  if ($('espera').textContent !== dice) { $('espera').textContent = dice; $('espera').hidden = !dice; }
}

/* ── Arranque ── */

$('bpausa').addEventListener('click', pausa);
$('breinicia').addEventListener('click', reiniciar);
$('bsonido').addEventListener('click', alternaSonido);
$('bfrase').addEventListener('click', () => frases($('frases').hidden));
$('frases').append(...textos.FRASES.map((frase, n) => nodo('button', { al: () => dice(n) }, nodo('kbd.con-teclas', {}, String(n + 1)), frase)));
// En línea la partida puede arrancar porque el otro tocó Jugar: el audio se activa con cualquier clic o tecla.
for (const tipo of ['click', 'keydown']) addEventListener(tipo, sonido.despierta);
// En línea se puede mirar otra ventana sin detener al otro; solo se pausa si esta queda oculta. A un bot no le molesta esperar.
addEventListener('blur', () => { sueltaTodo(); if (partida.conBot || (partida.jugando && !partida.enLinea)) partida.pausa(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (partida.jugando || partida.conBot) partida.pausa(); cuenta.suelta(); });
addEventListener('pagehide', anotaTiempo);
// La pantalla completa solo se puede pedir justo después de tocar algo, y la partida puede haber empezado sola.
addEventListener('click', () => { if (enJuego()) ponHorizontal(); });
addEventListener('pointerup', () => { if (enJuego() && !acomodada) { acomodada = true; ponHorizontal(); } });
escuchaAyuda(() => { if (cartel.visible()) cartel.enfoca(); });
escuchaVentana();
escuchaSinInternet();
escuchaTactil($('tactil'));
escuchaTeclado({
  jugando: () => partida.jugando,
  enCartel: cartel.visible,
  enAyuda: () => ayudaAbierta() || $('ventana').open,
  principal: cartel.principal,
  frase: dice,
  pausa, reiniciar, sonido: alternaSonido,
});

const enlace = new URLSearchParams(location.search);
let sala = enlace.get('sala') ?? '', amigo = soloNumeros(enlace.get('amigo') ?? '');
/** Con un enlace ?sala=K7QM se pasa derecho a la invitación, y con ?amigo=67774460, a agregar a esa persona. */
function abre() {
  aInicio();
  avisaCambioLegal();
  const codigo = sala;
  sala = '';
  if (menu.invita(codigo) || amigo.length !== 8) return;
  lobby.ve('amigos', amigo);
  if (!cuenta.activa) return;                        // primero tiene que inscribirse: al volver se busca
  amigo = '';
  history.replaceState(null, '', location.pathname);
}
partida = aqui(NIVELES[0]);
if (cuenta.activa || (cuenta.yo.invitado && cuenta.yo.nombre)) abre();
else { cartel.oculta(); lobby.inscribe(); lobby.muestra(); }

new ResizeObserver(() => { if (enJuego()) escena.medir(partida.mundo, { yo: partida.yo }); }).observe(lienzo);
requestAnimationFrame(cuadro);

// Para probar desde la consola: juego.mundo.estado
window.juego = { get mundo() { return partida.mundo; }, get partida() { return partida; }, cuenta, nivelDe };
