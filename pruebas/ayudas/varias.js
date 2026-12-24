// © 2026 FilyRincon. Todos los derechos reservados.
// Varias personas jugando en línea, unidas por una red de mentira en memoria: todo pasa por pasos, sin esperar de verdad.
const DEMORA = 3;                // pasos que tarda un mensaje

/** `crea` es partidaCarrera o partidaEnLinea. Cada persona tiene su partida en `js` y lo que esta avisó en `avisos`. */
export function varias({ crea, cuantas, nivel }) {
  const todas = [...Array(cuantas).keys()], avisos = todas.map(() => []), cortes = new Set(), fuera = new Set(), enCamino = [], llegaron = new Set();
  const seVen = (a, b) => !cortes.has(`${Math.min(a, b)}-${Math.max(a, b)}`);
  let tic = 0;
  const js = todas.map(yo => crea({
    nivel, puesto: yo, latido: () => 6, presentes: () => todas.filter(p => p === yo || seVen(yo, p)),
    manda(m, para = null) { for (const p of todas) if (p !== yo && seVen(yo, p) && (para === null || para === p)) enCamino.push({ llega: tic + DEMORA, de: yo, para: p, m: JSON.stringify(m) }); },
    avisa: (que, dato) => avisos[yo].push([que, dato]),
  }));
  return {
    js, avisos,
    /** Quienes están aquí no dibujan: tienen el juego en segundo plano. */
    fuera,
    corre(segundos) {
      for (const fin = tic + segundos * 60; tic < fin; tic++) {
        for (let i = 0; i < enCamino.length;) if (enCamino[i].llega <= tic) { const { de, para, m } = enCamino.splice(i, 1)[0]; js[para].recibe(JSON.parse(m), de); } else i++;
        // Nadie presiona teclas: a quien «llegó» se le pone el final a mano.
        for (const p of llegaron) if (js[p].nuestra?.segundos === null) js[p].mundo.estado.fase = 'gana'; else llegaron.delete(p);
        js.forEach((j, p) => { if (!fuera.has(p)) j.avanza(1 / 60); });
      }
    },
    llegan: (...quienes) => quienes.forEach(p => llegaron.add(p)),
    /** Se corta el enlace entre esas dos, y cada una se queda en pausa como hace menu.js. */
    corta(a, b) { cortes.add(`${a}-${b}`); for (const p of [a, b]) js[p].detiene(); },
    une(a, b) { cortes.delete(`${a}-${b}`); js[a].saluda(b); js[b].saluda(a); },
    veces: que => avisos.map(a => a.filter(([q]) => q === que).length),
    /** Lo que le salió a cada quien al final de cada carrera. */
    finales: () => avisos.map(a => a.filter(([que]) => que === 'resultado').map(([, r]) => `${r.gana ? 'gana' : 'pierde'} ${r.porque}`)),
  };
}
