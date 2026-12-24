// © 2026 FilyRincon. Todos los derechos reservados.
// Agregar por ID, las solicitudes y la lista, con quién está en línea y qué falta por leer.
import { imagenAvatar } from '../avatar/dibujo.js';
import { enLinea } from '../cuenta/amigos.js';
import { nota, ventana } from '../interfaz/avisos.js';
import { comparte, conEspacio, copia, icono, legal, nodo, ocupado, soloNumeros, titulo } from '../interfaz/nodos.js';
import { ofrece } from './inscripcion.js';
import { falla, haceCuanto, tarjeta } from './textos.js';

const conPunto = (persona, si) => nodo('span.con-punto', {}, imagenAvatar(persona.avatar), si && nodo('i', { title: 'En línea' }));

/** `buscado` es un ID que llegó en un enlace: se busca de una vez. */
export function vistaAmigos({ cuenta, amigos, ve, inscribe, juega }, buscado) {
  if (!cuenta.activa) {
    return { raiz: nodo('div.amigos', {}, titulo('Amigos'), nodo('section.panel.invita-cuenta', {}, icono('amigos'), nodo('h2', {}, 'Juega con tus amigos'),
      nodo('p', {}, 'Con tu cuenta recibes un ID. Tus amigos te agregan con él, y luego charlan y se invitan a jugar.'), ofrece(cuenta, inscribe))) };
  }
  const { yo } = cuenta;
  const hallado = nodo('div.hallado', { 'aria-live': 'polite' }), solicitudes = nodo('section.panel', { hidden: true }), lista = nodo('section.panel');
  const casilla = nodo('input', { inputmode: 'numeric', maxlength: 12, placeholder: 'ID de tu amigo', 'aria-label': 'ID de tu amigo', autocomplete: 'off', enterkeyhint: 'search' });
  const buscar = nodo('button.principal', { type: 'submit' }, 'Buscar');
  const forma = nodo('form.buscar', {}, casilla, buscar);
  forma.addEventListener('submit', e => { e.preventDefault(); busca(); });

  const hace = (boton, id, que, dice) => ocupado(boton, async () => {
    try { await amigos.hace(id, que); if (dice) nota(dice); return true; } catch (e) { nota(falla(e)); }
  });

  async function busca() {
    const id = soloNumeros(casilla.value);
    if (id.length !== 8) { hallado.replaceChildren(nodo('p.error', {}, 'El ID tiene 8 números.')); return; }
    await ocupado(buscar, async () => {
      try { muestra(await amigos.busca(Number(id))); casilla.blur(); } catch (e) { hallado.replaceChildren(nodo('p.error', {}, falla(e))); }
    });
  }
  function muestra({ ficha, estado }) {
    const boton = estado === 'amigos' ? nodo('button.suave', { al: () => ve('charla', ficha.id) }, 'Escribirle')
      : estado === 'pedido' ? nodo('span.cobrada', {}, icono('listo'), 'Solicitud enviada')
        : estado === 'bloquea' ? nodo('span.vale', {}, 'Bloqueado')
          : nodo('button.principal', {
            async al(e) {
              if (!await hace(e.currentTarget, ficha.id, estado === 'pide' ? 'acepta' : 'pide')) return;
              muestra({ ficha, estado: amigos.de(ficha.id) ? 'amigos' : 'pedido' });
              casilla.value = '';
            },
          }, estado === 'pide' ? 'Aceptar' : 'Agregar');
    hallado.replaceChildren(nodo('div.persona-fila', {}, imagenAvatar(ficha.avatar),
      nodo('div', {}, nodo('b', {}, ficha.nombre), nodo('small', {}, `Rango ${ficha.rango}, ${ficha.vasos} vasos`)), boton));
  }

  function fila(a) {
    const si = enLinea(a), u = a.ultimo;
    const dice = u ? `${u.mio ? 'Tú: ' : ''}${u.tipo === 'sala' ? 'Invitación a jugar' : u.texto}` : 'Salúdalo para empezar.';
    return nodo('li.persona-fila', {},
      nodo('button.abre-charla', { al: () => ve('charla', a.id), 'aria-label': `Charlar con ${a.nombre}${a.sin_leer ? `, ${a.sin_leer} sin leer` : ''}` },
        conPunto(a, si), nodo('span', {}, nodo('b', {}, a.nombre), nodo('small', {}, si ? 'En línea' : `Estuvo ${haceCuanto(a.hace)}`), nodo('span.ultimo', { 'data-nuevo': a.sin_leer > 0 }, dice)),
        a.sin_leer > 0 && nodo('span.globo', {}, String(a.sin_leer))),
      si && nodo('button.principal', { al: () => juega.invita(a), 'aria-label': `Invitar a ${a.nombre} a jugar` }, 'Jugar'));
  }
  function actualiza() {
    const { amigos: todos, piden, pedidos, bloqueados, lista: llego } = amigos.todos;
    solicitudes.hidden = !piden.length;
    solicitudes.replaceChildren(nodo('h2', {}, piden.length === 1 ? 'Quiere ser tu amigo' : 'Quieren ser tus amigos'), nodo('ul.personas', {}, piden.map(p => nodo('li.persona-fila', {}, imagenAvatar(p.avatar),
      nodo('div', {}, nodo('b', {}, p.nombre), nodo('small', {}, `Rango ${p.rango}`)),
      nodo('button.principal', { al: e => hace(e.currentTarget, p.id, 'acepta', `Ahora ${p.nombre} es tu amigo.`) }, 'Aceptar'),
      nodo('button.redondo.suave', { al: e => hace(e.currentTarget, p.id, 'quita'), 'aria-label': `No aceptar a ${p.nombre}` }, icono('cerrar'))))));
    lista.replaceChildren(...[nodo('h2', {}, todos.length ? `Tus amigos (${todos.length})` : 'Tus amigos'),
      !llego ? nodo('p', {}, 'Cargando…')
        : todos.length ? nodo('ul.personas', {}, todos.map(fila))
          : nodo('p', {}, 'Pásale tu ID a alguien, o búscalo con el suyo. Cuando acepte, aquí pueden charlar y jugar.'),
      pedidos.length > 0 && nodo('details', {}, nodo('summary', {}, `Esperan respuesta (${pedidos.length})`), nodo('ul.personas', {}, pedidos.map(p => nodo('li.persona-fila', {}, imagenAvatar(p.avatar),
        nodo('div', {}, nodo('b', {}, p.nombre)), nodo('button.suave', { al: e => hace(e.currentTarget, p.id, 'quita') }, 'Cancelar'))))),
      bloqueados.length > 0 && nodo('details', {}, nodo('summary', {}, `Bloqueados (${bloqueados.length})`), nodo('ul.personas', {}, bloqueados.map(p => nodo('li.persona-fila', {},
        nodo('div', {}, nodo('b', {}, p.nombre), nodo('small', {}, `ID ${conEspacio(p.id)}`)), nodo('button.suave', { al: e => hace(e.currentTarget, p.id, 'desbloquea') }, 'Desbloquear')))))].filter(Boolean));
  }

  const copiar = nodo('button.suave', { async al() { if (await copia(String(yo.id))) nota('ID copiado'); } }, icono('copiar'), 'Copiar');
  const raiz = nodo('div.amigos', {}, titulo('Amigos'),
    nodo('section.panel.mi-id', {}, nodo('p', {}, nodo('span', {}, 'Tu ID'), nodo('b', {}, conEspacio(yo.id))),
      nodo('div.fila', {}, copiar, nodo('button.suave', { async al() { if (await comparte(tarjeta(cuenta.yo)) === 'copiado') nota('Enlace copiado. Pégaselo a tu amigo.'); } }, icono('compartir'), 'Compartir'))),
    nodo('section.panel', {}, nodo('h2', {}, 'Agregar un amigo'), forma, hallado), solicitudes, lista);
  actualiza();
  amigos.refresca().catch(e => { if (!amigos.todos.lista) lista.replaceChildren(nodo('h2', {}, 'Tus amigos'), nodo('p', {}, falla(e))); });
  const cada = setInterval(() => { if (!document.hidden) amigos.refresca().catch(() => {}); }, 30000);
  const suelta = amigos.escucha(actualiza);
  if (buscado) { casilla.value = conEspacio(buscado); busca(); }
  return { raiz, alAviso() { amigos.refresca().catch(() => {}); }, cierra() { suelta(); clearInterval(cada); } };
}

/** Quitar o bloquear, preguntando antes. */
export function opcionesDe(persona, { amigos, ve }) {
  const hace = que => async () => { try { await amigos.hace(persona.id, que); ve('amigos'); } catch (e) { return falla(e); } };
  ventana({
    titulo: persona.nombre,
    contenido: [nodo('p', {}, `Tiene rango ${persona.rango} y ${persona.vasos} vasos. Su ID es ${conEspacio(persona.id)}.`), nodo('p', {}, 'Si lo quitas o lo bloqueas, la charla se borra para los dos. Si lo bloqueas, tampoco te podrá buscar ni agregar.'),
      nodo('p', {}, '¿Te molestó o te pidió algo raro? Toma una captura antes de bloquear y mira ', legal('terminos.html#reportar', 'cómo reportar'), '.')],
    botones: [{ texto: 'Quitar de mis amigos', al: hace('quita'), suave: true }, { texto: 'Bloquear', al: hace('bloquea'), peligro: true }],
  });
}
