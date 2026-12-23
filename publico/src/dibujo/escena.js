// Junta todos los dibujos en el orden correcto. Lee el mundo, nunca lo cambia.
import { crearMundo } from '../fisica/mundo.js';
import { charcos } from './charcos.js';
import { crearChispas } from './chispas.js';
import { pintaFondo } from './fondo.js';
import { fruta } from './frutas.js';
import { gelatinas, siguenTemblando } from './gelatina.js';
import { mecanismos } from './mecanismos.js';
import { calco, vaso } from './objetos.js';
import { bloque, T, VINO } from './pincel.js';

const GIRO_PALANCA = .6;

export function crearEscena(lienzo) {
  const c = lienzo.getContext('2d'), chispas = crearChispas();
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  let fondo = null, pintado = null, escala = 1, reloj = 0, giros = [], rebotes = [];

  /** `alfa` (0 a 1) es cuánto se avanzó hacia el siguiente paso de física. */
  function dibuja(mundo, alfa, dt, pistas = null) {
    const { nivel, estado } = mundo;
    if (nivel !== pintado) pinta(nivel);
    if (!calma.matches) reloj += dt;
    giros = nivel.palancas.map((_, i) => {
      const antes = giros[i] ?? GIRO_PALANCA;
      return antes + ((estado.palancas[i] ? -GIRO_PALANCA : GIRO_PALANCA) - antes) * .3;
    });

    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fondo, 0, 0);
    c.setTransform(escala, 0, 0, escala, 0, 0);
    nivel.vasos.forEach((v, i) => vaso(c, v, estado.vasos[i], reloj));
    rebotes = siguenTemblando(rebotes, dt);
    gelatinas(c, nivel, reloj, rebotes);
    mecanismos(c, mundo, alfa, giros, reloj);
    nivel.calcos.forEach(({ fruta, x, y }, i) => {
      if (!estado.calcos[i]) calco(c, fruta, x * T, y * T + Math.sin(reloj * 2.5 + i) * 3);
    });
    fruta(c, estado, 1, alfa, reloj);
    fruta(c, estado, 0, alfa, reloj);
    charcos(c, nivel, reloj);
    chispas.dibuja(c, dt);
    if (pistas) letreros(c, estado, pistas);
  }

  /** Ajusta la resolución al tamaño en pantalla y repinta el fondo. */
  function medir(mundo) {
    const ancho = lienzo.clientWidth || 960, densidad = Math.min(2.5, devicePixelRatio || 1);
    lienzo.width = Math.round(ancho * densidad);
    lienzo.height = Math.round(ancho * densidad / 1.6);
    pintado = null;
    dibuja(mundo, 1, 0);
  }

  function pinta(nivel) {
    escala = lienzo.width / (nivel.mapa[0].length * T);
    fondo = pintaFondo(nivel, lienzo.width, lienzo.height, escala);
    pintado = nivel; giros = []; rebotes = [];
  }

  return {
    dibuja, medir,
    limpia: chispas.limpia,
    tiembla(x, y) { if (!calma.matches) rebotes = [{ x, y, hace: 0 }, ...rebotes]; },
    salpica: (...datos) => { if (!calma.matches) chispas.salpica(...datos); },
  };
}

/** El nivel en chiquito, para elegirlo. */
export function miniatura(nivel, ancho) {
  const escala = ancho / (nivel.mapa[0].length * T);
  const lamina = pintaFondo(nivel, ancho, Math.round(ancho / 1.6), escala), c = lamina.getContext('2d');
  const mundo = crearMundo(nivel);
  nivel.vasos.forEach(v => vaso(c, v, 1, 0));
  gelatinas(c, nivel, 0, []);
  mecanismos(c, mundo, 1, nivel.palancas.map(() => GIRO_PALANCA));
  for (const i of [1, 0]) fruta(c, mundo.estado, i, 1, 1);
  charcos(c, nivel, 0);
  return lamina;
}

/** Letreros sobre cada fruta al empezar, hasta que se mueva: sus tres teclas, o quién la mueve si se juega en línea. */
function letreros(c, estado, pistas) {
  if (estado.fase !== 'juega' || estado.t > 6) return;
  c.globalAlpha = Math.min(1, 6 - estado.t);
  c.font = '800 13px Figtree,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  estado.frutas.forEach((f, i) => {
    if (!pistas[i] || f.zancada > .8) return;
    const solo = pistas[i].length === 1, ancho = solo ? c.measureText(pistas[i][0]).width + 14 : 19;
    pistas[i].forEach((letra, k) => {
      const x = f.x * T + (solo ? 0 : (k - 1) * 21), y = f.y * T - (k === 1 ? 82 : 64);
      bloque(c, x - ancho / 2, y - 8, ancho, 19, 5, VINO);
      bloque(c, x - ancho / 2, y - 10, ancho, 19, 5, '#fff');
      c.fillStyle = '#3b0c2b'; c.fillText(letra, x, y);
    });
  });
  c.globalAlpha = 1;
}
