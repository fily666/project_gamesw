// © 2026 FilyRincon. Todos los derechos reservados.
// La ofrenda: hay que llevar la misma caja por todo el templo hasta el altar. Los escalones no dejan que se atasque.
export default {
  id: 22,
  nombre: 'El templo',
  metaSegundos: 110,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '###............................#',
    '######################.........#',
    '#..............................#',
    '#..............................#',
    '#............................GG#',
    '#............................###',
    '#...........................####',
    '#.........#####....#############',
    '#..............................#',
    '#GG............................#',
    '###............................#',
    '###............................#',
    '####...................#########',
    '################################',
    '################################',
  ],

  inicio: [{ x: 1.8, y: 5 }, { x: 3.6, y: 6 }],
  vasos: [
    { fruta: 0, x: 27, y: 17 },
    { fruta: 1, x: 29.3, y: 17 },
  ],
  calcos: [
    { fruta: 0, x: 8, y: 2.6 },
    { fruta: 0, x: 22, y: 3.4 },
    { fruta: 0, x: 13, y: 9.4 },
    { fruta: 0, x: 18.5, y: 16.6 },
    { fruta: 1, x: 15.5, y: 3.4 },
    { fruta: 1, x: 29.4, y: 5.4 },
    { fruta: 1, x: 20.5, y: 9.4 },
    { fruta: 1, x: 4.6, y: 13.4 },
  ],

  botones: [
    { x: 5, y: 6, da: 'turquesa' },
    { x: 17, y: 6, da: 'turquesa' },
    { x: 22.6, y: 12, da: 'tomate' },
    { x: 11.6, y: 12, da: 'tomate' },
    { x: 8, y: 18, da: 'azul', dura: 3 },
    { x: 21.4, y: 18, da: 'lima' },
  ],
  palancas: [],
  persianas: [
    { x: 12.5, y: 1, alto: 5, oye: 'turquesa' },
    { x: 13.5, y: 13, alto: 5, oye: 'azul' },
    { x: 24.6, y: 13, alto: 4, oye: 'lima' },
  ],
  ascensores: [{ x0: 15, x1: 19, abajo: 13, arriba: 12, oye: 'tomate' }],
  cajas: [{ x: 8, y: 6 }],

  decorado: {
    pared: { arriba: '#f7e4ba', abajo: '#d3a570' },
    vidrios: { tapa: '#b98a52', frascos: ['#d99a5f', '#c47a5b', '#ecc67f', '#9cb08a'] },
    rodajas: [{ x: 600, y: 270, r: 60, borde: '#ffe9b0', centro: '#f0b96a' }],
    columnas: [
      { x: 130, y: 180, alto: 150 }, { x: 290, y: 180, alto: 150 }, { x: 430, y: 180, alto: 150 }, { x: 570, y: 180, alto: 150 },
      { x: 330, y: 360, alto: 150 }, { x: 420, y: 360, alto: 150 }, { x: 760, y: 360, alto: 150 },
      { x: 190, y: 540, alto: 150 }, { x: 340, y: 540, alto: 150 }, { x: 640, y: 540, alto: 150 }, { x: 840, y: 510, alto: 120 },
    ],
    lianas: [{ x: 60, y: 30, largo: 70, semilla: 3 }, { x: 800, y: 30, largo: 130, semilla: 8 }, { x: 80, y: 210, largo: 90, semilla: 5 }, { x: 560, y: 210, largo: 60, semilla: 6 }],
    lamparas: [{ x: 460, y: 30, cable: 26 }, { x: 820, y: 390, cable: 18 }],
  },
};
