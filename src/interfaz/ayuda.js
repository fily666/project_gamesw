// La ventana con las instrucciones. Se abre desde el cartel, así que el juego ya está detenido.
const $ = id => document.getElementById(id);

export const ayudaAbierta = () => $('ayuda').open;

export function escuchaAyuda() {
  const ventana = $('ayuda');
  $('bayuda').addEventListener('click', () => { ventana.showModal(); ventana.scrollTop = 0; });
  $('cierra-ayuda').addEventListener('click', () => ventana.close());
  // El contenido cubre toda la ventana: si el clic le llega a ella misma, fue por fuera.
  ventana.addEventListener('click', e => { if (e.target === ventana) ventana.close(); });
  // Al volver, Enter juega en vez de abrir la ayuda otra vez.
  ventana.addEventListener('close', () => $('seguir').focus({ preventScroll: true }));
}
