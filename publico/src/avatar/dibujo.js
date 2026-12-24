// © 2026 FilyRincon. Todos los derechos reservados.
// Arma el avatar con sus capas. Sale como la dirección de una imagen, para usarla en cualquier parte.
import { FONDOS, GAFAS, GORROS, MARCOS } from './accesorios.js';
import { avatarBueno } from './catalogo.js';
import { FRUTAS, GESTOS, piernas } from './frutas.js';

/** Con medidas propias, porque algunos navegadores no dibujan en un lienzo un SVG que no las trae. */
function svg(caja, dibujo) {
  const [, , ancho, alto] = caja.split(' ');
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja}" width="${ancho * 6}" height="${alto * 6}">${dibujo}</svg>`)}`;
}
const recuerda = hace => { const hechos = new Map(); return a => {
  const bueno = avatarBueno(a), clave = Object.values(bueno).join();
  if (!hechos.has(clave)) hechos.set(clave, hace(bueno));
  return hechos.get(clave);
}; };

/** La fruta con lo que lleva puesto. El antifaz va debajo de los ojos; las gafas, encima. */
function cabeza({ fruta, gesto, gorro, gafas }) {
  const { cuerpo, arriba } = FRUTAS[fruta], cara = GESTOS[gesto], lentes = GAFAS[gafas] ?? '', detras = gorro === 'sombrilla' ? GORROS.sombrilla : '';
  return detras + (gorro ? '' : arriba) + cuerpo + `<g transform="translate(0 -1.5)">${gafas === 'antifaz' ? lentes + cara : cara + lentes}</g>` + (detras ? '' : GORROS[gorro] ?? '');
}

/** Como una calcomanía redonda. El gorro se sale un poco del borde. */
export const dibujaAvatar = recuerda(a => svg('-34 -36 68 68',
  `<clipPath id="r"><circle cy="1" r="28.5"/></clipPath><g clip-path="url(#r)">${FONDOS[a.fondo]}</g>${MARCOS[a.marco]}
   <clipPath id="b"><path d="M-34-36H34V1A28 28 0 0 1-34 1Z"/><circle cy="1" r="27"/></clipPath><g clip-path="url(#b)"><g transform="translate(0 8.5) scale(1.12)">${cabeza(a)}</g></g>`));

/** De cuerpo entero, sin fondo: la que atiende en el puesto. */
export const dibujaCuerpo = recuerda(a => svg('-28 -40 56 67', piernas(FRUTAS[a.fruta].pierna) + cabeza(a)));

/** Un accesorio solo, para ponérselo a la fruta del juego. */
export const dibujaPuesto = (capa, pieza) => svg('-30 -40 60 60', (capa === 'gorro' ? GORROS : GAFAS)[pieza] ?? '');

/** El avatar como imagen de la página. Sin `texto` es adorno: el nombre ya está escrito al lado. */
export function imagenAvatar(avatar, texto = '') {
  const img = new Image();
  img.src = dibujaAvatar(avatar); img.alt = texto; img.className = 'avatar'; img.draggable = false;
  return img;
}
