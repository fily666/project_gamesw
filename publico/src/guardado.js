// Mejor partida de cada nivel, en el navegador de cada quien.
const clave = id => `limon-y-mora:${id}`;

export function leeMejor(id) {
  try { return JSON.parse(localStorage.getItem(clave(id))); } catch { return null; }
}

/** Guarda la partida si supera a la anterior: primero cuentan los vasos y luego el tiempo. */
export function guardaMejor(id, vasos, segundos) {
  const antes = leeMejor(id);
  const supera = !antes || vasos > antes.n || (vasos === antes.n && segundos < antes.t);
  if (!supera) return { esRecord: false, mejor: antes };
  const mejor = { n: vasos, t: segundos };
  try { localStorage.setItem(clave(id), JSON.stringify(mejor)); } catch { /* modo privado */ }
  return { esRecord: true, mejor };
}
