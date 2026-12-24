// © 2026 FilyRincon. Todos los derechos reservados.
// Aparecen los botones con reloj: siguen activos `dura` segundos después de soltarlos.
export default {
  id: 8,
  nombre: 'La panadería',
  metaSegundos: 85,

  mapa: [
    '################################',
    '#......##......................#',
    '#......##......................#',
    '#......##......................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#########MMM####LLL####........#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#...##MMMMMMM####JJ#######GG...#',
    '#..............................#',
    '#.............................##',
    '#...........................####',
    '#...........................####',
    '#___########LLLLLLL#############',
    '################################',
  ],

  inicio: [{ x: 8.2, y: 18 }, { x: 5.6, y: 18 }],
  vasos: [
    { fruta: 0, x: 1.8, y: 8 },
    { fruta: 1, x: 4, y: 8 },
  ],
  calcos: [
    { fruta: 0, x: 15.5, y: 16.8 },
    { fruta: 0, x: 26.5, y: 16.2 },
    { fruta: 0, x: 17.5, y: 6.6 },
    { fruta: 0, x: 13, y: 5.4 },
    { fruta: 1, x: 9.5, y: 11.8 },
    { fruta: 1, x: 18, y: 11.2 },
    { fruta: 1, x: 27, y: 7.4 },
    { fruta: 1, x: 10.5, y: 6.6 },
  ],

  botones: [
    { x: 10.4, y: 18, da: 'turquesa', dura: 3 },
    { x: 14.4, y: 13, da: 'tomate', dura: 2 },
    { x: 24.6, y: 13, da: 'azul' },
    { x: 21.6, y: 13, da: 'tomate' },   // para no quedar encerradas entre las dos persianas
    { x: 20.8, y: 8, da: 'azul' },
    { x: 6, y: 8, da: 'azul' },
  ],
  palancas: [{ x: 24, y: 18, da: 'lima' }],
  persianas: [
    { x: 21, y: 14, alto: 4, oye: 'turquesa' },
    { x: 20.3, y: 9, alto: 4, oye: 'tomate' },
    { x: 22.8, y: 9, alto: 4, oye: 'azul' },
    { x: 8, y: 4, alto: 4, oye: 'azul' },
  ],
  ascensores: [{ x0: 1, x1: 4, abajo: 18, arriba: 13, oye: 'lima' }],
  cajas: [],

  decorado: {
    pared: { arriba: '#f9d9b8', abajo: '#dd9a78' },
    rodajas: [],
    hornos: [{ x: 340, y: 540, ancho: 170 }, { x: 770, y: 390, ancho: 130 }, { x: 640, y: 240, ancho: 120 }],
    panes: [
      { x: 40, y: 110, cuantos: 3 }, { x: 330, y: 130, cuantos: 4 }, { x: 740, y: 120, cuantos: 4 },
      { x: 150, y: 330, cuantos: 4 }, { x: 440, y: 480, cuantos: 3 },
    ],
  },
};
