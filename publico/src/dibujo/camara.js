// © 2026 FilyRincon. Todos los derechos reservados.
// Qué pedazo del nivel se ve. Mide en casillas: `x`, `y` es el centro y `ancho` cuánto cabe de lado a lado.
import { tramoDe } from '../fisica/mundo.js';

export const ASPECTO = 1.6;
const CERCA = 26, LEJOS = 46, CUARTO = 32;

const entre = (n, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, n));
/** Lo que falta por recorrer decide quién va atrás. */
const atras = { llano: f => -f.x, torre: f => f.y, pozo: f => -f.y };

export function crearCamara() {
  const camara = {
    x: 0, y: 0, ancho: CUARTO, sigue,
    get alto() { return camara.ancho / ASPECTO; },
    get x0() { return camara.x - camara.ancho / 2; },
    get y0() { return camara.y - camara.alto / 2; },
    /** Si algo de tamaño `r` alrededor de (x, y) alcanza a verse. */
    ve: (x, y, r = 2) => Math.abs(x - camara.x) < camara.ancho / 2 + r && Math.abs(y - camara.y) < camara.alto / 2 + r,
  };
  let piso = [], tramo = null, nivel = null;

  /** A dónde debería mirar. `yo` es la fruta de este dispositivo, o null si todas se juegan aquí. */
  function busca(mundo, yo) {
    const { estado } = mundo, aqui = tramoDe(mundo), { frutas } = estado;
    const cuadro = aqui.cuadro ?? { x: 0, y: 0, ancho: aqui.mapa[0].length, alto: aqui.mapa.length };
    if (estado.viaje > 0) {
      const f = frutas[yo ?? 0];
      return { x: f.x, y: f.y, ancho: CERCA + 4 };
    }
    if (aqui.tipo === 'cuarto' || !aqui.tipo) return { x: cuadro.x + cuadro.ancho / 2, y: cuadro.y + cuadro.alto / 2, ancho: Math.max(CUARTO, cuadro.ancho) };

    // El salto no mueve la cámara: mira el último piso que se pisó, salvo que se aleje mucho.
    frutas.forEach((f, i) => { if (f.suelo || piso[i] === undefined || Math.abs(f.y - piso[i]) > 4) piso[i] = f.y; });
    let ancho = CERCA, x, y;
    if (yo !== null) { x = frutas[yo].x + frutas[yo].dir * 2.5; y = piso[yo] - 3; } else {
      const xs = frutas.map(f => f.x), ys = piso.slice(0, frutas.length);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      ancho = Math.max(CERCA, x1 - x0 + 11, (y1 - y0 + 9) * ASPECTO);
      x = (x0 + x1) / 2; y = (y0 + y1) / 2 - 2.5;
      if (ancho > LEJOS) {
        ancho = LEJOS;
        const ultimo = frutas.reduce((a, b) => atras[aqui.tipo](b) > atras[aqui.tipo](a) ? b : a);
        x = ultimo.x + 8; y = ultimo.y - 3;
      }
    }
    // Los tiros de las torres y los pozos caben de lado a lado: no hace falta acercarse más.
    ancho = Math.min(ancho, Math.max(cuadro.ancho, cuadro.alto * ASPECTO));
    const alto = ancho / ASPECTO;
    return {
      ancho,
      x: entre(x, cuadro.x + ancho / 2, cuadro.x + cuadro.ancho - ancho / 2),
      y: entre(y, cuadro.y + alto / 2, cuadro.y + cuadro.alto - alto / 2),
    };
  }

  function sigue(mundo, yo, dt) {
    const nuevo = mundo.nivel !== nivel;
    if (nuevo || mundo.estado.tramo !== tramo) piso = [];
    const meta = busca(mundo, yo);
    nivel = mundo.nivel; tramo = mundo.estado.tramo;
    const paso = nuevo || Math.abs(meta.x - camara.x) > 90 ? 1 : 1 - Math.exp(-dt * (mundo.estado.viaje > 0 ? 9 : 5));
    camara.x += (meta.x - camara.x) * paso;
    camara.y += (meta.y - camara.y) * paso;
    camara.ancho += (meta.ancho - camara.ancho) * (nuevo ? 1 : 1 - Math.exp(-dt * 3));
  }
  return camara;
}
