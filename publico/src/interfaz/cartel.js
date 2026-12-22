// El aviso que aparece sobre el juego: elegir modo, sala, pausa, perder y ganar.
import { esTactil } from '../entrada/tactil.js';
import { abreAyuda } from './ayuda.js';

const $ = id => document.getElementById(id);
let alEntrar = null;

const dibujoVaso = ({ ganado, nombre, color }) => `
  <li>
    <svg viewBox="0 0 42 54" aria-hidden="true">
      <path d="M8 ${ganado ? 16 : 46}H34L31 50H11Z" fill="${ganado ? color : '#e3cdbd'}"/>
      <path d="M4 6H38L32 51H10Z" fill="none" stroke="#3b0c2b" stroke-width="3" stroke-linejoin="round"/>
    </svg>${nombre}<span class="sr">${ganado ? ', conseguido' : ', no conseguido'}</span>
  </li>`;

function boton({ texto, al, suave }) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = texto;
  if (suave) b.className = 'suave';
  b.addEventListener('click', () => al(b));
  return b;
}

export const cartel = {
  visible: () => !$('cartel').hidden,
  oculta() { $('cartel').hidden = true; },
  /** Lo que hace Enter: el primer botón. */
  principal() { $('acciones').querySelector('button')?.click(); },
  enfoca() { $('acciones').querySelector('button')?.focus({ preventScroll: true }); },

  /**
   * `botones` es [{ texto, al, suave }]; siempre se agrega Ayuda.
   * `entrada` es { valor, al(texto) } para pedir el código de una sala.
   */
  muestra({ titulo, texto = '', codigo, vasos, entrada, botones = [] }) {
    $('titulo').textContent = titulo;
    $('texto').textContent = texto;
    $('codigo').hidden = !codigo;
    $('codigo').replaceChildren(...[...codigo ?? ''].map(letra => Object.assign(document.createElement('span'), { textContent: letra })));
    $('vasos').hidden = !vasos;
    if (vasos) $('vasos').innerHTML = vasos.map(dibujoVaso).join('');
    $('entrada').hidden = !entrada;
    if (entrada) { $('casilla').value = entrada.valor ?? ''; alEntrar = entrada.al; }
    $('acciones').replaceChildren(...[...botones, { texto: 'Ayuda', al: abreAyuda, suave: true }].map(boton));
    $('cartel').hidden = false;
    // Para lectores de pantalla. El código va separado para que lo deletreen.
    $('aviso').textContent = `${titulo}. ${codigo ? [...codigo].join(' ') + '. ' : ''}${texto}`;
    // En el celular no se enfoca la casilla: el teclado taparía el cartel.
    if (entrada && !esTactil()) $('casilla').focus({ preventScroll: true }); else cartel.enfoca();
  },
};

$('entrada').addEventListener('submit', e => { e.preventDefault(); alEntrar?.($('casilla').value); });
