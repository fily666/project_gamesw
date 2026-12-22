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
import { esperaA, inicio, PAUSA, pausaAjena, textoGana, textoPierde } from './interfaz/textos.js';
import { NIVELES } from './niveles/index.js';
import { partidaLocal } from './partida/local.js';
import * as sonido from './sonido.js';

const TECLAS = [['A', 'W', 'D'], ['←', '↑', '→']];

const $ = id => document.getElementById(id);
const lienzo = $('lienzo'), escena = crearEscena(lienzo), nivel = NIVELES[0];

let partida;                // la de este dispositivo o la de en línea: se manejan igual
let detenida = false;       // hay una partida en pausa o terminada, lista para seguir
let ultimo = 0;             // marca del cuadro anterior
let paraFinal = 0;          // segundos que faltan para mostrar el cartel final

/* ── Carteles ── */

function muestra(contenido, seguible = false) {
  detenida = seguible;
  cartel.muestra(contenido);
}
const salir = { texto: 'Salir', al: () => partida.enLinea ? menu.sale() : aInicio(), suave: true };
const conSeguir = (contenido, texto) =>
  muestra({ ...contenido, botones: [{ texto, al: () => partida.seguir() }, salir] }, true);

function aInicio() {
  usa(partidaLocal({ nivel, avisa: alCambiar }));
  muestra({
    ...inicio(esTactil()),
    botones: [
      { texto: 'En este dispositivo', al: () => partida.seguir() },
      { texto: 'En dos dispositivos', al: () => menu.abre() },
    ],
  });
}

const menu = crearMenu({ nivel, muestra, usa, avisa: alCambiar, alSalir: aInicio });

function muestraFinal() {
  const { estado } = partida.mundo;
  if (estado.fase === 'pierde') { const t = textoPierde(estado.caida); return conSeguir(t, t.boton); }
  const r = resultado(partida.mundo), record = guardaMejor(nivel.id, r.vasos, r.segundos);
  const juntas = calcosDe(partida.mundo, 0).juntas + calcosDe(partida.mundo, 1).juntas;
  const t = textoGana(r, juntas, nivel.calcos.length, nivel.metaSegundos, record);
  conSeguir(t, t.boton);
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
  if (que === 'pausa') return conSeguir(PAUSA, 'Seguir');
  if (que === 'pausa-ajena') return conSeguir(pausaAjena(1 - partida.yo), 'Seguir');
  detenida = false;
  paraFinal = 0;
  escena.limpia();
  cartel.oculta();
  if (ayudaAbierta()) $('ayuda').close();
  lienzo.focus({ preventScroll: true });
}

function pausa() { if (partida.jugando) partida.pausa(); else if (detenida) partida.seguir(); }
function reiniciar() { if (partida.jugando || detenida) partida.reiniciar(); }

function alternaSonido() {
  const activo = sonido.alterna();
  $('bsonido').textContent = `Sonido: ${activo ? 'sí' : 'no'}`;
  $('bsonido').setAttribute('aria-pressed', activo);
  if (partida.jugando) lienzo.focus({ preventScroll: true });
}

/* ── Ciclo ── */

function atiende(evento) {
  const { tipo, fruta, x, y } = evento;
  sonido.suena(evento);
  if (tipo === 'calco') escena.salpica('calco', fruta, x, y, 10, 170);
  if (tipo === 'cae') { escena.salpica('cae', fruta, x, y - .4, 34, 330); paraFinal = 1; }
  if (tipo === 'gana') {
    nivel.vasos.forEach(v => escena.salpica('gana', v.fruta, v.x, v.y - 2, 26, 300));
    paraFinal = 1.1;
  }
}

function pistas() {
  if (partida.enLinea) return partida.yo ? [null, ['Tú']] : [['Tú'], null];
  return tactilUsado() ? null : TECLAS;
}

function cuadro(ms) {
  const dt = Math.min(.1, (ms - ultimo) / 1000 || 0);
  ultimo = ms;
  partida.avanza(dt).forEach(atiende);
  if (paraFinal > 0 && (paraFinal -= dt) <= 0) muestraFinal();
  escena.dibuja(partida.vista(), partida.alfa, dt, pistas());
  marcador(partida.mundo);
  const espera = partida.esperando ? esperaA(1 - partida.yo) : '';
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
escuchaAyuda(cartel.enfoca);
escuchaTactil($('tactil'));
escuchaTeclado({
  jugando: () => partida.jugando,
  enCartel: cartel.visible,
  enAyuda: ayudaAbierta,
  principal: cartel.principal,
  pausa, reiniciar, sonido: alternaSonido,
});

aInicio();
menu.invita(new URLSearchParams(location.search).get('sala') ?? '');

new ResizeObserver(() => escena.medir(partida.mundo)).observe(lienzo);
escena.medir(partida.mundo);
requestAnimationFrame(cuadro);

// Para probar desde la consola: juego.mundo.estado
window.juego = { get mundo() { return partida.mundo; }, get partida() { return partida; } };
