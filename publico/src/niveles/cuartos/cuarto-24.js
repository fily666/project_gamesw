// © 2026 FilyRincon. Todos los derechos reservados.
// Mora empieza encerrada en el sótano: solo ella puede bajar el puente y solo Limón puede abrirle la celda.
export default {
  id: 24,
  nombre: 'El castillo',
  metaSegundos: 90,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#............#...###########...#',
    '#............#.................#',
    '#............#.................#',
    '#............#.................#',
    '#............###############...#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '####.........#...###########___#',
    '####.........#.................#',
    '####.........#.................#',
    '####.........#.................#',
    '####.........#.................#',
    '####JJJJJJJJJ#GGG##LLL##########',
    '################################',
  ],

  inicio: [{ x: 2, y: 13 }, { x: 28.4, y: 18 }],
  vasos: [
    { fruta: 0, x: 24, y: 4 },
    { fruta: 1, x: 26.4, y: 4 },
  ],
  calcos: [
    { fruta: 0, x: 8.5, y: 10.2 },
    { fruta: 0, x: 20.5, y: 16.9 },
    { fruta: 0, x: 29.5, y: 5.6 },
    { fruta: 0, x: 18.5, y: 2.2 },
    { fruta: 1, x: 24.8, y: 15 },
    { fruta: 1, x: 21, y: 10.4 },
    { fruta: 1, x: 15.5, y: 10.4 },
    { fruta: 1, x: 21, y: 2.2 },
  ],

  botones: [
    { x: 26, y: 18, da: 'turquesa' },
    { x: 18.6, y: 13, da: 'tomate' },
    { x: 24, y: 13, da: 'lima' },
    { x: 25.6, y: 8, da: 'lima' },
    { x: 21, y: 8, da: 'azul' },
    { x: 20, y: 4, da: 'azul' },
  ],
  palancas: [],
  persianas: [{ x: 23.5, y: 14, alto: 4, oye: 'tomate' }],
  ascensores: [
    { x0: 5, x1: 12, abajo: 17, arriba: 13, oye: 'turquesa' },
    { x0: 28, x1: 31, abajo: 13, arriba: 8, oye: 'lima' },
  ],
  ventiladores: [{ x0: 14, x1: 17, y: 8, alto: 5.5, oye: 'azul' }],
  cajas: [],

  decorado: {
    pared: { arriba: '#ffd6c2', medio: '#efbdd2', abajo: '#aaa0dc', lisa: true },
    rodajas: [{ x: 210, y: 110, r: 50, borde: '#fff6da', centro: '#ffe3a8' }],
    lomas: [{ base: 560, color: '#a58fc8', semilla: 4, alto: 210 }],
    nubes: [{ x: 110, y: 200, ancho: 120 }, { x: 310, y: 70, ancho: 100 }, { x: 860, y: 90, ancho: 90 }],
    torres: [
      { x: 460, y: 390, ancho: 86, alto: 250, techo: '#d98aa0' }, { x: 875, y: 390, ancho: 86, alto: 270, techo: '#d98aa0' },
      { x: 640, y: 390, ancho: 170, alto: 226 }, { x: 60, y: 390, ancho: 60, alto: 110, techo: '#e0a97c' },
    ],
    mares: [{ y: 505, alto: 65, color: '#8f9fe0', semilla: 3 }],
    barriles: [{ x: 780, y: 540, r: 26 }, { x: 870, y: 540, r: 30 }],
    luces: [{ x: 510, y: 270, hasta: 810, cuelga: 12 }],
    lamparas: [{ x: 660, y: 420, cable: 14 }],
  },
};
