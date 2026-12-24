// © 2026 FilyRincon. Todos los derechos reservados.
// Dos caminos paralelos: lo que una pisa le abre a la otra, hasta que se juntan en el del medio.
export default {
  id: 7,
  nombre: 'El invernadero',
  metaSegundos: 75,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#####LL#######MMMMM########....#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '######JJ########..#########....#',
    '#...............##.............#',
    '#.............................##',
    '#.............................##',
    '#............................###',
    '#............................###',
    '#######MM#####LLLLL#######JJJ###',
    '################################',
  ],

  inicio: [{ x: 2, y: 18 }, { x: 2, y: 6 }],
  vasos: [
    { fruta: 0, x: 2.1, y: 12 },
    { fruta: 1, x: 4.4, y: 12 },
  ],
  calcos: [
    { fruta: 0, x: 8, y: 15.6 },
    { fruta: 0, x: 16.5, y: 16.8 },
    { fruta: 0, x: 27, y: 15.6 },
    { fruta: 0, x: 7, y: 9.6 },
    { fruta: 1, x: 6, y: 3.6 },
    { fruta: 1, x: 16.5, y: 4.8 },
    { fruta: 1, x: 28.6, y: 8.6 },
    { fruta: 1, x: 24.5, y: 9.2 },
  ],

  botones: [
    { x: 5.4, y: 18, da: 'turquesa' },
    { x: 12, y: 6, da: 'tomate' },
    { x: 20.5, y: 18, da: 'lima' },
    { x: 24.2, y: 6, da: 'azul' },
    { x: 17, y: 13, da: 'azul' },
  ],
  palancas: [],
  persianas: [
    { x: 9, y: 1, alto: 5, oye: 'turquesa' },
    { x: 12, y: 13, alto: 5, oye: 'tomate' },
    { x: 21, y: 1, alto: 5, oye: 'lima' },
    { x: 24.2, y: 13, alto: 5, oye: 'azul' },
    { x: 11, y: 7, alto: 5, oye: 'azul' },
  ],
  ascensores: [],
  cajas: [{ x: 21.5, y: 12 }],

  decorado: {
    pared: { arriba: '#dcefc0', abajo: '#8cc79a' },
    rodajas: [],
    ventanales: [
      { x: 80, y: 46, ancho: 120, alto: 134 }, { x: 250, y: 46, ancho: 120, alto: 134 },
      { x: 420, y: 46, ancho: 120, alto: 134 }, { x: 590, y: 46, ancho: 120, alto: 134 },
    ],
    plantas: [
      { x: 330, y: 360, alto: 110, semilla: 4 }, { x: 60, y: 360, alto: 84, semilla: 11 },
      { x: 720, y: 360, alto: 120, semilla: 21 }, { x: 630, y: 540, alto: 120, semilla: 33 },
      { x: 130, y: 540, alto: 104, semilla: 47 }, { x: 365, y: 540, alto: 84, semilla: 52 },
    ],
  },
};
