// © 2026 FilyRincon. Todos los derechos reservados.
// Una persona de mentira que juega al lado de un bot, para medirlo. No le hace la vida fácil: cada una tiene su ritmo y sus mañas.
// Conoce las mismas rutas que el bot, pero se para donde quiere, se equivoca, se queda quieta o se va por otro lado.
import { señalesActivas } from '../../publico/src/fisica/mecanismos.js';
import { crearMundo, jugoDe, paso } from '../../publico/src/fisica/mundo.js';
import { crearAzar } from '../../publico/src/niveles/lamina.js';
import { aplicaBurbuja } from '../../publico/src/bot/burbuja.js';
import { crearCerebro } from '../../publico/src/bot/cerebro.js';
import { copia, corrida, ensaya, enSitio, haciaDonde, MANDOS, marca, retoma } from '../../publico/src/bot/ensayo.js';
import { busca, rumbo } from './buscador.js';

/**
 * Las personas. `pausa` son los pasos que piensa entre tanda y tanda (de, a); `cede`, qué tan seguido espera a que el bot pase antes de
 * soltarle un botón; `error`, cada cuántos pasos se le va el dedo; `corre`, cuántas casillas de más o de menos se para; `siesta`, los pasos
 * que se queda quieta una vez por tramo; `propio`, qué tan seguido busca su propio camino; `papel`, qué tan seguido hace lo del bot;
 * `detras`, que prefiere ir de segunda; `atenta`, que se da cuenta si algo cambia mientras camina; `mira`, los pasos que se queda quieta
 * mirando el tramo antes de empezar.
 */
export const PERSONAS = {
  cuidadosa: { pausa: [12, 70], cede: 1, atenta: true },
  lenta: { pausa: [100, 330], cede: 1, atenta: true },
  adelantada: { pausa: [0, 5], cede: .4 },
  torpe: { pausa: [5, 60], cede: .85, error: 700 },
  corrida: { pausa: [12, 70], cede: 1, corre: .5, atenta: true },
  quieta: { pausa: [12, 70], cede: 1, siesta: 3600, atenta: true },
  papel: { pausa: [12, 60], cede: 1, papel: 1 },
  detras: { pausa: [12, 70], cede: 1, detras: 200 },
  propia: { pausa: [12, 70], cede: 1, propio: 1 },
  tarda: { pausa: [12, 70], cede: 1, mira: [1800, 3600], atenta: true },
};

/** `conBusca`: si se pierde, encuentra el camino probando. Tarda cerca de un segundo, así que solo se usa en la medición. */
export function crearPersona({ nivel, fruta, rutas, tipo = 'cuidadosa', semilla = 1, conBusca = false }) {
  const r = PERSONAS[tipo], azar = crearAzar(semilla * 101 + fruta), entre = (a, b) => a + Math.floor(azar() * (b - a + 1)), mio = jugoDe(fruta);
  let p = null;
  const cuenta = { buscas: 0, errores: 0 };

  function entra(e) {
    const { tandas, listas } = rutas.tramos[e.tramo], otra = p?.n === e.tramo ? p : null;          // si es otro intento, la siesta ya pasó
    p = {
      n: e.tramo, tt: e.tt, tramo: nivel.tramos[e.tramo], tandas, listas, rol: mio, k: 0, s: 0, teclas: null, c: 0, pausa: entre(...r.pausa), quiere: false,
      vio: e.frutas.map(() => 0), paradas: e.frutas.map(() => 0), siesta: otra ? otra.siesta : r.siesta ? entre(60, 1500) : -1, duerme: r.mira && !otra ? entre(...r.mira) : undefined, probo: otra?.probo ?? new Set(), cedio: azar() < r.cede, trabada: 0, turno: 0, perdida: 0, prestado: -1, detras: 0,
    };
  }

  /** Hasta dónde ha visto llegar a cada bot en su ruta. Le basta con verlo cerca del final de una tanda, o más allá. */
  function mira(e) {
    e.frutas.forEach((f, q) => {
      if (q === fruta) return;
      p.paradas[q] = f.suelo && Math.abs(f.vx) < .1 ? p.paradas[q] + 3 : 0;
      const lista = p.listas[jugoDe(q)], vaso = p.tramo.vasos[jugoDe(q)];
      if (p.paradas[q] > 30 && Math.abs(f.x - vaso.x) < .8 && Math.abs(f.y - vaso.y) < .05) p.vio[q] = lista.length;          // ya está en su vaso: hizo todo
      for (let k = p.vio[q]; k < Math.min(lista.length, p.vio[q] + 5); k++) {
        const t = lista[k], fin = t.sitios.at(-1), y = fin.asc === undefined ? fin.y : e.ascensores[fin.asc].y;
        if (f.suelo && Math.abs(f.x - fin.x) < 1 && Math.abs(f.y - y) < .5 && (k === p.vio[q] ? (t.cruza ? p.paradas[q] > 12 : Math.abs(f.vx) < 1) : !t.repite)) p.vio[q] = k + 1;
      }
    });
  }
  /** La espuma ya casi la alcanza: nadie se queda ahí por esperar a otro. */
  const seMoja = e => { const { marea } = p.tramo; return !!marea && marea.hasta < e.frutas[fruta].y && marea.espera + (marea.y - e.frutas[fruta].y) / marea.sube - e.tt < 6; };
  const bots = e => e.frutas.map((_, q) => q).filter(q => jugoDe(q) !== mio);
  /** ¿Ya hizo el bot lo que va antes? Si solo hace falta para poder pasar y lo ve quieto, lo intenta: quien tiene prisa, enseguida. */
  const paso_ = (e, t) => {
    if (t.antes < 0 || seMoja(e) || (!t.cede && p.quietos > (r.cede < 1 ? 20 : 240))) return true;
    const v = p.tandas[t.antes];
    return bots(e).every(q => p.vio[q] > v.k || (t.pasa && p.vio[q] === v.k && Math.abs(e.frutas[q].x - t.pasa.x) < 1 && Math.abs(e.frutas[q].y - t.pasa.y) < 1));
  };
  const haz = (teclas, k, s, rol = p.rol) => { Object.assign(p, { teclas, c: 0, va: { k, s, rol }, trabada: 0, cerca: false, fallas: 0 }); return MANDOS[teclas[p.c++] ?? 0]; };

  const hasta = (f, o, teclas) => corrida(f, o.x, o.signo || haciaDonde(teclas));

  /** Las teclas para seguir desde aquí, o null. */
  function manera(e, t, s) {
    const f = e.frutas[fruta], o = t.sitios[s];
    if (r.propio && azar() < r.propio && p.trabada < 200) { const c = porSuCuenta(e, t.sitios.at(-1), .6); if (c) return { teclas: c, s: t.sitios.length - 1 }; }
    const maneras = t.tramitos.filter(m => m.de === s), m = maneras[Math.floor(azar() * maneras.length)];
    if (!m) return null;
    for (const antes of [[], hasta(f, o, m.teclas)]) {
      const teclas = Uint8Array.from([...antes, ...m.teclas]), traza = [];
      const g = copia(e), como = ensaya(p.tramo, g, fruta, teclas, t.sitios[m.a], { traza }), y = g.frutas[fruta], a = t.sitios[m.a];
      // Si lleva rato sin que le salga justo, le basta con caer cerca: de ahí camina.
      if (como === 'bien' || (como === 'lejos' && p.fallas > 90 && y.suelo && Math.abs(y.y - a.y) < .05 && Math.abs(y.x - a.x) < 3)) return { teclas, s: m.a, traza, cerca: como !== 'bien' };
    }
    return null;
  }
  /** Busca su propio camino, como en las pruebas de los niveles. Con `peso` menor que 1 no va tan derecho. */
  function porSuCuenta(e, sitio, peso = 1) {
    if (!conBusca || e.frutas.length > 2) return null;
    cuenta.buscas++;
    const falta = rumbo(p.tramo, sitio.x, sitio.y), f = e.frutas[fruta], g = copia(e);
    for (const o of g.frutas) if (o !== g.frutas[fruta]) o.vx = 0;
    const zona = { x0: Math.min(f.x, sitio.x) - 5, x1: Math.max(f.x, sitio.x) + 5, y0: Math.min(f.y, sitio.y) - 6, y1: Math.max(f.y, sitio.y) + 4 };
    const c = busca({ nivel: p.tramo, estado: g }, fruta, s => enSitio(p.tramo, s, s.frutas[fruta], sitio, .4) && Math.abs(s.frutas[fruta].vx) < 2, s => falta(s.frutas[fruta]) * peso, zona, 5000);
    return c && Uint8Array.from(c.map(m => m.izq + m.der * 2 + m.salta * 4));
  }

  function decide(e) {
    if (e.fase !== 'juega' || e.susto > 0 || e.viaje > 0 || e.cuenta > 0) { if (p) p.quiere = false; return MANDOS[0]; }
    if (!p || p.n !== e.tramo || e.tt < p.tt) entra(e);
    p.tt = e.tt; p.quiere = false;
    if (p.reloj = (p.reloj ?? 0) + 1, p.reloj % 3 === 0) mira(e);
    const f = e.frutas[fruta];
    p.quietos = bots(e).every(q => e.frutas[q].suelo && Math.abs(e.frutas[q].vx) < .1 && e.frutas[q].y === e.frutas[q].py) ? (p.quietos ?? 0) + 1 : 0;
    if (p.siesta > 0) p.siesta--;
    if (p.duerme > 0) { p.duerme--; return MANDOS[0]; }
    if (r.error && p.tonta > 0) { p.tonta--; return MANDOS[p.mal]; }
    if (r.error && azar() < 1 / r.error) { cuenta.errores++; p.tonta = entre(10, 40); p.mal = entre(1, 7); p.teclas = null; return MANDOS[p.mal]; }

    if (p.teclas) {
      // Mira por dónde va: si se le cierra una puerta o se le corre una caja, para, con lo que cualquiera se demora en reaccionar.
      if (r.atenta && p.c % 12 === 0 && p.va.s >= 0 && f.suelo && !comoPenso(e, f)) {
        const o = p.listas[p.va.rol][p.va.k]?.sitios[p.va.s];
        const como = o && ensaya(p.tramo, copia(e), fruta, p.teclas, o, { de: Math.min(p.c, p.teclas.length) });
        p.susto = o && (p.cerca ? como === 'cae' : como !== 'bien') ? (p.susto ?? 0) + 1 : 0;
        if (p.susto > 1 && ensaya(p.tramo, copia(e), fruta, [], null) !== 'cae') { p.susto = 0; p.teclas = null; p.trabada = 1; p.pausa = entre(10, 40); return MANDOS[0]; }
      }
      if (p.c < p.teclas.length) return MANDOS[p.teclas[p.c++]];
      if (!f.suelo || Math.abs(f.vx) > .2) return ++p.c > p.teclas.length + 90 ? (p.teclas = null, MANDOS[0]) : MANDOS[0];
      return llega(e);
    }
    p.traza = null;
    p.aire = f.suelo ? 0 : (p.aire ?? 0) + 1;
    if (p.aire > 40 && p.aire % 40 === 1) {        // un ventilador la tiene flotando: sale de ahí hacia donde iba
      const t = p.listas[p.rol][p.k], c = t && porSuCuenta(e, t.sitios.at(-1));
      if (c) return haz(c, t.k, t.sitios.length - 1);
      return haz(new Uint8Array(entre(12, 40)).fill(entre(1, 2)), p.k, p.s);
    }
    if (!f.suelo || Math.abs(f.vx) > .3) return MANDOS[0];
    if (r.atenta && p.duerme !== 0 && p.reloj % 15 === 0 && ['moscas', 'barcas', 'galletas'].some(k => p.tramo[k]?.length) && ensaya(p.tramo, copia(e), fruta, [], null, { cola: 70 }) === 'cae') {        // le viene algo encima: se quita
      for (const [n, tecla] of [[10, 1], [10, 2], [20, 1], [20, 2], [30, 1], [30, 2], [16, 4]]) {
        const c = new Uint8Array(n).fill(tecla), g = copia(e);
        if (ensaya(p.tramo, g, fruta, c, null, { cola: 100 }) !== 'cae' && g.frutas[fruta].suelo) return haz(c, p.k, p.s);
      }
    }
    // Un ascensor que baja le rebota en la cabeza: se quita, y le da tiempo de bajar.
    const baja = p.tramo.ascensores.findIndex((a, n) => f.x > a.x0 - .5 && f.x < a.x1 + .5 && f.y - e.ascensores[n].y > .5 && f.y - e.ascensores[n].y < 4.5 && e.ascensores[n].y > a.arriba + .1);
    p.golpes = baja < 0 ? 0 : (p.golpes ?? 0) + 1;
    if (p.golpes > 90) {
      const { x0, x1 } = p.tramo.ascensores[baja];
      p.golpes = 0;
      for (const x of [x1 + 1.2, x0 - 1.2]) { const c = Uint8Array.from(corrida(f, x)), g = copia(e); if (ensaya(p.tramo, g, fruta, c, null) !== 'cae' && Math.abs(g.frutas[fruta].y - f.y) < .05 && Math.abs(g.frutas[fruta].x - x) < .3) { p.pausa = 330; return haz(c, p.k, -1); } }
    }
    if (p.siesta === 0) { p.siesta = -1; p.duerme = r.siesta; return MANDOS[0]; }
    // Se acomoda un poco más allá o más acá de donde quedó.
    if (p.sale) { const x = f.x + p.sale; p.sale = 0; const c = Uint8Array.from(corrida(f, x)); if (sigueIgual(e, c)) return haz(c, p.k, p.s); }
    if (p.pausa > 0) { p.pausa--; return MANDOS[0]; }
    if (p.reloj % 30 === 0 && p.quietos > 150) { const m = devuelta(e, f); if (m) return m; }
    return piensa(e, f);
  }
  /** ¿Todo va como cuando lo ensayó? Entonces no hace falta volver a pensarlo. */
  function comoPenso(e, f) {
    const n = p.c / 2, z = p.traza;
    return !!z && n + 2 < z.length && Math.abs(z[n] - f.x) < 1e-6 && Math.abs(z[n + 1] - f.y) < 1e-6 && Math.abs(z[n + 2] - marca(e)) < 1e-6;
  }
  function sigueIgual(e, teclas) {
    const g = copia(e), antes = [...señalesActivas({ nivel: p.tramo, estado: e })].join();
    return ensaya(p.tramo, g, fruta, teclas, null) !== 'cae' && Math.abs(g.frutas[fruta].y - e.frutas[fruta].y) < .05 && [...señalesActivas({ nivel: p.tramo, estado: g })].join() === antes;
  }
  function llega(e) {
    const { k, s, rol } = p.va, f = e.frutas[fruta];
    p.teclas = null; p.trabada = 0; p.turno = 0; p.perdida = 0; p.detras = 0;
    if (s < 0) return MANDOS[0];                   // solo se quitó de donde estorbaba
    const o = p.listas[rol][k]?.sitios[s];
    if (o && p.cerca && o.asc === undefined && Math.abs(o.y - f.y) < .05) {
      const c = Uint8Array.from(corrida(f, o.x, o.signo));
      if (ensaya(p.tramo, copia(e), fruta, c, o) === 'bien') return haz(c, k, s, rol);
    }
    if (o && !enSitio(p.tramo, e, f, o, 1)) { p.trabada = 1; return MANDOS[0]; }
    Object.assign(p, { k, s, rol });
    if (o && s === p.listas[rol][k].sitios.length - 1) {
      if (rol !== mio) p.prestado = p.listas[rol][k].o;
      p.k++; p.s = 0; p.cedio = azar() < r.cede; p.quietos = 0;
      if (r.corre && azar() < .6) p.sale = (azar() < .5 ? -1 : 1) * (.2 + azar() * r.corre);
    }
    p.pausa = p.s ? entre(5, 40) : entre(...r.pausa);        // a mitad de una tanda solo toma aire
    return MANDOS[0];
  }

  function piensa(e, f) {
    const lista = p.listas[p.rol], t = lista[p.k];
    if (!t) { p.quiere = true; return p.rol === mio ? quedarse(e, f) : vuelveALaSuya(e, f); }
    const o = t.sitios[p.s];
    if (!enSitio(p.tramo, e, f, o, .9)) return p.rol === mio || p.trabada > 200 ? encuentra(e, f, t) : vuelveALaSuya(e, f);
    p.quiere = true;
    if (p.rol !== mio && o.asc !== undefined && Math.abs(f.y - o.y) > .04) return vuelveALaSuya(e, f);
    if (o.asc !== undefined && Math.abs(f.y - o.y) > .04 && ++p.trabada % 100 === 60) {        // si no se mueve, quizás está atajada por un borde: se corre al centro
      const a = p.tramo.ascensores[o.asc], c = Uint8Array.from(corrida(f, (a.x0 + a.x1) / 2));
      if (e.ascensores[o.asc].y === p.iba && ensaya(p.tramo, copia(e), fruta, c, null) !== 'cae') return haz(c, p.k, p.s);
      p.iba = e.ascensores[o.asc].y;
    }
    if (o.asc !== undefined && Math.abs(f.y - o.y) > .04 && (p.trabada < 200 || p.trabada % 20)) return MANDOS[0];        // espera a que el bot le suba el ascensor; si no, prueba desde donde está
    if ((p.cedio || !t.cede) && !paso_(e, t)) return p.rol === mio ? (p.trabada++, MANDOS[0]) : vuelveALaSuya(e, f);          // si va por la del otro, quizás lo que espera le toca a ella
    if (r.papel && p.rol === mio && !p.probo.has(t.o) && azar() < r.papel) { p.probo.add(t.o); const m = elDelBot(e, f, t); if (m) return m; }
    if (r.detras && p.detras < r.detras && !seMoja(e)) {        // prefiere ver primero qué hace el bot
      const q = bots(e)[0], suya = p.listas[1 - mio][p.vio[q]];
      if (suya && suya.o < t.o + 3) { p.detras++; return MANDOS[0]; }
    }
    if (p.reloj % 3) return MANDOS[0];
    const m = manera(e, t, p.s);
    if (m) { const tecla = haz(m.teclas, t.k, m.s); p.traza = m.traza; p.cerca = m.cerca; return tecla; }
    if (p.trabada % 60 === 59) {                   // si lo que sigue es piso parejo, camina: la caja ya pudo haber quedado en su puesto
      const d = t.sitios.length - 1, lista = t.cajas.every(([n, x, y]) => Math.abs(e.cajas[n].x - x) < .5 && Math.abs(e.cajas[n].y - y) < .1);
      for (let s = d - !lista; s > p.s; s--) {
        const a = t.sitios[s], c = Uint8Array.from(corrida(f, a.x, a.signo));
        if (Math.abs(a.y - f.y) < .05 && Math.abs(a.x - f.x) < 8 && ensaya(p.tramo, copia(e), fruta, c, a) === 'bien') return haz(c, t.k, s);
      }
    }
    p.fallas = (p.fallas ?? 0) + 1;
    if (p.fallas > 70 && p.rol === mio && o.asc === undefined && Math.abs(f.x - o.x) > .02) {        // no le sale desde donde se paró: se acomoda y espera otra oportunidad
      const c = Uint8Array.from(corrida(f, o.x, o.signo));
      if (ensaya(p.tramo, copia(e), fruta, c, o) === 'bien') return haz(c, t.k, p.s);
    }
    if (++p.trabada > 260 && p.trabada % 130 === 0) { const c = porSuCuenta(e, t.sitios.at(-1)); if (c) return haz(c, t.k, t.sitios.length - 1); }
    if (p.rol !== mio) return vuelveALaSuya(e, f);
    if (p.trabada > 700 && !p.cedio) p.cedio = true;
    return MANDOS[0];
  }
  /** Soltó algo antes de tiempo y el bot quedó sin paso: vuelve a sostenerlo. */
  function devuelta(e, f) {
    const t = p.listas[mio].slice(Math.max(0, p.k - 3), p.k).reverse().find(t => t.cede && bots(e).some(q => p.vio[q] <= p.tandas[t.antes].k));
    if (!t || p.rol !== mio) return null;
    const o = t.sitios[0];
    if (Math.abs(f.y - o.y) < .05 && Math.abs(f.x - o.x) < 14) { const c = Uint8Array.from(corrida(f, o.x, o.signo)); if (ensaya(p.tramo, copia(e), fruta, c, o) === 'bien') return haz(c, t.k, 0); }
    const c = porSuCuenta(e, o);
    return c && haz(c, t.k, 0);
  }
  /** Se le ocurre hacer lo que le tocaba al bot. */
  function elDelBot(e, f, t) {
    const suya = p.listas[1 - mio][p.vio[bots(e)[0]]];
    if (!suya || suya.o > t.o + 1) return null;
    const o = suya.sitios[0];
    if (Math.abs(f.y - o.y) > .05 || Math.abs(f.x - o.x) > 6) return null;
    for (const m of suya.tramitos) if (m.de === 0) {
      const teclas = Uint8Array.from([...hasta(f, o, m.teclas), ...m.teclas]);
      if (ensaya(p.tramo, copia(e), fruta, teclas, suya.sitios[m.a]) === 'bien') return haz(teclas, suya.k, m.a, 1 - mio);
    }
    return null;
  }
  function vuelveALaSuya(e, f) {
    p.quiere = true;
    const visto = Math.min(...bots(e).map(q => p.vio[q]));
    if (visto > p.k) { p.k = Math.min(visto, p.listas[p.rol].length); p.s = 0; }          // eso ya lo hizo el bot
    const propia = p.listas[mio].find(t => t.o > p.prestado), o = propia?.sitios[0];
    if (++p.trabada % 8 === 0 && o && Math.abs(f.y - o.y) < .05 && Math.abs(f.x - o.x) < 8) for (const m of propia.tramitos) if (m.de === 0) {
      const teclas = Uint8Array.from([...hasta(f, o, m.teclas), ...m.teclas]);
      if (ensaya(p.tramo, copia(e), fruta, teclas, propia.sitios[m.a]) === 'bien') return haz(teclas, propia.k, m.a, mio);
    }
    if (p.trabada > 500) { p.rol = mio; p.k = propia ? propia.k : p.listas[mio].length - 1; p.s = 0; }
    return MANDOS[0];
  }
  function quedarse(e, f) {
    const v = p.tramo.vasos[mio];
    if (Math.abs(f.x - v.x) < .8 && Math.abs(f.y - v.y) < .05) return MANDOS[0];
    return encuentra(e, f, p.listas[mio].at(-1), true);
  }
  /** No está donde empieza nada: camina a un sitio conocido, o busca cómo llegar. */
  function encuentra(e, f, t, alFin = false) {
    p.quiere = false;
    if (p.perdida++ % 6) return MANDOS[0];
    const lista = p.listas[mio], opciones = [];
    if (alFin) opciones.push({ k: lista.length - 1, s: t.sitios.length - 1, o: t.sitios.at(-1), orden: 0 });
    else for (let k = Math.max(0, p.k - 4); k < Math.min(lista.length, p.k + 4); k++) lista[k].sitios.slice(0, -1).forEach((o, s) => opciones.push({ k, s, o, orden: Math.abs(k - p.k) * 2 + (k < p.k) - s * .01 }));
    opciones.sort((a, b) => a.orden - b.orden);
    const n = Math.floor(p.perdida / 6), a = opciones[n];
    if (n === opciones.length && lista[p.k] && !alFin && p.rol === mio) {        // quedó a mitad de camino: sigue desde ahí
      let mira = 0;
      for (const c of retoma(p.tramo, e, fruta, lista[p.k])) {
        if (++mira > 12) break;
        if (ensaya(p.tramo, copia(e), fruta, c.teclas, lista[p.k].sitios[c.a]) === 'bien') return haz(c.teclas, p.k, c.a);
      }
    }
    if (!a) {                                      // ni caminando: lo busca, y si no, prueba cualquier cosa, como cualquiera
      if (n === opciones.length || n % 12 === 0) for (const { k, s, o } of opciones.slice(0, 2)) { const c = porSuCuenta(e, o); if (c) return haz(c, k, s, mio); }
      if (n > opciones.length + 40) p.perdida = 0;
      if (n % 4 === 0) { p.tonta = 0; return haz(new Uint8Array(entre(10, 30)).fill(entre(1, 7)), p.k, p.s); }
      return MANDOS[0];
    }
    if (Math.abs(f.y - a.o.y) > .05 || Math.abs(f.x - a.o.x) > 12) { p.perdida += 5; return MANDOS[0]; }
    const c = Uint8Array.from(corrida(f, a.o.x, a.o.signo));
    return ensaya(p.tramo, copia(e), fruta, c, a.o) === 'bien' ? haz(c, a.k, a.s, mio) : MANDOS[0];
  }

  return { decide, cuenta, get quiere() { return !!p?.quiere; }, get va() { return p && { rol: p.rol, k: p.k, s: p.s, de: p.listas[p.rol].length, trabada: p.trabada, teclas: !!p.teclas, vio: p.vio, perdida: p.perdida }; } };
}

/**
 * Juega un tramo con una persona en el puesto `persona` y bots en los demás. Devuelve cómo salió: { ok, segundos, caeBot, caePersona,
 * burbujas, tandas, espera, calcos, ms }. `espera` es el rato más largo, en segundos, en que las dos querían seguir y ninguna podía.
 */
export function juegaTramo({ nivel, tramo, rutas, persona = 0, cuantos = 2, tipo = 'cuidadosa', semilla = 1, conBusca = false, tope = 240, mide = null, alAvanzar = null, frases = false }) {
  const mundo = crearMundo(nivel, { cuantos, tramo }), { estado } = mundo;
  estado.fase = 'juega';
  const gente = crearPersona({ nivel, fruta: persona, rutas, tipo, semilla, conBusca }), azar = crearAzar(semilla + 5);
  const cerebros = estado.frutas.map((_, fruta) => fruta === persona ? null : crearCerebro({ nivel, fruta, persona, rutas, semilla: semilla * 13 + 1 }));
  const r = { ok: false, segundos: 0, caeBot: 0, caePersona: 0, burbujas: 0, tandas: 0, espera: 0, calcos: 0, dichos: 0, donde: [] };
  const mandos = estado.frutas.map(() => MANDOS[0]), iban = cerebros.map(() => 0), quieto = estado.frutas.map(() => 0);
  let mutua = 0;                                  // empieza de nuevo cuando un bot se mueve, camine o en burbuja
  for (let n = 0; n < tope * 60; n++) {
    mandos[persona] = gente.decide(estado);
    if (frases && azar() < 1 / 900) { const c = Math.floor(azar() * 6); for (const b of cerebros) b?.oye(c, persona); }
    cerebros.forEach((cerebro, i) => {
      if (!cerebro) return;
      const antes = mide ? process.hrtime.bigint() : 0, d = cerebro.decide(estado);
      if (mide) mide.push(Number(process.hrtime.bigint() - antes) / 1e6);
      mandos[i] = d.mando;
      if (d.dice !== null) r.dichos++;
      if (d.burbuja) { mutua = 0; r.burbujas++; r.donde.push(`${(estado.tt).toFixed(1)}s f${i} ${JSON.stringify(cerebro.va)}`); aplicaBurbuja(mundo, i, d.burbuja); }
      const v = cerebro.va;
      if (v && v.k !== iban[i]) { r.tandas += Math.max(0, v.k - iban[i]); iban[i] = v.k; }
      quieto[i] = v && !v.plan ? quieto[i] + 1 : 0;
    });
    alAvanzar?.(mundo, gente, cerebros, n);
    mutua = gente.quiere && cerebros.every((c, i) => !c || quieto[i] > 0) && !estado.susto ? mutua + 1 : 0;
    r.espera = Math.max(r.espera, mutua / 60);
    for (const { tipo: que, fruta } of paso(mundo, mandos)) {
      if (que === 'cae') { if (fruta === persona) r.caePersona++; else r.caeBot++; }
      if (que === 'vuelve') iban.fill(0);
    }
    r.segundos = n / 60;
    if (estado.viaje > 0 || estado.fase === 'gana') { r.ok = true; break; }
  }
  const { desdeCalco = 0, calcos } = nivel.tramos[tramo];
  r.calcos = calcos.filter((c, i) => estado.calcos[desdeCalco + i] && c.fruta !== jugoDe(persona)).length;
  r.deCalcos = calcos.filter(c => c.fruta !== jugoDe(persona)).length;
  if (!r.ok) r.final = { persona: gente.va, bots: cerebros.map(c => c?.va), frutas: estado.frutas.map(f => `${(f.x - nivel.tramos[tramo].cuadro.x).toFixed(1)},${(f.y - nivel.tramos[tramo].cuadro.y).toFixed(1)}`) };
  Object.assign(r, { buscas: gente.cuenta.buscas });
  return r;
}
