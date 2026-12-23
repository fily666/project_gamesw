import nivel1 from './nivel-1.js';
import nivel2 from './nivel-2.js';
import nivel3 from './nivel-3.js';
import nivel4 from './nivel-4.js';
import nivel5 from './nivel-5.js';
import nivel6 from './nivel-6.js';
import nivel7 from './nivel-7.js';
import nivel8 from './nivel-8.js';
import nivel9 from './nivel-9.js';
import nivel10 from './nivel-10.js';
import nivel11 from './nivel-11.js';
import nivel12 from './nivel-12.js';
import nivel13 from './nivel-13.js';
import nivel14 from './nivel-14.js';
import nivel15 from './nivel-15.js';
import nivel16 from './nivel-16.js';
import nivel17 from './nivel-17.js';
import nivel18 from './nivel-18.js';
import nivel19 from './nivel-19.js';
import nivel20 from './nivel-20.js';
import nivel21 from './nivel-21.js';
import nivel22 from './nivel-22.js';
import nivel23 from './nivel-23.js';
import nivel24 from './nivel-24.js';
import nivel25 from './nivel-25.js';
import nivel26 from './nivel-26.js';
import nivel27 from './nivel-27.js';
import nivel28 from './nivel-28.js';
import nivel29 from './nivel-29.js';
import nivel30 from './nivel-30.js';

// En el orden en que se juegan.
export const NIVELES = [
  nivel1, nivel2, nivel3, nivel4, nivel5,
  nivel6, nivel7, nivel8, nivel9, nivel10,
  nivel11, nivel12, nivel13, nivel14, nivel15,
  nivel16, nivel17, nivel18, nivel19, nivel20,
  nivel21, nivel22, nivel23, nivel24, nivel25,
  nivel26, nivel27, nivel28, nivel29, nivel30,
];

export const nivelDe = id => NIVELES.find(n => n.id === id);
/** El que sigue, o nada si este es el último. */
export const siguienteDe = nivel => NIVELES[NIVELES.indexOf(nivel) + 1];
