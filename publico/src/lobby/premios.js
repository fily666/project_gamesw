// © 2026 FilyRincon. Todos los derechos reservados.
// El regalo de cada día y las tres misiones.
import { nota } from '../interfaz/avisos.js';
import { icono, nodo, ocupado, titulo } from '../interfaz/nodos.js';
import { ofrece } from './inscripcion.js';
import { falla, MISIONES } from './textos.js';

export function premios({ cuenta, inscribe, celebra }) {
  const raiz = nodo('div.premios');
  const cobra = (boton, hace) => ocupado(boton, async () => {
    try { const { premio } = await hace(); celebra(boton, premio.monedas); } catch (e) { nota(falla(e)); }
  }).then(actualiza);

  function pintaRegalo({ dia, listo, premios: montos }) {
    const mañana = montos[dia % montos.length];
    return nodo('section.panel', {}, nodo('h2', {}, 'Regalo del día'),
      nodo('p', {}, 'Cada día seguido vale más. También te llena la energía.'),
      nodo('ol.dias', {}, montos.map((monto, i) => {
        const cobrado = i + 1 < dia || (i + 1 === dia && !listo), hoy = i + 1 === dia;
        return nodo('li', { 'data-hoy': hoy && listo, 'data-cobrado': cobrado }, nodo('small', {}, hoy ? 'Hoy' : `Día ${i + 1}`), icono(cobrado ? 'listo' : i === montos.length - 1 ? 'regalo' : 'moneda'), nodo('b', {}, String(monto)));
      })),
      listo ? nodo('button.principal', { al: e => cobra(e.currentTarget, cuenta.regalo) }, 'Recibir ', icono('moneda'), String(montos[dia - 1]))
        : nodo('p.espera-regalo', {}, `Ya lo recibiste. Vuelve mañana por ${mañana} monedas.`));
  }
  function pintaMision({ id, meta, premio, avance, cobrada }) {
    const lista = avance >= meta, deTiempo = id === 'segundos';
    return nodo('li.mision', { 'data-lista': lista && !cobrada },
      nodo('p', {}, MISIONES[id]?.(meta) ?? id),
      nodo('div.avance', { role: 'progressbar', 'aria-valuenow': String(avance), 'aria-valuemax': String(meta), 'aria-label': 'Avance' }, nodo('i', { style: `width:${avance / meta * 100}%` })),
      nodo('small', {}, deTiempo ? `${Math.floor(avance / 60)} de ${meta / 60} min` : `${avance} de ${meta}`),
      cobrada ? nodo('span.cobrada', {}, icono('listo'), 'Cobrada')
        : lista ? nodo('button.principal', { al: e => cobra(e.currentTarget, () => cuenta.mision(id)) }, 'Cobrar ', icono('moneda'), String(premio))
          : nodo('span.vale', {}, icono('moneda'), String(premio)));
  }
  function actualiza() {
    if (!cuenta.activa) {
      raiz.replaceChildren(titulo('Premios'), nodo('section.panel.invita-cuenta', {}, icono('regalo'), nodo('h2', {}, 'Un regalo cada día'),
        nodo('p', {}, 'Con tu cuenta recibes monedas cada día y tienes tres misiones para ganar más.'), ofrece(cuenta, inscribe)));
      return;
    }
    const { regalo, misiones } = cuenta.yo;
    raiz.replaceChildren(titulo('Premios'), pintaRegalo(regalo),
      nodo('section.panel', {}, nodo('h2', {}, 'Misiones de hoy'), nodo('p', {}, 'Mañana hay tres distintas.'), nodo('ul.misiones', {}, misiones.map(pintaMision))));
  }
  actualiza();
  return { raiz, actualiza };
}
