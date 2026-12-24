// © 2026 FilyRincon. Todos los derechos reservados.
// Para armar pedazos de página sin repetir lo mismo en cada pantalla.

/** nodo('button.suave', { al: fn, 'aria-label': 'Cerrar' }, 'texto', otroNodo). Lo que sea falso no se pone. */
export function nodo(que, datos = {}, ...hijos) {
  const [etiqueta, ...clases] = que.split('.'), e = document.createElement(etiqueta);
  if (clases.length) e.className = clases.join(' ');
  if (etiqueta === 'button') e.type = 'button';
  for (const [clave, valor] of Object.entries(datos)) {
    if (valor === false || valor == null) continue;
    if (clave === 'al') e.addEventListener('click', valor);
    else if (clave === 'style') e.style.cssText = valor;            // como atributo lo bloquea la política de seguridad de vercel.json
    else if (clave in e && typeof valor !== 'string') e[clave] = valor;
    else e.setAttribute(clave, valor === true ? '' : valor);
  }
  e.append(...hijos.flat().filter(h => h !== null && h !== undefined && h !== false && h !== ''));
  return e;
}

export function icono(nombre) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), uso = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  svg.setAttribute('class', `icono i-${nombre}`); svg.setAttribute('aria-hidden', 'true');
  uso.setAttribute('href', `#i-${nombre}`);
  svg.append(uso);
  return svg;
}

/** Un enlace a una de las páginas de publico/legal/. Se abre aparte para no perder la partida ni lo que se iba escribiendo. */
export const legal = (pagina, texto) => nodo('a', { href: `legal/${pagina}`, target: '_blank', rel: 'noopener' }, texto);
/** La firma del juego, al final de una pantalla. */
export const firma = () => nodo('p.firma', {}, '© 2026 FilyRincon', legal('terminos.html', 'Términos'), legal('privacidad.html', 'Privacidad'), legal('derechos.html', 'Derechos'));

export const titulo = texto => nodo('h1.titulo-vista', {}, texto);

export const puntos = n => Math.floor(n).toLocaleString('es-CO');
/** 67774460 se lee mejor como 6777 4460. */
export const conEspacio = id => String(id).replace(/(\d{4})(?=\d)/g, '$1 ');
export const soloNumeros = texto => String(texto).replace(/\D/g, '');

export const calma = matchMedia('(prefers-reduced-motion: reduce)');

/** Mientras `hace` trabaja, el botón no se puede tocar otra vez. */
export async function ocupado(boton, hace) {
  if (boton.disabled) return;
  boton.disabled = true; boton.setAttribute('aria-busy', 'true');
  try { return await hace(); } finally { boton.disabled = false; boton.removeAttribute('aria-busy'); }
}

export async function copia(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}
/** Abre el menú de compartir del celular; donde no hay, copia el enlace. Devuelve 'compartido', 'copiado' o ''. */
export async function comparte({ texto, enlace }) {
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    try { await navigator.share({ title: 'Salpicón', text: texto, url: enlace }); return 'compartido'; } catch (error) { if (error.name === 'AbortError') return ''; }
  }
  if (await copia(enlace)) return 'copiado';
  prompt('Copia este enlace:', enlace);
  return '';
}
