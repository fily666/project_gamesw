// © 2026 FilyRincon. Todos los derechos reservados.
// Los ventiladores soplan hacia arriba. Con `oye` solo prenden con su señal; sin él, siempre.
export default {
  id: 10,
  nombre: 'El molino',
  metaSegundos: 75,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#............######............#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#...##MM###..........###LL##...#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#....######################....#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '######LLLLLLL######MMMMMMM######',
    '################################',
  ],

  inicio: [{ x: 14.8, y: 18 }, { x: 17.2, y: 18 }],
  vasos: [
    { fruta: 0, x: 17.6, y: 4 },
    { fruta: 1, x: 14.4, y: 4 },
  ],
  calcos: [
    { fruta: 0, x: 9.5, y: 16.8 },
    { fruta: 0, x: 2.5, y: 11 },
    { fruta: 0, x: 15, y: 11.8 },
    { fruta: 0, x: 12, y: 6.5 },
    { fruta: 1, x: 22.5, y: 16.8 },
    { fruta: 1, x: 29.5, y: 11 },
    { fruta: 1, x: 17, y: 11.8 },
    { fruta: 1, x: 20, y: 6.5 },
  ],

  botones: [
    { x: 9.4, y: 8, da: 'tomate' },
    { x: 22.4, y: 8, da: 'turquesa' },
    { x: 16, y: 4, da: 'lima' },
  ],
  palancas: [],
  persianas: [],
  ascensores: [],
  ventiladores: [
    { x0: 1, x1: 4, y: 18, alto: 10 },
    { x0: 28, x1: 31, y: 18, alto: 10, oye: 'tomate' },
    { x0: 11, x1: 13, y: 13, alto: 9, oye: 'turquesa' },
    { x0: 19, x1: 21, y: 13, alto: 9, oye: 'lima' },
  ],
  cajas: [],

  decorado: {
    pared: { arriba: '#a9d9f4', medio: '#d8f0f5', abajo: '#f4f3cf', lisa: true },
    rodajas: [],
    lomas: [
      { base: 570, color: '#8ec79a', semilla: 2, alto: 170 },
      { base: 570, color: '#6fb184', semilla: 5, alto: 90 },
    ],
    nubes: [{ x: 200, y: 110, ancho: 150 }, { x: 790, y: 90, ancho: 170 }, { x: 640, y: 210, ancho: 90 }, { x: 330, y: 330, ancho: 110 }],
    molinos: [{ x: 480, y: 390, alto: 240 }],
  },
};
