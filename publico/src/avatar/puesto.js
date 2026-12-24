// © 2026 FilyRincon. Todos los derechos reservados.
// El gorro y las gafas del avatar, listos para dibujarlos sobre las frutas del juego.
import { avatarBueno } from './catalogo.js';
import { dibujaPuesto } from './dibujo.js';

const LADO = 360, hechos = new Map();

/** Se pinta una vez en su propio lienzo: dibujar el SVG en cada cuadro es lento. Mientras carga está vacío. */
function pieza(capa, cual) {
  if (!cual) return null;
  const clave = `${capa}:${cual}`;
  if (!hechos.has(clave)) {
    const lienzo = document.createElement('canvas'), img = new Image();
    lienzo.width = lienzo.height = LADO;
    img.onload = () => lienzo.getContext('2d').drawImage(img, 0, 0, LADO, LADO);
    img.src = dibujaPuesto(capa, cual);
    hechos.set(clave, lienzo);
  }
  return hechos.get(clave);
}

export function loQueLleva(avatar) {
  const cual = avatarBueno(avatar);
  return { gorro: pieza('gorro', cual.gorro), gafas: pieza('gafas', cual.gafas), cual };
}
