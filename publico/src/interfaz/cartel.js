// El aviso que aparece sobre el juego: elegir modo o nivel, sala, pausa, perder y ganar.
import { esTactil } from '../entrada/tactil.js';
import { limpiaCodigo, LETRAS } from '../en-linea/codigo.js';
import { abreAyuda } from './ayuda.js';
import { tarjetas } from './niveles.js';

const $ = id => document.getElementById(id);
let alEntrar = null;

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

const primero = () => $('niveles').querySelector('[data-primero]') ?? $('acciones').querySelector('button');

/** Si las tarjetas no caben, muestra de una vez la del nivel que toca. */
function acomoda() {
  const caja = $('niveles'), toca = caja.querySelector('[data-primero]');
  $('cartel').firstElementChild.scrollTop = 0;
  if (toca) caja.scrollTop = toca.offsetTop - caja.offsetTop - (caja.clientHeight - toca.offsetHeight) / 2;
}

export const cartel = {
  visible: () => !$('cartel').hidden,
  oculta() { $('cartel').hidden = true; },
  /** Lo que hace Enter: el nivel que toca o el primer botón. */
  principal() { primero()?.click(); },
  enfoca() { primero()?.focus({ preventScroll: true }); },

  /**
   * `botones` es [{ texto, al, suave, celular }]; siempre se agrega Ayuda. `celular` es solo para ese tamaño.
   * `niveles(nivel)` muestra las tarjetas y recibe el que se elija.
   * `entrada` es { valor, al(texto) } para pedir el código de una sala.
   */
  muestra({ titulo, texto = '', codigo, vasos, niveles, entrada, botones = [] }) {
    $('titulo').textContent = titulo;
    $('texto').textContent = texto;
    $('texto').hidden = !texto;
    $('codigo').hidden = !codigo;
    $('codigo').replaceChildren(...[...codigo ?? ''].map(letra => Object.assign(document.createElement('span'), { textContent: letra })));
    $('vasos').hidden = !vasos;
    if (vasos) $('vasos').innerHTML = vasos.map(dibujoVaso).join('');
    $('niveles').hidden = !niveles;
    $('niveles').replaceChildren(...niveles ? tarjetas(niveles) : []);
    $('entrada').hidden = !entrada;
    if (entrada) { $('casilla').value = entrada.valor ?? ''; $('casilla').readOnly = esTactil(); alEntrar = entrada.al; }
    $('acciones').replaceChildren(...[...botones, { texto: 'Ayuda', al: abreAyuda, suave: true }].map(boton));
    $('cartel').hidden = false;
    acomoda();
    // Para lectores de pantalla. El código va separado para que lo deletreen.
    $('aviso').textContent = `${titulo}. ${codigo ? [...codigo].join(' ') + '. ' : ''}${texto}`;
    if (entrada && !esTactil()) $('casilla').focus({ preventScroll: true }); else cartel.enfoca();
  },
};

$('entrada').addEventListener('submit', e => { e.preventDefault(); alEntrar?.($('casilla').value); });

/* En pantalla táctil el código se escribe con estas teclas: solo están las letras que se usan, y el
   teclado del celular no tapa el juego. */
$('letras').append(...[...LETRAS, '⌫'].map(letra => {
  const borra = letra === '⌫', b = document.createElement('button');
  b.type = 'button'; b.textContent = letra;
  if (borra) { b.className = 'borra'; b.setAttribute('aria-label', 'Borrar'); }
  b.addEventListener('click', () => {
    const { value } = $('casilla');
    $('casilla').value = borra ? value.slice(0, -1) : limpiaCodigo(value + letra);
  });
  return b;
}));
