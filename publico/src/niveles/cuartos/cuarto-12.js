// © 2026 FilyRincon. Todos los derechos reservados.
// Se juega de arriba hacia abajo. La gelatina de cada piso deja devolverse.
export default {
  id: 12,
  nombre: 'La mina',
  metaSegundos: 85,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '###########MMM##LLL########....#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#....########LLLLLLLLL#....#GG##',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#........................GG....#',
    '#........................##....#',
    '###########MMMMMMMMM############',
    '################################',
  ],

  inicio: [{ x: 1.9, y: 5 }, { x: 4.3, y: 5 }],
  vasos: [
    { fruta: 0, x: 2.1, y: 18 },
    { fruta: 1, x: 4.5, y: 18 },
  ],
  calcos: [
    { fruta: 0, x: 12.5, y: 2.9 },
    { fruta: 1, x: 17.5, y: 2.9 },
    { fruta: 1, x: 25, y: 8.8 },
    { fruta: 0, x: 29, y: 6.6 },
    { fruta: 0, x: 17.5, y: 9.8 },
    { fruta: 1, x: 29.4, y: 16.8 },
    { fruta: 1, x: 15.5, y: 16.8 },
    { fruta: 0, x: 2.5, y: 13.4 },
  ],

  botones: [
    { x: 7.4, y: 5, da: 'turquesa', dura: 3 },
    { x: 24.4, y: 5, da: 'turquesa' },
    { x: 22, y: 18, da: 'tomate' },
    { x: 8, y: 11, da: 'lima' },
    { x: 7.4, y: 18, da: 'lima' },
  ],
  palancas: [],
  persianas: [
    { x: 21.5, y: 1, alto: 4, oye: 'turquesa' },
    { x: 11, y: 6, alto: 5, oye: 'tomate' },
    { x: 9.5, y: 12, alto: 6, oye: 'lima' },
  ],
  ascensores: [],
  cajas: [],

  decorado: {
    pared: { arriba: '#8fc6c6', abajo: '#4a8791', lisa: true },
    rodajas: [],
    cristales: [
      { x: 190, y: 150, alto: 100, semilla: 3 }, { x: 640, y: 150, alto: 84, semilla: 8 },
      { x: 480, y: 330, alto: 110, semilla: 12 },
      { x: 240, y: 540, alto: 120, semilla: 15 },
      { x: 860, y: 540, alto: 70, semilla: 6 }, { x: 700, y: 540, alto: 104, semilla: 1 },
      { x: 330, y: 30, alto: -60, semilla: 2 }, { x: 600, y: 390, alto: -70, semilla: 4 }, { x: 240, y: 180, alto: -60, semilla: 7 },
    ],
    lamparas: [{ x: 480, y: 30, cable: 22 }, { x: 420, y: 390, cable: 26 }],
  },
};
