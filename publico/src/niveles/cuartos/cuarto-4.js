// © 2026 FilyRincon. Todos los derechos reservados.
// Tres ascensores que solo suben mientras la otra fruta pisa el botón.
export default {
  id: 4,
  nombre: 'La azotea',
  metaSegundos: 80,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#.......##............##.......#',
    '#.......##............##.......#',
    '#...######MM##JJJJ##LL######...#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#___#LLLLLLL##...##MMMMMMM##___#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '########JJ####___##LL####MM#####',
    '################################',
  ],

  inicio: [{ x: 10.7, y: 18 }, { x: 13.1, y: 18 }],
  vasos: [
    { fruta: 0, x: 23, y: 6 },
    { fruta: 1, x: 9, y: 6 },
  ],
  calcos: [
    { fruta: 0, x: 1.9, y: 16.9 },
    { fruta: 0, x: 29.3, y: 16.9 },
    { fruta: 1, x: 23, y: 16.9 },
    { fruta: 0, x: 8.5, y: 10.6 },
    { fruta: 1, x: 22.5, y: 10.6 },
    { fruta: 0, x: 15.2, y: 5.4 },
    { fruta: 1, x: 16.8, y: 5.4 },
    { fruta: 1, x: 6, y: 6.7 },
  ],

  botones: [
    { x: 4, y: 18, da: 'turquesa' },
    { x: 12.8, y: 12, da: 'turquesa' },
    { x: 4.5, y: 12, da: 'lima' },
    { x: 25.8, y: 8, da: 'tomate' },
  ],
  palancas: [],
  persianas: [],
  ascensores: [
    { x0: 14, x1: 17, abajo: 18, arriba: 12, oye: 'turquesa' },
    { x0: 1, x1: 4, abajo: 12, arriba: 8, oye: 'tomate' },
    { x0: 28, x1: 31, abajo: 12, arriba: 8, oye: 'lima' },
  ],
  cajas: [],

  decorado: {
    pared: { arriba: '#8fb6ec', medio: '#f7b9c4', abajo: '#ffb287', lisa: true },
    rodajas: [{ x: 700, y: 330, r: 96, borde: '#fff0c4', centro: '#ffd9a0' }],
    ciudad: { base: 570, semilla: 8 },
    luces: [
      { x: 30, y: 52, hasta: 330, cuelga: 38 },
      { x: 330, y: 52, hasta: 630, cuelga: 46 },
      { x: 630, y: 52, hasta: 930, cuelga: 38 },
    ],
  },
};
