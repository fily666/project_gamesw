// © 2026 FilyRincon. Todos los derechos reservados.
// Un bot que termina cada nivel. Si un cambio en la física o en un mapa vuelve imposible un tramo, se atasca y el error dice dónde.
// En los cuartos sigue un guion escrito a mano (guiones.js); en los recorridos, los `pasos` que deja cada pieza.
import { barcaEn } from '../../publico/src/fisica/moviles.js';
import { crearMundo, paso } from '../../publico/src/fisica/mundo.js';
import { busca, rumbo } from './buscador.js';
import { GUIONES } from './guiones.js';

const quieta = () => ({ izq: false, der: false, salta: false });

/** Los guiones hablan del cuarto como está dibujado. `lente` traduce si está corrido en un nivel, o volteado. */
function lente({ cuadro = { x: 0, y: 0, ancho: 0 }, espejo, desdeCalco = 0 }) {
  const { x: dx, y: dy, ancho } = cuadro, fruta = i => espejo ? 1 - i : i;
  const aqui = o => ({ ...o, x: espejo ? ancho - (o.x - dx) : o.x - dx, y: o.y - dy, ...'vx' in o && { vx: espejo ? -o.vx : o.vx } });
  return {
    fruta, x: x => (espejo ? ancho - x : x) + dx, y: y => y + dy, calco: k => k + desdeCalco,
    teclas: t => espejo ? { ...t, ...'izq' in t || 'der' in t ? { izq: t.der ?? false, der: t.izq ?? false } : {} } : t,
    /** El estado como lo ve el guion. */
    vista(de) {
      return {
        get frutas() { const f = de().frutas.slice(0, 2).map(aqui); return espejo ? f.reverse() : f; },
        get cajas() { return de().cajas.map(aqui); },
        get ascensores() { return de().ascensores.map(a => ({ ...a, y: a.y - dy })); },
        get botones() { return de().botones; }, get palancas() { return de().palancas; }, get fase() { return de().fase; },
        get calcos() { return de().calcos.slice(desdeCalco); },
      };
    },
  };
}

/** Juega todo el nivel, o un tramo suelto. `teclas` queda con lo que presionó cada fruta en cada paso. */
export function juega(nivel, alAvanzar = () => {}) {
  const mundo = crearMundo(nivel), { estado } = mundo, mandos = [quieta(), quieta()], eventos = [], teclas = [], tiempos = [];
  const tramos = nivel.tramos ?? [nivel];
  estado.fase = 'juega';
  let donde = '';

  function hasta(listo, maximo, que) {
    for (let n = 0; !listo(); n++) {
      teclas.push(structuredClone(mandos));
      eventos.push(...paso(mundo, mandos));
      alAvanzar(mundo);
      const frutas = estado.frutas.map(f => `${f.x.toFixed(1)},${f.y.toFixed(1)}`).join(' y ');
      if (estado.fase === 'pierde' || estado.susto) throw new Error(`${donde}: el bot perdió al ${que}. Frutas en ${frutas}`);
      if (n > maximo * 60) throw new Error(`${donde}: el bot se atascó al ${que}. Frutas en ${frutas}`);
    }
  }

  tramos.forEach((tramo, n) => {
    donde = `Nivel ${nivel.id ?? '-'}, tramo ${n} (${tramo.cuarto ? `cuarto ${tramo.cuarto}` : tramo.tipo ?? `cuarto ${tramo.id}`})`;
    const mira = lente(tramo), suelto = { nivel: tramo, get estado() { return estado; } }, visto = mira.vista(() => estado);
    const lejos = (f, x, y) => Math.max(Math.abs(f.x - x) / 7, y === null ? 0 : Math.abs(f.y - y) / 13);

    /** Lleva la fruta i hasta donde se cumpla `listo`, buscando el camino. `falta(e)` son los segundos que cree que faltan. */
    function busco(i, listo, que, falta, meta = null) {
      const f = estado.frutas[i], [x, y] = meta ?? [f.x, f.y];
      const zona = meta && { x0: Math.min(f.x, x) - 5, x1: Math.max(f.x, x) + 5, y0: Math.min(f.y, y) - 6, y1: Math.max(f.y, y) + 4 };
      const camino = busca(suelto, i, listo, falta, zona);
      if (!camino) throw new Error(`${donde}: no hay cómo ${que} con la fruta ${i}. Frutas en ${estado.frutas.map(f => `${(f.x - (tramo.cuadro?.x ?? 0)).toFixed(1)},${(f.y - (tramo.cuadro?.y ?? 0)).toFixed(1)}`).join(' y ')}`);
      let n = 0;
      hasta(() => { if (n < camino.length) mandos[i] = camino[n]; return n++ >= camino.length; }, 60, que);
      mandos[i] = quieta();
    }
    const parada = (f, x, y, cerca = .4) => f.suelo && Math.abs(f.x - x) < cerca && Math.abs(f.y - y) < .06 && Math.abs(f.vx) < 2;
    const espera = (listo, que, maximo = 9) => hasta(listo, maximo, que);
    /** Pasa por esas calcomanías y queda parada en (x, y). */
    function pasa(i, x, y, calcos, listo = f => parada(f, x, y)) {
      const meta = rumbo(tramo, x, y), hacia = calcos.map(k => ({ k, c: nivel.calcos[k], falta: rumbo(tramo, nivel.calcos[k].x, nivel.calcos[k].y) }));
      busco(i, e => listo(e.frutas[i]) && calcos.every(k => e.calcos[k]), `llegar a ${x}, ${y}`, e => {
        let f = e.frutas[i], total = 0;
        for (const { k, c, falta } of hacia) if (!e.calcos[k]) { total += falta(f); f = c; }
        return total + meta(f);
      }, [x, y]);
    }

    /** Se monta en esa barca, con sus calcomanías ya tomadas. */
    const monta = (i, b, calcos) => busco(i, e => {
      const f = e.frutas[i], { x, y } = barcaEn(b, e.tt);
      return f.suelo && Math.abs(f.y - y) < .02 && f.x > x && f.x < x + b.ancho && calcos.every(k => e.calcos[k]);
    }, 'montarse en la barca', e => {
      const f = e.frutas[i], { x, y } = barcaEn(b, e.tt), c = calcos.map(k => e.calcos[k] ? null : nivel.calcos[k]).find(Boolean);
      return Math.max(Math.abs(f.x - x - b.ancho / 2) / 7, Math.abs(f.y - y) / 4) + (c ? .4 + lejos(f, c.x, c.y) : 0);
    });

    if (tramo.pasos) {
      for (const p of tramo.pasos) {
        if ('ascensor' in p) espera(() => estado.ascensores[p.ascensor].y === p.y, 'esperar el ascensor', 12);
        else if ('boton' in p) busco(p.i, e => e.botones[p.boton], 'tirar la caja', e => lejos(e.cajas.at(-1), tramo.botones[p.boton].x, null) * 2);
        else {
          const calcos = p.calcos.map(k => k + (tramo.desdeCalco ?? 0));
          if ('barca' in p) monta(p.i, tramo.barcas[p.barca], calcos);
          else if (p.r) pasa(p.i, p.x, p.y, calcos, f => f.suelo && Math.abs(f.y - p.y) < .06 && Math.abs(f.x - p.x) < p.r);
          else pasa(p.i, p.x, p.y, calcos);
        }
      }
    } else {
      const suyas = f => mandos[mira.fruta(f)];
      const presiona = (i, t, listo, que) => {
        Object.assign(suyas(i), mira.teclas(t));
        hasta(listo, 9, que);
        mandos[mira.fruta(i)] = quieta();
      };
      const logra = (i, listo, que, x = null, y = null) => busco(mira.fruta(i), e => listo(mira.vista(() => e)), que,
        x === null ? undefined : e => lejos(e.frutas[mira.fruta(i)], mira.x(x), y === null ? null : mira.y(y)));
      GUIONES[tramo.cuarto ?? tramo.id]({
        logra, presiona, espera, estado: visto,
        get frutas() { return visto.frutas; },
        /** Mantiene presionadas esas teclas hasta que se cambien. */
        sostiene: (i, t) => { mandos[mira.fruta(i)] = { ...quieta(), ...mira.teclas(t) }; },
        a: (i, x, y, cerca = .4) => logra(i, e => parada(e.frutas[i], x, y, cerca), `llegar a ${x}, ${y}`, x, y),
        calcos: (i, ...cuales) => cuales.forEach(k => {
          const { x, y } = nivel.calcos[mira.calco(k)];
          busco(mira.fruta(i), e => e.calcos[mira.calco(k)], `tomar la calcomanía ${k}`, e => lejos(e.frutas[mira.fruta(i)], x, y));
        }),
        /** Lleva la fruta i hasta x, saltando al pasar por cada punto de `saltos`. */
        ve(i, x, saltos = []) {
          const f = () => visto.frutas[i], sentido = Math.sign(x - f().x), faltan = [...saltos];
          mandos[mira.fruta(i)] = { ...quieta(), ...mira.teclas({ izq: sentido < 0, der: sentido > 0 }) };
          hasta(() => {
            const { x: ahora, suelo, vy } = f();
            if (faltan.length && suelo && (ahora - faltan[0]) * sentido >= 0) { suyas(i).salta = true; faltan.shift(); }
            else if (!suelo && vy > -8) suyas(i).salta = false;
            return (ahora - x) * sentido >= 0;
          }, 8, `llevar la fruta ${i} a x=${x}`);
          mandos[mira.fruta(i)] = quieta();
          hasta(() => f().suelo && Math.abs(f().vx) < .4, 3, 'frenar');
        },
      });
    }
    espera(() => estado.viaje > 0 || estado.fase === 'gana', 'llenar los vasos', 4);
    tiempos.push(estado.tt);
    if (estado.fase !== 'gana') espera(() => estado.tramo > n, 'pasar por el pitillo');
  });
  return { mundo, eventos, teclas, tiempos };
}
