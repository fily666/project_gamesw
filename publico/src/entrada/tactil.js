// © 2026 FilyRincon. Todos los derechos reservados.
// Botones en pantalla. Cada fruta tiene los suyos, para jugar entre dos o con un pulgar en cada una.
import { mandos } from './mandos.js';
import { queToca } from './toque.js';

let usado = false;
const dedo = matchMedia('(pointer: coarse)');
export const esTactil = () => usado || dedo.matches;
/** Un celular o una tableta. Un portátil con pantalla táctil no cuenta: tiene teclado. */
export const soloDedos = () => dedo.matches;

export function escuchaTactil(panel) {
  addEventListener('touchstart', () => { usado = true; panel.classList.add('ver'); }, { once: true, passive: true });
  panel.querySelectorAll('.mando').forEach(grupo => escuchaGrupo(grupo, mandos[grupo.dataset.fruta]));
}

/** El dedo se puede deslizar de un botón a otro sin levantarlo, y nunca pasa a los de la otra fruta. */
function escuchaGrupo(grupo, mando) {
  const botones = [...grupo.querySelectorAll('button')], dedos = new Map();

  function lee() {
    const cajas = botones.map(b => ({ accion: b.dataset.t, caja: b.getBoundingClientRect() }));
    const tocados = new Set([...dedos.values()].flatMap(([x, y]) => queToca(cajas, x, y)));
    for (const b of botones) {
      const accion = b.dataset.t, si = tocados.has(accion);
      mando[accion] = si;
      b.classList.toggle('on', si);
    }
  }

  grupo.addEventListener('contextmenu', e => e.preventDefault());
  grupo.addEventListener('pointerdown', e => {
    e.preventDefault(); usado = true;
    try { e.target.setPointerCapture(e.pointerId); } catch { /* el dedo ya se levantó */ }
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    lee();
  });
  grupo.addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    lee();
  });
  for (const fin of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    grupo.addEventListener(fin, e => { if (dedos.delete(e.pointerId)) lee(); });
  }
}
