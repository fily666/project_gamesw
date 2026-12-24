// © 2026 FilyRincon. Todos los derechos reservados.
// Dos lagos: una camina por el fondo y le sube las plataformas a la otra, y al cruzar cambian de papel.
export default {
  id: 9,
  nombre: 'El acueducto',
  metaSegundos: 85,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#...#####LLL###JJ###MMM####....#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#####.........####..........___#',
    '#####.........####..........####',
    '#####........#####.........#####',
    '#####.......######........######',
    '#####.......######........######',
    '#####LL#LLLL######M#MMMMM#######',
    '################################',
  ],

  inicio: [{ x: 1.7, y: 13 }, { x: 4, y: 13 }],
  vasos: [
    { fruta: 0, x: 5, y: 7 },
    { fruta: 1, x: 7.3, y: 7 },
  ],
  calcos: [
    { fruta: 0, x: 5.8, y: 16.8 },
    { fruta: 0, x: 9.5, y: 15.6 },
    { fruta: 1, x: 9.5, y: 11.3 },
    { fruta: 1, x: 16, y: 10.2 },
    { fruta: 1, x: 22.5, y: 15.6 },
    { fruta: 0, x: 22.5, y: 11.3 },
    { fruta: 1, x: 21.5, y: 5.7 },
    { fruta: 0, x: 10.5, y: 5.7 },
  ],

  botones: [
    { x: 7.5, y: 18, da: 'turquesa' },
    { x: 25.4, y: 18, da: 'tomate' },
    { x: 19.5, y: 18, da: 'lima' },
    { x: 25.4, y: 7, da: 'lima' },
  ],
  palancas: [],
  persianas: [],
  ascensores: [
    { x0: 8, x1: 11, abajo: 17, arriba: 13, oye: 'turquesa' },
    { x0: 21, x1: 24, abajo: 17, arriba: 13, oye: 'tomate' },
    { x0: 28, x1: 31, abajo: 13, arriba: 7, oye: 'lima' },
  ],
  cajas: [],

  decorado: {
    pared: { arriba: '#d3ecfb', abajo: '#8dbde6', lisa: true },
    rodajas: [{ x: 800, y: 100, r: 48, borde: '#ffffff', centro: '#fff3cf' }],
    nubes: [{ x: 210, y: 130, ancho: 150 }, { x: 540, y: 96, ancho: 120 }],
    arcos: [
      { x: 30, y: 390, ancho: 900, alto: 140, cuantos: 6 },
      { x: 150, y: 540, ancho: 270, alto: 140, cuantos: 3 },
      { x: 540, y: 540, ancho: 270, alto: 140, cuantos: 3 },
    ],
  },
};
