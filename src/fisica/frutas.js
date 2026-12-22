// Cómo caminan, saltan y empujan las frutas.
import {
  ACELERACION, CAIDA_MAX, CAJA, DT, ESCALON, FRENO, FRUTA, GIRO, GRAVEDAD,
  MARGEN_BORDE, MARGEN_SALTO, SALTO, VELOCIDAD,
} from './constantes.js';
import { rectCaja, rectFruta, solidos, toca } from './colisiones.js';

export function mueveFruta(mundo, i, mando, eventos) {
  const f = mundo.estado.frutas[i];
  const sentido = (mando.der ? 1 : 0) - (mando.izq ? 1 : 0);
  if (f.empuja) f.empuja--;

  if (sentido) {
    f.dir = sentido;
    if (f.vx * sentido < VELOCIDAD) {
      const impulso = sentido * ACELERACION * (f.vx * sentido < 0 ? GIRO : 1) * DT;
      f.vx = Math.max(-VELOCIDAD, Math.min(VELOCIDAD, f.vx + impulso));
    }
  } else {
    f.vx *= Math.exp(-FRENO * DT);
  }

  // El salto siempre mide lo mismo y hay que soltar la tecla para repetirlo.
  f.enAire = f.suelo ? 0 : f.enAire + DT;
  if (mando.salta && f.solto) { f.saltoPedido = MARGEN_SALTO; f.solto = false; }
  if (!mando.salta) f.solto = true;
  if (f.saltoPedido > 0 && f.enAire < MARGEN_BORDE) {
    f.vy = -SALTO; f.suelo = false; f.saltoPedido = 0; f.enAire = 1;
    eventos.push({ tipo: 'salta', fruta: i });
  }
  f.saltoPedido -= DT;
  f.vy = Math.min(CAIDA_MAX, f.vy + GRAVEDAD * DT);

  mueveX(mundo, f, f.vx * DT);
  const caia = f.vy;
  mueveY(mundo, f, f.vy * DT);
  if (f.suelo && caia > 6) eventos.push({ tipo: 'pisa', fruta: i });

  f.zancada += Math.abs(f.x - f.px) * 2.6;
  f.escalon *= .75;
}

function mueveX(mundo, f, dx) {
  let x = f.x + dx;
  for (let intento = 0; intento < 4; intento++) {
    const choque = solidos(mundo, rectFruta(x, f.y))[0];
    if (!choque) break;

    if (choque.caja !== undefined && f.y - choque.y0 > .25) {
      const paso = Math.sign(dx) * Math.min(Math.abs(dx), CAJA.empuje * DT);
      if (empujaCaja(mundo, choque.caja, paso)) {
        f.vx = Math.sign(dx) * Math.min(Math.abs(f.vx), CAJA.empuje);
        f.empuja = 6;
      }
      const caja = mundo.estado.cajas[choque.caja];
      x = dx > 0 ? caja.x - CAJA.medio - FRUTA.medio : caja.x + CAJA.medio + FRUTA.medio;
      if ((x - f.x) * dx < 0) x = f.x;
      continue;
    }

    // Desnivel bajito: así se sale de un charco sin saltar.
    const sube = f.y - choque.y0;
    if (f.suelo && sube > 0 && sube <= ESCALON && !solidos(mundo, rectFruta(x, choque.y0)).length) {
      f.y = choque.y0; f.escalon += sube;
      continue;
    }
    x = dx > 0 ? choque.x0 - FRUTA.medio : choque.x1 + FRUTA.medio;
    f.vx = 0;
  }
  if (!solidos(mundo, rectFruta(x, f.y)).length) f.x = x;
}

function mueveY(mundo, f, dy) {
  const pisaba = f.suelo;
  let y = f.y + dy;
  f.suelo = false;

  const choques = solidos(mundo, rectFruta(f.x, y));
  if (choques.length) {
    if (dy >= 0) { y = Math.min(...choques.map(s => s.y0)); f.suelo = true; }
    else y = Math.max(...choques.map(s => s.y1)) + FRUTA.alto;
    f.vy = 0;
  } else if (pisaba && dy >= 0) {
    // Al bajar un desnivel bajito sigue pegada al piso.
    const abajo = solidos(mundo, rectFruta(f.x, f.y + ESCALON));
    if (abajo.length) {
      y = Math.min(...abajo.map(s => s.y0));
      f.escalon -= y - f.y; f.suelo = true; f.vy = 0;
    }
  }
  f.y = y;
}

function empujaCaja(mundo, n, dx) {
  const caja = mundo.estado.cajas[n], rect = rectCaja(caja.x + dx, caja.y);
  if (solidos(mundo, rect, n).length) return false;
  const estorba = f => toca(rect, rectFruta(f.x, f.y)) && Math.sign(f.x - caja.x) === Math.sign(dx);
  if (mundo.estado.frutas.some(estorba)) return false;
  caja.x += dx;
  return true;
}
