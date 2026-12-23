// Un bot que termina cada nivel siguiendo un guion. Si un cambio en la física o en un mapa vuelve
// imposible el nivel, el bot se atasca y el error dice dónde.
import { crearMundo, paso } from '../../publico/src/fisica/mundo.js';
import { nivelDe } from '../../publico/src/niveles/index.js';
import { GUIONES } from './guiones.js';

const quieta = () => ({ izq: false, der: false, salta: false });

/** Juega el nivel `id` completo. `teclas` queda con lo que presionó cada fruta en cada paso. */
export function juega(id, alAvanzar = () => {}) {
  const mundo = crearMundo(nivelDe(id)), { estado } = mundo, { frutas } = estado;
  const mandos = [quieta(), quieta()], eventos = [], teclas = [];
  estado.fase = 'juega';

  function hasta(listo, maximo, que) {
    for (let n = 0; !listo(); n++) {
      teclas.push(structuredClone(mandos));
      eventos.push(...paso(mundo, mandos));
      alAvanzar(mundo);
      const donde = frutas.map(f => `${f.x.toFixed(1)},${f.y.toFixed(1)}`).join(' y ');
      if (estado.fase === 'pierde') throw new Error(`Nivel ${id}: el bot perdió al ${que}. Frutas en ${donde}`);
      if (n > maximo * 60) throw new Error(`Nivel ${id}: el bot se atascó al ${que}. Frutas en ${donde}`);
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

  /** Mantiene presionadas esas teclas hasta que pase algo. */
  function presiona(i, teclas, listo, que) {
    Object.assign(mandos[i], teclas);
    hasta(listo, 9, que);
    mandos[i] = quieta();
  }
  const espera = (listo, que, maximo = 9) => hasta(listo, maximo, que);

  GUIONES[id]({ ve, presiona, espera, mandos, estado, frutas });
  espera(() => estado.fase === 'gana', 'llenar los vasos', 4);
  return { mundo, eventos, teclas };
}
