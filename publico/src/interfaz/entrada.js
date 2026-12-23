// El campo para escribir del cartel: el código de una sala o el nombre de quien juega.
// En pantalla táctil se escribe con teclas propias: el teclado del celular tapa el juego y no se gira con la página.
import { LETRAS, limpiaCodigo } from '../en-linea/codigo.js';
import { conTecla } from '../entrada/letras.js';
import { esTactil } from '../entrada/tactil.js';
import { LARGO_NOMBRE } from '../perfil.js';

const $ = id => document.getElementById(id);

const TIPOS = {
  codigo: {
    etiqueta: 'Código de la sala', boton: 'Entrar', largo: 6, teclas: [...LETRAS, '⌫'],
    escribe: (texto, tecla) => tecla === '⌫' ? texto.slice(0, -1) : limpiaCodigo(texto + tecla),
  },
  nombre: {
    etiqueta: 'Tu nombre', boton: 'Listo', largo: LARGO_NOMBRE, teclas: [...'1234567890QWERTYUIOPASDFGHJKLÑZXCVBNM´ ⌫'],
    escribe: (texto, tecla) => conTecla(texto, tecla, LARGO_NOMBRE),
  },
};
const SE_LEE = { '⌫': 'Borrar', '´': 'Tilde', ' ': 'Espacio' };
let alEntrar = null;

/** `datos` es { tipo, valor, al(texto) }, o nada para esconderlo. Devuelve si el campo debe quedar enfocado. */
export function ponEntrada(datos) {
  $('entrada').hidden = !datos;
  if (!datos) return false;
  const { tipo = 'codigo', valor = '', al } = datos, { etiqueta, boton, largo, teclas, escribe } = TIPOS[tipo], casilla = $('casilla');
  alEntrar = al;
  $('entrada').dataset.tipo = tipo;
  $('entrada').querySelector('label').textContent = etiqueta;
  $('entrada').querySelector('[type=submit]').textContent = boton;
  $('letras').setAttribute('aria-label', `Teclas: ${etiqueta.toLowerCase()}`);
  casilla.autocapitalize = tipo === 'codigo' ? 'characters' : 'words';
  casilla.maxLength = largo; casilla.value = valor; casilla.readOnly = esTactil();
  $('letras').replaceChildren(...teclas.map(tecla => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = tecla.trim();
    if (SE_LEE[tecla]) { b.dataset.tecla = SE_LEE[tecla].toLowerCase(); b.setAttribute('aria-label', SE_LEE[tecla]); }
    b.addEventListener('click', () => { casilla.value = escribe(casilla.value, tecla); });
    return b;
  }));
  return !casilla.readOnly;
}

export function enfocaEntrada() { $('casilla').focus({ preventScroll: true }); $('casilla').select(); }

$('entrada').addEventListener('submit', e => { e.preventDefault(); alEntrar?.($('casilla').value); });
