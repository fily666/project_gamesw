// © 2026 FilyRincon. Todos los derechos reservados.
// Una sala de mentira: por fuera es igual a la de sala.js, pero las demás «personas» son bots y nada sale de este dispositivo.
import { escogeBots } from '../bot/personajes.js';
import { equipoDe, MODOS } from './modos.js';

/**
 * `partida()` es la que se está jugando: a ella le llegan las frases. En la carrera, los puestos 2 y 3 son la pareja rival.
 * `evita` son los nombres que ningún bot puede llevar.
 */
export function salaConBots({ modo, partida, suerte = Math.random, evita = [] }) {
  const { cupo } = MODOS[modo], puesto = Math.floor(suerte() * (modo === 'carrera' ? 2 : cupo));
  const libres = Array.from({ length: cupo }, (_, p) => p).filter(p => p !== puesto);
  const presentes = escogeBots(libres.length, suerte, evita).map(({ nombre, avatar }, i) => ({ puesto: libres[i], nombre, avatar, id: null }));
  return {
    puesto, modo, presentes, codigo: '', via: null, llegando: [],
    /** Los que mueven una fruta aquí: en la carrera, solo el de esta pareja. */
    juegan: presentes.filter(b => modo !== 'carrera' || equipoDe(b.puesto) === equipoDe(puesto)),
    quien: p => presentes.find(b => b.puesto === p) ?? { nombre: '', avatar: null, id: null },
    manda(m) { if (m.t === 'frase') partida().oye(m.n); },
    /** Si todavía estaba cargando, ya no empieza. */
    sale() { partida().detiene(); },
  };
}
