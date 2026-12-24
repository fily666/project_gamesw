// © 2026 FilyRincon. Todos los derechos reservados.
// Las partidas grabadas del bot: qué presionó en cada paso, en corto. Se repiten para comprobar que cada nivel se puede ganar.
import { readFileSync } from 'node:fs';

const CARPETA = new URL('../partidas/', import.meta.url);
const aBits = m => (m.izq ? 1 : 0) | (m.der ? 2 : 0) | (m.salta ? 4 : 0);
const aMando = b => ({ izq: !!(b & 1), der: !!(b & 2), salta: !!(b & 4) });

/** [{ izq, der, salta }…] → '0x1c 6xa …': las teclas y cuántos pasos, en base 36. */
export function aprieta(mandos) {
  const tandas = [];
  for (const b of mandos.map(aBits)) if (tandas.at(-1)?.[0] === b) tandas.at(-1)[1]++; else tandas.push([b, 1]);
  return tandas.map(([b, n]) => `${b}${n.toString(36)}`).join(' ');
}
export const suelta = texto => texto.split(' ').flatMap(t => Array(parseInt(t.slice(1), 36)).fill(aMando(+t[0])));

export const archivoDe = nombre => new URL(`${nombre}.json`, CARPETA);
/** La partida grabada de un nivel o una pista. `teclas[fruta][paso]`. */
export function leePartida(nombre) {
  const p = JSON.parse(readFileSync(archivoDe(nombre), 'utf8'));
  return { ...p, teclas: p.teclas.map(suelta) };
}
