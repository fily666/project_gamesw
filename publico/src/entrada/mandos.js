// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que cada fruta tiene presionado. Teclado y pantalla táctil escriben aquí; la física lo lee.
export const mandos = Array.from({ length: 4 }, () => ({ izq: false, der: false, salta: false }));

export function sueltaTodo() {
  for (const m of mandos) m.izq = m.der = m.salta = false;
}
