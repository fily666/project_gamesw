// Arranque y ciclo del juego. Aquí se conectan las piezas; las reglas están en fisica/ y el inicio en lobby/.
import { crearEscena } from './dibujo/escena.js';
import { crearCuenta } from './cuenta/cuenta.js';
import { crearMenu } from './en-linea/menu.js';
import { sueltaTodo } from './entrada/mandos.js';
import { escuchaTactil, esTactil } from './entrada/tactil.js';
import { escuchaTeclado } from './entrada/teclado.js';
import { calcosDe, resultado } from './fisica/mundo.js';
import { escuchaVentana } from './interfaz/avisos.js';
import { abreAyuda, ayudaAbierta, escuchaAyuda } from './interfaz/ayuda.js';
import { cartel } from './interfaz/cartel.js';
import { marcador } from './interfaz/marcador.js';
import { icono, nodo, soloNumeros } from './interfaz/nodos.js';
import { ponHorizontal, sueltaPantalla } from './interfaz/pantalla.js';
import * as textos from './interfaz/textos.js';
import { crearLobby } from './lobby/index.js';
import { falla } from './lobby/textos.js';
import { NIVELES, siguienteDe } from './niveles/index.js';
import { partidaLocal } from './partida/local.js';
import * as sonido from './sonido.js';

const TECLAS = [['A', 'W', 'D'], ['←', '↑', '→']];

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

/* ── Del inicio al juego y de vuelta ── */

const enJuego = () => document.documentElement.dataset.vista === 'juego';
function ve(vista) {
  document.documentElement.dataset.vista = vista;
  $('css-celular').media = vista === 'juego' ? 'all' : 'not all';
}
function aJuego() {
  if (enJuego()) return;
  // En un solo dispositivo, el gorro y las gafas los lleva Limón. En línea cada fruta trae los suyos: ver alEntrar.
  if (!partida.enLinea) escena.viste([cuenta.yo.avatar, null]);
  ve('juego');
  acomodada = false;
  lobby.esconde();
}
function aInicio() {
  anotaTiempo();
  detenida = false;
  cartel.oculta();
  frases(false);
  usa(partidaLocal({ nivel: partida?.mundo.nivel ?? NIVELES[0], avisa: alCambiar }));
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
/** Un cartel con la partida detenida detrás: siempre deja ir a los niveles. */
function conSeguir(contenido, ...botones) {
  aviso = { ...contenido, botones: [...botones, { texto: 'Niveles', al: eligeNivel, suave: true }] };
  muestra(aviso, true);
}
const seguir = texto => ({ texto, al: () => partida.seguir() });

function eligeNivel() {
  const botones = detenida
    ? [{ texto: 'Volver', al: () => muestra(aviso, true), suave: true }, salir]
    : [{ texto: 'Volver', al: aInicio, suave: true }];
  muestra({ ...textos.ELIGE_NIVEL, niveles: { marcas: cuenta.yo.niveles, al: n => partida.elige(n) }, botones }, detenida);
}

const lobby = crearLobby({
  cuenta, ayuda: abreAyuda, alInscribir: abre,
  juega: { aqui: eligeNivel, conAmigo: () => menu.crea(), codigo: () => menu.pideCodigo(), entra: codigo => menu.entra(codigo), invita: amigo => menu.crea(amigo) },
});
const menu = crearMenu({
  cuenta, amigos: lobby.amigos, muestra, usa, avisa: alCambiar, alSalir: aInicio,
  alEntrar: (yo, otro) => escena.viste(yo ? [otro.avatar, cuenta.yo.avatar] : [cuenta.yo.avatar, otro.avatar]),
  alDecir(fruta, n) { escena.dice(fruta, textos.FRASES[n]); sonido.suena({ tipo: 'mensaje' }); },
});

function muestraFinal() {
  const { nivel, estado } = partida.mundo, siguiente = siguienteDe(nivel), gana = estado.fase !== 'pierde', juntos = partida.enLinea;
  anotaTiempo();
  if (!gana) {
    cuenta.termina({ nivel: nivel.id, gana, juntos });
    return conSeguir({ ...textos.textoPierde(estado.caida), extra: agregar() }, seguir('Reintentar'));
  }
  const r = resultado(partida.mundo), juntas = calcosDe(partida.mundo, 0).juntas + calcosDe(partida.mundo, 1).juntas;
  const { premio, ...record } = cuenta.termina({ nivel: nivel.id, gana, vasos: r.vasos, segundos: Math.round(r.segundos * 100) / 100, calcos: juntas, juntos });
  const texto = { ...textos.textoGana(r, juntas, nivel.calcos.length, nivel.metaSegundos, record, !!siguiente), extra: [premiado(premio), ...agregar()] };
  if (!siguiente) return conSeguir(texto, seguir('Jugar otra vez'));
  conSeguir(texto, { texto: 'Siguiente nivel', al: () => partida.elige(siguiente) }, { ...seguir('Repetir'), suave: true });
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
/** Con alguien que entró por código: un botón para seguir en contacto. */
function agregar() {
  const otro = partida.enLinea && cuenta.activa ? menu.otro : null, { amigos } = lobby;
  if (!otro?.id || otro.id === cuenta.yo.id || amigos.de(otro.id)) return [];
  const boton = nodo('button.suave', { async al() {
    boton.disabled = true;
    try { await amigos.hace(otro.id, 'pide'); boton.textContent = amigos.de(otro.id) ? 'Ya son amigos' : 'Solicitud enviada'; } catch (e) { boton.textContent = falla(e); }
  } }, `Agregar a ${menu.companero()}`);
  return [boton];
}

/* ── Partida ── */

function usa(nueva) {
  partida = nueva;
  paraFinal = 0;
  sueltaTodo();
  // En línea solo se ven los botones táctiles de la fruta propia.
  $('tactil').dataset.frutas = nueva.enLinea ? nueva.yo : '01';
  $('bfrase').hidden = !nueva.enLinea;
}

/** La partida avisa cuando empieza o se detiene, sin importar quién lo pidió. */
function alCambiar(que) {
  sueltaTodo();
  anotaTiempo();
  if (que === 'pausa' || que === 'pausa-ajena') {
    return conSeguir(que === 'pausa' ? textos.PAUSA : textos.pausaAjena(menu.companero()), seguir('Seguir'),
      // En el celular estos dos no están a la vista, para no tocarlos por error al jugar.
      { texto: 'Reiniciar', al: reiniciar, suave: true, celular: true },
      { texto: textoSonido(), al: b => { alternaSonido(); b.textContent = textoSonido(); }, suave: true, celular: true },
      { texto: 'Salir', al: salir.al, suave: true });
  }
  detenida = false;
  paraFinal = 0;
  aJuego();
  escena.limpia();
  const { id, nombre } = partida.mundo.nivel;
  cuenta.tiempo(0, id);
  lienzo.setAttribute('aria-label', `Nivel ${id}: ${nombre}`);
  cartel.oculta();
  if (ayudaAbierta()) $('ayuda').close();
  lienzo.focus({ preventScroll: true });
}

function pausa() { if (partida.jugando) partida.pausa(); else if (detenida) partida.seguir(); }
function reiniciar() { if (partida.jugando || detenida) partida.reiniciar(); }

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
  if (jugados) cuenta.tiempo(jugados, partida.mundo.nivel.id);
  jugados = 0;
}

function atiende(evento) {
  const { tipo, fruta, x, y } = evento;
  sonido.suena(evento);
  if (tipo === 'rebota') escena.tiembla(x, y);
  if (tipo === 'calco') escena.salpica('calco', fruta, x, y, 10, 170);
  if (tipo === 'cae') { escena.salpica('cae', fruta, x, y - .4, 34, 330); paraFinal = 1; }
  if (tipo === 'gana') {
    partida.mundo.nivel.vasos.forEach(v => escena.salpica('gana', v.fruta, v.x, v.y - 2, 26, 300));
    paraFinal = 1.1;
  }
}

function pistas() {
  if (partida.enLinea) return partida.yo ? [[menu.companero()], ['Tú']] : [['Tú'], [menu.companero()]];
  return esTactil() ? null : TECLAS;
}

function cuadro(ms) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.1, (ms - ultimo) / 1000 || 0);
  ultimo = ms;
  if (!enJuego()) return;                            // en el inicio no hay nada que mover ni dibujar
  if (partida.jugando && !partida.esperando && (jugados += dt) > 15) anotaTiempo();
  partida.avanza(dt).forEach(atiende);
  if (paraFinal > 0 && (paraFinal -= dt) <= 0) muestraFinal();
  escena.dibuja(partida.vista(), partida.alfa, dt, pistas());
  marcador(partida.mundo);
  const espera = partida.esperando ? textos.esperaA(menu.companero()) : '';
  if ($('espera').textContent !== espera) { $('espera').textContent = espera; $('espera').hidden = !espera; }
}

/* ── Arranque ── */

$('bpausa').addEventListener('click', pausa);
$('breinicia').addEventListener('click', reiniciar);
$('bsonido').addEventListener('click', alternaSonido);
$('bfrase').addEventListener('click', () => frases($('frases').hidden));
$('frases').append(...textos.FRASES.map((frase, n) => nodo('button', { al: () => dice(n) }, nodo('kbd.con-teclas', {}, String(n + 1)), frase)));
// En línea la partida puede arrancar porque el otro tocó Jugar: el audio se activa con cualquier clic o tecla.
for (const tipo of ['click', 'keydown']) addEventListener(tipo, sonido.despierta);
// En línea se puede mirar otra ventana sin detener al otro; solo se pausa si esta queda oculta.
addEventListener('blur', () => { sueltaTodo(); if (partida.jugando && !partida.enLinea) partida.pausa(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (partida.jugando) partida.pausa(); cuenta.suelta(); });
addEventListener('pagehide', anotaTiempo);
// La pantalla completa solo se puede pedir justo después de tocar algo, y la partida puede haber empezado sola.
addEventListener('click', () => { if (enJuego()) ponHorizontal(); });
addEventListener('pointerup', () => { if (enJuego() && !acomodada) { acomodada = true; ponHorizontal(); } });
escuchaAyuda(() => { if (cartel.visible()) cartel.enfoca(); });
escuchaVentana();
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
  const codigo = sala;
  sala = '';
  if (menu.invita(codigo) || amigo.length !== 8) return;
  lobby.ve('amigos', amigo);
  if (!cuenta.activa) return;                        // primero tiene que inscribirse: al volver se busca
  amigo = '';
  history.replaceState(null, '', location.pathname);
}
partida = partidaLocal({ nivel: NIVELES[0], avisa: alCambiar });
if (cuenta.activa || (cuenta.yo.invitado && cuenta.yo.nombre)) abre();
else { cartel.oculta(); lobby.inscribe(); lobby.muestra(); }

new ResizeObserver(() => { if (enJuego()) escena.medir(partida.mundo); }).observe(lienzo);
escena.medir(partida.mundo);
requestAnimationFrame(cuadro);

// Para probar desde la consola: juego.mundo.estado
window.juego = { get mundo() { return partida.mundo; }, get partida() { return partida; }, cuenta };
