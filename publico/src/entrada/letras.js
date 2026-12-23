// Lo que escriben las teclas en pantalla cuando se pone el nombre.
const TILDE = '\u0301', VOCAL = /^[aeiou]$/i;

/** La primera letra de cada palabra va en mayúscula. «´» sirve antes o después de la vocal, y otra vez la quita. */
export function conTecla(texto, tecla, largo) {
  const letras = [...texto], ultima = letras.at(-1) ?? '';
  if (tecla === '⌫') return letras.slice(0, -1).join('');
  if (tecla === '´') {
    if (ultima === '´') return letras.slice(0, -1).join('');
    const [base, tilde] = [...ultima.normalize('NFD')];
    if (VOCAL.test(base ?? '')) return letras.slice(0, -1).join('') + (tilde === TILDE ? base : (base + TILDE).normalize('NFC'));
    return letras.length < largo ? texto + '´' : texto;
  }
  const espera = ultima === '´', antes = espera ? letras.slice(0, -1).join('') : texto;
  if ([...antes].length >= largo) return texto;
  const letra = !antes || antes.endsWith(' ') ? tecla : tecla.toLowerCase();
  return antes + (espera && VOCAL.test(letra) ? (letra + TILDE).normalize('NFC') : letra);
}
