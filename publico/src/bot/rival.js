// © 2026 FilyRincon. Todos los derechos reservados.
// La pareja rival de una carrera con bots. No juega: es un avance que se ve en la barra de arriba, con dudas, caídas y calcomanías.
// Todo se decide antes de salir y no mira cómo va la persona, así que nunca acelera para alcanzarla.
import { SUSTO } from '../fisica/constantes.js';

/** Calcomanías por cada espuma, igual que en partida/carrera.js. */
export const PARA_ESPUMA = 5;
const PITILLO = 2, LLENAR = .85;                  // segundos que toma pasar al otro tramo y llenar los vasos
const CUARTO = 40;                                // un cuarto con acertijo se piensa: pesa casi como un recorrido

/** Más o menos cuántos segundos toma cada tramo. Las torres y los pozos se recorren a lo alto, que es más lento. */
const peso = ({ tipo, cuadro }) => tipo === 'cuarto' ? CUARTO : Math.max(cuadro.ancho, cuadro.alto * 2.7) / 2.9;

/** Un tramo en trozos { dura, a, fijo, cae }: cuánto toma, hasta dónde llega (de 0 a 1), y si termina en una caída. */
function trozosDe(tramo, azar) {
  const cortes = Array.from({ length: 5 + Math.floor(azar() * 3) }, () => .4 + azar()), suma = cortes.reduce((a, b) => a + b);
  const total = peso(tramo), dudan = tramo.tipo === 'cuarto' ? .6 : .3, trozos = [];
  const cae = azar() < .3 ? 1 + Math.floor(azar() * (cortes.length - 2)) : -1;
  let a = 0, van = 0;
  cortes.forEach((c, i) => {
    if (i && azar() < dudan) trozos.push({ dura: 1 + azar() * 2.5, a });
    const dura = c / suma * total * (.75 + azar() * .5);
    a = i === cortes.length - 1 ? 1 : a + c / suma; van += dura;
    trozos.push({ dura, a });
    // Vuelve al inicio del tramo, y hasta ahí ya se sabe el camino.
    if (i === cae) trozos.push({ dura: SUSTO, a, fijo: true, cae: true }, { dura: van * .7, a });
  });
  return [...trozos, { dura: LLENAR, a: 1, fijo: true }];
}

/**
 * `ritmo` son los segundos que tarda, con un poco de suerte de más o de menos, y `azar()` da números de 0 a 1.
 * `va` es { avance, segundos, juntas, caidas }, como lo que cuenta la otra pareja en una carrera en línea.
 */
export function crearRival({ nivel, ritmo, azar = Math.random }) {
  const { tramos } = nivel, va = { avance: 0, segundos: null, juntas: 0, caidas: 0 };
  const plan = tramos.flatMap((t, n) => [...n ? [{ n, a: 0, dura: PITILLO, fijo: true }] : [], ...trozosDe(t, azar).map(z => ({ n, ...z }))]);
  // Lo que toma correr se estira para que todo junto dé el ritmo. Una caída o el pitillo duran siempre lo mismo.
  const suma = fijo => plan.reduce((s, z) => !!z.fijo === fijo ? s + z.dura : s, 0), dura = ritmo * (.96 + azar() * .08);
  const estira = Math.max(.1, (dura - suma(true)) / suma(false));
  for (const z of plan) if (!z.fijo) z.dura *= estira;
  // En qué punto del tramo está cada calcomanía que va a alcanzar: casi todas.
  const calcos = tramos.map(t => t.calcos.filter(() => azar() < .8).map(() => .05 + azar() * .9));
  let k = 0, enEste = 0, desde = 0, reloj = 0, freno = 0;

  return {
    va,
    /** Pasan `dt` segundos. Devuelve cuántas veces lanza espuma en ese rato. */
    corre(dt) {
      if (va.segundos !== null) return 0;
      const antes = va.juntas, quieto = Math.min(freno, dt);
      reloj += dt; freno -= quieto; enEste += dt - quieto;
      for (; k < plan.length && enEste >= plan[k].dura; k++) {
        enEste -= plan[k].dura;
        junta(plan[k], plan[k].a);
        if (plan[k].cae) va.caidas++;
        desde = plan[k].cae || plan[k + 1]?.n > plan[k].n ? 0 : plan[k].a;
      }
      if (k === plan.length) Object.assign(va, { avance: 1, segundos: reloj - enEste });
      else {
        const z = plan[k], a = desde + (z.a - desde) * (z.dura ? enEste / z.dura : 1);
        junta(z, a);
        va.avance = (z.n + a) / tramos.length;
      }
      return Math.floor(va.juntas / PARA_ESPUMA) - Math.floor(antes / PARA_ESPUMA);
    },
    /** Le cayó espuma: se demora un poco. */
    salpica() { freno += .6 + azar() * .9; },
  };

  function junta({ n }, a) {
    va.juntas += calcos[n].filter(c => c <= a).length;
    calcos[n] = calcos[n].filter(c => c > a);
  }
}
