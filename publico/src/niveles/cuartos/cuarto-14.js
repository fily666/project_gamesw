// © 2026 FilyRincon. Todos los derechos reservados.
// Nueve cuartos y cuatro colores: hay que pensar quién abre cada puerta antes de moverse.
export default {
  id: 14,
  nombre: 'El laberinto',
  metaSegundos: 110,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '######JJ########....############',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#....##MM###....#GG####LL##....#',
    '#..........#...................#',
    '#..........#...................#',
    '#..........#...................#',
    '#..........#...................#',
    '#..........#...................#',
    '##GG#########GG##########LL#GG##',
    '################################',
  ],

  inicio: [{ x: 9.3, y: 18 }, { x: 23.4, y: 18 }],
  vasos: [
    { fruta: 0, x: 2, y: 6 },
    { fruta: 1, x: 4.4, y: 6 },
  ],
  calcos: [
    { fruta: 0, x: 3, y: 11.4 },
    { fruta: 0, x: 8, y: 9.7 },
    { fruta: 0, x: 25.6, y: 4.6 },
    { fruta: 0, x: 7, y: 3.6 },
    { fruta: 1, x: 29, y: 11.4 },
    { fruta: 1, x: 24, y: 9.7 },
    { fruta: 1, x: 28.8, y: 4.6 },
    { fruta: 1, x: 14, y: 10.4 },
  ],

  botones: [
    { x: 6.6, y: 18, da: 'turquesa' },
    { x: 20, y: 12, da: 'azul' },
    { x: 15.9, y: 18, da: 'lima' },
    { x: 9, y: 6, da: 'lima' },
    { x: 13.8, y: 6, da: 'tomate' },
    { x: 23.6, y: 6, da: 'tomate' },
  ],
  palancas: [],
  persianas: [
    { x: 21.5, y: 7, alto: 5, oye: 'turquesa' },
    { x: 11.5, y: 7, alto: 5, oye: 'azul' },
    { x: 11.5, y: 1, alto: 5, oye: 'lima' },
    { x: 21.5, y: 13, alto: 5, oye: 'lima' },
    { x: 21.5, y: 1, alto: 5, oye: 'tomate' },
  ],
  ascensores: [],
  cajas: [],

  decorado: {
    pared: { arriba: '#dcdcf8', abajo: '#a3a8e2' },
    vidrios: { tapa: '#7a6fc0', frascos: ['#c3a3e6', '#f2b2c4', '#ffe0a3', '#a5d8d8'] },
    rodajas: [],
    frascos: [
      { x: 460, y: 180, ancho: 110, alto: 112, color: '#f2b2c4' }, { x: 580, y: 180, ancho: 90, alto: 88, color: '#a5d8d8' },
      { x: 95, y: 540, ancho: 100, alto: 110, color: '#f3c98b' }, { x: 210, y: 540, ancho: 90, alto: 86, color: '#c3a3e6' },
      { x: 540, y: 540, ancho: 110, alto: 118, color: '#a5d8d8' }, { x: 850, y: 540, ancho: 100, alto: 100, color: '#f2b2c4' },
      { x: 600, y: 360, ancho: 80, alto: 84, color: '#f3c98b' },
    ],
    repisas: [
      { x: 50, y: 270, ancho: 160, semilla: 6 }, { x: 740, y: 270, ancho: 160, semilla: 19 },
      { x: 60, y: 110, ancho: 130, semilla: 27 }, { x: 720, y: 100, ancho: 150, semilla: 35 },
    ],
  },
};
