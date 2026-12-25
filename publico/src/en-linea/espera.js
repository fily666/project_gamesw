// © 2026 FilyRincon. Todos los derechos reservados.
// Cuándo entran los bots mientras se busca gente. Todo en segundos desde que empezó la búsqueda.
export const AVISA = 20;              // se dice que todavía no hay nadie más
const ENTRA = 40;                     // entran si no hay nadie más buscando
const CON_GENTE = 60;                 // lo mismo, si ya hay alguien esperando y solo falta que se complete
const MARGEN = 4;                     // lo que se corre ese plazo, para arriba o para abajo: así no es siempre igual
const PACIENCIA = 4;                  // lo que se espera una respuesta que viene en camino: puede traer una sala de verdad

/** `esperan` cuenta a quien busca aquí. `suerte`, de 0 a 1, se sortea una vez por búsqueda: durante toda la espera es la misma. */
export const plazo = (esperan, suerte) => (esperan > 1 ? CON_GENTE : ENTRA) + (suerte * 2 - 1) * MARGEN;

/**
 * Si a los `van` segundos ya entran. Con la pestaña `oculta` se sigue buscando y entran al volver.
 * `callada` es cuánto hace que se preguntó sin que respondan; no se pasa si no hay nada que esperar.
 */
export const tocaConBots = ({ van, esperan, suerte, oculta = false, callada = Infinity }) => !oculta && van >= plazo(esperan, suerte) && callada >= PACIENCIA;
