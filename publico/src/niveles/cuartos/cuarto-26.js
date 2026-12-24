// © 2026 FilyRincon. Todos los derechos reservados.
// Todo va con palancas: al pasar hacia la izquierda se prenden y hacia la derecha se apagan. Para no moverlas hay que saltarlas.
export default {
  id: 26,
  nombre: 'La feria',
  metaSegundos: 120,

  mapa: [
    '################################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#...##########JJ################',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#___######MM#LL#############...#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#################LL##MM#####___#',
    '################################',
  ],

  inicio: [{ x: 2, y: 18 }, { x: 4.4, y: 18 }],
  vasos: [
    { fruta: 0, x: 26.6, y: 6 },
    { fruta: 1, x: 29, y: 6 },
  ],
  calcos: [
    { fruta: 0, x: 18, y: 16.9 },
    { fruta: 0, x: 14, y: 10.9 },
    { fruta: 0, x: 7, y: 9.4 },
    { fruta: 0, x: 18.4, y: 3.4 },
    { fruta: 1, x: 22, y: 16.9 },
    { fruta: 1, x: 11, y: 10.9 },
    { fruta: 1, x: 25.4, y: 9.4 },
    { fruta: 1, x: 15, y: 3 },
  ],

  botones: [],
  palancas: [
    { x: 10, y: 18, da: 'lima' },
    { x: 16.5, y: 12, da: 'lima' },
    { x: 20.5, y: 12, da: 'azul' },
    { x: 9, y: 6, da: 'azul' },
  ],
  persianas: [],
  ascensores: [
    { x0: 28, x1: 31, abajo: 18, arriba: 12, oye: 'lima' },
    { x0: 1, x1: 4, abajo: 12, arriba: 6, oye: 'azul' },
  ],
  cajas: [],

  decorado: {
    pared: { arriba: '#8fb0ea', medio: '#d3b6e6', abajo: '#f9c3b4', lisa: true },
    rodajas: [],
    estrellas: { semilla: 6, cuantas: 40, hasta: 260 },
    norias: [{ x: 590, y: 250, r: 175 }],
    toldos: [
      { x: 60, y: 450, ancho: 168, color: '#e08a7a', alto: 90 }, { x: 330, y: 450, ancho: 144, color: '#7fb5a8', alto: 90 }, { x: 700, y: 450, ancho: 120, color: '#e0a55f', alto: 90 },
      { x: 180, y: 290, ancho: 120, color: '#7fb5a8', alto: 70 }, { x: 640, y: 290, ancho: 144, color: '#d98aa6', alto: 70 },
    ],
    globos: [{ x: 280, y: 110, r: 24, color: '#ff9db4' }, { x: 322, y: 92, r: 26, color: '#ffd98a' }, { x: 160, y: 130, r: 22, color: '#9fe3dc' }],
    luces: [{ x: 30, y: 36, hasta: 330, cuelga: 20 }, { x: 330, y: 36, hasta: 630, cuelga: 26 }, { x: 630, y: 36, hasta: 930, cuelga: 20 }],
  },
};
