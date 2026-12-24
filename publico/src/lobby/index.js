// © 2026 FilyRincon. Todos los derechos reservados.
// El inicio del juego: la barra de arriba con lo que se tiene, las cinco secciones y los avisos de los amigos.
import { dibujaAvatar, imagenAvatar } from '../avatar/dibujo.js';
import { crearAmigos } from '../cuenta/amigos.js';
import { crearPulso } from '../cuenta/pulso.js';
import { nota, ventana } from '../interfaz/avisos.js';
import { calma, icono, nodo, puntos } from '../interfaz/nodos.js';
import { minutos } from '../interfaz/textos.js';
import { suena } from '../sonido.js';
import { vistaAmigos } from './amigos.js';
import { charla } from './charla.js';
import { inicio } from './inicio.js';
import { entrada, inscripcion } from './inscripcion.js';
import { perfil } from './perfil.js';
import { premios } from './premios.js';
import { falla } from './textos.js';
import { tienda } from './tienda.js';

const VISTAS = { inicio, tienda, premios, amigos: vistaAmigos, charla, perfil };
const SECCIONES = [['tienda', 'Tienda'], ['premios', 'Premios'], ['inicio', 'Inicio'], ['amigos', 'Amigos'], ['perfil', 'Perfil']];

/**
 * `juega` es { aqui, alAzar, conAmigos, codigo, entra(codigo), invita(amigo) }. `ayuda` abre las instrucciones y `alInscribir` es lo que
 * sigue después de crear la cuenta, entrar o decidir jugar sin ella.
 */
export function crearLobby({ cuenta, juega, ayuda, alInscribir }) {
  const raiz = document.getElementById('lobby'), caja = nodo('div.vista');
  const vistas = new Set();        // invitaciones que ya se mostraron
  let actual = null, nombre = '', visible = false, monedasVistas = null, recargo = 0;

  /* ── La barra de arriba ── */

  const cara = nodo('img.avatar', { alt: '' }), llama = nodo('b'), rango = nodo('span.rango'), barraXp = nodo('i');
  const quien = nodo('button.quien', { al: () => ve('perfil'), 'aria-label': 'Tu perfil' }, cara, nodo('span', {}, llama, nodo('span.xp', {}, rango, nodo('span.avance', {}, barraXp))));
  const cuantas = nodo('b'), monedas = nodo('button.caudal', { al: () => ve('tienda') }, icono('moneda'), cuantas);
  const carga = nodo('b'), falta = nodo('small'), energia = nodo('button.caudal', { al: () => sobreEnergia() }, icono('rayo'), nodo('span', {}, carga, falta));
  const inscribete = nodo('button.principal', { al: () => inscribe() }, 'Inscríbete');
  const cabina = nodo('div.cabina', {}, quien, monedas, energia, inscribete, nodo('button.redondo.suave', { al: ayuda, 'aria-label': 'Ayuda' }, icono('ayuda')));
  const globos = {}, secciones = {};
  const mostrador = nodo('nav.mostrador', { 'aria-label': 'Secciones' }, SECCIONES.map(([id, texto]) =>
    secciones[id] = nodo('button', { al: () => ve(id) }, icono(id), nodo('span', {}, texto), globos[id] = nodo('span.globo', { hidden: true }))));
  raiz.append(cabina, nodo('div.toldo', { 'aria-hidden': 'true' }), caja, mostrador);

  const segundosDeEnergia = () => { const { yo } = cuenta; return yo.energia_en == null ? null : Math.max(0, yo.energia_en - (Date.now() - yo.a) / 1000); };
  function pintaEnergia() {
    const faltan = segundosDeEnergia();
    falta.textContent = faltan === null ? '' : minutos(Math.ceil(faltan));
    if (faltan === 0 && !document.hidden && recargo !== cuenta.yo.a) { recargo = cuenta.yo.a; cuenta.refresca().catch(() => {}); }
  }
  /** Las monedas nuevas suben contando, para que se note que llegaron. */
  function pintaMonedas(hay) {
    const desde = monedasVistas ?? hay, empieza = performance.now();
    monedasVistas = hay;
    if (hay <= desde || calma.matches || !visible) { cuantas.textContent = puntos(hay); return; }
    monedas.classList.remove('sube'); void monedas.offsetWidth; monedas.classList.add('sube');
    const sigue = ahora => {
      if (monedasVistas !== hay) return;
      const t = Math.min(1, (ahora - empieza) / 700);
      cuantas.textContent = puntos(desde + (hay - desde) * t);
      if (t < 1) requestAnimationFrame(sigue);
    };
    requestAnimationFrame(sigue);
  }
  function pintaBarra() {
    const { yo } = cuenta, { activa } = cuenta;
    cara.src = dibujaAvatar(yo.avatar);
    llama.textContent = yo.nombre;
    for (const e of [monedas, energia, rango.parentNode]) e.hidden = !activa;
    inscribete.hidden = activa || cuenta.apagada;
    globos.amigos.hidden = globos.premios.hidden = true;
    if (!activa) { monedasVistas = null; return; }
    rango.textContent = yo.rango; barraXp.style.width = `${yo.xp / yo.xp_meta * 100}%`;
    pintaMonedas(yo.monedas);
    carga.textContent = `${yo.energia}/${yo.energia_max}`;
    monedas.setAttribute('aria-label', `${puntos(yo.monedas)} monedas. Ir a la tienda`);
    energia.setAttribute('aria-label', `Energía: ${yo.energia} de ${yo.energia_max}. Ver para qué sirve`);
    pintaEnergia();
    const deAmigos = yo.sin_leer + yo.solicitudes, porCobrar = yo.misiones.filter(m => m.avance >= m.meta && !m.cobrada).length + yo.regalo.listo;
    globos.amigos.hidden = !deAmigos; globos.amigos.textContent = deAmigos > 99 ? '99+' : deAmigos;
    globos.premios.hidden = !porCobrar; globos.premios.textContent = porCobrar;
  }
  function sobreEnergia() {
    const { yo } = cuenta, llena = yo.energia >= yo.energia_max, faltan = segundosDeEnergia();
    ventana({
      titulo: `Energía: ${yo.energia} de ${yo.energia_max}`,
      contenido: [nodo('p', {}, 'Cada partida que ganas gasta 1 y te da monedas. Si se acaba puedes seguir jugando y tu avance se guarda, pero sin monedas.'),
        nodo('p', {}, llena ? 'La tienes llena.' : `Se recarga una cada 8 minutos. La próxima llega en ${minutos(Math.ceil(faltan ?? 0))}.`)],
      botones: llena ? [{ texto: 'Entendido' }] : [{ texto: `Llenarla por ${yo.llenar} monedas`, async al() { try { await cuenta.compra('energia'); suena({ tipo: 'lleno', fruta: 1 }); } catch (e) { return falla(e); } } }],
    });
  }

  /* ── Las secciones ── */

  function pon(vista, limpia) {
    actual?.cierra?.();
    actual = vista;
    raiz.toggleAttribute('data-limpia', limpia);
    caja.replaceChildren(vista.raiz);
    caja.scrollTop = 0;
    vista.alMostrar?.();
  }
  /** Abre una sección. `dato` es el amigo en la charla, o un ID para buscar en Amigos. */
  function ve(cual, dato) {
    nombre = cual;
    caja.dataset.cual = cual;
    for (const [id, boton] of Object.entries(secciones)) if (id === (cual === 'charla' ? 'amigos' : cual)) boton.setAttribute('aria-current', 'page'); else boton.removeAttribute('aria-current');
    pon(VISTAS[cual](contexto, dato), false);
    pintaBarra();
  }
  function inscribe() {
    nombre = 'inscribe'; caja.dataset.cual = 'inscribe';
    const listo = () => { amigos.refresca().catch(() => {}); alInscribir(); };
    pon({ raiz: inscripcion({ cuenta, listo, entrar: () => pon({ raiz: entrada({ cuenta, listo, volver: inscribe }) }, true) }) }, true);
  }

  /** Las monedas saltan del botón a la barra. */
  function celebra(desde, cuanto) {
    suena({ tipo: 'moneda' });
    nota(`Recibiste ${cuanto} monedas`);
    if (calma.matches) return;
    const a = desde.getBoundingClientRect(), b = monedas.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const m = nodo('span.vuela', {}, icono('moneda'));
      document.body.append(m);
      const x = a.left + a.width / 2, y = a.top + a.height / 2, abre = (i - 3) * 16;
      m.animate([{ transform: `translate(${x}px, ${y}px) scale(.6)`, opacity: 0 }, { transform: `translate(${x + abre}px, ${y - 46}px) scale(1.1)`, opacity: 1, offset: .35 }, { transform: `translate(${b.left + 14}px, ${b.top + 8}px) scale(.7)`, opacity: 1 }],
        { duration: 620 + i * 45, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' }).finished.finally(() => m.remove());
    }
  }

  /* ── Los amigos ── */

  const amigos = crearAmigos(cuenta);
  const pulso = crearPulso({ cuenta, alAviso(que) {
    if (!visible) return;
    if (actual?.alAviso) actual.alAviso(que); else if (que !== 'sala') suena({ tipo: 'mensaje' });
    if (que === 'amigos' && nombre === 'inicio') amigos.refresca().catch(() => {});
  } });
  /** Alguien invita a jugar: aparece arriba en cualquier sección del inicio, una sola vez. */
  function pintaInvitacion() {
    const { invita } = cuenta.activa ? cuenta.yo : {};
    if (!invita || !visible || vistas.has(invita.mensaje) || raiz.hasAttribute('data-limpia') || document.getElementById('cartel').hidden === false) return;
    vistas.add(invita.mensaje);
    suena({ tipo: 'llaman' });
    nota(`${invita.de.nombre} te invita a jugar`, { imagen: imagenAvatar(invita.de.avatar), clase: 'invitacion', botones: [{ texto: 'Entrar', al: () => juega.entra(invita.codigo) }, { texto: 'Ahora no', suave: true }] });
  }

  const contexto = { cuenta, amigos, juega, ayuda, ve, celebra, inscribe, alSalir: () => { nota('Cerraste tu sesión'); inscribe(); } };
  cuenta.escucha(que => {
    if (que === 'sesion') { if (visible) { nota(falla('sesion')); inscribe(); } return; }
    if (que === 'sale' || nombre === 'inscribe') return;
    pintaBarra(); pintaInvitacion();
    if (que === 'cambio') actual?.actualiza?.();
  });
  setInterval(() => { if (visible && cuenta.activa) pintaEnergia(); }, 1000);
  // Con el teclado del celular abierto, el inicio se acomoda en lo que queda a la vista y esconde el mostrador.
  globalThis.visualViewport?.addEventListener('resize', () => {
    const { height, scale } = visualViewport, abierto = scale < 1.01 && height < innerHeight - 120;
    raiz.toggleAttribute('data-teclado', abierto);
    if (abierto) { raiz.style.setProperty('--alto', `${height}px`); scrollTo(0, 0); } else raiz.style.removeProperty('--alto');
    actual?.alMostrar?.();
  });

  return {
    amigos, ve, inscribe,
    /** Vuelve de una partida, o abre por primera vez. */
    muestra() {
      visible = true;
      pulso.escucha(true);
      if (cuenta.activa) { cuenta.refresca().catch(() => {}); cuenta.suelta(); } else if (nombre !== 'inscribe') cuenta.revisa();
    },
    esconde() {
      visible = false; pulso.escucha(false);
      // Si no se cierra, la charla sigue preguntando por debajo de la partida y da por leído lo que nadie vio.
      actual?.cierra?.(); actual = null;
      for (const n of document.querySelectorAll('.nota.invitacion')) n.remove();
    },
  };
}
