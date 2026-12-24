// © 2026 FilyRincon. Todos los derechos reservados.
// Gorros, gafas, fondos y marcos del avatar, en SVG.
const VINO = '#4b1236';
const linea = (d, color, grosor, mas = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round"${mas}/>`;
const forma = (d, color, mas = '') => `<path d="${d}" fill="${color}"${mas}/>`;
const bola = (x, y, r, color, mas = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"${mas}/>`;
const estrella = (x, y, r, color) => forma([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => {
  const a = k * Math.PI / 5, d = k % 2 ? r * .48 : r;
  return `${k ? 'L' : 'M'}${(x + Math.sin(a) * d).toFixed(2)} ${(y - Math.cos(a) * d).toFixed(2)}`;
}).join('') + 'Z', color);
const vueltas = (cuantas, dibujo) => Array.from({ length: cuantas }, (_, k) => dibujo(k, k / cuantas * 360)).join('');

/** Van sobre la cabeza: la frente queda cerca de -12. */
export const GORROS = {
  gorra: forma('M-14-9.5C-15-20-8-25.5 0-25.5S15-20 14-9.5Q0-14-14-9.5Z', '#e8402a') + forma('M0-25.5C6.5-24 8.6-17 8.4-11.5Q3.5-12.7 0-12.7Z', '#c92f1b')
    + forma('M5.5-12.2C14-14.5 22-13 25-8.6C20-6.2 12-6.6 5.5-9Z', '#a8230f') + `<rect x="-2.6" y="-27" width="5.2" height="2.6" rx="1.3" fill="#a8230f"/>`,
  flor: `<g transform="translate(-10 -14)">${forma('M4 3Q12 6 13-1Q6-4 4 3Z', '#4d9a2a')}${vueltas(5, (k, a) => `<ellipse transform="rotate(${a})" cy="-5" rx="3.9" ry="4.7" fill="${k % 2 ? '#ff7fa8' : '#ff94b8'}"/>`)}${bola(0, 0, 3, '#ffd21f')}</g>`,
  lana: forma('M-14.5-9C-15-21-7-26 0-26S15-21 14.5-9Z', '#00a7a0') + linea('M-9.5-20.5L-6.4-15.6L-3.2-20.5L0-15.6L3.2-20.5L6.4-15.6L9.5-20.5', '#fff1e0', 1.9)
    + `<rect x="-16.5" y="-13.5" width="33" height="7" rx="3.5" fill="#007f7a"/>` + linea('M-11.5-12v4M-6.9-12v4M-2.3-12v4M2.3-12v4M6.9-12v4M11.5-12v4', '#00a7a0', 1.5) + bola(0, -28, 4.6, '#fff1e0') + bola(-1.2, -29.2, 1.6, '#fff'),
  chef: `<g fill="#fff">${bola(-8.5, -22, 6.6, '#f1e3e8')}${bola(8.5, -22, 6.6, '#f1e3e8')}${bola(0, -25, 8, '#fff')}<rect x="-11" y="-23" width="22" height="13"/></g>`
    + linea('M-5-20v5M0-21v6M5-20v5', '#dcc6cf', 1.5) + `<rect x="-12.5" y="-14" width="25" height="5.4" rx="2" fill="#f1e3e8"/>`,
  fiesta: `<g transform="rotate(-9 0 -10)">${forma('M-10.5-10L0-33L10.5-10Q0-6.4-10.5-10Z', '#8d4be6')}${forma('M-7.4-16.8L-4.3-23.6L7.4-16.8L10.5-10Q9.6-9.6 8.4-9.3Z', '#ffd21f')}${bola(0, -33, 3.6, '#ff5c8a')}${bola(2, -26, 1.2, '#fff')}${bola(-4.6, -12, 1.4, '#fff')}</g>`,
  audifonos: linea('M-17-2C-19-22-8-24.5 0-24.5S19-22 17-2', VINO, 4) + linea('M-13.6-14C-10-21.5-5-22.6 0-22.6', '#8f3f6e', 1.4)
    + [-1, 1].map(s => `<rect x="${s * 17.6 - 4}" y="-7.5" width="8" height="14" rx="4" fill="#ff5c8a"/><rect x="${s * 15.2 - 1.6}" y="-6" width="3.2" height="11" rx="1.6" fill="${VINO}"/>`).join(''),
  vueltiao: `<ellipse cy="-12" rx="24" ry="6.6" fill="#d9b98a"/><ellipse cy="-13" rx="24" ry="6.4" fill="#fbe6c3"/><ellipse cy="-13" rx="19.5" ry="4.8" fill="none" stroke="#2a1410" stroke-width="1.7" stroke-dasharray="3.4 2.4"/>`
    + forma('M-11.5-13C-11-22-10-27-5.5-27Q0-24.6 5.5-27C10-27 11-22 11.5-13Q0-9.6-11.5-13Z', '#fbe6c3') + forma('M-11.6-14.2L-11.2-18.4Q0-15.4 11.2-18.4L11.6-14.2Q0-10.8-11.6-14.2Z', '#2a1410')
    + linea('M-9-15l2-1.4 2 2 2-1.6 2 1.8 2-1.8 2 1.6 2-2 2 1.4', '#fbe6c3', 1.1) + linea('M-10.2-22Q0-19 10.2-22', '#2a1410', 1.5, ' stroke-dasharray="2.6 1.8"'),
  mago: `<ellipse cy="-11" rx="20" ry="5" fill="#3d1470"/>` + forma('M-12.5-11.5C-9-20-8-28-1-33C4-36 9-34 12-30C8-31 5.6-30 5.4-27C6-20 10-17 12.5-11.5Q0-7.4-12.5-11.5Z', '#5f24ab')
    + forma('M-12.5-11.5L-11-15Q0-11.4 11-15.2L12.5-11.5Q0-7.4-12.5-11.5Z', '#ffd21f') + estrella(-2, -21.5, 3.1, '#ffd21f') + estrella(4.4, -18.4, 1.7, '#ffe98f') + estrella(1.4, -28.6, 1.7, '#ffe98f'),
  sombrilla: `<g transform="translate(-3 -13) rotate(-12)">${linea('M0 2V-17', '#e2b97a', 1.8)}${forma('M-15-9Q-13-19 0-20.5Q13-19 15-9Q11.2-11.4 7.5-9Q3.8-11.4 0-9Q-3.8-11.4-7.5-9Q-11.2-11.4-15-9Z', '#ff5c8a')}${forma('M0-20.5Q-6.5-17-7.5-9Q-3.8-11.4 0-9Q3.8-11.4 7.5-9Q6.5-17 0-20.5Z', '#ffd21f')}${bola(0, -21, 1.5, '#e2b97a')}</g>`,
  corona: forma('M-13-10L-15-25L-7.4-18.6L0-29L7.4-18.6L15-25L13-10Q0-6.6-13-10Z', '#ffc414') + forma('M-13-10L-13.6-14.4Q0-10.6 13.6-14.4L13-10Q0-6.6-13-10Z', '#e09c00')
    + bola(-15, -25, 2, '#ffe98f') + bola(15, -25, 2, '#ffe98f') + bola(0, -29, 2.4, '#ffe98f') + bola(0, -16, 2.4, '#e8402a') + bola(-7.6, -14.8, 1.7, '#00a7a0') + bola(7.6, -14.8, 1.7, '#00a7a0'),
};

const CORAZON = 'M0 6.6C-8 1.6-8.8-5-4-5.8C-1.8-6.2 0-4.4 0-3.2C0-4.4 1.8-6.2 4-5.8C8.8-5 8 1.6 0 6.6Z';
/** Van centradas en los ojos. */
export const GAFAS = {
  redondas: `<g fill="#ffffff55" stroke="${VINO}" stroke-width="1.9"><circle cx="-6.6" r="6.3"/><circle cx="6.6" r="6.3"/></g>` + linea('M-13-1.5L-16-3M13-1.5L16-3', VINO, 1.9),
  sol: forma('M-14.5-5.5H14.5Q14.6 5.6 7.6 5.6Q2-0 0-1.4Q-2 0-7.6 5.6Q-14.6 5.6-14.5-5.5Z', '#2a0820') + linea('M-11.5-2.6L-8.6 1.6M3.6-2.6L6.5 1.6', '#8f5f86', 1.7),
  corazon: [-1, 1].map(s => forma(CORAZON, '#e01e4a', ` transform="translate(${s * 7} 0) scale(1.08)"`) + linea('M-3.6-3.2Q-5-2-4.4 0', '#ff9db4', 1.5, ` transform="translate(${s * 7} 0)"`)).join('') + linea('M-1.6-2.6Q0-3.8 1.6-2.6', '#e01e4a', 2),
  estrella: linea('M-3-1.5Q0-3 3-1.5', '#d6331d', 2.2) + [-1, 1].map(s => estrella(s * 7.4, .6, 9.6, '#d6331d') + estrella(s * 7.4, .6, 6.8, '#ffe45c')).join(''),
  antifaz: `<path fill-rule="evenodd" fill="#00857f" d="M-17-5.5Q-9-11 0-5.6Q9-11 17-5.5Q16.6 6 7.6 7.4Q2.4 7 0 3.4Q-2.4 7-7.6 7.4Q-16.6 6-17-5.5ZM-10.6 0A5 5.9 0 1 0-.6 0A5 5.9 0 1 0-10.6 0ZM.6 0A5 5.9 0 1 0 10.6 0A5 5.9 0 1 0 .6 0Z"/>`,
};

const liso = (color, luz) => `<rect x="-34" y="-36" width="68" height="70" fill="${color}"/><circle cx="0" cy="34" r="27" fill="${luz}"/>`;
const rodaja = (x, y, r, borde, pulpa) => bola(x, y, r, borde) + bola(x, y, r * .84, pulpa) + vueltas(8, (k, a) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0-${r * .14}Q${r * .28}-${r * .62} 0-${r * .74}Q-${r * .28}-${r * .62} 0-${r * .14}Z" fill="${borde}"/>`);
/** Lo que hay detrás de la fruta. Se recorta en redondo. */
export const FONDOS = {
  coral: liso('#f98873', '#ffa391'),
  menta: liso('#7fd4c8', '#a3e6dc'),
  cielo: liso('#7cc0ff', '#a6d6ff'),
  uva: liso('#a77bf0', '#c3a2fa'),
  rayas: `<rect x="-34" y="-36" width="68" height="70" fill="#ffd21f"/>` + [-28, -14, 0, 14, 28].map(x => `<rect x="${x - 3.5}" y="-36" width="7" height="70" fill="#8d4be6"/>`).join(''),
  rodajas: `<rect x="-34" y="-36" width="68" height="70" fill="#d8f2c4"/>` + rodaja(-19, -13, 9.5, '#ffd21f', '#fff3a0') + rodaja(20, -8, 8.5, '#ff9222', '#ffe0b5') + rodaja(-23, 14, 7.5, '#ff7f6b', '#ffd9d1') + rodaja(23, 15, 8, '#8fc93a', '#eaf7c8') + rodaja(3, -25, 6, '#8fc93a', '#eaf7c8'),
  confeti: `<rect x="-34" y="-36" width="68" height="70" fill="#fff1e0"/>` + [[-22, -8, '#e8402a', 20], [-13, -21, '#8d4be6', 60], [4, -24, '#00a7a0', -30], [18, -17, '#ffb800', 15], [25, 0, '#e8402a', 75], [21, 14, '#8d4be6', -20], [-26, 8, '#00a7a0', 50], [-18, 21, '#ffb800', -40], [9, -14, '#ff5c8a', 40], [-4, -15, '#ffb800', 10], [26, -9, '#00a7a0', 30], [-27, -1, '#ff5c8a', 80]]
    .map(([x, y, c, g]) => `<rect transform="translate(${x} ${y}) rotate(${g})" x="-2.6" y="-1.3" width="5.2" height="2.6" rx=".8" fill="${c}"/>`).join(''),
  noche: liso('#2b1a5e', '#3d2880') + bola(16, -15, 7.5, '#ffe98f') + bola(19.4, -17.4, 6.6, '#2b1a5e') + estrella(-18, -11, 3, '#ffe98f') + estrella(-8, -22, 2, '#fff') + estrella(24, 5, 2.2, '#fff') + estrella(-24, 7, 2, '#fff') + bola(4, -24, .9, '#fff') + bola(-13, -2, .9, '#fff'),
};

const aro = (color, grosor, r = 29) => `<circle cy="1" r="${r}" fill="none" stroke="${color}" stroke-width="${grosor}"/>`;
/** El borde. Sin marco queda blanco, como una calcomanía. */
export const MARCOS = {
  '': aro('#fff', 3),
  madera: aro('#8a4a1c', 5.4, 28.6) + aro('#c9793a', 2.6, 28.6) + `<circle cy="1" r="28.6" fill="none" stroke="#a65f2a" stroke-width="1" stroke-dasharray="9 4 3 6"/>`
    + [45, 135, 225, 315].map(a => `<g transform="translate(0 1) rotate(${a})">${bola(0, -28.6, 1.5, '#ffd98a')}</g>`).join(''),
  luces: aro(VINO, 5.6, 28.4) + vueltas(14, (k, a) => `<g transform="translate(0 1) rotate(${a})">${bola(0, -28.4, 2.7, k % 2 ? '#ff7f6b' : '#ffd21f')}${bola(-.7, -29.2, .8, '#fff')}</g>`),
  hielo: aro('#8fd8f5', 5.2, 28.6) + aro('#e4f8ff', 1.8, 29.6) + [[-60, 5], [-38, 8], [-14, 5], [12, 7], [36, 5], [58, 8]].map(([a, l]) => `<path transform="translate(0 1) rotate(${a})" d="M-3.4-27.4H3.4L0-${27.4 - l}Z" fill="#b9e9fb"/>`).join(''),
  dorado: aro('#b87900', 6, 28.2) + aro('#ffc414', 3.8, 28.2) + aro('#ffe98f', 1.1, 29.2) + [-28, 28].map(a => `<path transform="translate(0 1) rotate(${180 + a})" d="M0-25Q5-29.5 0-34Q-5-29.5 0-25Z" fill="#4d9a2a"/>`).join('') + rodaja(0, 28.4, 5, '#e09c00', '#fff3a0'),
};
