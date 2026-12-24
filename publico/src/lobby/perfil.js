// © 2026 FilyRincon. Todos los derechos reservados.
// Quien juega: su carnet, sus estadísticas y los ajustes de la cuenta.
import { imagenAvatar } from '../avatar/dibujo.js';
import { nota, ventana } from '../interfaz/avisos.js';
import { comparte, conEspacio, copia, firma, icono, nodo, puntos, titulo } from '../interfaz/nodos.js';
import { cuantoTiempo } from '../interfaz/textos.js';
import { nivelDe, NIVELES } from '../niveles/index.js';
import { LARGO_NOMBRE, limpiaNombre } from '../perfil.js';
import { alterna, suenaActivo } from '../sonido.js';
import { ofrece } from './inscripcion.js';
import { falla, tarjeta } from './textos.js';

const claveNueva = datos => nodo('input', { type: 'password', maxlength: 72, ...datos });

export function perfil({ cuenta, ve, inscribe, ayuda, alSalir }) {
  const raiz = nodo('div.perfil');

  function cambiaNombre() {
    const casilla = nodo('input', { value: cuenta.yo.nombre, maxlength: LARGO_NOMBRE, 'aria-label': 'Tu nombre', autocomplete: 'nickname' });
    ventana({
      titulo: 'Cambia tu nombre', contenido: [casilla, nodo('p', {}, 'Tu ID y tus estadísticas se quedan igual.')],
      botones: [{ texto: 'Guardar', async al() {
        const nombre = limpiaNombre(casilla.value);
        if (!nombre) return falla('nombre');
        try { await cuenta.cambia({ nombre }); } catch (e) { return falla(e); }
      } }],
    });
    casilla.select();
  }
  function cambiaClave() {
    const casilla = claveNueva({ autocomplete: 'new-password', 'aria-label': 'Clave nueva', placeholder: 'Clave nueva' });
    ventana({
      titulo: 'Cambia tu clave', contenido: [casilla, nodo('p', {}, 'Mínimo 6 letras o números. En los demás dispositivos habrá que entrar de nuevo.')],
      botones: [{ texto: 'Guardar', async al() {
        if (casilla.value.length < 6) return falla('clave');
        try { await cuenta.clave(casilla.value); nota('Clave cambiada'); } catch (e) { return falla(e); }
      } }],
    });
  }
  function sale() {
    const faltan = cuenta.pendientes;
    ventana({
      titulo: '¿Cerrar la sesión?',
      contenido: [nodo('p', {}, `Para volver a entrar necesitas tu ID, ${conEspacio(cuenta.yo.id)}, y tu clave.`),
        faltan > 0 && nodo('p.error', {}, `Hay ${faltan === 1 ? 'una partida' : `${faltan} partidas`} sin guardar. Conéctate a internet antes de salir para no perderlas.`)].filter(Boolean),
      botones: [{ texto: 'Cerrar sesión', async al() { await cuenta.sale(); alSalir(); } }],
    });
  }
  function borra() {
    const casilla = claveNueva({ autocomplete: 'current-password', 'aria-label': 'Tu clave', placeholder: 'Tu clave' });
    ventana({
      titulo: '¿Borrar tu cuenta?', contenido: [nodo('p', {}, 'Se borran tu avance, tus monedas, lo que compraste, tus amigos y tus charlas. No se puede deshacer.'), casilla],
      botones: [{ texto: 'Borrar para siempre', peligro: true, async al() {
        try { await cuenta.borra(casilla.value); } catch (e) { return e.codigo === 'no-coincide' ? 'Esa no es tu clave.' : falla(e); }
        alSalir();
      } }],
    });
  }

  function actualiza() {
    const { yo } = cuenta, vasos = NIVELES.reduce((suma, { id }) => suma + (yo.niveles[id]?.n ?? 0), 0), alto = nivelDe(yo.maximo);
    const dato = (nombre, valor, nota_) => nodo('div', {}, nodo('dt', {}, nombre), nodo('dd', {}, valor, nota_ && nodo('small', {}, nota_)));
    const sonido = nodo('button.suave', { al() { alterna(); actualiza(); } }, icono('sonido'), `Sonido: ${suenaActivo() ? 'sí' : 'no'}`);
    raiz.replaceChildren(titulo('Perfil'),
      nodo('section.panel.mi-carnet', {},
        nodo('button.cambia-avatar', { al: () => ve('tienda'), 'aria-label': 'Cambiar tu avatar' }, imagenAvatar(yo.avatar), nodo('span', {}, 'Cambiar')),
        nodo('div', {}, nodo('button.cambia-nombre', { al: cambiaNombre, 'aria-label': `${yo.nombre}. Cambiar tu nombre` }, nodo(yo.nombre.split(' ').some(palabra => palabra.length > 9) ? 'h2.largo' : 'h2', {}, yo.nombre), icono('lapiz')),
          cuenta.activa ? [nodo('p', {}, `Rango ${yo.rango}. Te faltan ${yo.xp_meta - yo.xp} de experiencia para el ${yo.rango + 1}.`),
            nodo('div.avance', { 'aria-hidden': 'true' }, nodo('i', { style: `width:${yo.xp / yo.xp_meta * 100}%` })),
            nodo('p.id-propio', {}, 'ID ', nodo('b', {}, conEspacio(yo.id)), nodo('span.fila', {}, nodo('button.redondo.suave', { async al() { if (await copia(String(yo.id))) nota('ID copiado'); }, 'aria-label': 'Copiar tu ID' }, icono('copiar')),
              nodo('button.redondo.suave', { async al() { if (await comparte(tarjeta(yo)) === 'copiado') nota('Enlace copiado. Pégaselo a tu amigo.'); }, 'aria-label': 'Compartir tu ID' }, icono('compartir'))))]
            : [nodo('p', {}, 'Juegas sin cuenta. Si borras los datos de este navegador, pierdes el avance.'), ofrece(cuenta, inscribe)])),
      nodo('section.recibo', { 'aria-label': 'Tus estadísticas' }, nodo('h2', {}, 'Tus estadísticas'), nodo('dl', {},
        dato('Tiempo en juego', cuantoTiempo(yo.segundos)), dato('Partidas ganadas', puntos(yo.ganadas)), dato('Perdidas', puntos(yo.perdidas)),
        dato('Nivel más alto', alto ? String(alto.numero) : 'Ninguno', alto?.nombre), dato('Vasos', `${vasos} de ${NIVELES.length * 3}`))),
      nodo('section.panel.ajustes', {}, nodo('h2', {}, 'Ajustes'), nodo('div.fila', {}, sonido, nodo('button.suave', { al: ayuda }, icono('ayuda'), 'Cómo se juega'),
        cuenta.activa && [nodo('button.suave', { al: cambiaClave }, 'Cambiar clave'), nodo('button.suave', { al: sale }, 'Cerrar sesión'), nodo('button.suave', { al: borra }, 'Borrar cuenta')])), firma());
  }
  actualiza();
  return { raiz, actualiza };
}
