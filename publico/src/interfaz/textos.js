// © 2026 FilyRincon. Todos los derechos reservados.
import { AVISA } from '../en-linea/espera.js';

export const NOMBRES = ['Limón', 'Mora', 'Naranja', 'Fresa'];

export const minutos = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/** El tiempo de las estadísticas: «45 s», «12 min», «1 h 24 min» o «130 h». */
export function cuantoTiempo(segundos) {
  const m = Math.floor(segundos / 60), h = Math.floor(m / 60);
  if (!m) return `${Math.floor(segundos)} s`;
  if (!h) return `${m} min`;
  return h < 100 ? `${h} h ${m % 60} min` : `${h} h`;
}

/* Los carteles. Los botones con lo que hace cada uno se agregan en main.js y en-linea/menu.js. */

export const ELIGE_NIVEL = { titulo: 'Elige el nivel' };
export const ELIGE_PISTA = { titulo: 'Elige la pista' };
export const A_MEDIAS = (nombre, tramo, total) => ({ titulo: nombre, texto: `La última vez llegaste a la parte ${tramo + 1} de ${total}.` });

/* Los modos de juego: [nombre, detalle]. */
export const AL_AZAR = {
  titulo: 'Juego al azar', texto: 'Te buscamos con quién jugar. ¿De a cuántos?',
  modos: {
    pareja: ['De a dos', 'Cada quien mueve una fruta.'],
    trio: ['De a tres', 'Entra Naranja a ayudar.'],
    grupo: ['De a cuatro', 'Las cuatro frutas juntas.'],
    carrera: ['Carrera 2 contra 2', 'Dos parejas en la misma pista. Gana la más rápida.'],
  },
};
export const CON_AMIGOS = {
  titulo: 'Con amigos', texto: 'Abres una sala y les pasas el código.',
  modos: {
    pareja: ['En pareja', 'Tú y otra persona.'],
    grupo: ['En grupo', 'Hasta cuatro. Empiezan cuando quieran.'],
    carrera: ['Carrera 2 contra 2', 'Dos parejas en la misma pista. Gana la más rápida.'],
  },
};

export const PAUSA = { titulo: 'En pausa', texto: 'La partida te espera donde la dejaste.' };
export const PAUSA_EN_CARRERA = { titulo: 'La carrera sigue', texto: 'El reloj no para para nadie.' };
/* `quien` es el nombre de la otra persona, o el de su fruta si no se sabe. */
export const pausaAjena = quien => ({ titulo: 'En pausa', texto: `${quien} puso pausa.` });

export const CON_CODIGO = { titulo: 'Entra a una sala', texto: 'Escribe el código que te pasaron.' };
export const CONECTANDO = { titulo: 'Conectando…', texto: 'Toma unos segundos.' };
export const SALA_ABIERTA = {
  pareja: { titulo: 'Tu sala está lista', texto: 'Pásale este código a la otra persona. Cuando entre, aparece aquí.' },
  grupo: { titulo: 'Tu sala está lista', texto: 'Pásales este código. Caben cuatro contándote a ti.' },
  carrera: { titulo: 'Tu sala está lista', texto: 'Pásales este código. Hacen falta cuatro: quien entre primero va contigo.' },
};
export const invitaste = quien => `Le avisamos a ${quien}. Cuando entre, aparece aquí.`;
export const invitacion = codigo => ({ titulo: 'Te invitaron a jugar', texto: 'Toca Entrar para ir a esta sala.', codigo });
export const buscando = codigo => ({ titulo: 'Esperando a la otra persona', texto: 'Revisa que el código sea este y pídele que tenga el juego abierto.', codigo });
export const enlazando = quien => ({ titulo: `Llegó ${quien}`, texto: 'Conectando los dos dispositivos…' });
export const listos = (yo, quien, tactil) => ({
  titulo: '¡Ya están las dos!',
  texto: `Tú mueves a ${NOMBRES[yo]}${tactil ? '' : ', con las flechas o con A, W y D'}${quien === NOMBRES[1 - yo] ? '' : `, y ${quien} mueve a ${NOMBRES[1 - yo]}`}. Cualquiera de los dos elige el nivel.`,
});
/** En una sala de varias personas: cuántas hay y qué falta. */
export const sonVarias = (hay, cupo, minimo) => hay < minimo
  ? { titulo: hay === minimo - 1 ? 'Falta una persona' : `Faltan ${minimo - hay} personas`, texto: 'Pásales el código para que entren.' }
  : hay < cupo ? { titulo: `Ya son ${hay}`, texto: 'Pueden empezar, o esperar a que entre alguien más.' } : { titulo: '¡Ya están todas!', texto: 'Cualquiera puede elegir.' };
export const PAREJAS = ['Una pareja', 'La otra pareja'];

/* Con gente desconocida */
export const BUSCANDO = { titulo: 'Buscando con quién jugar' };
/** `esperan` cuenta a quien busca aquí, o es 0 si no se sabe o si la gente está en otro modo. No dice que falten personas: puede no llegar ninguna. */
export const cuantasBuscan = (esperan, cupo, segundos) => esperan > 1 ? `Ya hay ${esperan} de ${cupo}. ${cupo - esperan === 1 ? 'Falta' : 'Faltan'} ${cupo - esperan}.`
  : segundos < AVISA ? 'Esto puede tardar un poco.' : `${esperan ? 'Todavía no hay nadie más buscando. ' : ''}Espera un momento: la partida empieza sola.`;
/** Es el mismo con personas y con bots, así que no puede decir que son personas. */
export const ENCONTRAMOS = { titulo: '¡A jugar!', texto: 'La partida empieza sola.' };
export const NO_LLEGO = 'Alguien no alcanzó a entrar. Buscamos otra vez.';
export const SIN_GENTE = { titulo: 'Quedaste sin compañía', texto: 'Las demás personas salieron de la sala.' };

export const SIN_RUTAS = { titulo: 'No se pudo empezar la partida', texto: 'Revisa tu internet y vuelve a intentar.' };

export const PAREJA_CAIDA = quien => ({ titulo: `Se perdió el contacto con ${quien}`, texto: 'Si no vuelve en unos segundos, termina la carrera.' });

/* Se publicó una versión y alguien tenía el juego abierto desde antes. */
export const HAY_NUEVA = { titulo: 'Hay una versión nueva del juego', texto: 'Recarga la página para poder jugar con esta persona.' };
export const versionVieja = quien => ({ titulo: `${quien} tiene una versión anterior del juego`, texto: 'Pídele que recargue la página. Al volver a entrar, aparece aquí.' });

export const VOLVIO = { titulo: 'Volvió la conexión', texto: 'La partida sigue donde quedó.' };
export const seFue = (quien, codigo) => ({
  titulo: `Se perdió el contacto con ${quien}`,
  texto: 'Si vuelve a entrar con este código, pueden seguir.', codigo,
});
export const esperaA = quien => `Esperando a ${quien}…`;

export const ERRORES = {
  corto: 'El código tiene 4 letras o números.',
  llena: 'Esa sala ya está llena. Si la abriste en otra ventana, ciérrala y vuelve a entrar.',
  'sin-red': 'No se pudo conectar. Revisa tu internet y vuelve a intentar.',
  'sin-configurar': 'Falta conectar Supabase: llena el archivo .env y reinicia el juego.',
};

const LIQUIDO = { J: 'el jabón', L: 'el jugo de limón', M: 'el jugo de mora' };

/** Por qué volvieron al inicio de la parte. Se lee mientras se sigue jugando, así que es corto. */
export function porQueCayo({ fruta, letra }) {
  const quien = NOMBRES[fruta];
  if (letra === 'mosca') return `A ${quien} le dio una mosca.`;
  if (letra === 'marea') return `A ${quien} la alcanzó la espuma.`;
  return `${quien} pisó ${LIQUIDO[letra]}.`;
}
export const parte = (n, total) => `Parte ${n + 1} de ${total}`;

/** Lo que se le puede decir a la otra persona sin dejar de jugar. Viaja el número, así que solo se agregan al final. */
export const FRASES = ['¡Ven!', '¡Espérame!', '¡Salta!', 'Súbete', '¡Bien!', 'Perdón'];

/** Lo que dejó la partida: `resultado` es { premio } o { falla }, o null si juega sin cuenta. */
export function lineaPremio(resultado, apagada) {
  if (!resultado && apagada) return { texto: '' };
  if (!resultado) return { texto: 'Con tu cuenta ganarías monedas por esto.' };
  const { premio, falla } = resultado;
  if (falla === 'sesion') return { texto: 'Tu sesión se cerró. Entra de nuevo y esta partida se guarda.' };
  if (falla === 'vieja') return { texto: 'Tu avance quedó guardado. Las monedas llegan cuando terminemos de actualizar el juego.' };
  if (falla) return { texto: falla === 'sin-red' ? 'Sin conexión. Tu avance quedó guardado y las monedas llegan cuando vuelva.' : 'Tu avance quedó guardado. Las monedas llegan en unos minutos.' };
  if (!premio) return { texto: '' };
  return {
    monedas: premio.monedas + premio.extra, xp: premio.xp,
    texto: premio.rango ? `¡Subiste al rango ${premio.rango}!` : premio.sin_energia ? 'Sin energía no hay monedas. Se recarga sola.' : '',
  };
}

/** `piden` son las calcomanías del tercer vaso y `sigue` es si hay otro nivel después de este. */
export function textoGana({ vasos, segundos, logros }, { juntas, total, piden, meta, caidas }, { esRecord, mejor }, sigue) {
  const cierre = (esRecord ? 'Es tu mejor partida.' : `Tu mejor partida: ${mejor.n} de 3 vasos en ${minutos(mejor.t)}.`)
    + (sigue ? '' : ' Ese era el último nivel.');
  return {
    titulo: ['', '¡Llegaron!', '¡Muy buen jugo!', '¡Jugo perfecto!'][vasos],
    texto: `Tiempo ${minutos(segundos)}, con ${juntas} de ${total} calcomanías y ${caidas === 1 ? 'una caída' : `${caidas || 'ninguna'} caída${caidas ? 's' : ''}`}. ${cierre}`,
    vasos: [
      { ganado: logros.terminar, nombre: 'Terminar', color: '#ffd21f' },
      { ganado: logros.aTiempo, nombre: `En ${minutos(meta)}`, color: '#8d4be6' },
      { ganado: logros.calcos, nombre: `${piden} calcomanías`, color: '#e8402a' },
    ],
  };
}

/** Cómo quedó la carrera: `r` es { gana, porque, nuestra, rival }. */
export function textoCarrera({ gana, porque, nuestra, rival }) {
  if (porque === 'solos') return { titulo: 'La carrera terminó', texto: 'Se perdió el contacto con tu pareja, así que la otra se lleva la carrera.' };
  if (porque === 'retiro') return { titulo: '¡Ganaron la carrera!', texto: 'La otra pareja se retiró.' };
  const suyo = rival.segundos === null ? `iba en el ${Math.round(rival.avance * 100)} %` : `tardó ${minutos(rival.segundos)}`;
  const suyos = nuestra.segundos === null ? `Ustedes iban en el ${Math.round(nuestra.avance * 100)} %` : `Ustedes tardaron ${minutos(nuestra.segundos)}`;
  return { titulo: gana ? '¡Ganaron la carrera!' : 'Ganó la otra pareja', texto: `${suyos} y la otra pareja ${suyo}.${gana ? '' : nuestra.avance > .7 ? ' Casi: pidan la revancha.' : ' Pidan la revancha.'}` };
}
