// © 2026 FilyRincon. Todos los derechos reservados.
// Las lanchas hacen de escalera: suben por turnos, así que quien maneja los botones debe alternarlos.
export default {
  id: 16,
  nombre: 'El muelle',
  metaSegundos: 95,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#####JJ####..........####JJ#####',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#......................#G#####.#',
    '#..............................#',
    '##########JJJJJJJJJJJJJJJJJJJJJ#',
    '################################',
  ],

  inicio: [{ x: 1.8, y: 18 }, { x: 4.8, y: 18 }],
  vasos: [
    { fruta: 0, x: 1.8, y: 8 },
    { fruta: 1, x: 3.9, y: 8 },
  ],
  calcos: [
    { fruta: 0, x: 12.5, y: 13.4 },
    { fruta: 0, x: 28.4, y: 14.6 },
    { fruta: 0, x: 29.4, y: 6.2 },
    { fruta: 0, x: 13, y: 5.4 },
    { fruta: 1, x: 12.5, y: 9.4 },
    { fruta: 1, x: 26.6, y: 14.6 },
    { fruta: 1, x: 26, y: 5.2 },
    { fruta: 1, x: 6, y: 5.2 },
  ],

  botones: [
    { x: 3.3, y: 18, da: 'turquesa' },
    { x: 7.3, y: 18, da: 'tomate' },
    { x: 23, y: 8, da: 'turquesa' },
    { x: 28.4, y: 8, da: 'tomate' },
    { x: 9, y: 8, da: 'tomate' },
  ],
  palancas: [],
  persianas: [],
  ascensores: [
    { x0: 11, x1: 14, abajo: 16, arriba: 12, oye: 'turquesa' },
    { x0: 16, x1: 19, abajo: 12, arriba: 8, oye: 'tomate' },
  ],
  cajas: [],

  decorado: {
    pared: { arriba: '#ffdcc0', medio: '#ffeedd', abajo: '#9fd6de', lisa: true },
    rodajas: [{ x: 470, y: 330, r: 78, borde: '#fff6da', centro: '#ffe0a0' }],
    nubes: [{ x: 210, y: 130, ancho: 140 }, { x: 560, y: 90, ancho: 110 }, { x: 800, y: 150, ancho: 150 }],
    mares: [{ y: 390, alto: 180, color: '#8accd8', semilla: 2 }, { y: 450, alto: 120, color: '#62b0c4', semilla: 9 }],
    veleros: [{ x: 860, y: 412, ancho: 66, color: '#f3c98b' }],
    faros: [{ x: 215, y: 540, alto: 235 }],
    lamparas: [{ x: 780, y: 270, cable: 26 }],
  },
};
