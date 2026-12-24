// © 2026 FilyRincon. Todos los derechos reservados.
// La gelatina (G en el mapa) lanza hacia arriba a quien la pise.
export default {
  id: 6,
  nombre: 'La heladería',
  metaSegundos: 60,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#...#####MMM#GG##LLL##.........#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#........##############GG......#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '######GG####JJ#####MMM#####GG###',
    '################################',
  ],

  inicio: [{ x: 1.8, y: 18 }, { x: 4.2, y: 18 }],
  vasos: [
    { fruta: 0, x: 5.1, y: 8 },
    { fruta: 1, x: 7.4, y: 8 },
  ],
  calcos: [
    { fruta: 1, x: 13, y: 16.2 },
    { fruta: 1, x: 7, y: 12.2 },
    { fruta: 0, x: 20.5, y: 16.2 },
    { fruta: 0, x: 28, y: 12.2 },
    { fruta: 0, x: 18.5, y: 6.7 },
    { fruta: 1, x: 10.5, y: 6.7 },
    { fruta: 0, x: 14, y: 3.2 },
    { fruta: 1, x: 24, y: 8.6 },
  ],

  botones: [
    { x: 11.5, y: 13, da: 'turquesa' },
    { x: 20.5, y: 13, da: 'tomate' },
  ],
  palancas: [],
  persianas: [
    { x: 16.5, y: 14, alto: 4, oye: 'turquesa' },
    { x: 16.5, y: 9, alto: 4, oye: 'tomate' },
  ],
  ascensores: [],
  cajas: [],

  decorado: {
    pared: { arriba: '#e4f6e6', abajo: '#a6dcc6' },
    vidrios: { tapa: '#6cb79c', frascos: ['#f7a8bd', '#fff3d6', '#c9a4e0', '#f3b27e'] },
    rodajas: [],
    conos: [
      { x: 345, y: 222, alto: 170, sabores: ['#f79cb6', '#fff1c9', '#b98fd6'] },
      { x: 700, y: 232, alto: 150, sabores: ['#b98fd6', '#f79cb6', '#8fd3b4'] },
      { x: 90, y: 530, alto: 190, sabores: ['#fff1c9', '#8fd3b4', '#f79cb6'] },
    ],
    repisas: [
      { x: 330, y: 370, ancho: 170, semilla: 17 },
      { x: 300, y: 510, ancho: 150, semilla: 29 },
      { x: 570, y: 510, ancho: 150, semilla: 38 },
    ],
    lamparas: [{ x: 470, y: 30, cable: 30 }],
  },
};
