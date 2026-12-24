// © 2026 FilyRincon. Todos los derechos reservados.
// Qué botones presiona un dedo. Está aparte para probarlo sin navegador.
const ALCANCE = 26;      // px por fuera de un botón que todavía cuentan: el pulgar se corre al jugar
const BORDE = 13;        // px desde los que el dedo alcanza a presionar dos a la vez

const lejos = ({ left, right, top, bottom }, x, y) =>
  Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));

/**
 * `botones` es [{ accion, caja }] de una sola fruta, con la caja en píxeles de pantalla.
 * Gana el más cercano. Entre caminar y saltar valen los dos: así un solo pulgar salta hacia un lado.
 */
export function queToca(botones, x, y) {
  const cerca = botones.map(({ accion, caja }) => ({ accion, d: lejos(caja, x, y) })).sort((a, b) => a.d - b.d);
  const [primero] = cerca;
  if (!primero || primero.d > ALCANCE) return [];
  const otro = cerca.find(b => (b.accion === 'salta') !== (primero.accion === 'salta'));
  return otro && otro.d <= BORDE ? [primero.accion, otro.accion] : [primero.accion];
}
