// Quien juega en este navegador: su nombre y sus estadísticas. No salen de aquí, salvo el nombre,
// que ve la otra persona cuando juegan en dos dispositivos.
import { leeMejor } from './guardado.js';
import { NIVELES } from './niveles/index.js';

export const LARGO_NOMBRE = 14;
const CLAVE = 'limon-y-mora:perfil';
const CONTADORES = ['segundos', 'ganadas', 'perdidas', 'maximo'];
let copia = null;               // solo se usa si el navegador no deja guardar

/** Letras, números y unos pocos signos. También limpia el nombre que llega del otro dispositivo. */
export function limpiaNombre(texto) {
  if (typeof texto !== 'string') return '';
  const limpio = texto.normalize('NFC').replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/ +/g, ' ').trim();
  return [...limpio].slice(0, LARGO_NOMBRE).join('').trim();
}

/** Quien ya jugaba antes de que hubiera perfil empieza con lo que consta en sus mejores partidas. */
function deAntes() {
  const ganados = NIVELES.map(n => ({ id: n.id, mejor: leeMejor(n.id) })).filter(n => n.mejor?.n > 0);
  return {
    nombre: '', ganadas: ganados.length, perdidas: 0,
    segundos: ganados.reduce((suma, n) => suma + (n.mejor.t || 0), 0),
    maximo: Math.max(0, ...ganados.map(n => n.id)),
  };
}

export function leePerfil() {
  let guardado = copia;
  try { guardado ??= JSON.parse(localStorage.getItem(CLAVE)); } catch { /* modo privado o dato dañado */ }
  if (!guardado || typeof guardado !== 'object') return deAntes();
  const perfil = { nombre: limpiaNombre(guardado.nombre) };
  for (const c of CONTADORES) perfil[c] = guardado[c] > 0 ? Number(guardado[c]) : 0;
  return perfil;
}

function guarda(perfil) {
  try { localStorage.setItem(CLAVE, JSON.stringify(perfil)); copia = null; } catch { copia = perfil; }
}

/** Devuelve el nombre como quedó, o vacío si no servía y no se cambió. */
export function cambiaNombre(texto) {
  const nombre = limpiaNombre(texto);
  if (nombre) guarda({ ...leePerfil(), nombre });
  return nombre;
}

/** Suma a las estadísticas. `nivel` es el que se está jugando: solo cuenta si es el más alto. */
export function anota({ segundos = 0, ganadas = 0, perdidas = 0, nivel = 0 }) {
  const p = leePerfil();
  guarda({
    ...p, segundos: p.segundos + segundos, ganadas: p.ganadas + ganadas, perdidas: p.perdidas + perdidas,
    maximo: Math.max(p.maximo, nivel),
  });
}
