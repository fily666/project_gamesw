// © 2026 FilyRincon. Todos los derechos reservados.
import cuarto1 from './cuartos/cuarto-1.js';
import cuarto2 from './cuartos/cuarto-2.js';
import cuarto3 from './cuartos/cuarto-3.js';
import cuarto4 from './cuartos/cuarto-4.js';
import cuarto5 from './cuartos/cuarto-5.js';
import cuarto6 from './cuartos/cuarto-6.js';
import cuarto7 from './cuartos/cuarto-7.js';
import cuarto8 from './cuartos/cuarto-8.js';
import cuarto9 from './cuartos/cuarto-9.js';
import cuarto10 from './cuartos/cuarto-10.js';
import cuarto11 from './cuartos/cuarto-11.js';
import cuarto12 from './cuartos/cuarto-12.js';
import cuarto13 from './cuartos/cuarto-13.js';
import cuarto14 from './cuartos/cuarto-14.js';
import cuarto15 from './cuartos/cuarto-15.js';
import cuarto16 from './cuartos/cuarto-16.js';
import cuarto17 from './cuartos/cuarto-17.js';
import cuarto18 from './cuartos/cuarto-18.js';
import cuarto19 from './cuartos/cuarto-19.js';
import cuarto20 from './cuartos/cuarto-20.js';
import cuarto21 from './cuartos/cuarto-21.js';
import cuarto22 from './cuartos/cuarto-22.js';
import cuarto23 from './cuartos/cuarto-23.js';
import cuarto24 from './cuartos/cuarto-24.js';
import cuarto25 from './cuartos/cuarto-25.js';
import cuarto26 from './cuartos/cuarto-26.js';
import cuarto27 from './cuartos/cuarto-27.js';
import cuarto28 from './cuartos/cuarto-28.js';
import cuarto29 from './cuartos/cuarto-29.js';
import cuarto30 from './cuartos/cuarto-30.js';
import { armaCuarto, armaRecorrido, unir } from './armar.js';
import { MEDIDAS, MEDIDAS_PISTAS } from './medidas.js';
import { PISTAS as CARRERAS, viajeDe, viajeDePista } from './viajes.js';

export const CUARTOS = [
  cuarto1, cuarto2, cuarto3, cuarto4, cuarto5,
  cuarto6, cuarto7, cuarto8, cuarto9, cuarto10,
  cuarto11, cuarto12, cuarto13, cuarto14, cuarto15,
  cuarto16, cuarto17, cuarto18, cuarto19, cuarto20,
  cuarto21, cuarto22, cuarto23, cuarto24, cuarto25,
  cuarto26, cuarto27, cuarto28, cuarto29, cuarto30,
];

/** Los ids siguen después de los niveles cortos que hubo antes: así sus récords no se mezclan con los de estos. */
const DESDE = 100, DESDE_PISTAS = 200;

/** El mapa de un nivel es grande: se arma la primera vez que alguien lo mira y queda hecho. */
function perezoso(ficha, arma) {
  let hecho;
  for (const k of ['mapa', 'tramos', 'calcos']) Object.defineProperty(ficha, k, { enumerable: true, get: () => (hecho ??= arma())[k] });
  return ficha;
}

/** Une los tramos de una lista como la de viajes.js. */
export const armaViaje = (viaje, moscas = {}) => unir(viaje.map((t, k) => ({
  hacia: t.hacia, tramo: t.cuarto ? armaCuarto(CUARTOS[t.cuarto - 1], { gira: t.gira, moscas: moscas[k] }) : armaRecorrido(t),
})));

/** Un nivel nuevo, sin las medidas guardadas: lo usa herramientas/graba.js para buscarlas. */
export function creaNivel(n, { meta = 600, moscas, ...medidas } = {}) {
  const cuarto = CUARTOS[n - 1];
  return perezoso({ id: DESDE + n, numero: n, nombre: cuarto.nombre, metaSegundos: meta, decorado: cuarto.decorado, portada: cuarto },
    () => armaViaje(viajeDe(n, medidas), moscas));
}

export function creaPista(n, { meta = 300, moscas, ...medidas } = {}) {
  const { nombre, cuarto } = CARRERAS[n - 1], portada = CUARTOS[cuarto - 1];
  return perezoso({ id: DESDE_PISTAS + n, numero: n, nombre, metaSegundos: meta, decorado: portada.decorado, portada, carrera: true },
    () => armaViaje(viajeDePista(n, medidas), moscas));
}

// En el orden en que se juegan.
export const NIVELES = CUARTOS.map((_, i) => creaNivel(i + 1, MEDIDAS[i + 1]));

/** Las de la carrera de pareja contra pareja. */
export const PISTAS = CARRERAS.map((_, i) => creaPista(i + 1, MEDIDAS_PISTAS[i + 1]));

export const nivelDe = id => [...NIVELES, ...PISTAS].find(n => n.id === id);
/** El que sigue, o nada si este es el último. */
export const siguienteDe = nivel => NIVELES[NIVELES.indexOf(nivel) + 1];
