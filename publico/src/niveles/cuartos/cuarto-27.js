// © 2026 FilyRincon. Todos los derechos reservados.
// Una va por dentro de los vagones y la otra por el techo, y a mitad del viaje cambian.
export default {
  id: 27,
  nombre: 'El tren',
  metaSegundos: 75,

  mapa: [
    '################################',
    '#............##.........##.....#',
    '#............##.........##.....#',
    '#............##.........##.....#',
    '#............##.........##.....#',
    '#............##.........##.....#',
    '#............##.........##.....#',
    '#............##.........##.....#',
    '#............##.........##.....#',
    '#..............................#',
    '#..............................#',
    '##.............................#',
    '#####.....######...##..#########',
    '#.........#.........#..........#',
    '#.........#.........#..........#',
    '#...................#..........#',
    '#...................#..........#',
    '##.......G..........#..........#',
    '##############LL#####G###MM#####',
    '################################',
  ],

  inicio: [{ x: 3.4, y: 18 }, { x: 1.6, y: 11 }],
  vasos: [
    { fruta: 0, x: 28, y: 12 },
    { fruta: 1, x: 30, y: 12 },
  ],
  calcos: [
    { fruta: 0, x: 3, y: 15.4 },
    { fruta: 0, x: 15, y: 16.6 },
    { fruta: 0, x: 17.4, y: 9 },
    { fruta: 0, x: 22, y: 9.4 },
    { fruta: 1, x: 6.4, y: 9 },
    { fruta: 1, x: 11, y: 8.8 },
    { fruta: 1, x: 23.4, y: 15 },
    { fruta: 1, x: 28.6, y: 16 },
  ],

  botones: [
    { x: 6.9, y: 18, da: 'turquesa' },
    { x: 12.6, y: 18, da: 'tomate', dura: 2 },
    { x: 19.6, y: 12, da: 'lima' },
    { x: 28, y: 18, da: 'azul' },
    { x: 26.5, y: 12, da: 'azul' },
  ],
  palancas: [],
  persianas: [
    { x: 10.5, y: 15, alto: 3, oye: 'turquesa' },
    { x: 14, y: 9, alto: 3, oye: 'tomate' },
    { x: 25, y: 9, alto: 3, oye: 'azul' },
  ],
  ascensores: [],
  ventiladores: [{ x0: 16, x1: 19, y: 18, alto: 8, oye: 'lima' }],
  cajas: [{ x: 3.6, y: 12 }],

  decorado: {
    pared: { arriba: '#b5e0f5', medio: '#dff2ee', abajo: '#f7eec6', lisa: true },
    rodajas: [{ x: 640, y: 96, r: 46, borde: '#fffbe0', centro: '#ffe79f' }],
    lomas: [{ base: 380, color: '#9ccf9f', semilla: 1, alto: 210 }, { base: 380, color: '#7dbb8c', semilla: 6, alto: 120 }],
    nubes: [{ x: 130, y: 110, ancho: 150 }, { x: 300, y: 70, ancho: 100 }, { x: 560, y: 180, ancho: 90 }, { x: 890, y: 80, ancho: 70 }],
    molinos: [{ x: 250, y: 330, alto: 120 }],
    vagones: [
      { x: 30, y: 540, ancho: 270, alto: 150, color: '#e59a86' }, { x: 330, y: 540, ancho: 270, alto: 150, color: '#8fc2b4' }, { x: 630, y: 540, ancho: 300, alto: 150, color: '#e8bd77' },
    ],
    lamparas: [{ x: 360, y: 390, cable: 12 }, { x: 830, y: 390, cable: 12 }],
  },
};
