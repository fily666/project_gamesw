// © 2026 FilyRincon. Todos los derechos reservados.
// Cada una sube por una cara de la montaña, y la máquina de cada cara se maneja desde la otra.
export default {
  id: 23,
  nombre: 'La montaña',
  metaSegundos: 80,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#.............####.............#',
    '#.............####.............#',
    '#.............####.............#',
    '#..........##########..........#',
    '#..........##########..........#',
    '#..........##########..........#',
    '#..........##########..........#',
    '#..........##########..........#',
    '#......##############___#......#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '########LLLLLLLLMMMMMMMM#___####',
    '################################',
  ],

  inicio: [{ x: 1.8, y: 18 }, { x: 28.6, y: 18 }],
  vasos: [
    { fruta: 0, x: 14.7, y: 5 },
    { fruta: 1, x: 17, y: 5 },
  ],
  calcos: [
    { fruta: 0, x: 11.5, y: 16.8 },
    { fruta: 0, x: 14.8, y: 15.6 },
    { fruta: 0, x: 5.5, y: 10.4 },
    { fruta: 0, x: 12, y: 4.4 },
    { fruta: 1, x: 20.5, y: 16.8 },
    { fruta: 1, x: 17.2, y: 15.6 },
    { fruta: 1, x: 26.5, y: 9.4 },
    { fruta: 1, x: 19, y: 4.4 },
  ],

  botones: [
    { x: 30, y: 18, da: 'turquesa' },
    { x: 7.8, y: 13, da: 'lima' },
    { x: 24.5, y: 13, da: 'tomate' },
    { x: 12, y: 8, da: 'azul' },
  ],
  palancas: [],
  persianas: [],
  ascensores: [
    { x0: 25, x1: 28, abajo: 18, arriba: 13, oye: 'lima' },
    { x0: 21, x1: 24, abajo: 13, arriba: 8, oye: 'azul' },
  ],
  ventiladores: [
    { x0: 4, x1: 7, y: 18, alto: 6, oye: 'turquesa' },
    { x0: 9, x1: 11, y: 13, alto: 6, oye: 'tomate' },
  ],
  cajas: [],

  decorado: {
    pared: { arriba: '#b5d6f7', medio: '#dcebfb', abajo: '#f6f0fa', lisa: true },
    rodajas: [{ x: 830, y: 100, r: 46, borde: '#ffffff', centro: '#fff0c0' }],
    picos: [
      { x: 170, y: 560, ancho: 520, alto: 440 }, { x: 800, y: 560, ancho: 560, alto: 400, color: '#a9b9dd' }, { x: 480, y: 560, ancho: 620, alto: 500, color: '#8fa8d2' },
    ],
    nubes: [{ x: 120, y: 90, ancho: 120 }, { x: 340, y: 60, ancho: 90 }, { x: 700, y: 150, ancho: 110 }],
    pinos: [{ x: 60, y: 540, alto: 130 }, { x: 105, y: 540, alto: 96 }, { x: 905, y: 540, alto: 120 }, { x: 255, y: 390, alto: 80 }, { x: 735, y: 390, alto: 76 }],
    cristales: [{ x: 480, y: 540, alto: 76, semilla: 4 }],
    hielos: true,
  },
};
