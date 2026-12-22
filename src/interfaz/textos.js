export const NOMBRES = ['Limón', 'Mora'];

export const minutos = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export const PAUSA = { titulo: 'En pausa', texto: 'La partida te espera donde la dejaste.', boton: 'Seguir' };

const LIQUIDO = { J: 'el jabón', L: 'el jugo de limón', M: 'el jugo de mora' };

export function textoPierde({ fruta, letra }) {
  const consejo = letra === 'J'
    ? 'Ninguna de las dos puede tocarlo: sáltenlo.'
    : `Por ahí solo pasa ${NOMBRES[1 - fruta]}: salta por encima.`;
  return { titulo: `${NOMBRES[fruta]} se arruinó`, texto: `Pisó ${LIQUIDO[letra]}. ${consejo}`, boton: 'Reintentar' };
}

export function textoGana({ vasos, segundos, logros }, juntas, total, meta, { esRecord, mejor }) {
  const cierre = esRecord ? 'Es tu mejor partida.' : `Tu mejor partida: ${mejor.n} de 3 vasos en ${minutos(mejor.t)}.`;
  return {
    titulo: ['', '¡Llegaron las dos!', '¡Muy buen jugo!', '¡Jugo perfecto!'][vasos],
    texto: `Tiempo ${minutos(segundos)}, con ${juntas} de ${total} calcomanías. ${cierre}`,
    boton: 'Jugar otra vez',
    vasos: [
      { ganado: logros.terminar, nombre: 'Terminar', color: '#ffd21f' },
      { ganado: logros.aTiempo, nombre: `En ${meta} segundos`, color: '#8d4be6' },
      { ganado: logros.todas, nombre: `${total} calcomanías`, color: '#e8402a' },
    ],
  };
}
