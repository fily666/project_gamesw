// © 2026 FilyRincon. Todos los derechos reservados.
// Dos troncos para dos caminos: con uno, pisar el botón ayuda a la de arriba; con el otro, a la de abajo.
export default {
  id: 21,
  nombre: 'La selva',
  metaSegundos: 70,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#####.........####.........#####',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#####.........####.........#####',
    '#.##...........##...........##.#',
    '#.##...........##...........##.#',
    '#.##...........##...........##.#',
    '#.##...........##...........##.#',
    '#J##JJJJJJJJJJJ##JJJJJJJJJJJ##J#',
    '################################',
  ],

  inicio: [{ x: 2, y: 13 }, { x: 2, y: 7 }],
  vasos: [
    { fruta: 0, x: 17, y: 7 },
    { fruta: 1, x: 14.9, y: 7 },
  ],
  calcos: [
    { fruta: 0, x: 9.5, y: 11 },
    { fruta: 0, x: 15, y: 10.6 },
    { fruta: 0, x: 22.5, y: 11 },
    { fruta: 0, x: 29.4, y: 11 },
    { fruta: 1, x: 9.5, y: 4.4 },
    { fruta: 1, x: 16, y: 4 },
    { fruta: 1, x: 22.5, y: 4.4 },
    { fruta: 1, x: 27.6, y: 4.4 },
  ],

  botones: [
    { x: 16.5, y: 13, da: 'lima' },
    { x: 29, y: 7, da: 'azul' },
    { x: 28.2, y: 13, da: 'azul' },     // por si las dos quedan abajo
  ],
  palancas: [],
  persianas: [],
  ascensores: [
    { x0: 7, x1: 12, abajo: 13, arriba: 7, oye: 'lima' },
    { x0: 20, x1: 25, abajo: 7, arriba: 13, oye: 'azul' },    // al revés: con la señal baja
  ],
  cajas: [],

  decorado: {
    pared: { arriba: '#e2f3c4', medio: '#aedcae', abajo: '#6fb79c', lisa: true },
    rodajas: [{ x: 700, y: 86, r: 50, borde: '#fffbe0', centro: '#fff0b0' }],
    lomas: [{ base: 560, color: '#7fbf8f', semilla: 3, alto: 330 }, { base: 560, color: '#5aa582', semilla: 7, alto: 190 }],
    mares: [{ y: 500, alto: 70, color: '#6cc3c0', semilla: 6 }],
    palmeras: [{ x: 60, y: 210, alto: 160 }, { x: 900, y: 210, alto: 160, lado: -1 }, { x: 430, y: 390, alto: 130, lado: -1 }, { x: 880, y: 390, alto: 130, lado: -1 }],
    lianas: [
      { x: 210, y: 30, largo: 150, semilla: 1 }, { x: 330, y: 30, largo: 90, semilla: 2 }, { x: 400, y: 30, largo: 130, semilla: 3 },
      { x: 590, y: 30, largo: 110, semilla: 4 }, { x: 680, y: 30, largo: 170, semilla: 5 }, { x: 780, y: 30, largo: 100, semilla: 6 },
      { x: 50, y: 240, largo: 90, semilla: 7 }, { x: 515, y: 240, largo: 76, semilla: 8 }, { x: 830, y: 240, largo: 90, semilla: 9 },
    ],
  },
};
