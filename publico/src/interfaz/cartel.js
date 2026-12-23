// El aviso que aparece sobre el juego: nombre, inicio, niveles, sala, pausa, perder y ganar.
import { abreAyuda } from './ayuda.js';
import { enfocaEntrada, ponEntrada } from './entrada.js';
import { pantallaInicio } from './inicio.js';
import { tarjetas } from './niveles.js';

const $ = id => document.getElementById(id);

const dibujoVaso = ({ ganado, nombre, color }) => `
  <li>
    <svg viewBox="0 0 42 54" aria-hidden="true">
      <path d="M8 ${ganado ? 16 : 46}H34L31 50H11Z" fill="${ganado ? color : '#e3cdbd'}"/>
      <path d="M4 6H38L32 51H10Z" fill="none" stroke="#3b0c2b" stroke-width="3" stroke-linejoin="round"/>
    </svg>${nombre}<span class="sr">${ganado ? ', conseguido' : ', no conseguido'}</span>
  </li>`;

function boton({ texto, al, suave, celular }) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = texto;
  b.classList.toggle('suave', !!suave);
  b.classList.toggle('solo-celular', !!celular);
  b.addEventListener('click', () => al(b));
  return b;
}

const primero = () => $('cartel').querySelector('[data-primero]') ?? $('acciones').querySelector('button');

/** Si las tarjetas no caben, muestra de una vez la del nivel que toca. */
function acomoda() {
  const caja = $('niveles'), toca = caja.querySelector('[data-primero]');
  $('cartel').firstElementChild.scrollTop = 0;
  if (toca) caja.scrollTop = toca.offsetTop - caja.offsetTop - (caja.clientHeight - toca.offsetHeight) / 2;
}

export const cartel = {
  visible: () => !$('cartel').hidden,
  oculta() { $('cartel').hidden = true; },
  /** Lo que hace Enter: el nivel que toca, el primer tipo de juego o el primer botón. */
  principal() { primero()?.click(); },
  enfoca() { primero()?.focus({ preventScroll: true }); },

  /**
   * `botones` es [{ texto, al, suave, celular }]; siempre se agrega Ayuda. `celular` es solo para ese tamaño.
   * `niveles(nivel)` muestra las tarjetas y recibe el que se elija.
   * `entrada` es { tipo, valor, al(texto) } para escribir un código o un nombre.
   * `inicio` es { perfil, modos, alNombre }: los tipos de juego y el panel de quien juega.
   */
  muestra({ titulo, texto = '', codigo, vasos, niveles, inicio, entrada, botones = [] }) {
    $('titulo').textContent = titulo;
    $('texto').textContent = texto;
    $('texto').hidden = !texto;
    $('codigo').hidden = !codigo;
    $('codigo').replaceChildren(...[...codigo ?? ''].map(letra => Object.assign(document.createElement('span'), { textContent: letra })));
    $('vasos').hidden = !vasos;
    if (vasos) $('vasos').innerHTML = vasos.map(dibujoVaso).join('');
    $('niveles').hidden = !niveles;
    $('niveles').replaceChildren(...niveles ? tarjetas(niveles) : []);
    $('inicio').hidden = !inicio;
    $('inicio').replaceChildren(...inicio ? pantallaInicio(inicio) : []);
    const escribe = ponEntrada(entrada);
    $('acciones').replaceChildren(...[...botones, { texto: 'Ayuda', al: abreAyuda, suave: true }].map(boton));
    $('cartel').hidden = false;
    acomoda();
    // Para lectores de pantalla. El código va separado para que lo deletreen.
    $('aviso').textContent = `${titulo}. ${codigo ? [...codigo].join(' ') + '. ' : ''}${texto}`;
    if (escribe) enfocaEntrada(); else cartel.enfoca();
  },
};
