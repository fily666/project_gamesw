// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que se guarda en el navegador. Si no deja guardar (modo privado), se recuerda mientras la página esté abierta.
const memoria = new Map();

export function lee(clave) {
  if (memoria.has(clave)) return structuredClone(memoria.get(clave));
  try { return JSON.parse(localStorage.getItem(clave)); } catch { return null; }
}
export function guarda(clave, valor) {
  try {
    if (valor === null) localStorage.removeItem(clave); else localStorage.setItem(clave, JSON.stringify(valor));
    memoria.delete(clave);
  } catch { memoria.set(clave, structuredClone(valor)); }
}
