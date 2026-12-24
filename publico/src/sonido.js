// © 2026 FilyRincon. Todos los derechos reservados.
// Efectos hechos con osciladores: no hay archivos de audio que descargar.
import { guarda, lee } from './cuenta/almacen.js';

const CLAVE = 'limon-y-mora:sonido';
let audio = null, activo = lee(CLAVE) !== false;

/** El navegador solo permite audio después de un clic o una tecla. */
export function despierta() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch { /* sin audio el juego sigue igual */ }
}

export const suenaActivo = () => activo;
/** Queda guardado: quien lo apaga no lo tiene que apagar otra vez mañana. */
export function alterna() { activo = !activo; guarda(CLAVE, activo); return activo; }

function tono(desde, hasta, dura, { onda = 'triangle', volumen = .12, espera = 0 } = {}) {
  if (!audio || !activo) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + espera;
  o.type = onda;
  o.frequency.setValueAtTime(desde, t); o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  g.gain.setValueAtTime(volumen, t); g.gain.exponentialRampToValueAtTime(.001, t + dura);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + dura);
}

const EFECTOS = {
  salta: i => { const f = [260, 330, 294, 392][i] ?? 260; tono(f, f * 2, .14); },
  pisa: () => tono(130, 80, .07, { onda: 'sine', volumen: .15 }),
  calco: () => { tono(880, 880, .08); tono(1320, 1320, .16, { espera: .07 }); },
  boton: () => tono(220, 160, .08, { onda: 'square', volumen: .06 }),
  suelta: () => tono(160, 220, .08, { onda: 'square', volumen: .04 }),
  palanca: () => {
    tono(300, 180, .06, { onda: 'square', volumen: .07 });
    tono(200, 420, .3, { onda: 'sine', volumen: .08, espera: .06 });
  },
  rebota: () => tono(170, 760, .24, { onda: 'sine', volumen: .16 }),
  tic: () => tono(1250, 1250, .035, { onda: 'square', volumen: .035 }),
  caja: () => tono(110, 60, .16, { onda: 'square', volumen: .1 }),
  lleno: i => tono(i ? 500 : 400, i ? 1000 : 800, .25, { onda: 'sine', volumen: .14 }),
  moneda: () => [988, 1319, 1568].forEach((f, i) => tono(f, f, .13, { volumen: .1, espera: i * .07 })),
  mensaje: () => { tono(620, 830, .1, { onda: 'sine', volumen: .13 }); tono(930, 930, .14, { onda: 'sine', volumen: .1, espera: .09 }); },
  llaman: () => [523, 659, 784, 659, 784].forEach((f, i) => tono(f, f, .16, { onda: 'sine', volumen: .15, espera: i * .13 })),
  viaja: () => { tono(180, 900, .55, { onda: 'sine', volumen: .12 }); tono(240, 1300, .7, { onda: 'triangle', volumen: .05, espera: .1 }); },
  llega: () => { tono(700, 350, .12, { onda: 'sine', volumen: .14 }); tono(523, 784, .18, { espera: .1 }); },
  vuelve: () => tono(300, 520, .16, { onda: 'sine', volumen: .1 }),
  cruje: () => tono(420, 260, .06, { onda: 'square', volumen: .03 }),
  quiebra: () => [0, .05, .1].forEach((espera, k) => tono(520 - k * 130, 120, .07, { onda: 'square', volumen: .05, espera })),
  cuenta: () => tono(440, 440, .16, { volumen: .14 }),
  arranca: () => tono(880, 880, .4, { volumen: .14 }),
  espuma: () => [0, .06, .12, .2].forEach((espera, k) => tono(300 + k * 90, 900 + k * 120, .1, { onda: 'sine', volumen: .08, espera })),
  pierde: () => [523, 440, 349].forEach((f, i) => tono(f, f, .24, { volumen: .11, espera: i * .16 })),
  cae: () => {
    tono(500, 70, .5, { onda: 'sawtooth', volumen: .09 });
    tono(240, 50, .4, { onda: 'sine', volumen: .2, espera: .05 });
  },
  gana: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, f, .25, { volumen: .13, espera: i * .12 })),
};

export const suena = ({ tipo, fruta }) => EFECTOS[tipo]?.(fruta);
