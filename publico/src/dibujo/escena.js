// © 2026 FilyRincon. Todos los derechos reservados.
// Junta todos los dibujos en el orden correcto. Lee el mundo, nunca lo cambia.
import { DT } from '../fisica/constantes.js';
import { crearMundo, tramoDe } from '../fisica/mundo.js';
import { loQueLleva } from '../avatar/puesto.js';
import { ASPECTO, crearCamara } from './camara.js';
import { burbuja } from './burbuja.js';
import { charcos } from './charcos.js';
import { crearChispas } from './chispas.js';
import { pintaFondo } from './fondo.js';
import { aparta, fruta, pies } from './frutas.js';
import { gelatinas, siguenTemblando } from './gelatina.js';
import { mecanismos } from './mecanismos.js';
import { COLOR_DE, dibujaPitillo, flecha, marea, moscas, moviles } from './moviles.js';
import { calco, vaso } from './objetos.js';
import { bloque, T, VINO } from './pincel.js';
import { crearTerreno } from './terreno.js';

const GIRO_PALANCA = .6, CERCA = 26;

export function crearEscena(lienzo) {
  const c = lienzo.getContext('2d'), chispas = crearChispas(), camara = crearCamara();
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  let terreno = null, pintado = null, reloj = 0, giros = [], rebotes = [], sacude = 0, tramoVisto = null;
  let lleva = [], dichos = [];                   // lo puesto en cada fruta y lo que acaba de decir
  let infladas = [];                             // la burbuja de cada fruta en el cuadro anterior: { n, baja }

  /**
   * `alfa` (0 a 1) es cuánto se avanzó hacia el siguiente paso de física. `yo` es la fruta que sigue la cámara, o null para
   * verlas a todas. `pistas` son los letreros del comienzo. `burbujas` dice, de 0 a 1, cuánto se ve la de cada fruta.
   */
  function dibuja(mundo, alfa, dt, { pistas = null, yo = null, burbujas = [] } = {}) {
    const { nivel, estado } = mundo;
    if (nivel !== pintado) pinta(nivel);
    if (!calma.matches) reloj += dt;
    const aqui = tramoDe(mundo);
    if (aqui !== tramoVisto) { giros = []; tramoVisto = aqui; }
    giros = aqui.palancas.map((p, i) => {
      const lado = p.volteada ? -GIRO_PALANCA : GIRO_PALANCA, antes = giros[i] ?? lado;
      return antes + ((estado.palancas[i] ? -lado : lado) - antes) * .3;
    });
    camara.sigue(mundo, yo, dt);
    sacude = Math.max(0, sacude - dt);

    const escala = lienzo.width / (camara.ancho * T), tiembla = sacude > 0 && !calma.matches ? Math.sin(sacude * 70) * sacude * 14 : 0;
    c.setTransform(escala, 0, 0, escala, -camara.x0 * T * escala + tiembla * escala, -camara.y0 * T * escala);
    terreno.dibuja(c, camara);
    rebotes = siguenTemblando(rebotes, dt);
    gelatinas(c, nivel, reloj, rebotes, camara.ve);
    // Al pasar por el pitillo se alcanza a ver el tramo que sigue, todavía quieto.
    if (estado.viaje > 0) tramo(crearMundo(nivel, { tramo: estado.tramo + 1 }).estado, 1, estado.calcos);
    tramo(estado, alfa, estado.calcos, giros);
    nivel.tramos?.forEach((_, n) => { if (n + 1 < nivel.tramos.length && Math.abs(n - estado.tramo) < 2) dibujaPitillo(c, nivel, n, camara.ve, estado.viaje > 0 && n === estado.tramo); });
    for (let i = estado.frutas.length - 1; i >= 0; i--) if (i !== yo && !(burbujas[i] > 0)) fruta(c, estado, i, alfa, reloj, lleva[i], yo);
    if (yo !== null) fruta(c, estado, yo, alfa, reloj, lleva[yo], yo);    // la propia, encima de las demás
    const tt = estado.tt - (1 - alfa) * DT;
    moscas(c, aqui, tt, camara.ve);
    charcos(c, nivel, reloj, camara.ve);
    marea(c, aqui, tt, reloj, camara);
    // La que va en burbuja pasa por delante de todo: charcos, moscas y espuma.
    infladas = burbujas.map((n, i) => { const antes = infladas[i] ?? { n: 0, baja: false }; return { n, baja: n < antes.n || (n === antes.n && antes.baja) }; });
    infladas.forEach(({ n, baja }, i) => {
      if (!(n > 0) || i === yo || !estado.frutas[i] || estado.caida?.fruta === i) return;
      const { x, y } = pies(estado, i, alfa, yo);
      fruta(c, estado, i, alfa, reloj, lleva[i], yo);
      burbuja(c, x, y, n, reloj, { revienta: baja, quieta: calma.matches });
    });
    chispas.dibuja(c, dt);
    if (pistas) letreros(c, estado, pistas, yo, camara);
    dichos = dichos.filter(d => d && performance.now() < d.hasta);
    for (const d of dichos) bocadillo(c, estado, d, camara);
    quienNoSeVe(estado);

    function tramo(e, alfa, calcos, giros = null) {
      const este = tramoDe({ nivel, estado: e }), momento = e.tt - (1 - alfa) * DT, desde = este.desdeCalco ?? 0;
      este.vasos.forEach((v, i) => vaso(c, v, e.vasos[i], reloj));
      moviles(c, este, e, Math.max(0, momento), camara.ve);
      mecanismos(c, { nivel: este, estado: e }, alfa, giros ?? este.palancas.map(p => p.volteada ? -GIRO_PALANCA : GIRO_PALANCA), reloj, camara.ve);
      este.calcos.forEach(({ fruta, x, y }, i) => {
        if (!calcos[desde + i] && camara.ve(x, y)) calco(c, fruta, x * T, y * T + Math.sin(reloj * 2.5 + i) * 3);
      });
    }
  }

  /** Una flecha en el borde por cada compañera que quedó fuera de la pantalla. */
  function quienNoSeVe(estado) {
    if (estado.viaje > 0 || estado.susto > 0) return;
    const m = 1.4, { ancho, alto } = camara, tamaño = ancho / CERCA;
    estado.frutas.forEach((f, i) => {
      const x = f.x, y = f.y - .7;
      if (camara.ve(x, y, -.2)) return;
      const bx = Math.max(camara.x0 + m * tamaño, Math.min(camara.x0 + ancho - m * tamaño, x)), by = Math.max(camara.y0 + m * tamaño, Math.min(camara.y0 + alto - m * tamaño, y));
      flecha(c, bx, by, Math.atan2(y - by, x - bx), COLOR_DE[i], () => {
        c.translate(-f.x * T, -(f.y - .85) * T);
        fruta(c, { ...estado, caida: null }, i, 1, reloj, lleva[i]);
      });
    });
  }

  /** Ajusta la resolución al tamaño en pantalla y repinta el fondo. */
  function medir(mundo, quien) {
    const ancho = lienzo.clientWidth || 960, densidad = Math.min(2, devicePixelRatio || 1);
    lienzo.width = Math.round(ancho * densidad);
    lienzo.height = Math.round(ancho * densidad / ASPECTO);
    pintado = null;
    dibuja(mundo, 1, 0, quien);
  }

  function pinta(nivel) {
    terreno = crearTerreno(nivel, lienzo.width / (CERCA * T));
    pintado = nivel; rebotes = [];
  }

  return {
    dibuja, medir,
    /** El avatar de cada fruta, o null: sus gorros y gafas también salen en el juego. */
    viste(avatares) { lleva = avatares.map(a => a && loQueLleva(a)); },
    /** Una frase sobre la fruta de quien la dijo. */
    dice(fruta, texto) { dichos = [...dichos.filter(d => d.fruta !== fruta), { fruta, texto, hasta: performance.now() + 2600 }]; },
    limpia: chispas.limpia,
    sacude() { sacude = .35; },
    tiembla(x, y) { if (!calma.matches) rebotes = [{ x, y, hace: 0 }, ...rebotes]; },
    salpica: (...datos) => { if (!calma.matches) chispas.salpica(...datos); },
  };
}

/** El cuarto que le da el nombre al nivel, en chiquito, para elegirlo. */
export function miniatura({ portada: cuarto }, ancho) {
  const escala = ancho / (cuarto.mapa[0].length * T), lamina = pintaFondo(cuarto, escala), c = lamina.getContext('2d');
  const mundo = crearMundo(cuarto);
  cuarto.vasos.forEach(v => vaso(c, v, 1, 0));
  gelatinas(c, cuarto, 0, []);
  mecanismos(c, mundo, 1, cuarto.palancas.map(() => GIRO_PALANCA));
  for (const i of [1, 0]) fruta(c, mundo.estado, i, 1, 1);
  charcos(c, cuarto, 0);
  return lamina;
}

function bocadillo(c, estado, { fruta: i, texto }, camara) {
  if (estado.caida?.fruta === i || !estado.frutas[i]) return;
  const f = estado.frutas[i], x0 = camara.x0 * T, y0 = camara.y0 * T, ancho = camara.ancho * T, alto = camara.alto * T;
  c.font = '800 17px Figtree,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(texto).width + 24, x = f.x * T, y = Math.max(y0 + 20, Math.min(y0 + alto - 60, f.y * T - 88));
  const cx = Math.max(x0 + w / 2 + 6, Math.min(x0 + ancho - w / 2 - 6, x));
  c.fillStyle = '#fff';
  if (Math.abs(cx - x) < w / 2) { c.beginPath(); c.moveTo(x - 7, y + 12); c.lineTo(x + 7, y + 12); c.lineTo(x, y + 23); c.fill(); }
  bloque(c, cx - w / 2, y - 16, w, 31, 13, '#fff');
  c.fillStyle = '#3b0c2b'; c.fillText(texto, cx, y);
}

/** Letreros sobre cada fruta al empezar, hasta que se mueva: sus tres teclas, o quién la mueve si se juega en línea. */
function letreros(c, estado, pistas, yo, camara) {
  if (estado.fase !== 'juega' || estado.t > 6 || estado.viaje > 0) return;
  c.globalAlpha = Math.min(1, 6 - estado.t);
  c.font = '800 13px Figtree,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const nombres = [];
  estado.frutas.forEach((f, i) => {
    if (!pistas[i] || f.zancada > .8) return;
    const solo = pistas[i].length === 1, ancho = solo ? c.measureText(pistas[i][0]).width + 14 : 19;
    pistas[i].forEach((letra, k) => {
      // Las frutas que salen del mismo punto llevan su letrero más arriba, para que se lean todos.
      let x = f.x * T + aparta(estado, i, yo) + (solo ? 0 : (k - 1) * 21);
      let y = f.y * T - (k === 1 ? 82 : 64) - Math.floor(i / 2) * (solo ? 24 : 42);
      // Y un nombre largo no se sale por el borde, y sube si taparía el de al lado.
      if (solo) { if (camara.ve(f.x, f.y, 0)) x = Math.max(camara.x0 * T + ancho / 2 + 4, Math.min((camara.x0 + camara.ancho) * T - ancho / 2 - 4, x)); while (nombres.some(n => Math.abs(n.x - x) < (n.ancho + ancho) / 2 && Math.abs(n.y - y) < 21)) y -= 24; nombres.push({ x, y, ancho }); }
      bloque(c, x - ancho / 2, y - 8, ancho, 19, 5, VINO);
      bloque(c, x - ancho / 2, y - 10, ancho, 19, 5, '#fff');
      c.fillStyle = '#3b0c2b'; c.fillText(letra, x, y);
    });
  });
  c.globalAlpha = 1;
}
