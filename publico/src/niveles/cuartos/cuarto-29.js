// © 2026 FilyRincon. Todos los derechos reservados.
// Cada caja abre la puerta de la otra. El cohete despega con la palanca: hay que prenderla y volver saltándola.
export default {
  id: 29,
  nombre: 'El cohete',
  metaSegundos: 100,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#######LLLL###....###MMMM#######',
    '#............#....#............#',
    '#............#....#............#',
    '#............#....#............#',
    '#............#....#............#',
    '#............#....#............#',
    '#...###...####....####...###...#',
    '#............#....#............#',
    '#............#....#............#',
    '#............#....#............#',
    '#..............................#',
    '#..............................#',
    '##........#..........#........##',
    '##############____##############',
    '################################',
  ],

  inicio: [{ x: 7.4, y: 18 }, { x: 24.6, y: 18 }],
  vasos: [
    { fruta: 0, x: 3.4, y: 5 },
    { fruta: 1, x: 28.6, y: 5 },
  ],
  calcos: [
    { fruta: 0, x: 2.6, y: 13.6 },
    { fruta: 0, x: 11.4, y: 8.6 },
    { fruta: 0, x: 14.7, y: 12 },
    { fruta: 0, x: 9, y: 3.7 },
    { fruta: 1, x: 29.4, y: 13.6 },
    { fruta: 1, x: 20.6, y: 8.6 },
    { fruta: 1, x: 17.3, y: 9 },
    { fruta: 1, x: 23, y: 3.7 },
  ],

  botones: [
    { x: 5.4, y: 18, da: 'lima' },
    { x: 26.6, y: 18, da: 'lima' },
    { x: 11.4, y: 11, da: 'lima' },
    { x: 20.6, y: 11, da: 'lima' },
    { x: 8.6, y: 18, da: 'tomate' },
    { x: 23.4, y: 18, da: 'turquesa' },
  ],
  palancas: [{ x: 12, y: 18, da: 'azul' }],
  persianas: [
    { x: 13.4, y: 15, alto: 3, oye: 'turquesa' },
    { x: 18.6, y: 15, alto: 3, oye: 'tomate' },
  ],
  ascensores: [{ x0: 14, x1: 18, abajo: 18, arriba: 5, oye: 'azul' }],
  ventiladores: [
    { x0: 2, x1: 4, y: 18, alto: 8.5, oye: 'lima' },
    { x0: 28, x1: 30, y: 18, alto: 8.5, oye: 'lima' },
  ],
  cajas: [{ x: 5.4, y: 11 }, { x: 26.6, y: 11 }],

  decorado: {
    pared: { arriba: '#6c86cf', medio: '#b3a0dc', abajo: '#f5bdaa', lisa: true },
    rodajas: [],
    estrellas: { semilla: 9, cuantas: 60, hasta: 300 },
    planetas: [{ x: 480, y: 76, r: 34, color: '#fff0c4', sombra: '#ecd296' }],
    tubos: [
      { puntos: [[390, 200], [240, 200], [240, 330]], color: '#9a88bd' }, { puntos: [[570, 200], [720, 200], [720, 330]], color: '#9a88bd' },
      { puntos: [[390, 400], [150, 400], [150, 540]], color: '#9a88bd' }, { puntos: [[570, 400], [810, 400], [810, 540]], color: '#9a88bd' },
    ],
    engranajes: [{ x: 330, y: 260, r: 34, color: '#a58fc0' }, { x: 630, y: 260, r: 34, color: '#a58fc0' }, { x: 200, y: 460, r: 36, color: '#a58fc0' }, { x: 760, y: 460, r: 36, color: '#a58fc0' }],
    cohetes: [{ x: 480, y: 540, alto: 200 }],
  },
};
