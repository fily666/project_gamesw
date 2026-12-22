// Botones, palancas, persianas, ascensores y cajas.
import { ASCENSOR, CAIDA_MAX, CAJA, DT, FRUTA, GRAVEDAD, PERSIANA } from './constantes.js';
import { casilla, rectAscensor, rectCaja, rectFruta, rectPersiana, solidos, toca } from './colisiones.js';

/** Señales encendidas. Basta con un emisor activo por señal. */
export function señalesActivas({ nivel, estado }) {
  const activas = new Set();
  nivel.botones.forEach((b, i) => { if (estado.botones[i]) activas.add(b.da); });
  nivel.palancas.forEach((p, i) => { if (estado.palancas[i]) activas.add(p.da); });
  return activas;
}

/** Suben despacio, caen rápido y se detienen si hay alguien debajo. */
export function muevePersianas(mundo, señales) {
  const { nivel, estado } = mundo;
  nivel.persianas.forEach((persiana, i) => {
    const antes = estado.persianas[i];
    const ritmo = señales.has(persiana.oye) ? PERSIANA.sube : -PERSIANA.baja;
    estado.persianas[i] = Math.max(0, Math.min(1, antes + ritmo / persiana.alto * DT));
    if (estado.persianas[i] >= antes) return;
    const rect = rectPersiana(mundo, i);
    const aplasta = estado.frutas.some(f => toca(rect, rectFruta(f.x, f.y)))
      || estado.cajas.some(c => toca(rect, rectCaja(c.x, c.y)));
    if (aplasta) estado.persianas[i] = antes;
  });
}

/** Avisan antes de arrancar y llevan a quien esté encima. Si bajan sobre alguien, retroceden. */
export function mueveAscensores(mundo, señales) {
  const { nivel, estado } = mundo;
  nivel.ascensores.forEach((ascensor, i) => {
    const a = estado.ascensores[i];
    const destino = señales.has(ascensor.oye) ? ascensor.arriba : ascensor.abajo;
    if (destino !== a.destino) { a.destino = destino; a.aviso = ASCENSOR.aviso; }
    if (a.aviso > 0) { a.aviso -= DT; return; }
    if (a.retroceso > 0) a.retroceso -= DT;

    const falta = (a.retroceso > 0 ? ascensor.arriba : destino) - a.y;
    const tope = ASCENSOR.velocidad * DT, d = Math.max(-tope, Math.min(tope, falta));
    if (!d) return;

    const rect = rectAscensor(mundo, i), antes = a.y;
    const encima = estado.frutas.filter(f => f.suelo && Math.abs(f.y - rect.y0) < .02
      && f.x + FRUTA.medio > rect.x0 && f.x - FRUTA.medio < rect.x1);
    a.y += d;
    encima.forEach(f => f.y += d);
    if (estado.frutas.some(f => solidos(mundo, rectFruta(f.x, f.y)).length)) {
      a.y = antes;
      encima.forEach(f => f.y -= d);
      if (d > 0) a.retroceso = ASCENSOR.retroceso;
    }
  });
}

export function mueveCajas(mundo, eventos) {
  const { nivel, estado } = mundo;
  estado.cajas.forEach((caja, i) => {
    caja.vy = Math.min(CAIDA_MAX, caja.vy + GRAVEDAD * DT);
    const rect = rectCaja(caja.x, caja.y + caja.vy * DT);
    const pisos = solidos(mundo, rect, i).map(s => s.y0);
    const cabezas = estado.frutas
      .filter(f => toca(rect, rectFruta(f.x, f.y)) && f.y - FRUTA.alto > caja.y - .3)
      .map(f => f.y - FRUTA.alto);
    if (pisos.length || cabezas.length) {
      if (caja.vy > 4) eventos.push({ tipo: 'caja' });
      caja.y = Math.min(...pisos, ...cabezas);
      caja.vy = 0;
    } else {
      caja.y += caja.vy * DT;
    }
    // Si cae al jabón vuelve a su lugar, para que el nivel no quede sin solución.
    if (casilla(nivel, Math.floor(caja.x), Math.floor(caja.y)) === 'J') {
      const { x, y } = nivel.cajas[i];
      Object.assign(caja, { x, y, px: x, py: y, vy: 0 });
      eventos.push({ tipo: 'caja' });
    }
  });
}

export function leeBotones({ nivel, estado }, eventos) {
  nivel.botones.forEach((boton, i) => {
    const pisa = (o, medio) => Math.abs(o.y - boton.y) < .06 && Math.abs(o.x - boton.x) < medio + .5;
    const activo = estado.frutas.some(f => f.suelo && pisa(f, FRUTA.medio))
      || estado.cajas.some(c => pisa(c, CAJA.medio));
    if (activo === estado.botones[i]) return;
    estado.botones[i] = activo;
    eventos.push({ tipo: activo ? 'boton' : 'suelta' });
  });
}

/** Se empujan al caminar: hacia la izquierda encienden, hacia la derecha apagan. */
export function leePalancas({ nivel, estado }, eventos) {
  nivel.palancas.forEach((palanca, i) => {
    for (const f of estado.frutas) {
      const cerca = Math.abs(f.x - palanca.x) < .5 && f.y > palanca.y - .9 && f.y < palanca.y + .1;
      if (!cerca || Math.abs(f.vx) <= .8) continue;
      const activa = f.vx < 0;
      if (activa === estado.palancas[i]) continue;
      estado.palancas[i] = activa;
      eventos.push({ tipo: 'palanca' });
    }
  });
}
