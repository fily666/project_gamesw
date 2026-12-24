// © 2026 FilyRincon. Todos los derechos reservados.
// Una baja y la otra sube: nunca van juntas, y cada puerta la abre la otra desde su camino.
export default {
  id: 20,
  nombre: 'El volcán',
  metaSegundos: 65,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '########MMM############JJ##....#',
    '#.........############.........#',
    '#.........############.........#',
    '#.........############.........#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#....#M#################JJ######',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '##GG####LLL#######J######LL#####',
    '################################',
  ],

  inicio: [{ x: 2, y: 5 }, { x: 29, y: 18 }],
  vasos: [
    { fruta: 0, x: 17, y: 12 },
    { fruta: 1, x: 14.6, y: 12 },
  ],
  calcos: [
    { fruta: 0, x: 9.5, y: 2.9 },
    { fruta: 0, x: 18.4, y: 2.8 },
    { fruta: 0, x: 24.2, y: 2.8 },
    { fruta: 0, x: 29, y: 8.6 },
    { fruta: 1, x: 26, y: 15.6 },
    { fruta: 1, x: 18.5, y: 15.6 },
    { fruta: 1, x: 9.5, y: 15.6 },
    { fruta: 1, x: 2.8, y: 9.4 },
  ],

  botones: [
    { x: 5.4, y: 5, da: 'tomate' },
    { x: 15.6, y: 18, da: 'turquesa' },
    { x: 16.4, y: 5, da: 'lima' },
    { x: 6, y: 18, da: 'azul' },
    { x: 27.6, y: 12, da: 'tomate' },
    { x: 12.4, y: 12, da: 'turquesa' },
  ],
  palancas: [],
  persianas: [
    { x: 21.5, y: 13, alto: 5, oye: 'tomate' },
    { x: 12.5, y: 1, alto: 4, oye: 'turquesa' },
    { x: 12.5, y: 13, alto: 5, oye: 'lima' },
    { x: 20.5, y: 1, alto: 4, oye: 'azul' },
    { x: 10.5, y: 9, alto: 3, oye: 'tomate' },
    { x: 21.5, y: 9, alto: 3, oye: 'turquesa' },
  ],
  ascensores: [],
  cajas: [],

  decorado: {
    pared: { arriba: '#ffd2a6', medio: '#f5ab8c', abajo: '#c97a72', lisa: true },
    rodajas: [],
    volcanes: [{ x: 480, y: 540, ancho: 900, alto: 330 }],
    nubes: [{ x: 160, y: 90, ancho: 110 }, { x: 830, y: 80, ancho: 130 }],
    cristales: [
      { x: 240, y: 360, alto: 70, semilla: 6 }, { x: 740, y: 360, alto: 84, semilla: 2 },
      { x: 430, y: 540, alto: 90, semilla: 9 }, { x: 720, y: 390, alto: -64, semilla: 4 }, { x: 250, y: 390, alto: -54, semilla: 11 },
    ],
    lamparas: [{ x: 480, y: 270, cable: 14 }, { x: 510, y: 390, cable: 24 }],
  },
};
