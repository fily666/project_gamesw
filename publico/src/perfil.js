// © 2026 FilyRincon. Todos los derechos reservados.
// Quien juega sin cuenta: su nombre, su avatar y sus estadísticas, solo en este navegador. Con cuenta manda cuenta/cuenta.js.
import { AVATAR, avatarBueno } from './avatar/catalogo.js';
import { guarda, lee } from './cuenta/almacen.js';
import { leeMejores } from './guardado.js';

export const LARGO_NOMBRE = 14;
const CLAVE = 'limon-y-mora:perfil';
const CONTADORES = ['segundos', 'ganadas', 'perdidas', 'maximo'];

/** Letras, números y unos pocos signos. También limpia el nombre que llega del otro dispositivo. */
export function limpiaNombre(texto) {
  if (typeof texto !== 'string') return '';
  const limpio = texto.normalize('NFC').replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/ +/g, ' ').trim();
  return [...limpio].slice(0, LARGO_NOMBRE).join('').trim();
}

/** Quien ya jugaba antes de que hubiera perfil empieza con lo que consta en sus mejores partidas. */
function deAntes() {
  const ganados = Object.entries(leeMejores());
  return {
    nombre: '', avatar: AVATAR, invitado: false, ganadas: ganados.length, perdidas: 0,
    segundos: ganados.reduce((suma, [, { t }]) => suma + t, 0),
    maximo: Math.max(0, ...ganados.map(([id]) => Number(id)).filter(id => id <= 200)),
  };
}

export function leePerfil() {
  const guardado = lee(CLAVE);
  if (!guardado || typeof guardado !== 'object') return deAntes();
  // `invitado`: ya dijo que prefiere jugar sin inscribirse.
  const perfil = { nombre: limpiaNombre(guardado.nombre), avatar: avatarBueno(guardado.avatar), invitado: guardado.invitado === true };
  for (const c of CONTADORES) perfil[c] = guardado[c] > 0 ? Number(guardado[c]) : 0;
  return perfil;
}
export const borraPerfil = () => guarda(CLAVE, null);

/** Cambia `nombre`, `avatar` o `invitado` sin tocar las estadísticas. Un nombre vacío no borra el que había. */
export function cambiaPerfil({ nombre = '', ...otros }) {
  const antes = leePerfil();
  guarda(CLAVE, { ...antes, ...otros, nombre: limpiaNombre(nombre) || antes.nombre });
}

/** Suma a las estadísticas. `nivel` es el que se está jugando: solo cuenta si es el más alto. */
export function anota({ segundos = 0, ganadas = 0, perdidas = 0, nivel = 0 }) {
  const p = leePerfil();
  guarda(CLAVE, {
    ...p, segundos: p.segundos + segundos, ganadas: p.ganadas + ganadas, perdidas: p.perdidas + perdidas,
    maximo: Math.max(p.maximo, nivel),
  });
}
