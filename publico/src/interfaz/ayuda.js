// © 2026 FilyRincon. Todos los derechos reservados.
// La ventana con las instrucciones. Se abre desde el inicio o desde el cartel, así que el juego ya está detenido.
const $ = id => document.getElementById(id);

export const ayudaAbierta = () => $('ayuda').open;
export function abreAyuda() { $('ayuda').showModal(); $('ayuda').scrollTop = 0; }

/** `alCerrar` devuelve el foco al cartel, para que Enter juegue en vez de abrir la ayuda otra vez. */
export function escuchaAyuda(alCerrar) {
  const ventana = $('ayuda');
  $('cierra-ayuda').addEventListener('click', () => ventana.close());
  // El contenido cubre toda la ventana: si el clic le llega a ella misma, fue por fuera.
  ventana.addEventListener('click', e => { if (e.target === ventana) ventana.close(); });
  ventana.addEventListener('close', alCerrar);
}
