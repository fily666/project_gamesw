// © 2026 FilyRincon. Todos los derechos reservados.
/* Leyenda del mapa. Cada letra es una casilla; x crece a la derecha, y hacia abajo.
     #  sólido            L  jugo de limón     J  jabón
     .  vacío             M  jugo de mora      _  hueco donde descansa un ascensor
     G  gelatina (rebota)
   Las posiciones de los objetos van en casillas y marcan su base (y = piso que pisan). */
export default {
  id: 1,
  nombre: 'El puesto de jugos',
  metaSegundos: 60,

  mapa: [
    '################################',
    '#.................#............#',
    '#.................#............#',
    '#.................#............#',
    '#............##................#',
    '#........................#######',
    '#........................#######',
    '#.........#.............########',
    '#...##MMM######..###JJJ#########',
    '#..............##..............#',
    '#..............................#',
    '#..............................#',
    '#..............................#',
    '#___####LLL##########MM#####...#',
    '#..............................#',
    '#.............................##',
    '#...........................####',
    '#...........................####',
    '########LLL###MMM####JJ#########',
    '################################',
  ],

  // fruta: 0 = Limón, 1 = Mora
  inicio: [{ x: 2, y: 18 }, { x: 4.3, y: 18 }],
  vasos: [
    { fruta: 0, x: 27, y: 5 },
    { fruta: 1, x: 29.6, y: 5 },
  ],
  calcos: [
    { fruta: 0, x: 9.5, y: 16.9 },
    { fruta: 1, x: 15.5, y: 16.9 },
    { fruta: 1, x: 22, y: 15.2 },
    { fruta: 1, x: 22, y: 11.7 },
    { fruta: 0, x: 9.5, y: 11.7 },
    { fruta: 1, x: 7.5, y: 6.7 },
    { fruta: 0, x: 14, y: 3.2 },
    { fruta: 0, x: 21.5, y: 5.3 },
  ],

  // Conexiones: botones y palancas DAN una señal; persianas, ascensores y ventiladores la OYEN.
  // Un botón con `dura: 3` sigue activo 3 segundos después de soltarlo.
  // ventiladores: [{ x0, x1, y, alto, oye }] sopla desde y hacia arriba. Sin `oye` está siempre prendido.
  // Las señales son los colores de src/dibujo/pincel.js: turquesa, tomate, lima, azul.
  botones: [
    { x: 25.4, y: 13, da: 'turquesa' },
    { x: 13, y: 13, da: 'turquesa' },
    { x: 16, y: 9, da: 'tomate' },
  ],
  palancas: [{ x: 5.6, y: 13, da: 'lima' }],
  persianas: [
    { x: 19.5, y: 9, alto: 4, oye: 'turquesa' },
    { x: 18.5, y: 4, alto: 4, oye: 'tomate' },
  ],
  ascensores: [{ x0: 1, x1: 4, abajo: 13, arriba: 8, oye: 'lima' }],
  cajas: [{ x: 12.3, y: 8 }],

  // Solo adorno, en píxeles de dibujo (30 por casilla). Los que hay están en src/dibujo/adornos.js.
  decorado: {
    pared: { arriba: '#ffc4b2', abajo: '#ffa492' },
    rodajas: [
      { x: 415, y: 122, r: 88, borde: '#ffd9c4', centro: '#ffb79f' },
      { x: 760, y: 84, r: 74, borde: '#ffd9c4', centro: '#ffb79f' },
      { x: 420, y: 480, r: 84, borde: '#ffbfa6', centro: '#ff9f8a' },
      { x: 660, y: 336, r: 60, borde: '#ffcab2', centro: '#ffab96' },
    ],
    repisas: [
      { x: 56, y: 128, ancho: 150, semilla: 5 },
      { x: 64, y: 334, ancho: 130, semilla: 23 },
      { x: 268, y: 334, ancho: 140, semilla: 41 },
      { x: 610, y: 488, ancho: 200, semilla: 9 },
      { x: 130, y: 488, ancho: 100, semilla: 60 },
    ],
    lamparas: [
      { x: 250, y: 30, cable: 44 },
      { x: 640, y: 30, cable: 38 },
    ],
  },
};
