// Un bot que termina el nivel 1. Si un cambio en la física o en el mapa lo vuelve imposible,
// el bot se atasca y el error dice dónde.
import { crearMundo, paso } from '../../publico/src/fisica/mundo.js';
import nivel1 from '../../publico/src/niveles/nivel-1.js';

const quieta = () => ({ izq: false, der: false, salta: false });

export function juegaNivel1(alAvanzar = () => {}) {
  const mundo = crearMundo(nivel1), { estado } = mundo, { frutas } = estado;
  const mandos = [quieta(), quieta()], eventos = [], teclas = [];
  estado.fase = 'juega';

  function hasta(listo, maximo, que) {
    for (let n = 0; !listo(); n++) {
      teclas.push(structuredClone(mandos));
      eventos.push(...paso(mundo, mandos));
      alAvanzar(mundo);
      const donde = frutas.map(f => `${f.x.toFixed(1)},${f.y.toFixed(1)}`).join(' y ');
      if (estado.fase === 'pierde') throw new Error(`El bot perdió al ${que}. Frutas en ${donde}`);
      if (n > maximo * 60) throw new Error(`El bot se atascó al ${que}. Frutas en ${donde}`);
    }
  }

  /** Lleva la fruta i hasta x, saltando al pasar por cada punto de `saltos`. */
  function ve(i, x, saltos = []) {
    const f = frutas[i], sentido = Math.sign(x - f.x), faltan = [...saltos];
    mandos[i] = { ...quieta(), [sentido > 0 ? 'der' : 'izq']: true };
    hasta(() => {
      if (faltan.length && f.suelo && (f.x - faltan[0]) * sentido >= 0) { mandos[i].salta = true; faltan.shift(); }
      else if (!f.suelo && f.vy > -8) mandos[i].salta = false;
      return (f.x - x) * sentido >= 0;
    }, 8, `llevar la fruta ${i} a x=${x}`);
    mandos[i] = quieta();
    hasta(() => f.suelo && Math.abs(f.vx) < .4, 3, 'frenar');
  }

  // Piso 1: cada una camina por su jugo y salta lo demás.
  ve(0, 28.4, [13.4, 20.4, 27]); ve(0, 30.3, [28.6]);
  ve(1, 28.4, [7.5, 20.4, 27]); ve(1, 30.3, [28.6]);
  // Piso 2: relevo de botones y ascensor.
  ve(0, 25.4, [30.2]); ve(1, 13, [30.2]); ve(0, 12, [23.4]);
  ve(1, 7, [11.4]); ve(0, 7);
  mandos[0].izq = mandos[1].izq = true;
  hasta(() => frutas.every(f => f.x < 3.4), 4, 'subir al ascensor');
  mandos[0].izq = mandos[1].izq = false;
  hasta(() => estado.ascensores[0].y <= 8, 5, 'esperar el ascensor');
  // Piso 3: la caja cae sobre el botón.
  ve(0, 9.4, [5.4]); ve(0, 10.5, [9.45]);
  mandos[0].der = true;
  hasta(() => estado.botones[2], 8, 'empujar la caja al hueco');
  mandos[0].der = false;
  ve(1, 9.4); ve(1, 10.5, [9.45]); ve(1, 14.2);
  ve(0, 10.5, [12.8]); ve(0, 13.7, [11.2]);
  ve(0, 17.3, [14.4]); ve(1, 17.3, [14.4]);
  // Final: jabón, escalones y vasos.
  ve(0, 23.3, [19.4]); ve(0, 26.4, [23.35, 24.3]);
  ve(1, 23.3, [19.4]); ve(1, 29, [23.35, 24.3]);
  hasta(() => estado.fase === 'gana', 4, 'llenar los vasos');
  return { mundo, eventos, teclas };
}
