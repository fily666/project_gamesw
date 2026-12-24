// © 2026 FilyRincon. Todos los derechos reservados.
// Se cruza el mar de gelatina en gelatina. La cabaña tiene dos puertas y cada palma abre la del otro lado.
export default {
  id: 18,
  nombre: 'La isla',
  metaSegundos: 60,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..........##########..........#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#........##############........#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#####GG..................GG#####',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '######JJJGGMMMMGGLLLLGGJJJ######',
    '################################',
  ],

  inicio: [{ x: 1.8, y: 18 }, { x: 4.2, y: 18 }],
  vasos: [
    { fruta: 0, x: 14.8, y: 7 },
    { fruta: 1, x: 17.2, y: 7 },
  ],
  calcos: [
    { fruta: 0, x: 18.5, y: 16.9 },
    { fruta: 0, x: 2.6, y: 9.4 },
    { fruta: 0, x: 7.4, y: 14.4 },
    { fruta: 0, x: 7.6, y: 4.2 },
    { fruta: 1, x: 12.5, y: 16.9 },
    { fruta: 1, x: 28.4, y: 9.4 },
    { fruta: 1, x: 28.5, y: 16.4 },
    { fruta: 1, x: 23.4, y: 4.2 },
  ],

  botones: [
    { x: 2.6, y: 12, da: 'turquesa' },
    { x: 28.4, y: 12, da: 'tomate' },
    { x: 13, y: 7, da: 'tomate' },
    { x: 19, y: 7, da: 'turquesa' },
  ],
  palancas: [],
  persianas: [
    { x: 11.4, y: 4, alto: 3, oye: 'tomate' },
    { x: 20.6, y: 4, alto: 3, oye: 'turquesa' },
  ],
  ascensores: [],
  cajas: [],

  decorado: {
    pared: { arriba: '#a4def2', medio: '#e3f5ee', abajo: '#ffeabf', lisa: true },
    rodajas: [{ x: 820, y: 96, r: 58, borde: '#fff6da', centro: '#ffe08f' }],
    nubes: [{ x: 160, y: 110, ancho: 140 }, { x: 660, y: 60, ancho: 90 }],
    mares: [{ y: 420, alto: 150, color: '#8fdcdc', semilla: 4 }, { y: 474, alto: 96, color: '#5fc0c8', semilla: 1 }],
    veleros: [{ x: 420, y: 440, ancho: 74, color: '#f3a58f' }],
    palmeras: [
      { x: 60, y: 360, alto: 210 }, { x: 890, y: 360, alto: 210, lado: -1 },
      { x: 300, y: 210, alto: 120, lado: -1 }, { x: 650, y: 210, alto: 120 },
      { x: 130, y: 540, alto: 150, lado: -1 }, { x: 850, y: 540, alto: 150 },
    ],
    luces: [{ x: 345, y: 124, hasta: 615, cuelga: 12 }],
  },
};
