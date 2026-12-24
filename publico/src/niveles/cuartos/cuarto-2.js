// © 2026 FilyRincon. Todos los derechos reservados.
// Cada fruta sube por su lado y se turnan para abrirse el paso. La leyenda del mapa está en nivel-1.js.
export default {
  id: 2,
  nombre: 'La nevera',
  metaSegundos: 50,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#......###............###......#',
    '#..............................#',
    '#.............####.............#',
    '#............######............#',
    '#...######MMM######LLL######...#',
    '#..............##..............#',
    '##.............##.............##',
    '####...........##...........####',
    '####...........##...........####',
    '######LLL###...##...###MMM######',
    '#..............##..............#',
    '#.............####.............#',
    '#...........########...........#',
    '#...........########...........#',
    '#####MM##################LL#####',
    '################################',
  ],

  inicio: [{ x: 2.5, y: 18 }, { x: 29.5, y: 18 }],
  vasos: [
    { fruta: 0, x: 17.1, y: 6 },
    { fruta: 1, x: 14.9, y: 6 },
  ],
  calcos: [
    { fruta: 0, x: 6, y: 15.3 },
    { fruta: 1, x: 26, y: 15.3 },
    { fruta: 0, x: 7.5, y: 11.7 },
    { fruta: 1, x: 24.5, y: 11.7 },
    { fruta: 1, x: 11.5, y: 6.7 },
    { fruta: 0, x: 20.5, y: 6.7 },
    { fruta: 1, x: 8.5, y: 2.9 },
    { fruta: 0, x: 23.5, y: 2.9 },
  ],

  botones: [
    { x: 9, y: 18, da: 'turquesa' },
    { x: 21.5, y: 13, da: 'tomate' },
    { x: 6.5, y: 8, da: 'lima' },
  ],
  palancas: [],
  persianas: [
    { x: 21.1, y: 14, alto: 4, oye: 'turquesa' },
    { x: 10.9, y: 14, alto: 4, oye: 'tomate' },
    { x: 27, y: 9, alto: 4, oye: 'lima' },
  ],
  ascensores: [],
  cajas: [],

  decorado: {
    pared: { arriba: '#dff5f3', abajo: '#a5dcd8' },
    vidrios: { tapa: '#6fb7b6', frascos: ['#8fd0cf', '#f3a58f', '#ffd98a', '#b99bd6'] },
    rodajas: [
      { x: 180, y: 130, r: 78, borde: '#ffffff', centro: '#c9ecea' },
      { x: 780, y: 130, r: 78, borde: '#ffffff', centro: '#c9ecea' },
    ],
    repisas: [
      { x: 170, y: 345, ancho: 150, semilla: 12 },
      { x: 640, y: 345, ancho: 150, semilla: 31 },
      { x: 60, y: 492, ancho: 130, semilla: 44 },
      { x: 770, y: 492, ancho: 130, semilla: 7 },
    ],
    lamparas: [{ x: 480, y: 30, cable: 26 }],
    hielos: true,
  },
};
