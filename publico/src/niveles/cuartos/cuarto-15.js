// © 2026 FilyRincon. Todos los derechos reservados.
// Un poco de todo lo anterior.
export default {
  id: 15,
  nombre: 'La gran fiesta',
  metaSegundos: 110,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#...#####JJ##########JJ#####...#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '######LLLLLL#...####MMMMMM######',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#...........#..................#',
    '#...#MMMMMMM##############.....#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#......................#.....GG#',
    '#___####LLLLLLL####JJ###########',
    '################################',
  ],

  inicio: [{ x: 6.6, y: 18 }, { x: 4.4, y: 18 }],
  vasos: [
    { fruta: 0, x: 17.3, y: 4 },
    { fruta: 1, x: 14.7, y: 4 },
  ],
  calcos: [
    { fruta: 0, x: 11.5, y: 16.8 },
    { fruta: 0, x: 29, y: 12 },
    { fruta: 0, x: 9, y: 6.8 },
    { fruta: 0, x: 10, y: 2.6 },
    { fruta: 1, x: 2.5, y: 12 },
    { fruta: 1, x: 8.5, y: 11.8 },
    { fruta: 1, x: 23, y: 6.8 },
    { fruta: 1, x: 22, y: 2.6 },
  ],

  botones: [
    { x: 16.6, y: 18, da: 'tomate' },
    { x: 24.5, y: 18, da: 'tomate' },
    { x: 12.5, y: 12, da: 'azul', dura: 2 },
    { x: 26.9, y: 18, da: 'lima' },
    { x: 4.6, y: 8, da: 'turquesa' },
    { x: 25.6, y: 4, da: 'azul' },
  ],
  palancas: [],
  persianas: [{ x: 22.5, y: 14, alto: 4, oye: 'azul' }],
  ascensores: [{ x0: 1, x1: 4, abajo: 18, arriba: 13, oye: 'tomate' }],
  ventiladores: [
    { x0: 13, x1: 16, y: 13, alto: 5.5, oye: 'lima' },
    { x0: 28, x1: 31, y: 8, alto: 4.5, oye: 'turquesa' },
    { x0: 1, x1: 4, y: 8, alto: 4.5, oye: 'azul' },
  ],
  cajas: [{ x: 19, y: 13 }],

  decorado: {
    pared: { arriba: '#5a78c4', medio: '#a98bd0', abajo: '#f0a8b8', lisa: true },
    rodajas: [],
    confeti: { semilla: 4, cuantos: 90 },
    globos: [
      { x: 90, y: 300, r: 26, color: '#ff9db4' }, { x: 420, y: 196, r: 24, color: '#ffd98a' }, { x: 470, y: 180, r: 27, color: '#9fe3dc' },
      { x: 520, y: 200, r: 23, color: '#ff9db4' }, { x: 760, y: 440, r: 26, color: '#ffd98a' }, { x: 650, y: 300, r: 25, color: '#9fe3dc' },
      { x: 330, y: 448, r: 25, color: '#ff9db4' }, { x: 290, y: 440, r: 22, color: '#ffd98a' }, { x: 890, y: 190, r: 22, color: '#ff9db4' },
    ],
    luces: [
      { x: 30, y: 36, hasta: 330, cuelga: 20 }, { x: 330, y: 36, hasta: 630, cuelga: 26 }, { x: 630, y: 36, hasta: 930, cuelga: 20 },
    ],
  },
};
