// © 2026 FilyRincon. Todos los derechos reservados.
// El campo del cartel para escribir el código de una sala. En pantalla táctil trae sus propias teclas: solo las
// letras que usan los códigos, grandes y sin que el teclado del celular tape la mitad.
import { LETRAS, limpiaCodigo } from '../en-linea/codigo.js';
import { esTactil } from '../entrada/tactil.js';

const $ = id => document.getElementById(id);
let alEntrar = null;

/** `datos` es { valor, al(texto) }, o nada para esconderlo. Devuelve si el campo debe quedar enfocado. */
export function ponEntrada(datos) {
  $('entrada').hidden = !datos;
  if (!datos) return false;
  alEntrar = datos.al;
  $('casilla').value = datos.valor ?? '';
  $('casilla').readOnly = esTactil();
  return !$('casilla').readOnly;
}
export function enfocaEntrada() { $('casilla').focus({ preventScroll: true }); $('casilla').select(); }

$('letras').append(...[...LETRAS, '⌫'].map(letra => {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: letra });
  if (letra === '⌫') { b.dataset.tecla = 'borrar'; b.setAttribute('aria-label', 'Borrar'); }
  b.addEventListener('click', () => { const c = $('casilla'); c.value = letra === '⌫' ? c.value.slice(0, -1) : limpiaCodigo(c.value + letra); });
  return b;
}));
$('entrada').addEventListener('submit', e => { e.preventDefault(); alEntrar?.($('casilla').value); });
