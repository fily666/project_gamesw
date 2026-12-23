export const NOMBRES = ['Limón', 'Mora'];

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

export const PAUSA = { titulo: 'En pausa', texto: 'La partida te espera donde la dejaste.' };
/* `quien` es el nombre de la otra persona, o el de su fruta si no se sabe. */
export const pausaAjena = quien => ({ titulo: 'En pausa', texto: `${quien} puso pausa.` });

export const CON_CODIGO = { titulo: 'Entra a una sala', texto: 'Escribe el código que te pasaron.' };
export const CONECTANDO = { titulo: 'Conectando…', texto: 'Toma unos segundos.' };
export const SALA_ABIERTA = { titulo: 'Tu sala está lista', texto: 'Pásale este código a la otra persona. Cuando entre, aparece aquí.' };
export const invitaste = quien => `Le avisamos a ${quien}. Cuando entre, aparece aquí.`;
export const invitacion = codigo => ({ titulo: 'Te invitaron a jugar', texto: 'Toca Entrar para ir a esta sala.', codigo });
export const buscando = codigo => ({ titulo: 'Esperando a la otra persona', texto: 'Revisa que el código sea este y pídele que tenga el juego abierto.', codigo });
export const enlazando = quien => ({ titulo: `Llegó ${quien}`, texto: 'Conectando los dos dispositivos…' });
export const listos = (yo, quien, tactil) => ({
  titulo: '¡Ya están las dos!',
  texto: `Tú mueves a ${NOMBRES[yo]}${tactil ? '' : ', con las flechas o con A, W y D'}${quien === NOMBRES[1 - yo] ? '' : `, y ${quien} mueve a ${NOMBRES[1 - yo]}`}. Cualquiera de los dos elige el nivel.`,
});
export const VOLVIO = { titulo: 'Volvió la conexión', texto: 'La partida sigue donde quedó.' };
export const seFue = (quien, codigo) => ({
  titulo: `Se perdió el contacto con ${quien}`,
  texto: 'Si vuelve a entrar con este código, pueden seguir.', codigo,
});
export const esperaA = quien => `Esperando a ${quien}…`;

export const ERRORES = {
  corto: 'El código tiene 4 letras o números.',
  llena: 'Esa sala ya tiene dos jugadores. Si la abriste en otra ventana, ciérrala y vuelve a entrar.',
  'sin-red': 'No se pudo conectar. Revisa tu internet y vuelve a intentar.',
  'sin-configurar': 'Falta conectar Supabase: llena el archivo .env y reinicia el juego.',
};

const LIQUIDO = { J: 'el jabón', L: 'el jugo de limón', M: 'el jugo de mora' };

export function textoPierde({ fruta, letra }) {
  const consejo = letra === 'J'
    ? 'Ninguna de las dos puede tocarlo: sáltenlo.'
    : `Por ahí solo pasa ${NOMBRES[1 - fruta]}: salta por encima.`;
  return { titulo: `${NOMBRES[fruta]} se arruinó`, texto: `Pisó ${LIQUIDO[letra]}. ${consejo}` };
}

/** Lo que se le puede decir a la otra persona sin dejar de jugar. Viaja el número, así que solo se agregan al final. */
export const FRASES = ['¡Ven!', '¡Espérame!', '¡Salta!', 'Súbete', '¡Bien!', 'Perdón'];

/** Lo que dejó la partida: `resultado` es { premio } o { falla }, o null si juega sin cuenta. */
export function lineaPremio(resultado, apagada) {
  if (!resultado && apagada) return { texto: '' };
  if (!resultado) return { texto: 'Con tu cuenta ganarías monedas por esto.' };
  const { premio, falla } = resultado;
  if (falla) return { texto: falla === 'sesion' ? 'Tu sesión se cerró. Entra de nuevo y esta partida se guarda.' : 'Sin conexión. Tu avance quedó guardado y las monedas llegan cuando vuelva.' };
  if (!premio) return { texto: '' };
  return {
    monedas: premio.monedas + premio.extra, xp: premio.xp,
    texto: premio.rango ? `¡Subiste al rango ${premio.rango}!` : premio.sin_energia ? 'Sin energía no hay monedas. Se recarga sola.' : '',
  };
}

/** `sigue` es si hay otro nivel después de este. */
export function textoGana({ vasos, segundos, logros }, juntas, total, meta, { esRecord, mejor }, sigue) {
  const cierre = (esRecord ? 'Es tu mejor partida.' : `Tu mejor partida: ${mejor.n} de 3 vasos en ${minutos(mejor.t)}.`)
    + (sigue ? '' : ' Ese era el último nivel.');
  return {
    titulo: ['', '¡Llegaron las dos!', '¡Muy buen jugo!', '¡Jugo perfecto!'][vasos],
    texto: `Tiempo ${minutos(segundos)}, con ${juntas} de ${total} calcomanías. ${cierre}`,
    vasos: [
      { ganado: logros.terminar, nombre: 'Terminar', color: '#ffd21f' },
      { ganado: logros.aTiempo, nombre: `En ${meta} segundos`, color: '#8d4be6' },
      { ganado: logros.todas, nombre: `${total} calcomanías`, color: '#e8402a' },
    ],
  };
}
