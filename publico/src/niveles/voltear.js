// © 2026 FilyRincon. Todos los derechos reservados.
// Un mismo cuarto se puede jugar volteado, como en un espejo, y con los jugos cambiados: Limón hace lo que hacía Mora.
const CAMBIO = { L: 'M', M: 'L' };

export function volteado(cuarto) {
  const ancho = cuarto.mapa[0].length, gira = o => ({ ...o, x: ancho - o.x });
  const tramo = ({ x0, x1, ...o }) => ({ ...o, x0: ancho - x1, x1: ancho - x0 });
  const cambia = o => ({ ...gira(o), fruta: 1 - o.fruta });
  return {
    ...cuarto,
    espejo: true,
    mapa: cuarto.mapa.map(fila => [...fila].reverse().map(l => CAMBIO[l] ?? l).join('')),
    inicio: cuarto.inicio.map(gira).reverse(),
    vasos: cuarto.vasos.map(cambia).sort((a, b) => a.fruta - b.fruta),
    calcos: cuarto.calcos.map(cambia),
    botones: cuarto.botones.map(gira),
    palancas: cuarto.palancas.map(p => ({ ...gira(p), volteada: true })),
    persianas: cuarto.persianas.map(gira),
    cajas: cuarto.cajas.map(gira),
    ascensores: cuarto.ascensores.map(tramo),
    ventiladores: (cuarto.ventiladores ?? []).map(tramo),
  };
}
