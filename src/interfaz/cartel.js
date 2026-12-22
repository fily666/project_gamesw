// El aviso que aparece sobre el juego: inicio, pausa, perder y ganar.
const $ = id => document.getElementById(id);

const dibujoVaso = ({ ganado, nombre, color }) => `
  <li>
    <svg viewBox="0 0 42 54" aria-hidden="true">
      <path d="M8 ${ganado ? 16 : 46}H34L31 50H11Z" fill="${ganado ? color : '#e3cdbd'}"/>
      <path d="M4 6H38L32 51H10Z" fill="none" stroke="#3b0c2b" stroke-width="3" stroke-linejoin="round"/>
    </svg>${nombre}<span class="sr">${ganado ? ', conseguido' : ', no conseguido'}</span>
  </li>`;

export const cartel = {
  visible: () => !$('cartel').hidden,
  oculta() { $('cartel').hidden = true; },
  muestra({ titulo, texto, boton, vasos }) {
    $('titulo').textContent = titulo;
    $('texto').textContent = texto;
    $('seguir').textContent = boton;
    $('vasos').hidden = !vasos;
    if (vasos) $('vasos').innerHTML = vasos.map(dibujoVaso).join('');
    $('cartel').hidden = false;
    $('aviso').textContent = `${titulo}. ${texto}`;      // para lectores de pantalla
    $('seguir').focus({ preventScroll: true });
  },
};
