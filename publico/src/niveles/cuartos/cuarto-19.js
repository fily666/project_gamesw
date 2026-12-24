// © 2026 FilyRincon. Todos los derechos reservados.
// Un solo tubo de burbujas lleva a todos los cuartos, y solo sopla unos segundos.
export default {
  id: 19,
  nombre: 'El fondo del mar',
  metaSegundos: 100,

  mapa: [
    '################################',
    '#.......#......................#',
    '#.......#......................#',
    '#.......#......................#',
    '#.......#......................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '###########J##....####JJ########',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '###########MM#....#LL###########',
    '#............#....#............#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#####MM##################LL#####',
    '################################',
  ],

  inicio: [{ x: 2, y: 18 }, { x: 29, y: 18 }],
  vasos: [
    { fruta: 0, x: 1.8, y: 8 },
    { fruta: 1, x: 3.9, y: 8 },
  ],
  calcos: [
    { fruta: 0, x: 5.9, y: 15.4 },
    { fruta: 0, x: 11.9, y: 11.8 },
    { fruta: 0, x: 24.6, y: 6 },
    { fruta: 0, x: 15.3, y: 9.6 },
    { fruta: 1, x: 26, y: 15.4 },
    { fruta: 1, x: 19.9, y: 11.8 },
    { fruta: 1, x: 28.6, y: 10.6 },
    { fruta: 1, x: 27.6, y: 6 },
  ],

  botones: [
    { x: 10, y: 18, da: 'tomate' },
    { x: 22, y: 18, da: 'turquesa' },
    { x: 17.5, y: 18, da: 'azul', dura: 2 },
    { x: 22.4, y: 13, da: 'turquesa' },
    { x: 26, y: 13, da: 'azul', dura: 3 },
    { x: 3, y: 13, da: 'lima' },
    { x: 8, y: 13, da: 'azul', dura: 3 },
    { x: 6, y: 8, da: 'lima' },
  ],
  palancas: [],
  persianas: [
    { x: 13.4, y: 15, alto: 3, oye: 'turquesa' },
    { x: 18.6, y: 15, alto: 3, oye: 'tomate' },
    { x: 8.5, y: 5, alto: 3, oye: 'lima' },
  ],
  ascensores: [],
  ventiladores: [{ x0: 14, x1: 17, y: 18, alto: 12, oye: 'azul' }],
  cajas: [],

  decorado: {
    pared: { arriba: '#a5e2ea', medio: '#6fbfd6', abajo: '#4a90b8', lisa: true },
    rodajas: [],
    burbujas: { semilla: 5, cuantas: 70 },
    algas: [
      { x: 330, y: 240, alto: 110, semilla: 2 }, { x: 860, y: 240, alto: 130, semilla: 6 }, { x: 590, y: 240, alto: 80, semilla: 9 },
      { x: 180, y: 390, alto: 100, semilla: 12 }, { x: 700, y: 390, alto: 96, semilla: 15 },
      { x: 90, y: 540, alto: 120, semilla: 21 }, { x: 350, y: 540, alto: 90, semilla: 24 }, { x: 700, y: 540, alto: 120, semilla: 3 }, { x: 890, y: 540, alto: 96, semilla: 30 },
    ],
    peces: [
      { x: 330, y: 90, largo: 60, color: '#ffb48a' }, { x: 400, y: 128, largo: 40, color: '#ffb48a' }, { x: 730, y: 110, largo: 76, color: '#ffd98a', mira: -1 },
      { x: 130, y: 310, largo: 46, color: '#d9b8f0' }, { x: 800, y: 320, largo: 56, color: '#ff9fae', mira: -1 },
      { x: 230, y: 460, largo: 64, color: '#ffd98a' }, { x: 790, y: 460, largo: 50, color: '#d9b8f0', mira: -1 },
    ],
  },
};
