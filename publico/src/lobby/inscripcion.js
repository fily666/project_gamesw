// © 2026 FilyRincon. Todos los derechos reservados.
// La primera vez: nombre, avatar y clave. Al final entrega el carnet con el ID.
import { AVATAR, CAPAS } from '../avatar/catalogo.js';
import { dibujaAvatar, imagenAvatar } from '../avatar/dibujo.js';
import { yaLosVio } from '../interfaz/aviso-legal.js';
import { ventana } from '../interfaz/avisos.js';
import { comparte, conEspacio, copia, firma, icono, legal, nodo, ocupado, soloNumeros } from '../interfaz/nodos.js';
import { LARGO_NOMBRE, limpiaNombre } from '../perfil.js';
import { falla, tarjeta } from './textos.js';

const GRATIS = Object.keys(CAPAS.fruta.piezas).filter(f => CAPAS.fruta.piezas[f][1] === 0);

/** El botón para inscribirse, donde haga falta una cuenta. */
export const ofrece = (cuenta, inscribe) => cuenta.apagada ? nodo('p', {}, falla('sin-cuentas')) : nodo('button.principal', { al: inscribe }, 'Inscribirme gratis');

/** Un campo con su etiqueta. La clave trae un botón para verla mientras se escribe. */
function campo(etiqueta, datos, ayuda) {
  const entrada = nodo('input', { ...datos, required: true, spellcheck: 'false', autocapitalize: datos.autocapitalize ?? 'none' });
  const ver = datos.type === 'password' && nodo('button.ver', {
    al() { const oculta = entrada.type === 'password'; entrada.type = oculta ? 'text' : 'password'; ver.textContent = oculta ? 'Ocultar' : 'Ver'; },
  }, 'Ver');
  return { entrada, caja: nodo('label.campo', {}, nodo('span', {}, etiqueta), nodo('span.campo-caja', {}, entrada, ver), ayuda && nodo('small', {}, ayuda)) };
}
const formulario = (al, ...dentro) => {
  const f = nodo('form.panel.inscribe', { novalidate: true }, dentro);
  f.addEventListener('submit', e => { e.preventDefault(); al(f.querySelector('[type=submit]')); });
  return f;
};
const marca = () => nodo('p.marca', {}, 'Salpicón');

/** `listo()` sigue al inicio. `hay` es si ya se pueden crear cuentas; si no, solo se juega en este dispositivo. */
export function inscripcion({ cuenta, listo, entrar }) {
  const antes = cuenta.yo, avatar = { ...AVATAR, ...antes.avatar };
  if (!GRATIS.includes(avatar.fruta)) avatar.fruta = AVATAR.fruta;
  const vista = nodo('img.avatar.grande', { alt: '', src: dibujaAvatar(avatar) });
  const nombre = campo('Tu nombre', { value: antes.nombre, maxlength: LARGO_NOMBRE, autocomplete: 'nickname', autocapitalize: 'words', enterkeyhint: 'next' });
  const clave = campo('Crea una clave', { type: 'password', maxlength: 72, autocomplete: 'new-password', enterkeyhint: 'go' }, 'Mínimo 6 letras o números. Con ella y tu ID entras desde cualquier celular.');
  // Sin aceptar no hay cuenta: la fecha en que se creó prueba desde cuándo autorizó el uso de sus datos.
  const acepto = nodo('input', { type: 'checkbox', required: true });
  const permiso = nodo('label.acepta', {}, acepto, nodo('span', {}, 'Acepto los ', legal('terminos.html', 'Términos'), ' y la ', legal('privacidad.html', 'Política de privacidad'), '. Si soy menor de edad, mi mamá, mi papá o mi acudiente me autoriza.'));
  const error = nodo('p.error', { role: 'alert' });
  const frutas = nodo('div.frutas', { role: 'radiogroup', 'aria-label': 'Tu fruta' }, GRATIS.map(f => {
    const b = nodo('button', {
      role: 'radio', 'aria-checked': String(f === avatar.fruta), 'aria-label': CAPAS.fruta.piezas[f][0],
      al() {
        avatar.fruta = f; vista.src = dibujaAvatar(avatar);
        for (const otro of frutas.children) otro.setAttribute('aria-checked', String(otro === b));
      },
    }, imagenAvatar({ ...AVATAR, fruta: f }));
    return b;
  }));

  const sinCuenta = async () => { await cuenta.cambia({ nombre: limpiaNombre(nombre.entrada.value) || 'Invitado', avatar, invitado: true }); yaLosVio(); listo(); };
  const inscribir = boton => {
    const n = limpiaNombre(nombre.entrada.value), c = clave.entrada.value, mal = !n ? ['nombre', nombre.entrada] : c.length < 6 ? ['clave', clave.entrada] : !acepto.checked ? ['acepta', acepto] : null;
    if (mal) { error.textContent = falla(mal[0]); mal[1].focus(); return; }
    error.textContent = '';
    ocupado(boton, async () => {
      try { await cuenta.inscribe({ nombre: n, clave: c, avatar }); yaLosVio(); vistaTotal.replaceChildren(carnet({ yo: cuenta.yo, listo })); }
      catch (e) { error.textContent = falla(e); }
    });
  };
  const forma = formulario(inscribir,
    nodo('div.inscribe-cara', {}, vista, frutas),
    nodo('div.inscribe-datos', {}, nodo('h1', {}, '¿Quién juega?'), nombre.caja, clave.caja, permiso, error,
      nodo('button.principal', { type: 'submit' }, 'Inscribirme gratis'),
      nodo('div.enlaces', {}, nodo('button.enlace', { al: entrar }, 'Ya tengo un ID'), nodo('button.enlace', { al: sinCuenta }, 'Jugar sin inscribirme'))));
  const vistaTotal = nodo('div.registro', {}, marca(), forma, firma());

  // Mientras no se haya corrido el SQL en Supabase, el juego sirve igual: solo pide el nombre y la fruta.
  cuenta.revisa().then(hay => {
    if (hay !== 'no') return;
    clave.caja.remove(); permiso.remove();
    forma.querySelector('.enlaces').remove();
    forma.querySelector('[type=submit]').replaceWith(nodo('button.principal', { al: sinCuenta }, 'Jugar'));
    error.before(nodo('p', {}, 'Tu avance se guarda en este dispositivo.'));
  });
  return vistaTotal;
}

/** Entrar con el ID y la clave de antes. */
export function entrada({ cuenta, listo, volver }) {
  const id = campo('Tu ID', { inputmode: 'numeric', maxlength: 12, autocomplete: 'username', enterkeyhint: 'next' }, 'Son 8 números.');
  const clave = campo('Tu clave', { type: 'password', maxlength: 72, autocomplete: 'current-password', enterkeyhint: 'go' });
  const error = nodo('p.error', { role: 'alert' });
  return nodo('div.registro', {}, marca(), formulario(boton => {
    const numero = soloNumeros(id.entrada.value);
    if (numero.length !== 8) { error.textContent = 'El ID tiene 8 números.'; id.entrada.focus(); return; }
    ocupado(boton, async () => {
      try { await cuenta.entra(Number(numero), clave.entrada.value); listo(); } catch (e) { error.textContent = falla(e); }
    });
  }, nodo('div.inscribe-datos', {}, nodo('h1', {}, 'Entra a tu cuenta'), id.caja, clave.caja, error,
    nodo('button.principal', { type: 'submit' }, 'Entrar'),
    nodo('div.enlaces', {}, nodo('button.enlace', { al: volver }, 'No tengo cuenta'), nodo('button.enlace', { al: olvide }, 'Olvidé mi clave o mi ID')))), firma());
}
const olvide = () => ventana({
  titulo: 'Si olvidaste tus datos',
  contenido: [
    nodo('p', {}, 'Si el juego sigue abierto con tu cuenta en otro celular o computador, entra ahí a Perfil: ves tu ID y puedes poner una clave nueva.'),
    nodo('p', {}, 'Si solo te falta el ID, un amigo lo ve en su lista. La clave no se puede recuperar de otra forma, porque no pedimos correo ni teléfono.'),
  ],
  botones: [{ texto: 'Entendido' }],
});

/** El carnet del puesto, con el ID que le tocó. */
export function carnet({ yo, listo }) {
  const copiar = nodo('button.suave', { async al() { copiar.lastChild.textContent = await copia(String(yo.id)) ? 'ID copiado' : conEspacio(yo.id); } }, icono('copiar'), nodo('span', {}, 'Copiar ID'));
  return nodo('div.panel.carnet', {},
    nodo('div.carnet-tarjeta', {}, imagenAvatar(yo.avatar), nodo('p.carnet-nombre', {}, yo.nombre), nodo('p.carnet-id', {}, nodo('span', {}, 'Tu ID'), nodo('b', {}, conEspacio(yo.id)))),
    nodo('h1', {}, '¡Ya tienes tu carnet!'),
    nodo('p', {}, 'Guarda tu ID y tu clave en un lugar seguro. Con los dos recuperas tu avance en cualquier celular, y con tu ID te agregan tus amigos.'),
    nodo('div.fila', {}, copiar, nodo('button.suave', { al: () => comparte(tarjeta(yo)) }, icono('compartir'), 'Mandárselo a un amigo')),
    nodo('button.principal', { al: listo }, 'Entrar a jugar'));
}
