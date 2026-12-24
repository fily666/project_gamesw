// © 2026 FilyRincon. Todos los derechos reservados.
// De qué se juega en línea. `cupo` es cuántas personas caben en la sala y `minimo` cuántas hacen falta para empezar.
export const MODOS = {
  pareja: { cupo: 2, minimo: 2, nombre: 'En pareja' },
  trio: { cupo: 3, minimo: 2, nombre: 'De a tres' },
  grupo: { cupo: 4, minimo: 2, nombre: 'En grupo' },
  carrera: { cupo: 4, minimo: 4, nombre: 'Carrera' },
};
export const modoBueno = modo => Object.hasOwn(MODOS, modo ?? '') ? modo : 'pareja';
/** En la carrera los puestos 0 y 1 van contra el 2 y el 3. */
export const equipoDe = puesto => puesto >> 1;
