// En pantalla táctil se mueve una fruta a la vez y se cambia con un botón.
import { mandos, sueltaTodo } from './mandos.js';

let elegida = 0, usado = false;
export const tactilUsado = () => usado;

export function escuchaTactil(panel, nombres) {
  addEventListener('touchstart', () => { usado = true; panel.classList.add('ver'); }, { once: true, passive: true });

  panel.querySelectorAll('button').forEach(boton => {
    const accion = boton.dataset.t;
    boton.addEventListener('contextmenu', e => e.preventDefault());

    if (accion === 'cambio') {
      boton.addEventListener('pointerdown', e => {
        e.preventDefault(); usado = true;
        sueltaTodo();
        elegida = 1 - elegida;
        boton.textContent = `Mueves a ${nombres[elegida]}. Cambiar`;
        boton.classList.toggle('mora', elegida === 1);
      });
      return;
    }
    boton.addEventListener('pointerdown', e => {
      e.preventDefault(); usado = true;
      boton.classList.add('on');
      mandos[elegida][accion] = true;
      try { boton.setPointerCapture(e.pointerId); } catch { /* el dedo ya se levantó */ }
    });
    for (const fin of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      boton.addEventListener(fin, () => { boton.classList.remove('on'); mandos[elegida][accion] = false; });
    }
  });
}
