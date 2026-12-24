// © 2026 FilyRincon. Todos los derechos reservados.
// El nivel entero no cabe en una sola lámina, así que se pinta por trozos: solo los que se ven, y se guardan los últimos.
import { ADORNOS } from './adornos.js';
import { mostradores, pared, pintaFondo } from './fondo.js';
import { T } from './pincel.js';

const TROZO = { ancho: 16, alto: 10 }, GUARDA = 18;
const BORDE = 1;                          // cada trozo pinta un poco de sus vecinos, para que no se note la unión
// En el papel de colgadura solo va lo que se ve bien en cualquier parte: ni repisas ni lámparas colgando de nada.
const SUELTOS = ['rodajas', 'nubes', 'lomas', 'picos', 'estrellas', 'planetas', 'mares', 'ciudad', 'confeti', 'globos', 'volcanes', 'luces', 'pinos', 'palmeras', 'cristales', 'carpas', 'norias', 'burbujas'];
const PROFUNDIDAD = .4;                   // el papel se mueve más despacio que lo de adelante

function lamina(ancho, alto, escala, pinta) {
  const l = document.createElement('canvas');
  l.width = Math.ceil(ancho * escala); l.height = Math.ceil(alto * escala);
  const c = l.getContext('2d');
  c.scale(escala, escala);
  pinta(c);
  return l;
}

/** `escala` son los puntos de pantalla por píxel de dibujo cuando se está cerca. */
export function crearTerreno(nivel, escala) {
  const trozos = new Map(), cuartos = new Map();
  const { decorado } = nivel;
  const papel = lamina(960, 600, Math.min(escala, 1.6), c => {
    pared(c, { ...decorado, pared: { ...decorado.pared, lisa: true } }, 960, 600);
    for (const nombre of SUELTOS) [decorado[nombre] ?? []].flat().forEach(adorno => ADORNOS[nombre]?.(c, { ...adorno, raiz: 600 }, decorado));
  });

  /** Lo último que se usó queda al final; lo más viejo se borra. */
  function deUltimos(mapa, clave, cuantos, crea) {
    const hay = mapa.get(clave) ?? crea();
    mapa.delete(clave); mapa.set(clave, hay);
    if (mapa.size > cuantos) mapa.delete(mapa.keys().next().value);
    return hay;
  }

  return {
    /** Todo lo que no se mueve, de atrás hacia adelante. El contexto ya mide en píxeles de dibujo del nivel. */
    dibuja(c, camara) {
      const { x0, y0, ancho, alto } = camara, X = x0 * T, Y = y0 * T;
      // De lado se repite, una de cada dos volteada para que los bordes empaten. De alto es uno solo: va del techo al piso del nivel.
      const alta = Math.max(600, alto * T * 1.2), ancha = alta * 1.6, px = X * (1 - PROFUNDIDAD);
      const py = Y - (alta - alto * T) * Math.max(0, Math.min(1, y0 / Math.max(1, nivel.mapa.length - alto)));
      for (let i = Math.floor((X - px) / ancha); px + i * ancha < X + ancho * T; i++) {
        c.save(); c.translate(px + i * ancha, py);
        if (i & 1) { c.translate(ancha, 0); c.scale(-1, 1); }
        c.drawImage(papel, 0, 0, ancha, alta); c.restore();
      }
      const { ancho: w, alto: h } = TROZO;
      for (let cx = Math.floor(x0 / w); cx * w < x0 + ancho; cx++) {
        for (let cy = Math.floor(y0 / h); cy * h < y0 + alto; cy++) {
          const X = cx * w * T - BORDE, Y = cy * h * T - BORDE, W = w * T + 2 * BORDE, H = h * T + 2 * BORDE;
          const trozo = deUltimos(trozos, `${cx},${cy}`, GUARDA, () => lamina(W, H, escala, l => {
            l.translate(-X, -Y);
            mostradores(l, nivel, decorado, { x0: cx * w - 1, x1: cx * w + w + 1, y0: cy * h - 1, y1: cy * h + h + 1 });
          }));
          c.drawImage(trozo, X, Y, W, H);
        }
      }
      nivel.tramos?.forEach((t, n) => {
        if (t.tipo !== 'cuarto') return;
        const { x, y, ancho: tw, alto: th } = t.cuadro;
        if (!camara.ve(x + tw / 2, y + th / 2, Math.max(tw, th) / 2)) return;
        c.drawImage(deUltimos(cuartos, n, 2, () => pintaFondo(t, escala * .85)), x * T, y * T, tw * T, th * T);
      });
    },
  };
}
