// © 2026 FilyRincon. Todos los derechos reservados.
// Los avisos cortos que aparecen arriba y se van solos, y la ventana para preguntar algo antes de hacerlo.
import { icono, nodo } from './nodos.js';

const $ = id => document.getElementById(id);

/** `botones` es [{ texto, al, suave }]. Con botones dura más, para alcanzar a leerlo y decidir. */
export function nota(texto, { imagen, botones = [], dura = botones.length ? 20000 : 2600, clase = '' } = {}) {
  const e = nodo('div.nota', { role: 'status' }, imagen, nodo('p', {}, texto));
  if (clase) e.classList.add(clase);
  const quita = () => e.remove();
  if (botones.length) {
    e.append(nodo('div.nota-botones', {}, botones.map(b => nodo(b.suave ? 'button.suave' : 'button', { al: () => { quita(); b.al?.(); } }, b.texto))));
  } else for (const vieja of [...$('notas').children]) if (!vieja.querySelector('button')) vieja.remove();
  $('notas').append(e);
  setTimeout(quita, dura);
  return quita;
}

/**
 * Abre la ventana con `contenido` (nodos) y `botones` [{ texto, al, suave, peligro }]. `al` puede devolver un texto: es lo que
 * salió mal, se muestra ahí mismo y la ventana sigue abierta.
 */
export function ventana({ titulo, contenido = [], botones = [] }) {
  const v = $('ventana'), error = nodo('p.error', { role: 'alert' });
  const cierra = () => v.close();
  const fila = nodo('div.ventana-botones', {}, botones.map(b => nodo(`button${b.suave ? '.suave' : ''}${b.peligro ? '.peligro' : ''}`, {
    async al(e) {
      e.currentTarget.disabled = true;
      const boton = e.currentTarget, mal = await b.al?.();
      boton.disabled = false;
      if (typeof mal === 'string') error.textContent = mal; else cierra();
    },
  }, b.texto)));
  v.replaceChildren(nodo('div.ventana-hoja', {},
    nodo('div.ventana-titulo', {}, nodo('h2', { id: 'ventana-titulo' }, titulo), nodo('button.redondo', { al: cierra, 'aria-label': 'Cerrar' }, icono('cerrar'))),
    contenido, error, fila));
  if (!v.open) v.showModal();
  return cierra;
}
export function escuchaVentana() { $('ventana').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); }); }
