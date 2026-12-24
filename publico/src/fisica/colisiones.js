// © 2026 FilyRincon. Todos los derechos reservados.
// Todo cuerpo es un rectángulo { x0, x1, y0, y1 }. y0 es arriba.
import { ASCENSOR, CAJA, FRUTA, HONDURA_ASCENSOR, HONDURA_CHARCO, PERSIANA } from './constantes.js';

const ROCE = 1e-4;

export const toca = (a, b) =>
  a.x0 < b.x1 - ROCE && a.x1 > b.x0 + ROCE && a.y0 < b.y1 - ROCE && a.y1 > b.y0 + ROCE;

export const casilla = (nivel, x, y) => (nivel.mapa[y] || '')[x] || '#';
/** `=` es una tabla delgada: se atraviesa desde abajo y solo sostiene al caer. Ver `tablaBajo`. */
export const esSolida = letra => letra !== '.' && letra !== '=';
export const hondura = letra => letra === '#' || letra === 'G' ? 0 : letra === '_' ? HONDURA_ASCENSOR : HONDURA_CHARCO;

export const rectFruta = (x, y) => ({ x0: x - FRUTA.medio, x1: x + FRUTA.medio, y0: y - FRUTA.alto, y1: y });
export const rectCaja = (x, y) => ({ x0: x - CAJA.medio, x1: x + CAJA.medio, y0: y - CAJA.alto, y1: y });

export function rectPersiana({ nivel, estado }, i) {
  const { x, y, alto } = nivel.persianas[i];
  const largo = Math.max(PERSIANA.minimo, alto * (1 - estado.persianas[i]));
  return { x0: x - PERSIANA.medio, x1: x + PERSIANA.medio, y0: y, y1: y + largo };
}

export function rectAscensor({ nivel, estado }, i) {
  const { x0, x1 } = nivel.ascensores[i], { y } = estado.ascensores[i];
  return { x0: x0 + .02, x1: x1 - .02, y0: y, y1: y + ASCENSOR.grosor };
}

/** Todo lo sólido que toca `rect`. `sinCaja` es el índice de una caja que no cuenta. */
export function solidos(mundo, rect, sinCaja = -1) {
  const { nivel, estado } = mundo, hay = [];
  for (let y = Math.floor(rect.y0); y <= Math.floor(rect.y1); y++) {
    for (let x = Math.floor(rect.x0); x <= Math.floor(rect.x1); x++) {
      const letra = casilla(nivel, x, y);
      if (esSolida(letra)) hay.push({ x0: x, x1: x + 1, y0: y + hondura(letra), y1: y + 1 });
    }
  }
  estado.persianas.forEach((_, i) => hay.push(rectPersiana(mundo, i)));
  estado.ascensores.forEach((_, i) => hay.push(rectAscensor(mundo, i)));
  estado.cajas.forEach((caja, i) => {
    if (i !== sinCaja) hay.push({ ...rectCaja(caja.x, caja.y), caja: i });
  });
  return hay.filter(s => toca(rect, s));
}
