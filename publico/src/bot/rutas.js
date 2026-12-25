// © 2026 FilyRincon. Todos los derechos reservados.
// Las rutas que siguen los bots: por dónde se gana cada tramo, en tandas. Una tanda es lo que hace una fruta de corrido, entre un
// sitio donde puede quedarse quieta y otro. Los datos los escribe herramientas/rutas.js en rutas-datos.js, que pesa casi tanto como el
// juego: por eso va aparte y solo se descarga al jugar con un bot.
import { suelta } from './ensayo.js';

export const claveDe = nivel => `${nivel.carrera ? 'pista' : 'nivel'}-${nivel.numero}`;

/**
 * Las rutas de un nivel: { tramos: [{ tandas, listas }] }. `tandas` va en el orden en que se hacen y `listas[jugo]` son las de cada fruta.
 * De una tanda:
 *   i, o, k      qué jugo la hace, su lugar en `tandas` y su lugar en la lista de ese jugo
 *   sitios       [{ x, y, signo, asc? }] desde donde empieza hasta donde termina, con los pisos firmes de en medio
 *   tramitos     [{ de, a, teclas }] maneras de ir de un sitio a otro; de unos hay varias, porque una sola no sirve en todo momento
 *   dura         cuántos pasos tarda
 *   antes        la última tanda de la otra fruta que tiene que estar hecha. Con `cede`, saldría bien sin eso, pero la dejaría sin paso
 *   pasa         { x, y }: por ahí la otra ya pasó lo que había que sostenerle, aunque no haya llegado al final
 *   pide         señales que la otra tiene que estar sosteniendo
 *   con          la tanda de la otra que tiene que salir casi a la vez
 *   repite       termina donde ya se había pasado antes: verla ahí no prueba que la haya hecho. `vuelve`: termina donde empezó.
 *                `cruza`: en el camino pasa por donde va a terminar
 *   cerca        a cuántas casillas del final ya cuenta como llegada
 *   calcos       las calcomanías que recoge, contadas desde la primera del tramo
 *   cajas, palancas   lo que deja cambiado; `espera`, los pasos que puede tardar en darse un buen momento
 */
export function prepara(tramos) {
  return { tramos: tramos.map(lista => {
    const tandas = lista.map(([i, sitios, tramitos, dura, mas = {}], o) => ({
      i, o, dura,
      sitios: sitios.map(([x, y, signo = 0, asc]) => ({ x, y, signo, asc })),
      tramitos: tramitos.map(([de, a, teclas]) => ({ de, a, teclas: suelta(teclas) })),
      antes: mas.v ?? -1, cede: !!mas.c, pasa: mas.p ? { x: mas.p[0], y: mas.p[1] } : null, pide: mas.s ?? [], con: mas.j ?? -1,
      repite: !!mas.r, vuelve: !!mas.u, cruza: !!mas.x, calcos: mas.g ?? [], cajas: mas.b ?? [], palancas: mas.l ?? [], espera: mas.h ?? 0,
    }));
    const listas = [0, 1].map(j => tandas.filter(t => t.i === j));
    for (const l of listas) l.forEach((t, k) => {
      const [a] = t.sitios, b = t.sitios.at(-1), largo = Math.abs(a.x - b.x);
      t.k = k;
      t.cerca = t.vuelve || Math.abs(a.y - b.y) > 1 ? 1.1 : Math.max(.35, Math.min(1.1, largo / 2));
    });
    return { tandas, listas };
  }) };
}

/** Si una descarga falla, el navegador recuerda la falla y no vuelve a pedir esa dirección: al reintentar se le cambia un poco. */
let fallas = 0;
const trae = () => fallas ? import(`${new URL('./rutas-datos.js', import.meta.url).href}?${fallas}`) : import('./rutas-datos.js');

export async function cargaRutas(nivel) {
  const { RUTAS } = await trae().catch(falla => { fallas++; throw falla; }), suyas = RUTAS[claveDe(nivel)];
  if (!suyas) throw new Error(`No hay rutas de ${claveDe(nivel)}. Se hacen con: npm run rutas`);
  return prepara(suyas);
}
