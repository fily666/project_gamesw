// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que se mueve solo: barcas, galletas que se rompen, moscas y la marea de espuma. Todo sale del tiempo que lleva el tramo
// (`estado.tt`), así que no hay que guardar dónde va cada cosa y en línea los dos lados lo ven igual.
import { DT, FRUTA, GALLETA, MOSCA } from './constantes.js';
import { casilla, rectFruta, solidos } from './colisiones.js';

const NADA = [];

/** De 0 a 1 y de vuelta, con una pausa en cada punta. */
function vaiven(t, { dura, para = 0, fase = 0 }) {
  const u = (t + fase) % (2 * (dura + para));
  if (u < dura) return u / dura;
  if (u < dura + para) return 1;
  return u < 2 * dura + para ? 1 - (u - dura - para) / dura : 0;
}
const enCamino = (o, t) => { const p = vaiven(t, o); return { x: o.x + (o.dx ?? 0) * p, y: o.y + (o.dy ?? 0) * p }; };

/** Dónde va una barca en el momento `t`: `x` es su borde izquierdo y `y` donde se pisa. */
export const barcaEn = enCamino;
export const moscaEn = enCamino;
export const galletaEntera = g => g < GALLETA.aguanta;

const encimaDe = (f, x, ancho) => f.x + FRUTA.medio > x && f.x - FRUTA.medio < x + ancho;

/** Lleva a quien vaya montado. */
export function mueveBarcas({ nivel, estado }) {
  for (const b of nivel.barcas ?? NADA) {
    const antes = barcaEn(b, Math.max(0, estado.tt - DT)), ahora = barcaEn(b, estado.tt);
    if (antes.x === ahora.x && antes.y === ahora.y) continue;
    for (const f of estado.frutas) {
      if (!f.suelo || Math.abs(f.y - antes.y) > .02 || !encimaDe(f, antes.x, b.ancho)) continue;
      const x = f.x + ahora.x - antes.x;
      if (!solidos({ nivel, estado }, rectFruta(f.x, ahora.y)).length) f.y = ahora.y;
      if (!solidos({ nivel, estado }, rectFruta(x, f.y)).length) f.x = x;
    }
  }
}

/** La tabla, barca o galleta más alta que cruzan los pies al bajar de `f.y` a `hasta`, o null. */
export function tablaBajo({ nivel, estado }, f, hasta) {
  let mejor = null;
  const prueba = y => { if (y >= f.y - .001 && y <= hasta && (mejor === null || y < mejor)) mejor = y; };
  for (let y = Math.ceil(f.y - .001); y <= hasta; y++) {
    for (let x = Math.floor(f.x - FRUTA.medio + .001); x <= Math.floor(f.x + FRUTA.medio - .001); x++) if (casilla(nivel, x, y) === '=') prueba(y);
  }
  for (const b of nivel.barcas ?? NADA) { const { x, y } = barcaEn(b, estado.tt); if (encimaDe(f, x, b.ancho)) prueba(y); }
  (nivel.galletas ?? NADA).forEach((g, i) => { if (galletaEntera(estado.galletas[i]) && encimaDe(f, g.x, g.ancho)) prueba(g.y); });
  return mejor;
}

/** Al pisarlas empiezan a quebrarse; después de un rato vuelven a su lugar. */
export function rompeGalletas({ nivel, estado }, eventos) {
  (nivel.galletas ?? NADA).forEach((g, i) => {
    const lleva = estado.galletas[i];
    if (lleva > 0) {
      estado.galletas[i] = lleva + DT > GALLETA.vuelve ? 0 : lleva + DT;
      if (galletaEntera(lleva) && !galletaEntera(estado.galletas[i])) eventos.push({ tipo: 'quiebra', x: g.x + g.ancho / 2, y: g.y });
    } else if (estado.frutas.some(f => f.suelo && Math.abs(f.y - g.y) < .02 && encimaDe(f, g.x, g.ancho))) {
      estado.galletas[i] = DT;
      eventos.push({ tipo: 'cruje' });
    }
  });
}

/** Hasta dónde va la espuma que sube. */
export const alturaDeMarea = ({ y, sube, espera, hasta }, t) => Math.max(hasta, y - Math.max(0, t - espera) * sube);

/** Lo que arruina a la fruta: 'mosca', 'marea' o null. */
export function peligroPara({ nivel, estado }, f) {
  if (nivel.marea && f.y > alturaDeMarea(nivel.marea, estado.tt) + .1) return 'marea';
  const cy = f.y - FRUTA.alto / 2;
  const toca = (nivel.moscas ?? NADA).some(m => {
    const { x, y } = moscaEn(m, estado.tt);
    return Math.abs(f.x - x) < FRUTA.medio + MOSCA.medio - .1 && Math.abs(cy - y) < FRUTA.alto / 2 + MOSCA.alto - .1;
  });
  return toca ? 'mosca' : null;
}
