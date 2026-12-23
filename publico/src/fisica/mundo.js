// El mundo es { nivel, estado }. `nivel` no cambia; `estado` son datos planos que se pueden guardar.
// Esta carpeta no toca el navegador: por eso las pruebas corren en Node.
import { DT, FRUTA, LLENAR_VASO } from './constantes.js';
import { casilla } from './colisiones.js';
import { mueveFruta } from './frutas.js';
import {
  leeBotones, leePalancas, mueveAscensores, mueveCajas, muevePersianas, señalesActivas,
} from './mecanismos.js';

export const crearMundo = nivel => ({ nivel, estado: estadoInicial(nivel) });

function estadoInicial(nivel) {
  return {
    fase: 'listo',                 // listo → juega ⇄ pausa → gana | pierde
    t: 0,
    frutas: nivel.inicio.map(({ x, y }, i) => ({
      x, y, px: x, py: y,          // px, py: posición del paso anterior, para dibujar suave
      vx: 0, vy: 0, suelo: true, dir: i ? -1 : 1,
      enAire: 0, saltoPedido: 0, solto: true,
      zancada: 0, escalon: 0, empuja: 0,
    })),
    calcos: nivel.calcos.map(() => false),
    persianas: nivel.persianas.map(() => 0),     // 0 cerrada, 1 abierta
    ascensores: nivel.ascensores.map(a => ({ y: a.abajo, py: a.abajo, destino: a.abajo, aviso: 0, retroceso: 0 })),
    botones: nivel.botones.map(() => false),
    relojes: nivel.botones.map(() => 0),         // segundos que le quedan a un botón con reloj
    palancas: nivel.palancas.map(() => false),
    cajas: nivel.cajas.map(({ x, y }) => ({ x, y, px: x, py: y, vy: 0 })),
    vasos: nivel.vasos.map(() => 0),             // 0 vacío, 1 lleno
    caida: null,                                 // { fruta, letra } cuando alguien pierde
  };
}

/**
 * Avanza la partida DT segundos.
 * `mandos` es [{ izq, der, salta }, { … }], uno por fruta.
 * Devuelve los eventos ocurridos, para que otros pongan sonido y efectos.
 */
export function paso(mundo, mandos) {
  const { estado } = mundo, eventos = [];
  if (estado.fase !== 'juega') return eventos;
  estado.t += DT;
  for (const o of [...estado.frutas, ...estado.cajas, ...estado.ascensores]) { o.px = o.x; o.py = o.y; }

  const señales = señalesActivas(mundo);
  muevePersianas(mundo, señales);
  mueveAscensores(mundo, señales);
  estado.frutas.forEach((_, i) => mueveFruta(mundo, i, mandos[i], señales, eventos));
  mueveCajas(mundo, eventos);
  leeBotones(mundo, eventos);
  leePalancas(mundo, eventos);
  recogeCalcos(mundo, eventos);
  revisaCharcos(mundo, eventos);
  llenaVasos(mundo, eventos);
  return eventos;
}

function recogeCalcos({ nivel, estado }, eventos) {
  nivel.calcos.forEach(({ fruta, x, y }, i) => {
    const f = estado.frutas[fruta];
    const alcanza = Math.abs(f.x - x) < .85 && y > f.y - FRUTA.alto - .45 && y < f.y + .45;
    if (estado.calcos[i] || !alcanza) return;
    estado.calcos[i] = true;
    eventos.push({ tipo: 'calco', fruta, x, y });
  });
}

/** Solo cuentan los pies. */
function revisaCharcos({ nivel, estado }, eventos) {
  estado.frutas.forEach((f, i) => {
    if (estado.fase !== 'juega') return;
    const letra = casilla(nivel, Math.floor(f.x), Math.floor(f.y + .02));
    const dañino = letra === 'J' || letra === (i ? 'L' : 'M');
    if (!dañino || f.y % 1 <= .12) return;
    estado.fase = 'pierde';
    estado.caida = { fruta: i, letra };
    eventos.push({ tipo: 'cae', fruta: i, x: f.x, y: f.y });
  });
}

/** Un vaso se llena mientras su fruta esté enfrente y se vacía si se va. */
function llenaVasos({ nivel, estado }, eventos) {
  nivel.vasos.forEach((vaso, i) => {
    const f = estado.frutas[vaso.fruta], antes = estado.vasos[i];
    const enfrente = f.suelo && Math.abs(f.x - vaso.x) < .85 && Math.abs(f.y - vaso.y) < .05;
    estado.vasos[i] = Math.max(0, Math.min(1, antes + (enfrente ? DT : -DT) / LLENAR_VASO));
    if (antes < 1 && estado.vasos[i] === 1) eventos.push({ tipo: 'lleno', fruta: vaso.fruta });
  });
  if (estado.fase === 'juega' && estado.vasos.every(v => v === 1)) {
    estado.fase = 'gana';
    eventos.push({ tipo: 'gana' });
  }
}

/** Vasos ganados: terminar, llegar a tiempo y juntar todas las calcomanías. */
export function resultado({ nivel, estado }) {
  const segundos = Math.floor(estado.t);
  const logros = { terminar: true, aTiempo: segundos <= nivel.metaSegundos, todas: estado.calcos.every(Boolean) };
  return { segundos, logros, vasos: Object.values(logros).filter(Boolean).length };
}

export const calcosDe = ({ nivel, estado }, fruta) => ({
  juntas: nivel.calcos.filter((c, i) => c.fruta === fruta && estado.calcos[i]).length,
  total: nivel.calcos.filter(c => c.fruta === fruta).length,
});
