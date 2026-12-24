// © 2026 FilyRincon. Todos los derechos reservados.
// Las puertas de la carpa se abren desde lo más alto y solo por unos segundos: hay que bajar a la carrera.
export default {
  id: 25,
  nombre: 'El circo',
  metaSegundos: 50,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#....####..............####....#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#GG#........................#GG#',
    '#...........###JJ###...........#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '######GG################GG######',
    '################################',
  ],

  inicio: [{ x: 3, y: 18 }, { x: 28, y: 18 }],
  vasos: [
    { fruta: 0, x: 14.7, y: 18 },
    { fruta: 1, x: 17, y: 18 },
  ],
  calcos: [
    { fruta: 0, x: 4.4, y: 14.6 },
    { fruta: 0, x: 1.8, y: 7.4 },
    { fruta: 0, x: 11, y: 4.4 },
    { fruta: 0, x: 13, y: 11.4 },
    { fruta: 1, x: 27.6, y: 14.6 },
    { fruta: 1, x: 30.2, y: 7.4 },
    { fruta: 1, x: 21, y: 4.4 },
    { fruta: 1, x: 19, y: 11.4 },
  ],

  botones: [
    { x: 6.5, y: 6, da: 'turquesa', dura: 7 },
    { x: 25.5, y: 6, da: 'tomate', dura: 7 },
    { x: 18, y: 18, da: 'turquesa', dura: 2 },   // para salir si una entró sola
  ],
  palancas: [],
  persianas: [
    { x: 12.4, y: 14, alto: 4, oye: 'tomate' },
    { x: 19.6, y: 14, alto: 4, oye: 'turquesa' },
  ],
  ascensores: [],
  cajas: [],

  decorado: {
    pared: { arriba: '#ffe6b8', medio: '#ffd0b0', abajo: '#f2a3a0', lisa: true },
    rodajas: [],
    confeti: { semilla: 8, cuantos: 60 },
    carpas: [{ x: 480, y: 540, ancho: 620, alto: 470, color: '#ee8f86' }],
    globos: [
      { x: 70, y: 120, r: 24, color: '#ff9db4' }, { x: 112, y: 96, r: 26, color: '#ffd98a' }, { x: 850, y: 110, r: 26, color: '#9fe3dc' }, { x: 895, y: 136, r: 23, color: '#ff9db4' },
      { x: 330, y: 440, r: 20, color: '#ffd98a' }, { x: 640, y: 440, r: 20, color: '#9fe3dc' },
    ],
    luces: [
      { x: 30, y: 36, hasta: 330, cuelga: 22 }, { x: 330, y: 36, hasta: 630, cuelga: 28 }, { x: 630, y: 36, hasta: 930, cuelga: 22 }, { x: 380, y: 424, hasta: 580, cuelga: 10 },
    ],
  },
};
