// © 2026 FilyRincon. Todos los derechos reservados.
// Las frutas y sus caras, en SVG. Usan las mismas medidas que las frutas del juego: el centro en 0,0 y unos 18 de radio.
// Así el gorro que se ve en el avatar le queda igual a la fruta mientras se juega.
const TINTA = '#2a0820', HOJA = '#4d9a2a', HOJA_CLARA = '#8bd35f';

const bola = (x, y, r, color, mas = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"${mas}/>`;
const ovalo = (x, y, rx, ry, color, mas = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"${mas}/>`;
const forma = (d, color, mas = '') => `<path d="${d}" fill="${color}"${mas}/>`;
const linea = (d, color, grosor, mas = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round"${mas}/>`;
const dentro = (id, silueta, dibujo) => `<clipPath id="${id}">${silueta}</clipPath><g clip-path="url(#${id})">${dibujo}</g>`;

const hoja = (y = -19) => `<g transform="translate(0 ${y})">${forma('M0 0Q4-12 16-9Q12 2 0 0Z', HOJA)}${linea('M1-.8Q7-5 13-7.5', HOJA_CLARA, 1.3)}<rect x="-2" y="-4" width="4" height="6" rx="1.5" fill="#6b4a10"/></g>`;
const corona = (y, color = HOJA) => [-2, -1, 0, 1, 2].map(k =>
  `<path transform="translate(0 ${y}) rotate(${k * 31})" d="M-3.6 0Q-3-9 0-${12 - Math.abs(k)}Q3-9 3.6 0Z" fill="${color}"/>`).join('');

const LIMON = 'M0-20C5-18 8-16 12-11C19-3 18 8 10 13C5 16-5 16-10 13C-18 8-19-3-12-11C-8-16-5-18 0-20Z';
const FRESA = 'M0 18C-8 15-18 4-18-5C-18-13-11-17-5-16Q0-14 5-16C11-17 18-13 18-5C18 4 8 15 0 18Z';
const AGUACATE = 'M0-20C7-20 10-14 12-7C14-1 18 2 18 7C18 14 10 18 0 18S-18 14-18 7C-18 2-14-1-12-7C-10-14-7-20 0-20Z';

/** Cada una es { cuerpo, arriba, luz }: `arriba` es lo que se quita al ponerle un gorro. */
export const FRUTAS = {
  limon: { luz: '#ffd21f', pierna: '#8a5a00', arriba: hoja(),
    cuerpo: forma(LIMON, '#f0b000') + dentro('i', `<path d="${LIMON}"/>`,
      ovalo(-4, -4, 18, 19, '#ffd21f') + ovalo(-9, -8, 3, 5.5, '#fff3a0', ' opacity=".5"') + [[10, 6], [6, 11], [-9, 9], [12, -2]].map(([x, y]) => bola(x, y, 1, '#e09c00')).join('')) },
  mora: { luz: '#8d4be6', pierna: '#3d1470', arriba: corona(-14) + '<rect x="-5" y="-17" width="10" height="5" rx="2.5" fill="#6fc043"/>',
    cuerpo: ovalo(0, 0, 16, 16.5, '#4a1890') + [[-11, 3, 7.5], [-4, 4, 6.8], [3, 4, 6.8], [10, 3, 7]].map(([y, n, ancho]) =>
      Array.from({ length: n }, (_, k) => { const x = +((k - (n - 1) / 2) * ancho).toFixed(1), s = x + y > 5;
        return bola(x, y, 5, s ? '#5f24ab' : '#7a37cf') + bola(+(x - 1.4).toFixed(1), y - 1.5, 1.7, s ? '#8d4be6' : '#c9a4ff'); }).join('')).join('') + ovalo(0, 2, 12.5, 9.5, '#6a2bb8') },
  naranja: { luz: '#ff9a2e', pierna: '#9a4300', arriba: hoja(-17),
    cuerpo: bola(0, 0, 17.5, '#e86f00') + dentro('i', '<circle r="17.5"/>', bola(-3, -3, 17.5, '#ff9222') + ovalo(-9, -9, 3, 5, '#ffcf8f', ' opacity=".7" transform="rotate(35 -9 -9)"')
      + [[11, 5], [7, 11], [-8, 11], [13, -3], [-12, 5], [0, 14]].map(([x, y]) => bola(x, y, .9, '#d96500')).join('')) },
  fresa: { luz: '#ff5a5a', pierna: '#8f1526', arriba: corona(-14),
    cuerpo: forma(FRESA, '#c91f35') + dentro('i', `<path d="${FRESA}"/>`, ovalo(-3, -5, 18, 20, '#f03a4a')
      + [[-13, -6], [-10, 5], [12, 4], [14, -7], [-5, 12], [5, 12], [0, 15.5], [-8, -12], [8, -12]].map(([x, y]) => ovalo(x, y, 1, 1.6, '#ffd98a')).join('')) },
  sandia: { luz: '#3fae49', pierna: '#14532d', arriba: linea('M0-17Q1-22 6-22', '#6b8f2a', 2.6),
    cuerpo: bola(0, 0, 18, '#1f7a3a') + dentro('i', '<circle r="18"/>', bola(-2, -2, 17.5, '#4fb84f')
      + ['M-13-18Q-20 0-12 18', 'M-5-19Q-9 0-4 19', 'M5-19Q9 0 4 19', 'M13-18Q20 0 12 18'].map(d => linea(d, '#1f7a3a', 3.4, ' stroke-dasharray="4 1.6"')).join('') + ovalo(0, 2.5, 12.5, 9.5, '#4fb84f')) },
  kiwi: { luz: '#8fc93a', pierna: '#4d3115', arriba: linea('M0-17v-3.5', '#4d3115', 3),
    cuerpo: bola(0, 0, 18, '#7a5230') + bola(0, 0, 15.8, '#8fc93a') + bola(0, 0, 15.8, '#a9dc55', ' opacity=".55"') + ovalo(0, 1, 10, 8.8, '#e4f3b2')
      + Array.from({ length: 14 }, (_, k) => { const a = k / 14 * 360; return `<ellipse transform="rotate(${a.toFixed(0)}) translate(0 -12.8)" rx=".9" ry="1.7" fill="${TINTA}"/>`; }).join('') },
  pina: { luz: '#f6b21b', pierna: '#7a4a00', arriba: `<g transform="translate(0 -14)">${[[-34, 11], [34, 11], [-17, 15], [17, 15], [0, 18]].map(([g, a], k) =>
    `<path transform="rotate(${g})" d="M-3.4 1Q-3-${a * .6} 0-${a}Q3-${a * .6} 3.4 1Z" fill="${k > 1 ? '#5cb531' : '#3f8a2a'}"/>`).join('')}</g>`,
    cuerpo: ovalo(0, 1, 16, 17.5, '#d98a00') + dentro('i', '<ellipse cy="1" rx="16" ry="17.5"/>', ovalo(-2, -1, 16, 17.5, '#f9bd2b')
      + [-24, -16, -8, 0, 8, 16, 24].map(k => linea(`M${k - 14}-18L${k + 14} 20M${k + 14}-18L${k - 14} 20`, '#d98a00', 1.3)).join('') + ovalo(0, 2.5, 12, 9.5, '#f9bd2b')) },
  aguacate: { luz: '#b9d95a', pierna: '#26401a', arriba: linea('M0-19v-3', '#6b4a10', 3),
    cuerpo: forma(AGUACATE, '#2f5a22') + `<g transform="translate(0 .4) scale(.87)">${forma(AGUACATE, '#a8cf4a')}</g><g transform="translate(0 1) scale(.74)">${forma(AGUACATE, '#e3efa0')}</g>`
      + ovalo(0, 12.4, 4.6, 3.2, '#8a5a2e') + ovalo(-1.3, 11.4, 1.4, .9, '#b98552') },
};

const ojo = (x, y = 0, { rx = 4.3, ry = 5.2, px = 0, py = 0, r = 2.4 } = {}) => ovalo(x, y, rx, ry, '#fff') + bola(x + px, y + py, r, TINTA) + bola(x + px - .8, y + py - .9, .8, '#fff');
const corazon = (x, y, t = 1) => forma('M0 5C-6 1-6.5-4-3-4.6C-1.3-5 0-3.4 0-2.6C0-3.4 1.3-5 3-4.6C6.5-4 6 1 0 5Z', '#f0325a', ` transform="translate(${x} ${y}) scale(${t})"`);

/** Las caras, con los ojos centrados en 0,0. */
export const GESTOS = {
  feliz: ojo(-5.6) + ojo(5.6) + linea('M-3.9 7.4A4.2 4.2 0 0 0 3.9 7.4', TINTA, 1.9),
  guino: ojo(-5.6) + linea('M2.4 .6Q5.8-3 9.2 .6', TINTA, 2.1) + linea('M-4 7Q.5 12 5 6.4', TINTA, 1.9),
  sorpresa: ojo(-5.8, -.4, { rx: 5, ry: 6, r: 2 }) + ojo(5.8, -.4, { rx: 5, ry: 6, r: 2 }) + ovalo(0, 10, 2.6, 3.2, TINTA),
  lengua: ojo(-5.6) + ojo(5.6) + forma('M-4.6 6.6H4.6Q4.6 11.4 0 11.4T-4.6 6.6Z', TINTA) + forma('M-1.2 9H3.6V12.6A2.4 2.4 0 0 1-1.2 12.6Z', '#ff6f91') + linea('M1.2 9.6v2.6', '#d9456c', .8),
  enamorado: corazon(-5.8, 0, 1.05) + corazon(5.8, 0, 1.05) + forma('M-4.2 7H4.2Q4 11.6 0 11.6T-4.2 7Z', TINTA) + ovalo(0, 10.6, 2.2, 1.1, '#ff6f91'),
  dormido: linea('M-9 .4Q-5.6 3.6-2.4 .4M2.4 .4Q5.6 3.6 9 .4', TINTA, 2) + ovalo(0, 9, 1.8, 2, TINTA)
    + `<g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13-9h4l-4 4.6h4"/><path d="M18.5-16h3l-3 3.4h3"/></g>`,
};

export const piernas = color => [-1, 1].map(s => linea(`M${s * 5} 11L${s * 5.6} 20`, color, 4.5) + `<path transform="translate(${s * 5.8} 0)" d="M-5.2 25v-3a3.6 3.6 0 0 1 3.6-3.4h3.4a3.6 3.6 0 0 1 3.6 3.6v2.8Z" fill="#00857f"/>`).join('');
