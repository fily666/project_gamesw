// © 2026 FilyRincon. Todos los derechos reservados.
// Los módulos no cargan al abrir el archivo con doble clic. Sin este aviso, el juego se quedaría en «Cargando…».
if (location.protocol === 'file:') {
  document.getElementById('titulo').textContent = 'Falta el servidor';
  document.getElementById('texto').textContent = 'Abre una terminal en la carpeta del proyecto, escribe npm start y entra a http://localhost:5173';
}
