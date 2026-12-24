// © 2026 FilyRincon. Todos los derechos reservados.
// El puesto: quien juega, sus amigos en línea y las formas de jugar.
import { dibujaCuerpo } from '../avatar/dibujo.js';
import { enLinea } from '../cuenta/amigos.js';
import { dibujoModo } from '../dibujo/modos.js';
import { icono, nodo } from '../interfaz/nodos.js';

const PUESTOS = 2;           // cuántos amigos caben en el mostrador

const letrero = (clase, dibujo, nombre, detalle, al) => nodo(`button.letrero.${clase}`, { al }, dibujo, nodo('span', {}, nodo('b', {}, nombre), nodo('small', {}, detalle)));

export function inicio({ cuenta, amigos, ve, juega, inscribe }) {
  const gente = nodo('div.gente'), regalo = nodo('button.colgado', { al: () => ve('premios') }), misiones = nodo('button.colgado', { al: () => ve('premios') });
  const invitacion = nodo('button.sin-cuenta', { al: inscribe }, nodo('b', {}, 'Inscríbete gratis'), nodo('span', {}, 'Guarda tu avance, gana monedas y agrega amigos.'));

  function pintaGente() {
    const { yo } = cuenta, cerca = amigos.todos.amigos.filter(enLinea).slice(0, PUESTOS);
    const persona = (clase, avatar, letras, al, dice) => nodo(`button.persona.${clase}`, { al, 'aria-label': dice }, nodo('img', { src: dibujaCuerpo(avatar), alt: '', draggable: 'false' }), nodo('span', {}, letras));
    gente.replaceChildren(
      persona('yo', yo.avatar, yo.nombre, () => ve('tienda'), 'Cambiar tu avatar'),
      ...cerca.map(a => persona('amiga', a.avatar, a.nombre, () => ve('charla', a.id), `${a.nombre} está en línea. Abrir la charla`)),
      // Siempre queda un lugar para alguien más.
      ...cuenta.activa && cerca.length < PUESTOS ? [nodo('button.persona.vacia', { al: () => ve('amigos'), 'aria-label': amigos.todos.amigos.length ? 'Ver a tus amigos' : 'Agregar un amigo' }, icono('mas'), nodo('span', {}, amigos.todos.amigos.length ? 'Amigos' : 'Agregar'))] : []);
  }
  function actualiza() {
    const { yo } = cuenta;
    pintaGente();
    invitacion.hidden = cuenta.activa || cuenta.apagada;
    regalo.hidden = misiones.hidden = !cuenta.activa;
    if (!cuenta.activa) return;
    const listas = yo.misiones.filter(m => m.avance >= m.meta && !m.cobrada).length, hechas = yo.misiones.filter(m => m.cobrada).length;
    regalo.replaceChildren(icono('regalo'), nodo('span', {}, 'Regalo', nodo('b', {}, yo.regalo.listo ? 'Recíbelo' : 'Mañana')));
    regalo.toggleAttribute('data-listo', yo.regalo.listo);
    misiones.replaceChildren(icono('lista'), nodo('span', {}, 'Misiones', nodo('b', {}, listas ? 'Cobra' : `${hechas} de ${yo.misiones.length}`)));
    misiones.toggleAttribute('data-listo', listas > 0);
  }
  const raiz = nodo('div.inicio', {},
    nodo('div.escenario', {}, regalo, nodo('h1.rotulo', {}, nodo('span', {}, 'Limón'), nodo('span', {}, 'y Mora')), misiones, gente),
    nodo('div.tablero', {}, invitacion,
      letrero('primero', dibujoModo('azar'), 'Juego al azar', 'Con 1, 2 o 3 personas que buscan partida, o en carrera.', juega.alAzar),
      letrero('segundo', dibujoModo('dos'), 'Con amigos', 'De 2 a 4, cada quien en su celular.', juega.conAmigos),
      letrero('tercero', dibujoModo('uno'), 'En este dispositivo', 'Todas las frutas aquí.', juega.aqui),
      nodo('button.letrero.cuarto', { al: juega.codigo }, nodo('span.fichas', { 'aria-hidden': 'true' }, [...'K7QM'].map(l => nodo('i', {}, l))), nodo('b', {}, 'Tengo un código'))));
  actualiza();
  const suelta = amigos.escucha(pintaGente);
  const refresca = () => { if (cuenta.activa && !document.hidden) amigos.refresca().catch(() => {}); };
  refresca();
  const cada = setInterval(refresca, 40000);        // para que quien llegue aparezca en el mostrador
  return { raiz, actualiza, cierra() { suelta(); clearInterval(cada); } };
}
