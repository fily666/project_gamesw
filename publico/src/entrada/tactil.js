// Botones en pantalla. Cada fruta tiene los suyos, para jugar entre dos o con un pulgar en cada una.
import { mandos } from './mandos.js';

let usado = false;
export const tactilUsado = () => usado;
export const esTactil = () => usado || matchMedia('(pointer: coarse)').matches;

export function escuchaTactil(panel) {
  addEventListener('touchstart', () => { usado = true; panel.classList.add('ver'); }, { once: true, passive: true });

  panel.querySelectorAll('.mando').forEach(grupo => {
    const mando = mandos[grupo.dataset.fruta];
    grupo.querySelectorAll('button').forEach(boton => {
      const accion = boton.dataset.t;
      boton.addEventListener('contextmenu', e => e.preventDefault());
      boton.addEventListener('pointerdown', e => {
        e.preventDefault(); usado = true;
        boton.classList.add('on');
        mando[accion] = true;
        try { boton.setPointerCapture(e.pointerId); } catch { /* el dedo ya se levantó */ }
      });
      for (const fin of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        boton.addEventListener(fin, () => { boton.classList.remove('on'); mando[accion] = false; });
      }
    });
  });
}
