import { bloque, disco, LIMON, MORA, ovalo, T, TAU } from './pincel.js';

const TINTA = '#2a0820', HOJA = '#4d9a2a';

/** `lleva` es { gorro, gafas, cual }: lo que trae puesto del avatar, ya dibujado, y qué piezas son. */
export function fruta(c, estado, i, alfa, t, lleva = null) {
  if (estado.caida?.fruta === i) return;
  const f = estado.frutas[i];
  const x = (f.px + (f.x - f.px) * alfa) * T, y = (f.py + (f.y - f.py) * alfa + f.escalon) * T;
  const v = Math.max(-1, Math.min(1, f.vy / 13));
  const estira = f.suelo ? 1 + Math.sin(t * 3 + i * 2) * .015 : 1 + Math.abs(v) * .1;

  c.save(); c.translate(x, y);
  piernas(c, f, i ? '#3d1470' : '#8a5a00', i ? '#e8402a' : '#00857f');
  c.translate(0, -25);
  c.rotate(f.vx * .018 + (f.empuja ? f.dir * .12 : 0));
  c.scale(1 / estira, estira);
  // El gorro y las gafas miran hacia donde camina.
  const pon = (pieza, x = 0, y = 0) => { if (pieza) { c.save(); c.scale(f.dir || 1, 1); c.drawImage(pieza, x - 30, y - 40, 60, 60); c.restore(); } };
  const { gorro, gafas, cual } = lleva ?? {}, ojos = i ? -1 : -2;
  if (cual?.gorro === 'sombrilla') pon(gorro);
  if (i) mora(c, f, !!gorro); else limon(c, f, !!gorro);
  if (cual?.gafas === 'antifaz') pon(gafas, 3.2, ojos);
  cara(c, f, t, i, ojos);
  if (cual?.gafas !== 'antifaz') pon(gafas, 3.2, ojos);
  if (cual?.gorro !== 'sombrilla') pon(gorro);
  c.restore();
}

function limon(c, f, conGorro) {
  const silueta = () => {
    c.beginPath(); c.moveTo(0, -20);
    c.bezierCurveTo(5, -18, 8, -16, 12, -11); c.bezierCurveTo(19, -3, 18, 8, 10, 13);
    c.bezierCurveTo(5, 16, -5, 16, -10, 13); c.bezierCurveTo(-18, 8, -19, -3, -12, -11);
    c.bezierCurveTo(-8, -16, -5, -18, 0, -20); c.closePath();
  };
  c.fillStyle = LIMON.sombra; silueta(); c.fill();
  c.save(); silueta(); c.clip();
  ovalo(c, -4, -4, 18, 19, LIMON.base);
  ovalo(c, -9, -8, 3, 5.5, LIMON.luz, .5);
  for (const [x, y] of [[10, 6], [6, 11], [-9, 9], [12, -2]]) disco(c, x, y, 1, '#e09c00');
  c.restore();
  if (conGorro) return;

  c.save(); c.translate(0, -19); c.rotate(-f.vx * .04);
  c.fillStyle = HOJA; c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(4, -12, 16, -9); c.quadraticCurveTo(12, 2, 0, 0); c.fill();
  c.strokeStyle = '#8bd35f'; c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(1, -.8); c.quadraticCurveTo(7, -5, 13, -7.5); c.stroke();
  bloque(c, -2, -4, 4, 6, 1.5, '#6b4a10');
  c.restore();
}

function mora(c, f, conGorro) {
  ovalo(c, 0, 0, 16, 16.5, '#4a1890');
  for (const [y, cuantas, ancho] of [[-11, 3, 7.5], [-4, 4, 6.8], [3, 4, 6.8], [10, 3, 7]]) {
    for (let k = 0; k < cuantas; k++) {
      const x = (k - (cuantas - 1) / 2) * ancho, sombra = x + y > 5;
      disco(c, x, y, 5, sombra ? '#5f24ab' : '#7a37cf');
      disco(c, x - 1.4, y - 1.5, 1.7, sombra ? MORA.base : '#c9a4ff');
    }
  }
  ovalo(c, f.dir * 3.2, 2, 12, 9.5, MORA.sombra);
  if (conGorro) return;
  c.fillStyle = HOJA;
  for (let k = -2; k <= 2; k++) {
    c.save(); c.translate(0, -14); c.rotate(k * .55 - f.vx * .03);
    c.beginPath(); c.moveTo(-3.5, 0);
    c.quadraticCurveTo(-3, -9, 0, -12 + Math.abs(k)); c.quadraticCurveTo(3, -9, 3.5, 0);
    c.fill(); c.restore();
  }
  bloque(c, -5, -17, 10, 5, 2.5, '#6fc043');
}

function piernas(c, f, color, zapato) {
  const abre = f.suelo ? Math.sin(f.zancada * 1.9) * Math.min(1, Math.abs(f.vx) / 3) : .7;
  for (const s of [1, -1]) {
    const x = s * 5.5 + abre * s * 6, y = f.suelo ? -Math.max(0, abre * s * f.dir) * 4 : -3 + s * 1.5;
    c.strokeStyle = color; c.lineWidth = 4.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(s * 5, -14); c.lineTo(x, y - 4); c.stroke();
    bloque(c, x - 5 + f.dir * 1.5, y - 6, 11, 6, [4, 4, 2, 2], zapato);
  }
}

function cara(c, f, t, i, y) {
  const x = f.dir * 3.2, parpadea = (t + i * 1.7) % 3.4 < .12;
  const mira = Math.max(-2, Math.min(2, f.vy * .2));
  for (const s of [-1, 1]) {
    const ojo = x + s * 5.6;
    if (parpadea) {
      c.strokeStyle = TINTA; c.lineWidth = 2;
      c.beginPath(); c.moveTo(ojo - 3, y); c.lineTo(ojo + 3, y); c.stroke();
    } else {
      ovalo(c, ojo, y, 4.3, 5.2, '#fff');
      disco(c, ojo + f.dir * 1.5, y + mira, 2.4, TINTA);
    }
  }
  c.strokeStyle = TINTA; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath();
  if (!f.suelo) { c.fillStyle = TINTA; c.ellipse(x + f.dir, y + 9, 2.4, 3, 0, 0, TAU); c.fill(); }
  else if (f.empuja) { c.moveTo(x - 3, y + 9); c.lineTo(x + 4, y + 9); c.stroke(); }
  else { c.arc(x + f.dir * .5, y + 6, 4, .25, Math.PI - .25); c.stroke(); }
}
