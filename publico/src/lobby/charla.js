// © 2026 FilyRincon. Todos los derechos reservados.
// La charla con un amigo: mensajes, frases rápidas e invitaciones a jugar.
import { imagenAvatar } from '../avatar/dibujo.js';
import { enLinea } from '../cuenta/amigos.js';
import { nota } from '../interfaz/avisos.js';
import { icono, nodo } from '../interfaz/nodos.js';
import { suena } from '../sonido.js';
import { opcionesDe } from './amigos.js';
import { falla, FRASES_CHARLA, haceCuanto } from './textos.js';

const VIGENCIA = 180;           // segundos que sirve una invitación

export function charla(contexto, id) {
  const { amigos, ve, juega } = contexto;
  let persona = amigos.de(id), ultimo = 0, cargando = null;
  const envejecen = [];        // cada mensaje cambia solo con el rato: cuánto hace y si la invitación todavía sirve
  const cara = nodo('div.charla-quien'), hilo = nodo('div.hilo', { role: 'log', 'aria-label': 'Mensajes', 'aria-relevant': 'additions' });
  const casilla = nodo('input', { maxlength: 200, placeholder: 'Escribe un mensaje', 'aria-label': 'Mensaje', autocomplete: 'off', enterkeyhint: 'send' });
  const forma = nodo('form.escribe', {}, casilla, nodo('button.redondo.principal', { type: 'submit', 'aria-label': 'Enviar' }, icono('enviar')));
  forma.addEventListener('submit', e => { e.preventDefault(); manda(casilla.value.trim()); casilla.value = ''; casilla.focus(); });

  function burbuja({ id: numero, mio, tipo, texto, hace }) {
    ultimo = Math.max(ultimo, numero);
    const llego = Date.now() - hace * 1000, cuando = nodo('small');
    const entrar = tipo === 'sala' && !mio && nodo('button.principal', { al: () => juega.entra(texto) }, 'Entrar');
    const burbuja = nodo('div.burbuja', { 'data-mia': mio, 'data-tipo': tipo },
      tipo === 'sala' ? [nodo('b', {}, mio ? 'Lo invitaste a jugar' : 'Te invita a jugar'), entrar || nodo('span', {}, `Sala ${texto}`)] : nodo('span', {}, texto), cuando);
    const pinta = () => {
      const edad = (Date.now() - llego) / 1000, dice = haceCuanto(edad);
      if (cuando.textContent !== dice) cuando.textContent = dice;
      if (entrar && edad >= VIGENCIA && burbuja.contains(entrar)) entrar.replaceWith(nodo('span', {}, 'La invitación ya pasó.'));
    };
    pinta();
    envejecen.push(pinta);
    return burbuja;
  }
  const abajo = () => { hilo.scrollTop = hilo.scrollHeight; };

  /** Pide lo nuevo. Si llegan dos avisos seguidos, no lo pide dos veces a la vez. */
  function trae() {
    return cargando ??= amigos.charla(id, ultimo).then(nuevos => {
      nuevos = nuevos.filter(m => m.id > ultimo);
      if (ultimo && nuevos.some(m => !m.mio)) suena({ tipo: 'mensaje' });
      if (!nuevos.length) { if (!hilo.children.length) hilo.append(nodo('p.vacio', {}, 'Todavía no hay mensajes. Empieza con una frase de abajo.')); return; }
      hilo.querySelector('.vacio')?.remove();
      hilo.append(...nuevos.map(burbuja));
      abajo();
    }).catch(e => { if (e.codigo === 'no-son-amigos') { nota(falla(e)); ve('amigos'); } else if (!ultimo) hilo.replaceChildren(nodo('p.vacio', {}, falla(e))); })
      .finally(() => { cargando = null; });
  }
  async function manda(texto) {
    if (!texto) return;
    // Se ve de una vez; si no se pudo mandar, el texto vuelve a la casilla.
    const vista = nodo('div.burbuja', { 'data-mia': true, 'data-enviando': true }, nodo('span', {}, texto), nodo('small', {}, 'Enviando…'));
    hilo.querySelector('.vacio')?.remove();
    hilo.append(vista); abajo();
    try { await amigos.escribe(id, texto); await cargando; await trae(); } catch (e) { nota(falla(e)); if (!casilla.value) casilla.value = texto; }
    vista.remove();
  }

  function actualiza() {
    persona = amigos.de(id) ?? persona;
    if (!persona) return;
    const si = enLinea(persona);
    cara.replaceChildren(nodo('button.redondo.suave', { al: () => ve('amigos'), 'aria-label': 'Volver a tus amigos' }, icono('atras')), imagenAvatar(persona.avatar),
      nodo('p', {}, nodo('b', {}, persona.nombre), nodo('small', { 'data-si': si }, si ? 'En línea' : `Estuvo ${haceCuanto(persona.hace)}`)),
      nodo('button.principal', { al: () => juega.invita(persona) }, 'Jugar'),
      nodo('button.redondo.suave', { al: () => opcionesDe(persona, contexto), 'aria-label': `Opciones con ${persona.nombre}` }, icono('mas-opciones')));
  }
  actualiza();
  trae();
  if (!persona) amigos.refresca().then(() => { if (!amigos.de(id)) ve('amigos'); }).catch(() => {});
  // La campana avisa al instante; esto es por si no se pudo conectar.
  const cada = setInterval(() => { if (document.hidden) return; for (const pinta of envejecen) pinta(); trae(); }, 8000), cadaTanto = setInterval(() => { if (!document.hidden) amigos.refresca().catch(() => {}); }, 40000);
  const suelta = amigos.escucha(actualiza);
  return {
    raiz: nodo('div.charla', {}, cara, hilo, nodo('div.frases', {}, FRASES_CHARLA.map(f => nodo('button.suave', { al: () => manda(f) }, f))), forma),
    alAviso: trae, alMostrar: abajo,
    cierra() { suelta(); clearInterval(cada); clearInterval(cadaTanto); amigos.refresca().catch(() => {}); },
  };
}
