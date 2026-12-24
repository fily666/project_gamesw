// © 2026 FilyRincon. Todos los derechos reservados.
// Las cajas también viajan en ascensor: hay que subir una para dejarla sobre un botón.
export default {
  id: 11,
  nombre: 'El mercado',
  metaSegundos: 100,

  // Los escalones de una casilla frenan las cajas donde todavía sirven.
  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '########.......................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '############MM#############....#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#........................#.....#',
    '########JJ###...############GG##',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#.....#.............#..........#',
    '#############___######MM##LL####',
    '################################',
  ],

  inicio: [{ x: 2, y: 18 }, { x: 4.4, y: 18 }],
  vasos: [
    { fruta: 0, x: 1.9, y: 4 },
    { fruta: 1, x: 4.1, y: 4 },
  ],
  calcos: [
    { fruta: 0, x: 25, y: 16.8 },
    { fruta: 1, x: 29.4, y: 16.8 },
    { fruta: 0, x: 3, y: 11.8 },
    { fruta: 1, x: 9, y: 11 },
    { fruta: 0, x: 24, y: 10.4 },
    { fruta: 1, x: 29, y: 7.2 },
    { fruta: 0, x: 13, y: 5.8 },
    { fruta: 1, x: 10, y: 4 },
  ],

  botones: [
    { x: 18.8, y: 18, da: 'turquesa' },
    { x: 17.6, y: 13, da: 'turquesa' },
    { x: 23.6, y: 13, da: 'tomate' },
    { x: 16, y: 8, da: 'azul' },
    { x: 6.3, y: 4, da: 'azul' },
  ],
  palancas: [],
  persianas: [{ x: 25.5, y: 9, alto: 3, oye: 'tomate' }],
  ascensores: [{ x0: 13, x1: 16, abajo: 18, arriba: 13, oye: 'turquesa' }],
  ventiladores: [{ x0: 9, x1: 11, y: 8, alto: 5, oye: 'azul' }],
  cajas: [{ x: 8, y: 18 }, { x: 21, y: 8 }],

  decorado: {
    pared: { arriba: '#f6d3e0', abajo: '#cf9cc4' },
    rodajas: [],
    toldos: [
      { x: 330, y: 110, ancho: 192, color: '#e08a5f', alto: 130 }, { x: 590, y: 110, ancho: 168, color: '#7fb5a8', alto: 130 },
      { x: 70, y: 322, ancho: 168, color: '#7fb5a8', alto: 68 }, { x: 500, y: 316, ancho: 120, color: '#e08a5f', alto: 74 },
      { x: 60, y: 474, ancho: 168, color: '#e08a5f', alto: 66 }, { x: 610, y: 474, ancho: 192, color: '#d98aa6', alto: 66 },
    ],
  },
};
