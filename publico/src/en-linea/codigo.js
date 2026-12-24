// © 2026 FilyRincon. Todos los derechos reservados.
// El código de una sala. Sin vocales, para que no salgan palabras, y sin 0/O ni 1/I/L, que se confunden al dictarlas.
export const LETRAS = 'BCDFGHJKMNPQRSTVWXYZ23456789';
const LARGO = 4;

export const limpiaCodigo = texto => [...String(texto).toUpperCase()].filter(l => LETRAS.includes(l)).slice(0, LARGO).join('');
export const codigoCompleto = codigo => codigo.length === LARGO;
export const azar = cuantos => [...crypto.getRandomValues(new Uint32Array(cuantos))];
export const codigoNuevo = () => azar(LARGO).map(n => LETRAS[n % LETRAS.length]).join('');
