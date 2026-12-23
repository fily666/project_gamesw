import nivel1 from './nivel-1.js';
import nivel2 from './nivel-2.js';
import nivel3 from './nivel-3.js';
import nivel4 from './nivel-4.js';
import nivel5 from './nivel-5.js';

// En el orden en que se juegan.
export const NIVELES = [nivel1, nivel2, nivel3, nivel4, nivel5];

export const nivelDe = id => NIVELES.find(n => n.id === id);
/** El que sigue, o nada si este es el último. */
export const siguienteDe = nivel => NIVELES[NIVELES.indexOf(nivel) + 1];
