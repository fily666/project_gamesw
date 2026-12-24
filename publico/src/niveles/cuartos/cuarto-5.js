// © 2026 FilyRincon. Todos los derechos reservados.
// Empiezan lejos y sin verse el paso: tienen que encontrarse a mitad de camino y subir juntas.
export default {
  id: 5,
  nombre: 'La gran licuadora',
  metaSegundos: 75,

  mapa: [
    '################################',
    '#...######..#..................#',
    '#...######..#..................#',
    '#...######..#..................#',
    '#...........#..................#',
    '#...........########JJJ#####...#',
    '##########..################...#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#...#..........................#',
    '#...###########LLL####MM####___#',
    '#.......................########',
    '#.......................########',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#___###LL##MMMMMMMM##JJ#########',
    '################################',
  ],

  inicio: [{ x: 2, y: 6 }, { x: 29.5, y: 18 }],
  vasos: [
    { fruta: 0, x: 14.4, y: 5 },
    { fruta: 1, x: 17.2, y: 5 },
  ],
  calcos: [
    { fruta: 0, x: 8.8, y: 4.8 },
    { fruta: 1, x: 22, y: 15.4 },
    { fruta: 1, x: 15, y: 16.7 },
    { fruta: 1, x: 8, y: 15.4 },
    { fruta: 0, x: 6.5, y: 8.7 },
    { fruta: 0, x: 16.5, y: 9.7 },
    { fruta: 1, x: 23, y: 9.7 },
    { fruta: 0, x: 21.5, y: 2.8 },
  ],

  botones: [
    { x: 27.5, y: 18, da: 'turquesa' },
    { x: 11, y: 11, da: 'tomate' },
    { x: 7.5, y: 11, da: 'azul' },
    { x: 19.6, y: 11, da: 'azul' },
    { x: 25.6, y: 11, da: 'turquesa' },
    { x: 25.6, y: 5, da: 'turquesa' },
  ],
  palancas: [{ x: 5.6, y: 18, da: 'lima' }],
  persianas: [
    { x: 4.9, y: 4, alto: 2, oye: 'turquesa' },
    { x: 24.5, y: 14, alto: 4, oye: 'tomate' },
    { x: 12.5, y: 7, alto: 4, oye: 'azul' },
  ],
  ascensores: [
    { x0: 1, x1: 4, abajo: 18, arriba: 10, oye: 'lima' },
    { x0: 28, x1: 31, abajo: 11, arriba: 5, oye: 'turquesa' },
  ],
  cajas: [{ x: 7.4, y: 6 }],

  decorado: {
    pared: { arriba: '#ffc1d3', abajo: '#f58fae' },
    vidrios: { tapa: '#c7527c', frascos: ['#e87a9d', '#f7a3b9', '#ffcf7a', '#b07ad0'] },
    rodajas: [
      { x: 230, y: 480, r: 66, borde: '#ffd3df', centro: '#fbaac2' },
      { x: 800, y: 270, r: 50, borde: '#ffd3df', centro: '#fbaac2' },
    ],
    repisas: [
      { x: 150, y: 270, ancho: 120, semilla: 26 },
      { x: 600, y: 112, ancho: 150, semilla: 52 },
      { x: 780, y: 480, ancho: 110, semilla: 14 },
    ],
    licuadoras: [{ x: 470, y: 540, alto: 180 }],
    lamparas: [{ x: 560, y: 210, cable: 24 }],
  },
};
