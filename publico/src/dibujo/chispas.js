// © 2026 FilyRincon. Todos los derechos reservados.
// Salpicaduras. Son adorno: no afectan la partida y se apagan con "reducir movimiento".
import { disco, FRESA, LIMON, MORA, NARANJA, T } from './pincel.js';

const COLORES = {
  calco: [[LIMON.base, '#fff'], [MORA.base, '#e2ccff'], [LIMON.base, '#fff'], [MORA.base, '#e2ccff']],
  cae: [LIMON, MORA, NARANJA, FRESA].map(({ base, sombra }) => [base, sombra, '#4d9a2a']),
  gana: [[LIMON.base, LIMON.luz], [MORA.base, MORA.luz]],
  migas: [['#e2a45c', '#b8742f', '#5b2f14']],
};

export function crearChispas() {
  let chispas = [];
  return {
    limpia() { chispas = []; },
    salpica(tipo, fruta, x, y, cuantas, fuerza) {
      const colores = COLORES[tipo][fruta];
      for (let i = 0; i < cuantas; i++) {
        const angulo = -Math.PI * Math.random(), v = fuerza * (.4 + Math.random());
        chispas.push({
          x: x * T, y: y * T, vx: Math.cos(angulo) * v, vy: Math.sin(angulo) * v,
          r: 2 + Math.random() * 4, color: colores[i % colores.length], vida: 1,
        });
      }
    },
    dibuja(c, dt) {
      chispas = chispas.filter(k => (k.vida -= dt * 1.4) > 0);
      for (const k of chispas) {
        k.vy += 700 * dt; k.x += k.vx * dt; k.y += k.vy * dt;
        disco(c, k.x, k.y, k.r * k.vida, k.color);
      }
    },
  };
}
