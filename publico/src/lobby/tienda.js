// © 2026 FilyRincon. Todos los derechos reservados.
// La tienda: se prueba tocando, se compra con monedas y queda puesto. No hay nada que se pague con plata.
import { AVATAR, CAPAS, precio } from '../avatar/catalogo.js';
import { dibujaAvatar, imagenAvatar } from '../avatar/dibujo.js';
import { nota } from '../interfaz/avisos.js';
import { icono, nodo, ocupado, puntos, titulo } from '../interfaz/nodos.js';
import { suena } from '../sonido.js';
import { falla } from './textos.js';

let ultima = 'fruta';          // la sección que se estaba mirando

export function tienda({ cuenta, inscribe }) {
  let capa = ultima, prueba = null;           // la pieza que se mira y aún no es suya
  const mira = nodo('img.avatar.grande', { alt: 'Tu avatar' }), nombre = nodo('h2'), detalle = nodo('p'), accion = nodo('button.principal');
  const pestañas = nodo('div.pestañas', { role: 'tablist', 'aria-label': 'Partes del avatar' }), rejilla = nodo('div.rejilla');

  const suya = (c, pieza) => precio(c, pieza) === 0 || !!cuenta.yo.cosas?.includes(`${c}:${pieza}`);
  const nombreDe = pieza => pieza ? CAPAS[capa].piezas[pieza][0] : 'Ninguno';
  const puesto = () => cuenta.yo.avatar;

  async function ponle(pieza) {
    try { await cuenta.cambia({ avatar: { ...puesto(), [capa]: pieza } }); suena({ tipo: 'boton' }); } catch (e) { nota(falla(e)); }
  }
  function toca(pieza) {
    if (suya(capa, pieza)) { prueba = null; if (puesto()[capa] !== pieza) ponle(pieza); } else prueba = pieza;
    actualiza();
  }
  function compra() {
    const pieza = prueba, esta = capa;
    ocupado(accion, async () => {
      try {
        await cuenta.compra(`${esta}:${pieza}`);
        suena({ tipo: 'gana' });
        prueba = null;
        await cuenta.cambia({ avatar: { ...puesto(), [esta]: pieza } });
      } catch (e) { nota(falla(e)); }
    }).then(actualiza);
  }

  function pintaMirada() {
    const vale = prueba && precio(capa, prueba), falta = vale - (cuenta.yo.monedas ?? 0);
    mira.src = dibujaAvatar(prueba ? { ...puesto(), [capa]: prueba } : puesto());
    nombre.textContent = nombreDe(prueba ?? puesto()[capa]);
    accion.hidden = !prueba || cuenta.apagada;
    if (!prueba) { detalle.textContent = 'Toca una pieza para ponértela.'; return; }
    detalle.textContent = cuenta.apagada ? falla('sin-cuentas') : !cuenta.activa ? 'Con tu cuenta ganas monedas para comprarla.' : falta > 0 ? `Te faltan ${puntos(falta)} monedas. Gana partidas o cobra tus misiones.` : 'Así te queda.';
    accion.replaceChildren(...cuenta.activa ? ['Comprar por ', icono('moneda'), puntos(vale)] : ['Inscribirme gratis']);
    accion.onclick = cuenta.activa ? compra : inscribe;
    accion.toggleAttribute('data-falta', cuenta.activa && falta > 0);
    accion.disabled = cuenta.activa && falta > 0;
  }
  function pintaPiezas() {
    pestañas.replaceChildren(...Object.entries(CAPAS).map(([c, { nombre: n }]) => nodo('button', {
      role: 'tab', 'aria-selected': String(c === capa), al() { ultima = capa = c; prueba = null; rejilla.scrollTop = 0; actualiza(); },
    }, n)));
    const { piezas, opcional } = CAPAS[capa];
    rejilla.replaceChildren(...[...opcional ? [''] : [], ...Object.keys(piezas)].map(pieza => {
      const mia = suya(capa, pieza), lleva = puesto()[capa] === pieza;
      // Para comparar mejor, los marcos y fondos se ven con tu fruta; lo demás, también.
      return nodo('button.pieza', { al: () => toca(pieza), 'aria-pressed': String(lleva), 'data-prueba': prueba === pieza },
        imagenAvatar({ ...AVATAR, ...puesto(), [capa]: pieza }), nodo('span.pieza-nombre', {}, nombreDe(pieza)),
        nodo('span.pieza-precio', {}, lleva ? 'Lo llevas' : mia ? 'Ponértelo' : [icono('moneda'), puntos(precio(capa, pieza))]));
    }));
  }
  function actualiza() { pintaMirada(); pintaPiezas(); }
  actualiza();
  return { raiz: nodo('div.tienda', {}, titulo('Tienda'), nodo('div.probador.panel', {}, mira, nodo('div', {}, nombre, detalle, accion)), pestañas, rejilla), actualiza };
}
