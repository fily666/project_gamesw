// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que dice el inicio, la tienda, los premios y los amigos.
import { conEspacio } from '../interfaz/nodos.js';

/** Qué pasó y qué se puede hacer, según lo que respondió la cuenta. */
const FALLAS = {
  'sin-red': 'No hay conexión. Revisa tu internet y vuelve a intentar.',
  'sin-cuentas': 'Las cuentas todavía no están encendidas en este juego.',
  sesion: 'Tu sesión se cerró. Entra otra vez con tu ID y tu clave.',
  nombre: 'Escribe un nombre con letras o números.',
  clave: 'La clave debe tener al menos 6 letras o números.',
  acepta: 'Para crear la cuenta tienes que aceptar los Términos y la Política de privacidad.',
  avatar: 'Esa pieza todavía no es tuya.',
  espera: 'Fueron muchos intentos seguidos. Espera unos minutos.',
  'no-coincide': 'El ID y la clave no coinciden. Revísalos.',
  llena: 'Ya tienes toda la energía.',
  'ya-la-tienes': 'Esa pieza ya es tuya.',
  'sin-monedas': 'No te alcanzan las monedas. Gana partidas o cobra tus misiones.',
  'ya-cobrado': 'Eso ya lo cobraste.',
  'no-existe': 'No hay nadie con ese ID. Revisa los 8 números.',
  'eres-tu': 'Ese es tu ID. Pásaselo a tus amigos para que te agreguen.',
  bloqueado: 'Tienes bloqueada a esa persona. Puedes desbloquearla al final de tu lista.',
  muchos: 'Llegaste al límite de 200 amigos.',
  'no-son-amigos': 'Esa persona ya no está en tu lista de amigos.',
};
export const falla = error => FALLAS[error?.codigo ?? error] ?? 'Algo no salió bien. Vuelve a intentar.';

export const MISIONES = {
  ganadas: meta => `Gana ${meta} partidas`,
  calcos: meta => `Junta ${meta} calcomanías`,
  juntos: () => 'Gana con alguien en otro dispositivo',
  vasos: meta => `Consigue ${meta} vasos`,
  segundos: meta => `Juega ${meta / 60} minutos`,
  perfectas: () => 'Saca los 3 vasos en un nivel',
};

/** Hace cuánto se vio a alguien o llegó un mensaje. */
export function haceCuanto(segundos) {
  const m = Math.floor(segundos / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (m < 1) return 'ahora';
  if (h < 1) return `hace ${m} min`;
  if (d < 1) return `hace ${h} h`;
  return d === 1 ? 'ayer' : `hace ${d} días`;
}

export const FRASES_CHARLA = ['¿Jugamos?', '¡Listo!', 'Espérame un momento', '¡Qué buena partida!', 'Ahora no puedo', '¡Otra!'];

export const tarjeta = ({ nombre, id }) => ({
  texto: `Soy ${nombre} en Limón y Mora. Agrégame con mi ID ${conEspacio(id)}:`,
  enlace: `${location.origin}${location.pathname}?amigo=${id}`,
});
