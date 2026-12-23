// Arranque y ciclo del juego. Aquí se conectan las piezas; las reglas están en fisica/.
import { crearEscena } from './dibujo/escena.js';
import { crearMenu } from './en-linea/menu.js';
import { sueltaTodo } from './entrada/mandos.js';
import { escuchaTactil, esTactil, tactilUsado } from './entrada/tactil.js';
import { escuchaTeclado } from './entrada/teclado.js';
import { calcosDe, resultado } from './fisica/mundo.js';
import { guardaMejor } from './guardado.js';
import { ayudaAbierta, escuchaAyuda } from './interfaz/ayuda.js';
import { cartel } from './interfaz/cartel.js';
import { marcador } from './interfaz/marcador.js';
import { ponHorizontal } from './interfaz/pantalla.js';
import * as textos from './interfaz/textos.js';
import { NIVELES, siguienteDe } from './niveles/index.js';
import { partidaLocal } from './partida/local.js';
import { anota, cambiaNombre, leePerfil } from './perfil.js';
import * as sonido from './sonido.js';

const TECLAS = [['A', 'W', 'D'], ['←', '↑', '→']];

const $ = id => document.getElementById(id);
const lienzo = $('lienzo'), escena = crearEscena(lienzo);

let partida;                // la de este dispositivo o la de en línea: se manejan igual
let detenida = false;       // hay una partida en pausa o terminada, lista para seguir
let aviso = null;           // el cartel de esa partida, para volver a él desde los niveles
let ultimo = 0;             // marca del cuadro anterior
let paraFinal = 0;          // segundos que faltan para mostrar el cartel final
let jugados = 0;            // segundos de juego que aún no se han anotado en el perfil

/* ── Carteles ── */

function muestra(contenido, seguible = false) {
  detenida = seguible;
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
  muestra({ ...textos.ELIGE_NIVEL, niveles: n => partida.elige(n), botones }, detenida);
}

function aInicio() {
  usa(partidaLocal({ nivel: partida?.mundo.nivel ?? NIVELES[0], avisa: alCambiar }));
  muestra({
    ...textos.INICIO,
    inicio: {
      perfil: leePerfil(), alNombre: () => pideNombre(aInicio),
      modos: [
        { ...textos.EN_UNO(esTactil()), dibujo: 'uno', al: eligeNivel },
        { ...textos.EN_DOS, dibujo: 'dos', al: () => menu.abre() },
      ],
    },
  });
}

/** La primera vez no se puede saltar. Después sirve para cambiarlo. */
function pideNombre(despues, valor = leePerfil().nombre, error = '') {
  const tenia = leePerfil().nombre;
  muestra({
    ...tenia ? textos.CAMBIA_NOMBRE : textos.PIDE_NOMBRE, ...error && { texto: error },
    entrada: { tipo: 'nombre', valor, al: texto => cambiaNombre(texto) ? despues() : pideNombre(despues, texto, textos.SIN_NOMBRE) },
    botones: tenia ? [{ texto: 'Volver', al: despues, suave: true }] : [],
  });
}

const menu = crearMenu({ muestra, usa, avisa: alCambiar, alSalir: aInicio });

function muestraFinal() {
  const { nivel, estado } = partida.mundo, siguiente = siguienteDe(nivel);
  anotaTiempo();
  anota(estado.fase === 'pierde' ? { perdidas: 1 } : { ganadas: 1 });
  if (estado.fase === 'pierde') return conSeguir(textos.textoPierde(estado.caida), seguir('Reintentar'));
  const r = resultado(partida.mundo), record = guardaMejor(nivel.id, r.vasos, r.segundos);
  const juntas = calcosDe(partida.mundo, 0).juntas + calcosDe(partida.mundo, 1).juntas;
  const texto = textos.textoGana(r, juntas, nivel.calcos.length, nivel.metaSegundos, record, !!siguiente);
  if (!siguiente) return conSeguir(texto, seguir('Jugar otra vez'));
  conSeguir(texto, { texto: 'Siguiente nivel', al: () => partida.elige(siguiente) }, { ...seguir('Repetir'), suave: true });
}

/* ── Partida ── */

function usa(nueva) {
  partida = nueva;
  paraFinal = 0;
  sueltaTodo();
  // En línea solo se ven los botones táctiles de la fruta propia.
  $('tactil').dataset.frutas = nueva.enLinea ? nueva.yo : '01';
}

/** La partida avisa cuando empieza o se detiene, sin importar quién lo pidió. */
function alCambiar(que) {
  sueltaTodo();
  anotaTiempo();
  if (que === 'pausa' || que === 'pausa-ajena') {
    return conSeguir(que === 'pausa' ? textos.PAUSA : textos.pausaAjena(menu.companero()), seguir('Seguir'),
      // En el celular estos dos no están a la vista, para no tocarlos por error al jugar.
      { texto: 'Reiniciar', al: reiniciar, suave: true, celular: true },
      { texto: textoSonido(), al: b => { alternaSonido(); b.textContent = textoSonido(); }, suave: true, celular: true });
  }
  detenida = false;
  paraFinal = 0;
  escena.limpia();
  const { id, nombre } = partida.mundo.nivel;
  anota({ nivel: id });
  lienzo.setAttribute('aria-label', `Nivel ${id}: ${nombre}`);
  cartel.oculta();
  if (ayudaAbierta()) $('ayuda').close();
  lienzo.focus({ preventScroll: true });
}

function pausa() { if (partida.jugando) partida.pausa(); else if (detenida) partida.seguir(); }
function reiniciar() { if (partida.jugando || detenida) partida.reiniciar(); }

const textoSonido = () => `Sonido: ${sonido.suenaActivo() ? 'sí' : 'no'}`;
function alternaSonido() {
  const activo = sonido.alterna();
  $('bsonido').textContent = textoSonido();
  $('bsonido').setAttribute('aria-pressed', activo);
  if (partida.jugando) lienzo.focus({ preventScroll: true });
}

/* ── Ciclo ── */

function anotaTiempo() {
  if (jugados) anota({ segundos: jugados });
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
  return tactilUsado() ? null : TECLAS;
}

function cuadro(ms) {
  const dt = Math.min(.1, (ms - ultimo) / 1000 || 0);
  ultimo = ms;
  if (partida.jugando && !partida.esperando && (jugados += dt) > 15) anotaTiempo();
  partida.avanza(dt).forEach(atiende);
  if (paraFinal > 0 && (paraFinal -= dt) <= 0) muestraFinal();
  escena.dibuja(partida.vista(), partida.alfa, dt, pistas());
  marcador(partida.mundo);
  const espera = partida.esperando ? textos.esperaA(menu.companero()) : '';
  if ($('espera').textContent !== espera) { $('espera').textContent = espera; $('espera').hidden = !espera; }
  requestAnimationFrame(cuadro);
}

/* ── Arranque ── */

$('bpausa').addEventListener('click', pausa);
$('breinicia').addEventListener('click', reiniciar);
$('bsonido').addEventListener('click', alternaSonido);
// En línea la partida puede arrancar porque el otro tocó Jugar: el audio se activa con cualquier clic o tecla.
for (const tipo of ['click', 'keydown']) addEventListener(tipo, sonido.despierta);
// En línea se puede mirar otra ventana sin detener al otro; solo se pausa si esta queda oculta.
addEventListener('blur', () => { sueltaTodo(); if (partida.jugando && !partida.enLinea) partida.pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && partida.jugando) partida.pausa(); });
addEventListener('pagehide', anotaTiempo);
$('cartel').addEventListener('click', e => { if (e.target.closest('button')) ponHorizontal(); });
escuchaAyuda(cartel.enfoca);
escuchaTactil($('tactil'));
escuchaTeclado({
  jugando: () => partida.jugando,
  enCartel: cartel.visible,
  enAyuda: ayudaAbierta,
  principal: cartel.principal,
  pausa, reiniciar, sonido: alternaSonido,
});

/** Con un enlace ?sala=K7QM se pasa derecho a la invitación. */
function abre() {
  aInicio();
  menu.invita(new URLSearchParams(location.search).get('sala') ?? '');
}
abre();
if (!leePerfil().nombre) pideNombre(abre);

new ResizeObserver(() => escena.medir(partida.mundo)).observe(lienzo);
escena.medir(partida.mundo);
requestAnimationFrame(cuadro);

// Para probar desde la consola: juego.mundo.estado
window.juego = { get mundo() { return partida.mundo; }, get partida() { return partida; } };
