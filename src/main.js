// Arranque y ciclo del juego. Aquí se conectan las piezas; las reglas están en fisica/.
import { crearEscena } from './dibujo/escena.js';
import { mandos, sueltaTodo } from './entrada/mandos.js';
import { escuchaTactil, tactilUsado } from './entrada/tactil.js';
import { escuchaTeclado } from './entrada/teclado.js';
import { DT } from './fisica/constantes.js';
import { calcosDe, crearMundo, paso, resultado } from './fisica/mundo.js';
import { guardaMejor } from './guardado.js';
import { ayudaAbierta, escuchaAyuda } from './interfaz/ayuda.js';
import { cartel } from './interfaz/cartel.js';
import { marcador } from './interfaz/marcador.js';
import { NOMBRES, PAUSA, textoGana, textoPierde } from './interfaz/textos.js';
import { NIVELES } from './niveles/index.js';
import * as sonido from './sonido.js';

const $ = id => document.getElementById(id);
const lienzo = $('lienzo'), escena = crearEscena(lienzo);

let mundo = crearMundo(NIVELES[0]);
let sobra = 0;        // tiempo real que aún no se ha simulado
let ultimo = 0;       // marca del cuadro anterior
let paraFinal = 0;    // segundos que faltan para mostrar el cartel final

/* ── Acciones ── */

function seguir() {
  sonido.despierta();
  if (mundo.estado.fase === 'pierde' || mundo.estado.fase === 'gana') mundo = crearMundo(mundo.nivel);
  mundo.estado.fase = 'juega';
  sueltaTodo();
  escena.limpia();
  cartel.oculta();
  lienzo.focus({ preventScroll: true });
}

function reiniciar() {
  paraFinal = 0;
  mundo = crearMundo(mundo.nivel);
  seguir();
}

function pausa() {
  if (mundo.estado.fase === 'juega') {
    mundo.estado.fase = 'pausa';
    sueltaTodo();
    cartel.muestra(PAUSA);
  } else if (mundo.estado.fase === 'pausa') {
    seguir();
  }
}
const pausaSiJuega = () => { if (mundo.estado.fase === 'juega') pausa(); };

function alternaSonido() {
  const activo = sonido.alterna();
  $('bsonido').textContent = `Sonido: ${activo ? 'sí' : 'no'}`;
  $('bsonido').setAttribute('aria-pressed', activo);
  if (mundo.estado.fase === 'juega') lienzo.focus({ preventScroll: true });
}

function muestraFinal() {
  const { nivel, estado } = mundo;
  if (estado.fase === 'pierde') { cartel.muestra(textoPierde(estado.caida)); return; }
  const r = resultado(mundo), record = guardaMejor(nivel.id, r.vasos, r.segundos);
  const juntas = calcosDe(mundo, 0).juntas + calcosDe(mundo, 1).juntas;
  cartel.muestra(textoGana(r, juntas, nivel.calcos.length, nivel.metaSegundos, record));
}

/* ── Ciclo ── */

function atiende(evento) {
  const { tipo, fruta, x, y } = evento;
  sonido.suena(evento);
  if (tipo === 'calco') escena.salpica('calco', fruta, x, y, 10, 170);
  if (tipo === 'cae') { escena.salpica('cae', fruta, x, y - .4, 34, 330); paraFinal = 1; }
  if (tipo === 'gana') {
    mundo.nivel.vasos.forEach(v => escena.salpica('gana', v.fruta, v.x, v.y - 2, 26, 300));
    paraFinal = 1.1;
  }
}

function cuadro(ms) {
  const dt = Math.min(.1, (ms - ultimo) / 1000 || 0);
  ultimo = ms;
  // La física avanza siempre en pasos iguales, sin importar los cuadros por segundo de la pantalla.
  for (sobra += dt; sobra >= DT; sobra -= DT) paso(mundo, mandos).forEach(atiende);
  if (paraFinal > 0 && (paraFinal -= dt) <= 0) muestraFinal();
  escena.dibuja(mundo, mundo.estado.fase === 'juega' ? sobra / DT : 1, dt, !tactilUsado());
  marcador(mundo);
  requestAnimationFrame(cuadro);
}

/* ── Arranque ── */

function arranca(guardado) {
  // claude.ai conserva la partida cuando la página se actualiza.
  const estado = guardado?.estado;
  if (guardado?.nivel === mundo.nivel.id && ['juega', 'pausa'].includes(estado?.fase)) {
    mundo.estado = { ...estado, fase: 'pausa' };
    cartel.muestra(PAUSA);
  }
  new ResizeObserver(() => escena.medir(mundo)).observe(lienzo);
  escena.medir(mundo);
  requestAnimationFrame(cuadro);
}

$('seguir').addEventListener('click', seguir);
$('bpausa').addEventListener('click', pausa);
$('breinicia').addEventListener('click', reiniciar);
$('bsonido').addEventListener('click', alternaSonido);
addEventListener('blur', () => { sueltaTodo(); pausaSiJuega(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pausaSiJuega(); });
escuchaAyuda();
escuchaTactil($('tactil'), NOMBRES);
escuchaTeclado({
  jugando: () => mundo.estado.fase === 'juega',
  enCartel: cartel.visible,
  enAyuda: ayudaAbierta,
  seguir, pausa, reiniciar, sonido: alternaSonido,
});

// Para probar desde la consola: juego.mundo.estado
window.juego = { get mundo() { return mundo; } };

const caliente = window.claude?.hot;
caliente?.snapshot(() => ({ nivel: mundo.nivel.id, estado: mundo.estado }));
if (caliente?.ready) caliente.ready(arranca); else arranca(caliente?.data);
