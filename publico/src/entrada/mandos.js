// Lo que cada fruta tiene presionado. Teclado y pantalla táctil escriben aquí; la física lo lee.
export const mandos = [
  { izq: false, der: false, salta: false },
  { izq: false, der: false, salta: false },
];

export function sueltaTodo() {
  for (const m of mandos) m.izq = m.der = m.salta = false;
}
