// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que piensa un bot: mueve UNA fruta al lado de una persona que hace lo que quiere. No conoce sus planes, solo ve el estado.
//
// Sigue la ruta de su jugo tanda por tanda (ver rutas.js). Antes de cada tanda la ensaya con la física de verdad: si no sale, espera a
// que pase la mosca o a que la otra pise el botón, y vuelve a ensayar. Mientras la hace, compara con lo ensayado; si algo cambió, la
// ensaya otra vez y, si iba a caer, se sale del camino. Cuando no hay cómo seguir, pide una burbuja.
import { CAJA, FRUTA } from '../fisica/constantes.js';
import { señalesActivas } from '../fisica/mecanismos.js';
import { jugoDe } from '../fisica/mundo.js';
import { crearAzar } from '../niveles/lamina.js';
import { apoyo, copia, corrida, enAlgoMovil, ensaya, enSitio, haciaDonde, MANDOS, marca, retoma } from './ensayo.js';

// Todo en pasos de 1/60 de segundo.
const MIRA = 3, VIGILA = 6;                       // cada cuánto se fija en las demás, y en que su plan siga sirviendo
const GASTO = 420;                                // pasos de ensayo por decisión: más, y se traba la pantalla de un celular
const VEN = 0, BIEN = 4, PERDON = 5;              // lo que dice: su número en textos.FRASES, las mismas que tiene una persona
const CALLA = 360;                                // lo menos que pasa entre frase y frase
const ADELANTO = 480, ADELANTO_QUIETA = 200;      // cuánto camino le puede llevar a quien va atrás, y a quien no se mueve
const SIN_SALIDA = 170, EMPATE = 560;             // paciencia antes de la burbuja: si no sale, y si las dos se están esperando
const HARTA = 540, HARTA_SOLA = 240;              // cuánto aguanta sin que nadie avance, y si las demás ya acabaron lo suyo
const FUE = 1200, SE_FUE = 3600;                  // si se queda quieta más que esto, es que se fue un rato; y cada cuánto le ayuda a quien no está
const MIRANDO = 1500;                             // lo que se le da a quien no se ha movido desde que empezó el tramo, y cada cuánto se le adelanta
const SOCORRE = 240;                              // cuánto busca qué le falta a quien lo llama, antes de volver a su lado
const CORRE = 4;                                  // hasta cuántos pasos corre cada salto de donde se grabó: es media casilla
const HORIZONTE = 100;                            // hasta dónde se mira al salvarse
const UN_RATO = new Uint8Array(90);               // sin tocar nada: lo que se le da a una puerta o a un ascensor para que se mueva

/** `rutas` es lo que devuelve cargaRutas(nivel) y `persona`, la fruta que mueve la persona: las demás son bots. `semilla` hace repetible lo
 *  que decide al azar, y `caracter`, su manera de ser: uno es más rápido, otro más tranquilo, otro no se queda quieto. */
export function crearCerebro({ nivel, fruta, rutas, persona = fruta ? 0 : 1, semilla = 1, caracter = semilla }) {
  const azar = crearAzar(semilla * 31 + fruta * 7919), entre = (a, b) => a + Math.floor(azar() * (b - a + 1)), mio = jugoDe(fruta);
  const genio = crearAzar(caracter * 17 + fruta * 101), calmado = .7 + genio() * .7, inquieto = genio(), hablador = .4 + genio() * .4;
  /** Lo que se demora en algo, a su ritmo. */
  const demora = (a, b) => Math.round(entre(a, b) * calmado);
  let m = null;                                   // lo que sabe del tramo donde está
  let reloj = 0, hablo = -CALLA, dice = null, contesta = null, prisa = 0, alto = 0, brinca = 0, salto = 0, llaman = null;
  let cayo = false, golpes = 0;                   // cuántas veces se ha caído otra en este tramo

  const sale = (tecla = 0, burbuja = null) => { const d = dice; dice = null; return { mando: { ...MANDOS[tecla] }, burbuja, dice: d }; };
  const di = n => { if (reloj - hablo >= CALLA) { hablo = reloj; dice = n; } };
  /** Una respuesta tarda un momento desde que le hablaron, y no siempre la hay. Entre varios contestan menos cada uno. */
  const responde = (n, desde = reloj) => { if (azar() < (m?.av.length > 2 ? hablador * .6 : hablador)) contesta = { n, en: Math.max(reloj, desde + entre(32, 94)) }; };

  function decide(e) {
    reloj++;
    if (prisa) prisa--;
    if (alto) alto--;
    if (contesta?.en <= reloj) { di(contesta.n); contesta = null; }
    if (e.susto > 0 && !cayo && e.caida && e.caida.fruta !== fruta) golpes++;
    cayo = e.susto > 0;
    if (e.fase !== 'juega' || e.susto > 0 || e.viaje > 0 || e.cuenta > 0) return sale();
    if (m && m.n !== e.tramo) golpes = 0;
    if (!m || m.n !== e.tramo || e.tt < m.tt || m.av.length !== e.frutas.length) entra(e);
    m.tt = e.tt; m.yo = e.frutas[fruta]; m.nadie++;
    // Un ascensor en camino: ni se arranca contando con él, ni se suelta el botón que lo mueve.
    m.andan = e.ascensores.some((a, n) => a.y !== m.altos[n]) ? m.andan + 1 : 0;
    m.altos = e.ascensores.map(a => a.y);
    if (m.reloj++ % MIRA === 0) mira(e);
    if (llaman?.en <= reloj) atiende(e);
    if (m.socorre && m.plan && !m.plan.suelto && m.reloj % VIGILA === 0 && m.yo.suelo && aSalvo(e)) m.plan = null;
    return m.plan ? sigue(e) : piensa(e);
  }

  function entra(e) {
    const { tandas, listas } = rutas.tramos[e.tramo], tramo = nivel.tramos[e.tramo];
    m = {
      n: e.tramo, tt: e.tt, reloj: 0, tramo, tandas, listas,
      semueve: ['moscas', 'barcas', 'galletas'].some(k => tramo[k]?.length),
      rol: mio, k: 0, s: 0, prestado: -1,         // qué ruta sigue, cuál tanda y en qué sitio de ella está
      plan: null, pausa: demora(12, 50) + (fruta > 1 ? entre(20, 45) : 0) + calma(tramo),
      // De cada una: cuántas tandas lleva en cada ruta, cuánto hace que no se mueve y dónde estaba.
      av: e.frutas.map(f => ({ k: [0, 0], lejos: [false, false], quieta: 0, parada: 0, nada: 0, x: f.x, y: f.y })),
      altos: [], andan: 0, nadie: 0, floto: -999, movio: false, adelanto: 0, ayude: 0, socorre: 0, sinComo: 0, vueltas: 0, ojo: entre(0, 14), ultima: 0, descansa: 0, ayudas: null,
      vuelos: new Map(), salidas: new Map(), ayudo: new Map(),          // cuántas veces flotó a cada sitio, cuántas salió de él y cuántas ayudó así
      paso: new Set(),                            // quiénes ya pasaron lo que se les está sosteniendo
      miro: 0, duerme: 0, pide: 0, pidio: 0, brinco: 0, frenada: false, otra: 0, trabada: 0, espera: 0, cedio: 0, empates: 0, terco: 0, turno: 0, salta: 0, huella: null, ensayada: -99, buscando: 0, saltos: 0,
    };
  }

  /** Si la otra se ha caído varias veces, quizás este bot le quiebra las galletas o la apura: cambia de ritmo y a ratos la deja ir adelante. */
  const calma = tramo => golpes > 1 && !tramo.marea && azar() < .6 ? entre(0, Math.min(400, golpes * 80)) : 0;

  /* ── Las demás ── */

  const demas = () => m.av.map((_, q) => q).filter(q => q !== fruta), otras = () => demas().filter(q => jugoDe(q) !== mio);
  const hizo = (q, t) => m.av[q].k[t.i] > t.k;

  /** Hasta qué tanda va cada una, por dónde se la ha visto. Lo que ya hizo no se olvida aunque se devuelva. */
  function mira(e) {
    const { cajas } = e, actual = m.listas[m.rol][m.k], de = actual?.pasa && m.tandas[actual.antes];
    for (const q of demas()) {
      const f = e.frutas[q], a = m.av[q], llevaba = a.quieta;
      if (Math.hypot(f.x - a.x, f.y - a.y) > 1.5) m.floto = m.reloj;              // caminando no alcanza: se la llevó una burbuja
      a.quieta = Math.abs(f.x - a.x) < .02 && Math.abs(f.y - a.y) < .02 ? a.quieta + MIRA : 0;
      a.parada = f.suelo && Math.abs(f.x - a.x) < .02 ? a.parada + MIRA : 0;          // también cuenta si la sube un ascensor
      a.x = f.x; a.y = f.y; a.nada += MIRA;
      if (a.quieta === 0) {
        if (q === persona && (llevaba > FUE || !m.movio)) { a.nada = m.nadie = m.vueltas = 0; m.movio = true; }          // acaba de llegar: el rato que no estuvo no cuenta
        m.empates = 0;
      }
      for (const i of [0, 1]) {
        const lista = m.listas[i], iba = a.k[i];
        for (let k = iba; k < Math.min(lista.length, iba + 6); k++) {
          const t = lista[k], fin = t.sitios.at(-1), y = fin.asc === undefined ? fin.y : e.ascensores[fin.asc].y;
          if (Math.abs(f.x - fin.x) > (k === iba ? t.cerca : 1.1) || Math.abs(f.y - y) > .6) continue;
          // Estar ahí no prueba nada si por ahí ya había pasado: se mira que se haya quedado, y que la caja esté donde la dejaría.
          if (t.cruza && a.parada < 12) continue;
          if (!t.cajas.every(([n, x, y]) => Math.abs(cajas[n].x - x) < 1.6 && Math.abs(cajas[n].y - y) < 1)) continue;
          if (k > iba ? t.repite : t.vuelve && !(a.lejos[i] || (t.calcos.length ? tomo(e, t) || a.quieta > 500 : a.quieta > 240))) continue;
          a.k[i] = k + 1; a.lejos[i] = false; if (i === jugoDe(q)) a.nada = m.nadie = m.terco = 0;
        }
        const sig = lista[a.k[i]]?.sitios[0];
        if (sig && Math.hypot(f.x - sig.x, f.y - sig.y) > 1.6) a.lejos[i] = true;
      }
      if (de && a.k[de.i] === de.k && !m.andan) {               // solo si ya está en esa tanda: antes pudo pasar por ahí haciendo otra cosa
        const o = de.sitios[0], tramo = Math.hypot(actual.pasa.x - o.x, actual.pasa.y - o.y);
        const cerca = Math.abs(f.x - actual.pasa.x) < 1.3 && Math.abs(f.y - actual.pasa.y) < 1;
        if (cerca && (tramo > 1.6 ? Math.hypot(f.x - o.x, f.y - o.y) > tramo * .8 : (f.vx * (actual.pasa.x - o.x) > 1))) m.paso.add(q);
      }
    }
  }
  /** Que no floten dos bots a la vez: cada uno tiene su turno para pedir la burbuja, y si otro acaba de flotar mira primero si con eso bastó. */
  const vez = () => m.av.length < 3 || ((m.reloj >> 3) % m.av.length === fruta && m.reloj - m.floto > 150);
  /** No ha dado un paso y el tramo acaba de empezar: quizás todavía lo está mirando. Ahí no hay nada que ayudarle. */
  const mirando = () => !m.movio && m.reloj < MIRANDO;
  /** ¿Ya no están las calcomanías por las que va esa tanda? */
  const tomo = (e, t) => t.calcos.length > 0 && t.calcos.every(c => e.calcos[(m.tramo.desdeCalco ?? 0) + c]);
  /** Una vuelta que ya no le deja nada: termina donde empezó, y no hay calcomanías por recoger. */
  const enVano = (e, t) => t.vuelve && t.calcos.length === t.calcos.filter(c => e.calcos[(m.tramo.desdeCalco ?? 0) + c]).length;
  /** Los pasos de camino que a `q` le faltan de lo que va antes de `t`. */
  const atraso = (q, t) => Math.min(...[0, 1].map(i => m.listas[i].reduce((suma, v, k) => suma + (k >= m.av[q].k[i] && v.o < t.o ? v.dura : 0), 0)));
  /** ¿Ya no le quita el paso a nadie si se va a hacer `t`? */
  const libre = t => !t.cede || t.antes < 0 || otras().every(q => hizo(q, m.tandas[t.antes]) || m.paso.has(q));
  /** Las galletas que quedan en el camino de esa tanda. */
  const pisa = t => t.galletas ??= (m.tramo.galletas ?? []).filter(g => { const xs = t.sitios.map(o => o.x); return g.x + g.ancho > Math.min(...xs) && g.x < Math.max(...xs) && t.sitios.some(o => Math.abs(o.y - g.y) < 7); });
  /** Lo que mueve cajas o palancas lo hace una cuando las de su jugo ya llegaron ahí. */
  const juntas = t => !(t.cajas.length || t.palancas.length) || demas().every(q => jugoDe(q) !== mio || m.av[q].k[t.i] >= t.k);
  /** Cuánto llevan sin moverse desde que este bot hizo lo último suyo: antes de eso quizás no tenían qué hacer. */
  const quietas = () => Math.min(m.reloj - m.ultima, ...otras().map(q => m.av[q].quieta));

  /** Le falta algo que solo puede hacer la otra: que sostenga un botón, o que pase por donde no ha pasado. */
  function faltaElla(e, t) {
    if (t.pide.some(s => !sostenida(e, s))) return true;
    return t.antes >= 0 && !t.cede && !otras().every(q => hizo(q, m.tandas[t.antes]));
  }
  /** ¿Esa señal seguiría prendida si este bot se va? */
  const sostenida = (e, s, sin = fruta) => m.tramo.palancas.some((p, i) => p.da === s && e.palancas[i]) || m.tramo.botones.some((b, i) => b.da === s && (e.relojes[i] > 0
    || e.frutas.some((f, q) => q !== sin && f.suelo && Math.abs(f.y - b.y) < .06 && Math.abs(f.x - b.x) < .9) || e.cajas.some(c => Math.abs(c.y - b.y) < .06 && Math.abs(c.x - b.x) < 1.3)));
  /** ¿Hay un botón que solo está apretado por este bot? */
  const sostiene = e => m.tramo.botones.some(b => Math.abs(m.yo.y - b.y) < .06 && Math.abs(m.yo.x - b.x) < .9 && !sostenida(e, b.da));
  /** Cuánto falta para que la espuma llegue a esa altura. */
  function alcanza(e, y) {
    const { marea } = m.tramo;
    if (!marea || marea.hasta >= y - .1) return Infinity;
    return (marea.espera + (marea.y - y + .1) / marea.sube - e.tt) * 60;
  }

  /** Llega, pero con la espuma en los pies: ya no le daría tiempo ni de pedir la burbuja. */
  const llegaTarde = g => g.fase !== 'gana' && alcanza(g, g.frutas[fruta].y) < VIGILA * 2;

  /* ── La llaman ── */

  /** Si va atrás se apura. Si va adelante no da un paso más: primero mira si a ella le falta algo, y si no, vuelve a su lado. */
  function atiende(e) {
    const f = e.frutas[fruta], { q, dijo } = llaman, o = e.frutas[q], t = m.listas[m.rol][m.k], lejos = p => Math.hypot(p.x - o.x, p.y - o.y);
    llaman = null;
    const suya = m.listas[jugoDe(q)][m.av[q].k[jugoDe(q)]], viene = t && lejos(t.sitios.at(-1)) < lejos(f) - 1 && !sostiene(e);
    // Le toca si ella ya hizo lo que iba antes. Lo que no depende de ella no cuenta: por ahí pudo haberse ido lejos.
    if (viene || (t && !(suya?.o < t.o) && (t.antes >= 0 || lejos(f) < 6))) { prisa = 300; responde(BIEN, dijo); return; }
    responde(VEN, dijo);
    prisa = 0; alto = SOCORRE + 300; m.socorre = SOCORRE; m.insiste = m.reloj - (m.llamo?.a ?? -9999) < 1200; m.llamo = { q, a: m.reloj }; m.descansa = 0; m.ayudas = null;
  }
  function socorre(e, t) {
    const { q } = m.llamo;
    if (sostiene(e)) { m.socorre = 0; return null; }
    if (--m.socorre > 0) {
      if (m.av[q].quieta < 12) return sale();
      if (ayuda(e, q)) { m.socorre = 0; return sigue(e); }
      if (m.ayudas || !vez()) return sale();      // todavía está averiguando, o es el turno de otro
    }
    m.socorre = 0; m.ayudas = null;
    if ((!t || m.insiste) && devuelve(e, true)) return sigue(e);
    return acerca(e, e.frutas[q]);
  }
  /** Camina de vuelta al sitio suyo más cerca de ella, sin pasar por donde movió algo o necesitó ayuda: eso ya quedó hecho. */
  function acerca(e, o) {
    const lejos = p => Math.hypot(p.x - o.x, p.y - o.y), hay = [];
    if (m.rol === mio) for (let k = m.k - 1; k >= 0; k--) {
      const t = m.listas[mio][k];
      if (t.cajas.length || t.palancas.length || t.pide.length || t.con >= 0) break;
      t.sitios.slice(0, -1).forEach((p, s) => { if (p.asc === undefined && lejos(p) < lejos(e.frutas[fruta]) - 4) hay.push({ p, k, s }); });
    }
    return hay.sort((a, b) => lejos(a.p) - lejos(b.p)).slice(0, 3).some(({ p, k, s }) => camina(e, p, k, s)) ? sigue(e) : null;
  }

  /* ── Parada: qué sigue ── */

  function piensa(e) {
    const f = e.frutas[fruta], { tramo } = m;
    if (!f.suelo || Math.abs(f.vx) > .3 || enAlgoMovil(tramo, e, f)) return enElAire(e);
    m.aire = 0;
    // Donde descansa también puede pasar algo: se fija de vez en cuando, y se quita a tiempo.
    if (m.semueve && ++m.ojo % 15 === 0 && !aSalvo(e)) {
      salva(e, { teclas: [], c: 0, suelto: true });
      if (m.plan || m.burbuja) return sigue(e);
    }
    // Al final cuenta el vaso, y no donde acaba su ruta: puede ser en la orilla, y el vaso solo se llena con ella enfrente.
    const lista = m.listas[m.rol], t = lista[m.k], sitio = t ? t.sitios[m.s] : m.rol === mio ? { ...tramo.vasos[mio], signo: 0 } : lista.at(-1).sitios.at(-1);
    const apura = alcanza(e, f.y) < 300;
    if (alcanza(e, f.y) < 50) return flota(e, m.k, m.s + (t ? 1 : 0));          // la espuma ya la toca
    // Si ya fue y volvió por esto, y a ella le saldría así como está, es que no está: se lo sigue sosteniendo hasta que vuelva.
    if (m.cuida && m.empates > 1 && m.cuida.i === jugoDe(m.cuida.q) && m.reloj % 60 === 0) m.cuida.sirve = m.av[m.cuida.q].quieta > 60 && puede(e, m.cuida.q, m.listas[m.cuida.i][m.cuida.k]);
    if (!apura && harta() && !m.cuida?.sirve && !descansa(e)) { m.cuida = null; if (t) { m.nadie = 0; return desempata(e, t); } }
    if (m.terco && t && !apura) {
      if (intenta(e, t)) { m.terco = 0; return sigue(e); }
      return --m.terco ? sale() : flota(e, m.k, m.s + 1);
    }
    if (m.cuida) {                                // volvió a sostenerle algo a la otra: ahí se queda hasta que pase
      const { q, i, k } = m.cuida;
      if (m.av[q].k[i] <= k && (m.cuida.sirve || --m.cuida.falta > 0) && !apura && !prisa) return sale();
      m.cuida = null;
    }
    if (apura) m.socorre = 0;
    if (m.socorre) { const d = socorre(e, t); if (d) return d; }

    if (!enSitio(tramo, e, f, sitio, t ? .5 : .75)) {
      if (m.rol !== mio) return prestada(e, t);
      return perdida(e, sitio);
    }
    m.buscando = 0;
    if (!t) return m.rol === mio ? alFinal(e) : prestada(e, t);
    if (m.s === 0 && sitio.asc !== undefined && Math.abs(f.y - sitio.y) > .04) return enAscensor(e, t, sitio);

    if (brinca && reloj >= brinca) { brinca = 0; salto = reloj + 180; if (!sostiene(e) && salta(e)) return sigue(e); }          // si se lo piden sin parar, entre uno y otro sigue jugando
    if (!apura && !prisa) {
      const porque = freno(e, t);
      if (porque !== null) { m.frenada = true; return aguarda(e, t, porque); }
      // Vio que ya puede: como cualquiera, se demora un poquito en reaccionar. Con un reloj andando o la espuma subiendo, no.
      if (m.frenada) { m.frenada = false; if (t.con < 0 && !tramo.marea && !e.relojes.some(n => n > 0)) m.pausa = Math.max(m.pausa, demora(14, 36)); }
      if (m.andan && m.andan < 400 && t.con < 0) return sale();
      if (m.pausa > 0 && !(t.con >= 0 && t.con < t.o)) { m.pausa--; return sale(); }
    }
    // Salió varias veces y siempre volvió al mismo punto: algo se le cruza a mitad de camino.
    const sale_ = t.o + m.s / 100, veces = m.salidas.get(sale_) ?? 0;
    if (veces > 2) { m.salidas.clear(); return flota(e, m.k, m.s + 1); }
    if (intenta(e, t)) { m.salidas.set(sale_, veces + 1); m.espera = 0; return sigue(e); }
    if (m.rol !== mio) { const d = prestada(e, t, true); if (d) return d; }
    return noSale(e, t, sitio, apura);
  }

  /** Hace rato que nadie avanza, se muevan o no: lo que sea que esté esperando no va a pasar. */
  const harta = () => !alto && vez() && demas().every(q => m.av[q].quieta > 30) && m.nadie > fruta * 20 + (demas().every(q => m.av[q].k[jugoDe(q)] >= m.listas[jugoDe(q)].length) ? HARTA_SOLA : HARTA);

  /** La persona lleva rato quieta y podría seguir tal como está todo: está descansando, o se fue un momento. No hay nada que desempatar, y
   *  moverse de aquí le quitaría lo que después va a necesitar. De otro bot no se piensa eso: se quedarían esperándose los dos. */
  function descansa(e) {
    if (m.av[persona].parada <= 400) return false;
    // Con moscas no sale en todo momento: con una vez que le haya salido basta por un rato.
    if (m.reloj >= m.miro) { m.miro = m.reloj + 30; if (leSale(e, persona)) m.duerme = m.reloj + (m.semueve ? 600 : 60); }
    return m.reloj < m.duerme;
  }
  function leSale(e, q) {
    const va = (r, i) => r !== fruta ? m.av[r].k[i] : i === m.rol ? m.k : Infinity;
    const i = jugoDe(q), v = m.listas[i].slice(m.av[q].k[i]).find(t => !enVano(e, t));
    if (!v || ((v.cajas.length || v.palancas.length) && m.av.some((_, r) => r !== q && jugoDe(r) === i && va(r, i) < v.k))) return false;
    // O está esperando a alguien, o le está sosteniendo algo y no vio que ya pasó: con que lo vea seguir una vez, basta.
    if (v.antes >= 0 && m.av.some((_, r) => jugoDe(r) !== i && va(r, m.tandas[v.antes].i) <= m.tandas[v.antes].k) || (v.cede && !m.empates)) return false;
    const f = e.frutas[q];
    return v.sitios.some((o, s) => Math.abs(f.x - o.x) < 1.3 && Math.abs(f.y - o.y) < .06 && puede(e, q, v, s));
  }

  /** Por qué no sigue todavía: 'falta' ella aquí, 'sigue' ella y él la espera, '' si no hay nada que decir, o null si puede seguir. */
  function freno(e, t) {
    if (alto) return '';
    if (t.con >= 0 ? !tocaJuntas(e, m.tandas[t.con], t) : !libre(t)) return t.con > t.o ? 'falta' : 'sigue';
    if (!juntas(t)) return 'sigue';
    // Si ya se cayó alguien, no le quiebra las galletas justo antes de que pase: la deja ir adelante.
    if (golpes && m.espera < 320 && pisa(t).length && demas().some(q => { const i = jugoDe(q), v = m.listas[i][m.av[q].k[i]]; return v && pisa(v).some(g => pisa(t).includes(g)); })) return 'sigue';
    // Con la otra en camino no se suelta un botón, aunque la ruta diga que ya no hace falta: puede estar pasando justo por ahí.
    if (t.con < 0 && !m.paso.size && quietas() < 12 && m.espera < 500 && sostiene(e)) return '';
    if (demas().some(q => atraso(q, t) > (m.av[q].quieta > 180 ? ADELANTO_QUIETA : ADELANTO))) return 'sigue';
    // Lo que necesita algo de la otra no se intenta antes: una puerta puede parecer abierta solo porque ella va pasando, y salirse de
    // aquí puede quitarle el paso.
    return t.con < 0 && !t.cede && t.antes >= 0 && !otras().every(q => hizo(q, m.tandas[t.antes])) ? 'falta' : null;
  }

  /** Ensaya las maneras de seguir desde aquí. Si una sale, queda de plan. */
  function intenta(e, t) {
    const ahora = marca(e);
    if (m.semueve ? m.reloj - m.ensayada < 3 : ahora === m.huella && m.reloj - m.ensayada < 24) return false;
    m.huella = ahora; m.ensayada = m.reloj;
    const f = e.frutas[fruta], sitio = t.sitios[m.s], maneras = t.tramitos.filter(o => o.de === m.s), de = ensaya.pasos;
    // Primero a su modo, después tal como se grabó, y si no sale, acomodándose antes: un salto medido no perdona un centímetro. Acomodarse
    // se ve como un temblor, y por eso va de último.
    const cuantas = maneras.length, total = cuantas * 3;
    for (let va = 0; va < total && ensaya.pasos - de < GASTO; va++) {
      if (m.turno % total === 0) m.salta = entre(0, cuantas - 1);          // cada vuelta empieza por una distinta, para no ir al compás de una mosca
      const n = m.turno++ % total, o = maneras[(n + m.salta) % cuantas];
      if (planea(e, t, n < cuantas ? aSuModo(o, t) : o, n < cuantas * 2 ? [] : [...hasta(f, sitio, o.teclas), ...Array(entre(0, 9)).fill(0)])) return true;
    }
    // Dio la vuelta dos veces y ninguna calza justo: le basta con caminar derecho, o con caer cerca y de ahí caminar.
    if (!total || m.turno < total * 2) return false;
    return derecho(f, t, m.s).some(({ a }) => camina(e, a, t.k, t.sitios.indexOf(a))) || planea(e, t, maneras[m.turno % maneras.length], [], t.k, 3);
  }
  /** Lo grabado, pero cada salto unos pasos antes o después: así no hace siempre el mismo camino. Los lados no cambian, y por eso llega al
   *  mismo punto. Las calcomanías que toma son `todas`: ninguna se deja por adornarse. */
  function aSuModo({ a, teclas }, { calcos }) {
    const suyas = teclas.map(t => t & 3);
    let corre = 0;
    teclas.forEach((t, n) => {
      if (!(t & 4)) return;
      if (!(teclas[n - 1] & 4)) corre = entre(-CORRE, CORRE);
      if (n + corre in suyas) suyas[n + corre] |= 4;
    });
    return { a, teclas: suyas, todas: calcos.length > 0 };
  }
  /** Lo que queda de una tanda en este mismo piso, caminando derecho: lo grabado pudo ir al compás de una puerta que ahora ya está abierta. */
  const derecho = (f, t, s) => t.cajas.length || t.palancas.length ? [] : t.sitios.slice(s + 1).filter(a => a.asc === undefined && Math.abs(a.y - f.y) < .05 && Math.abs(a.x - f.x) < 14).map(a => ({ a, teclas: Uint8Array.from(corrida(f, a.x, a.signo)) }));
  /** Teclas para quedar justo donde empiezan `teclas`. */
  const hasta = (f, sitio, teclas) => corrida(f, sitio.x, sitio.signo || haciaDonde(teclas));
  /** ¿Con eso le queda a otra una caja en la cabeza que antes no tenía? Metida en un hoyo no podría salir nunca. */
  const encima = (o, c) => Math.abs(c.y - (o.y - FRUTA.alto)) < .05 && Math.abs(c.x - o.x) < CAJA.medio + FRUTA.medio;
  function entierra(e, g) {
    // El ensayo termina apenas llega este bot, y la caja puede venir cayendo todavía.
    if (g.fase === 'juega' && g.cajas.some((c, n) => c.x !== e.cajas[n].x && g.frutas.some((o, q) => q !== fruta && c.y < o.y && Math.abs(c.x - o.x) < 1.5))) ensaya(m.tramo, g, fruta, [], null, { cola: 40 });
    return g.cajas.some((c, n) => g.frutas.some((o, q) => q !== fruta && encima(o, c) && !encima(e.frutas[q], e.cajas[n])));
  }
  function planea(e, t, { a, teclas, todas: toma }, antes = [], k = t.k, cerca = 0) {
    // De un piso a otro del mismo ascensor no se camina: eso es que todavía no la ha llevado.
    const o = t.sitios[a], de = t.sitios[0];
    if (o.asc !== undefined && o.asc === de.asc && Math.min(Math.abs(e.frutas[fruta].y - o.y), Math.abs(e.frutas[fruta].y - de.y)) > 2) return false;
    const todas = antes.length ? Uint8Array.from([...antes, ...teclas]) : teclas, traza = [];
    const g = copia(e);
    const como = ensaya(m.tramo, g, fruta, todas, t.sitios[a], { traza }), y = g.frutas[fruta];
    if (como !== 'bien' && !(cerca && como === 'lejos' && y.suelo && o.asc === undefined && Math.abs(y.y - o.y) < .05 && Math.abs(y.x - o.x) < cerca)) return false;
    if (llegaTarde(g) || entierra(e, g) || (toma && !tomo(g, t))) return false;
    if (g.fase !== 'gana' && t.cajas.some(([n, x]) => a === t.sitios.length - 1 && Math.abs(g.cajas[n].x - x) > (m.trabada > 100 ? .5 : .16))) return false;
    m.plan = { teclas: todas, c: 0, traza, sitio: como === 'bien' ? o : { x: y.x, y: y.y }, rol: t.i, k, s: a };
    return true;
  }

  /** Le toca a la otra. Si se demora mira si es que le falta algo, y si las dos están esperando, alguien tiene que ceder: cede el bot. */
  function aguarda(e, t, porque) {
    if (!m.espera++) m.pide = m.reloj + demora(200, 400) * (porque === 'falta' ? 1 : 2);
    const quieta = quietas(), nada = Math.min(...otras().map(q => m.av[q].nada));
    if (porque && quieta > 60) llamala(porque === 'falta');
    if (alto) return sale();                      // le pidieron que espere
    if (m.espera > (m.tramo.marea ? 30 : 150) && m.espera % 30 === 0) {
      if (regresa(e)) { disculpa(); return sigue(e); }
      if (papeles(e, t)) return sigue(e);
    }
    if (m.espera > 100 && ayuda(e)) return sigue(e);
    if (juguetea(e)) return sigue(e);
    if ((quieta > EMPATE || nada > 1800) && m.espera > 60 && m.reloj - m.cedio > EMPATE && !alto && t && vez() && !descansa(e)) return desempata(e, t);
    return sale();
  }
  /** ¡Ven! Si de verdad la necesita insiste, pero cada vez más espaciado; si no, lo dice una vez o ninguna. */
  function llamala(falta) {
    if (m.reloj < m.pide) return;
    m.pide = m.reloj + demora(700, 1000) * Math.min(4, ++m.pidio) * (m.av.length - 1);
    if (falta || (m.pidio === 1 && azar() < hablador)) di(VEN);
  }
  /** Había soltado algo antes de tiempo. */
  const disculpa = () => { if (azar() < hablador && reloj - hablo > 900) di(PERDON); };
  /** Se están esperando las dos: hace lo suyo si puede, aunque a la ruta le parezca temprano. Si no puede, una burbuja; pero no muchas seguidas,
   *  que quizás solo se fue por un vaso de agua. */
  function desempata(e, t) {
    m.cedio = m.reloj; m.huella = null; m.ensayada = -99;
    // Si ella no se ha movido desde que empezó el tramo, quizás todavía lo está mirando: no hace lo que va después de lo de ella, que podría
    // quitarle el paso, y lo demás, de vez en cuando. Pero si otro bot ya hizo lo de ella, basta con eso: puede estar atajándola sin querer.
    const leToca = t.antes >= 0 && !otras()[t.cede ? 'every' : 'some'](q => hizo(q, m.tandas[t.antes]));
    if (!m.movio && (leToca || (m.empates > 0 && m.reloj - m.adelanto < MIRANDO))) return sale();
    m.adelanto = m.reloj;
    m.turno = t.tramitos.filter(o => o.de === m.s).length;          // esta oportunidad es una sola: tal como se grabó, sin adornos
    if (intenta(e, t)) { m.empates += !m.movio; return sigue(e); }
    if (mirando() || m.empates++ > 2) return sale();
    if (m.semueve) { m.terco = 90; return sale(); }          // pudo ser solo que se le cruzó una mosca: insiste un momento
    return flota(e, m.k, m.s + 1);
  }
  /**
   * Las dos tienen que hacerlo casi a la vez. Si la de este bot va de segunda, sale apenas la otra arranca. Si va de primera, espera a
   * que la otra esté lista, le da la oportunidad de ir adelante, y si no arranca sale el bot.
   */
  function tocaJuntas(e, v, t) {
    const o = v.sitios[0];
    if (m.espera > 900) return true;
    return otras().every(q => {
      const f = e.frutas[q];
      if (hizo(q, v)) return true;
      if (v.o < t.o) { const lado = Math.sign(v.sitios.at(-1).x - o.x), va = (f.x - o.x) * lado; return m.av[q].k[v.i] === v.k && f.vx * lado > 1.5 && va > .1 && va < 12 && Math.abs(f.y - o.y) < 3; }
      if (Math.abs(f.x - o.x) > 1.4 || Math.abs(f.y - o.y) > .6) return m.av[q].k[v.i] >= v.k && Math.abs(f.y - o.y) < 1.5 && Math.abs(f.x - t.sitios.at(-1).x) < Math.abs(o.x - t.sitios.at(-1).x);
      m.aLaVez = (m.aLaVez ?? 0) + 1;
      return Math.abs(f.vx) > 1.5 || m.aLaVez > 110;
    });
  }

  /** En el ascensor, esperando a que suba o baje. */
  function enAscensor(e, t, sitio) {
    const a = m.tramo.ascensores[sitio.asc], prendida = señalesActivas({ nivel: m.tramo, estado: e }).has(a.oye);
    const quiere = Math.abs(sitio.y - a.arriba) < Math.abs(sitio.y - a.abajo);
    if (prendida === quiere) {
      // Va en camino. Si no se mueve, lo está atajando algo: puede ser ella misma, que quedó debajo de un borde.
      if (++m.trabada > 40 && !m.andan && m.trabada % 20 === 0 && camina(e, { x: (a.x0 + a.x1) / 2 + (m.trabada % 60 - 20) / 40, y: e.frutas[fruta].y, signo: 0, asc: sitio.asc }, m.k, m.s)) return sigue(e);
      return m.trabada > 600 ? flota(e, m.k, m.s) : sale();
    }
    if (m.espera > (freno(e, t) === null ? 100 : 300) && m.espera % 20 === 0 && !m.andan && intenta(e, t)) return sigue(e);         // quizás desde ahí también se puede
    return aguarda(e, t, 'falta');
  }

  /** Nada sale desde aquí. Si es por la otra, la espera; si no, tarde o temprano una burbuja. */
  function noSale(e, t, sitio, apura) {
    if (faltaElla(e, t) && !prisa && alcanza(e, sitio.y) > 60) return aguarda(e, t, 'falta');
    m.trabada++;
    const paciencia = prisa || alcanza(e, sitio.y) < 90 ? 45 : m.semueve ? Math.max(240, Math.min(480, t.espera + 90)) : SIN_SALIDA;
    if (m.trabada > paciencia && (apura || vez())) return flota(e, m.k, m.s + 1);
    return sale();
  }
  function alFinal(e) {
    if (++m.espera > 150 && m.espera % 30 === 0 && regresa(e)) { disculpa(); return sigue(e); }
    if (alto || m.espera <= 100) return sale();
    // Si ella ya casi llega no juega: el vaso solo se llena con todas quietas enfrente.
    const o = e.frutas[persona], suyo = m.tramo.vasos[jugoDe(persona)];
    return ayuda(e) || (vez() && devuelve(e)) || (Math.hypot(o.x - suyo.x, o.y - suyo.y) > 6 && juguetea(e)) ? sigue(e) : sale();
  }
  /** Ya acabó, a la otra le falta, y no hay dónde pararse para que le salga: se devuelve a lo último suyo que iba antes, y lo hace otra vez con ella. */
  function devuelve(e, pedido = false) {
    if (!pedido && (m.nadie < HARTA || !m.sinComo || m.vueltas > 2)) return false;
    const q = otras().find(q => m.av[q].quieta > 12 && m.av[q].k[jugoDe(q)] < m.listas[jugoDe(q)].length), v = q !== undefined && m.listas[jugoDe(q)][m.av[q].k[jugoDe(q)]];
    const mia = v && m.listas[mio].findLast(t => t.o < v.o);
    if (!mia || mia.k >= m.k || m.rol !== mio) return false;
    m.vueltas++; m.sinComo = 0; m.k = mia.k; m.s = 0; m.vuela = 'atras';
    return true;
  }

  /** Lleva rato parada y `regresa` no supo por qué: averigua con la física qué le falta. Un ensayo por paso, para no trabar la pantalla. */
  function ayuda(e, quien) {
    // Todavía está mirando, o ya le ayudó varias veces y ni se movió: no está.
    if (quien === undefined && (mirando() || (m.empates > 3 && m.reloj - m.ayude < SE_FUE))) return false;
    const cual = m.ayudas && Math.hypot(e.frutas[m.ayudas.q].x - m.ayudas.x, e.frutas[m.ayudas.q].y - m.ayudas.y) < 1.5 ? m.ayudas.q : null;
    const q = cual ?? quien ?? otras().find(q => m.av[q].quieta > 100 || (m.av[q].nada > 700 && m.av[q].quieta > 12));
    if (q === undefined) { m.ayudas = null; return false; }
    if (m.reloj < m.descansa || m.av[q].quieta < 12) return false;
    if (cual === null) { if (!vez()) return false; const { x, y } = e.frutas[q], va = ayudas(e, q); va.next(); m.ayudas = { q, x, y, va, desde: m.reloj }; }
    const { value: b, done } = m.ayudas.va.next(e);
    if (!done) return false;
    const otro = m.floto > m.ayudas.desde;         // mientras lo averiguaba, otro bot ya hizo algo
    m.ayudas = null; m.descansa = m.reloj + 200;
    if (otro) return false;
    if (!b) { m.sinComo += b === false; return false; }
    m.sinComo = 0;
    const { t, donde, mia } = b;
    const solo = !donde.cajas && !donde.palancas;          // si basta con pararse ahí y se puede ir caminando, camina
    if (!(solo && camina(e, donde, mia ? mia.k + 1 : m.k, mia ? 0 : m.s)) && !vuela(e, donde, mia, donde)) return false;
    if (m.burbuja) { m.empates++; m.ayude = m.reloj; }
    const veces = (m.ayudo.get(donde.clave) ?? 0) + 1;
    m.ayudo.set(donde.clave, veces);
    if (veces < 3) m.nadie = 0;                   // que alcance a aprovecharla
    m.av[q].k[t.i] = t.k; m.cuida = { q, i: t.i, k: t.k, falta: 700 };
    if (mia && m.rol === mio) disculpa();
    return true;
  }
  /** Prueba qué pasaría si este bot estuviera en cada botón y en cada final de lo suyo, o si moviera cada palanca, hasta que a `q` le salga algo.
   *  Termina en null si ella puede sola, y en false si no hay cómo. */
  function* ayudas(e, q) {
    const f = e.frutas[q], suya = jugoDe(q), { tramo } = m, quiere = [];
    for (const lista of m.listas) for (const t of lista) t.sitios.slice(0, -1).forEach((o, s) => {
      if (enVano(e, t)) return;
      const orden = Math.abs(t.k - m.av[q].k[t.i]) * 2 + (t.i !== suya) * 9 + (t.k < m.av[q].k[t.i]) + s * .1;
      if (Math.abs(f.x - o.x) < 1.3 && (Math.abs(f.y - o.y) < .5 || o.asc !== undefined))
        quiere.push({ t, o, orden, como: (ella, pone) => [
          ...t.tramitos.filter(p => p.de === s).flatMap(p => [[], hasta(ella, o, p.teclas)].map(antes => ({ teclas: Uint8Array.from([...antes, ...p.teclas]), a: t.sitios[p.a] }))),
          ...derecho(ella, t, s),
          // Si el bot le deja la caja donde ella la iba a empujar, le basta con caminar hasta allá.
          ...(pone && t.cajas.length ? t.sitios.slice(s + 1).filter(a => Math.abs(a.y - ella.y) < .05 && Math.abs(a.x - ella.x) < 14).map(a => ({ teclas: Uint8Array.from(corrida(ella, a.x)), a })) : []),
        ] });
      // O está perdida, y lo que quiere es llegar caminando a un sitio de estos.
      else if (t.i === suya && o.asc === undefined && Math.abs(f.x - o.x) < 14) quiere.push({ t, o, orden: orden + 100, como: ella => [{ teclas: Uint8Array.from(corrida(ella, o.x)), a: o, luego: t.tramitos.filter(p => p.de === s) }] });
    });
    quiere.sort((a, b) => a.orden - b.orden);
    if (quiere[0]?.orden < 100) while (quiere.at(-1).orden >= 100) quiere.pop();
    e = yield;
    for (const { t, o, como } of quiere.slice(0, 5)) {
      const antes = m.listas[m.rol].filter(v => v.o < t.o), hay = [null], visto = new Set();
      const pon = (x, y, asc, mas = {}) => { const cual = `${Math.round(x * 2)} ${y} ${mas.palancas ?? ''} ${mas.cajas ?? ''}`; if (!visto.has(cual)) { visto.add(cual); hay.push({ x, y, asc, signo: 0, ...mas, clave: `${t.o} ${mas.ya} ${Math.round(x)} ${y} ${mas.palancas ?? ''}` }); } };
      for (const v of antes.slice(-3).reverse()) { const p = v.sitios.at(-1); pon(p.x, p.y, p.asc, { signo: p.signo }); }
      const oye = o.asc === undefined ? null : tramo.ascensores[o.asc].oye;          // primero lo que mueve su ascensor
      for (const suyo of [true, false]) {
        for (const b of tramo.botones) if ((b.da === oye) === suyo) pon(b.x, b.y);
        tramo.palancas.forEach((p, n) => { if ((p.da === oye) === suyo) pon(p.x, p.y, undefined, { palancas: [[n, !e.palancas[n]]] }); });
      }
      // Y lo mismo con las cajas y las palancas como tendrían que estar: antes de esa tanda, o ya hecho lo que ella mueve.
      const yo = e.frutas[fruta], plano = hay.filter(d => d && !d.palancas);
      if (yo.suelo) plano.unshift({ x: yo.x, y: yo.y, signo: 0 });
      for (const hasta of [t.o, t.o + 1]) {
        const cajas = tramo.cajas.map((c, n) => [n, c.x, c.y]), palancas = tramo.palancas.map((_, n) => [n, false]);
        for (const v of m.tandas.slice(0, hasta)) { for (const c of v.cajas) cajas[c[0]] = c; for (const [n, p] of v.palancas) palancas[n] = [n, !!p]; }
        const mas = {
          ya: hasta > t.o,
          cajas: cajas.filter(([n, x, y]) => Math.abs(e.cajas[n].x - x) > .3 || Math.abs(e.cajas[n].y - y) > .3)
            .map(([n, x, y]) => [n, Math.abs(x - f.x) < 1.2 && Math.abs(y - f.y) < 1.5 ? f.x + (x < f.x ? -1.2 : 1.2) : x, y]),          // si ella está pegada a ese punto, al lado de ella
          palancas: palancas.filter(([n, p]) => !!e.palancas[n] !== p),
        };
        if (mas.cajas.length + mas.palancas.length) for (const d of plano) pon(d.x, d.y, d.asc, { signo: d.signo, ...mas });
      }
      for (const donde of hay) {
        if (donde && donde.ya === false && m.ayudo.get(donde.clave) > 2) continue;          // ya le hizo eso y no le sirvió
        const b = donde && { x: donde.x, y: donde.asc === undefined ? donde.y : e.ascensores[donde.asc].y, cajas: donde.cajas ?? [], palancas: donde.palancas ?? [] };
        if (b && (!cabe(e, b) || b.cajas.length < (donde.cajas?.length ?? 0))) { e = yield; continue; }
        const g = copia(e), yo = g.frutas[fruta], ella = g.frutas[q], igual = donde && copia(e);
        if (b) { Object.assign(yo, { x: b.x, y: b.y, px: b.x, py: b.y, vx: 0, vy: 0, suelo: true, enAire: 0 }); for (const [n, p] of b.palancas) g.palancas[n] = p; for (const [n, x, y] of b.cajas) Object.assign(g.cajas[n], { x, y, vy: 0 }); }
        let esperas = 0;
        for (let iba; esperas < 7 && iba !== (iba = marca(g)); esperas++) { ensaya(tramo, g, q, UN_RATO, null, { cola: 0 }); e = yield; }          // que terminen de moverse las puertas y los ascensores
        if (Math.abs(ella.y - o.y) > .06) continue;
        for (const { teclas, a, luego } of como(ella, b?.cajas.length)) {
          // Llegar caminando no basta: desde ahí le tiene que salir lo que sigue.
          const sale = h => ensaya(tramo, h, q, teclas, a) === 'bien' && (!luego?.length || luego.some(p => ensaya(tramo, copia(h), q, Uint8Array.from([...hasta(h.frutas[q], o, p.teclas), ...p.teclas]), t.sitios[p.a]) === 'bien'));
          const si = sale(copia(g));
          e = yield;
          if (!si) continue;
          // Pudo salirle porque mientras tanto pasó la mosca, y no por lo que hizo este bot: se mira sin eso.
          if (donde) { for (let n = 0; n < esperas; n++) { ensaya(tramo, igual, q, UN_RATO, null, { cola: 0 }); e = yield; } }
          if (!donde || (Math.abs(igual.frutas[q].y - o.y) < .06 && sale(igual))) return null;          // sí puede: solo está descansando
          return { t, donde, mia: antes.reverse().find(v => { const p = v.sitios.at(-1); return (Math.abs(p.x - donde.x) < .85 && Math.abs(p.y - donde.y) < .06) || v.palancas.some(([n]) => donde.palancas?.some(p => p[0] === n)); }) };
        }
      }
    }
    return false;
  }

  /** Lo que puede estar queriendo hacer: lo que sigue, o esa vuelta por una calcomanía que termina donde empieza y no alcanzó a dar. */
  function quizas(e, q) {
    const lista = m.listas[jugoDe(q)], k = m.av[q].k[jugoDe(q)], v = lista[k], u = lista[k - 1];
    return [u?.vuelve && !tomo(e, u) && enSitio(m.tramo, e, e.frutas[q], u.sitios[0], 1.2) ? u : null, v].filter(Boolean);
  }
  /** La otra se quedó sin lo que este bot le sostenía: vuelve a sostenerlo. */
  function regresa(e) {
    const hay = señalesActivas({ nivel: m.tramo, estado: e });
    for (const q of otras()) for (const v of quizas(e, q)) {
      const f = e.frutas[q];
      const urge = alcanza(e, f.y) < 480;          // con la espuma debajo de ella no hay tiempo de pensarlo
      if (v.antes < 0 || (m.av[q].quieta < (urge ? 30 : 90) && m.av[q].nada < 420)) continue;
      // Tenían que ir juntas y la dejó: deshace lo suyo y vuelve a empezar desde ahí.
      const junta = v.con >= 0 ? m.tandas[v.con] : null;
      if (junta && junta.i === m.rol && junta.k < m.k && m.av[q].quieta > 300 && (junta.palancas.length || !puede(e, q, v)) && ((m.vuelos.get(junta.o) ?? 0) < 4 || m.reloj - m.junta > 600)) {
        m.vuelos.set(junta.o, (m.vuelos.get(junta.o) ?? 0) + 1); m.junta = m.reloj;          // si ella anda distraída, no la persigue
        m.k = junta.k; m.s = 0; m.vuela = 'atras';
        return true;
      }
      if (!urge) continue;                         // con tiempo, lo averigua bien `ayuda`
      const o = v.sitios[0], a = o.asc !== undefined && Math.abs(f.y - o.y) > .05 && Math.abs(f.x - o.x) < 1.6 ? m.tramo.ascensores[o.asc] : null;
      // Lo que aprieta ella misma no le sirve: al irse lo suelta.
      const sin = a ? (hay.has(a.oye) !== Math.abs(o.y - a.arriba) < Math.abs(o.y - a.abajo) ? [a.oye] : []) : v.pide.filter(s => !sostenida(e, s, q));
      if (!sin.length) continue;
      // La última tanda que la dejó parada en un botón de esos. Si no hay, el botón mismo.
      const suyas = [...m.listas[m.rol]].reverse().filter(t => t.k < m.k), yo = e.frutas[fruta], son = m.tramo.botones.filter(b => sin.includes(b.da));
      const mia = suyas.find(t => { const p = t.sitios.at(-1); return son.some(b => Math.abs(b.y - p.y) < .06 && Math.abs(b.x - p.x) < .85); });
      const donde = mia ? [mia.sitios.at(-1)] : son.sort((a, b) => Math.hypot(a.x - yo.x, a.y - yo.y) - Math.hypot(b.x - yo.x, b.y - yo.y));
      if (donde.some(p => enSitio(m.tramo, e, yo, p, .85))) continue;
      m.av[q].k[v.i] = v.k;
      const cuida = { q, i: v.i, k: v.k, falta: 1500 };
      for (const p of donde) if (camina(e, p, mia ? mia.k + 1 : m.k, mia ? 0 : m.s)) { m.cuida = cuida; return true; }
      if (urge || m.av[q].quieta > 420 || m.av[q].nada > 900) for (const p of donde) if (vuela(e, p, mia)) { m.cuida = cuida; return true; }
    }
    return false;
  }
  /** ¿A ella le saldría ahora mismo? */
  const puede = (e, q, v, s = 0) => v.tramitos.some(p => p.de === s && [[], hasta(e.frutas[q], v.sitios[s], p.teclas)].some(antes =>
    ensaya(m.tramo, copia(e), q, Uint8Array.from([...antes, ...p.teclas]), v.sitios[p.a]) === 'bien')) || derecho(e.frutas[q], v, s).some(({ teclas, a }) => ensaya(m.tramo, copia(e), q, teclas, a) === 'bien');
  /** Deja lista una burbuja hasta donde hay que sostener algo. */
  function vuela(e, p, mia, { cajas = [], palancas = [] } = {}) {
    const b = { x: p.x, y: p.asc === undefined ? p.y : e.ascensores[p.asc].y, signo: p.signo, cajas, palancas };
    if (!cabe(e, b)) return false;
    m.salidas.clear();
    if (mia) { m.k = mia.k + 1; m.s = 0; }
    m.burbuja = b; m.pausa = 70; m.huella = null; m.trabada = m.espera = m.buscando = m.saltos = 0; m.retoma = undefined;
    return true;
  }
  /**
   * La otra se fue por la ruta de este bot: está parada donde termina lo que le tocaba a él, y no donde empieza lo de ella. Entonces él hace
   * lo de ella. Y si ella ya volvió a lo suyo, él también.
   */
  function papeles(e, t) {
    const q = otras()[0], f = e.frutas[q], yo = e.frutas[fruta], suya = 1 - mio, v = m.listas[suya][m.av[q].k[suya]], o = v?.sitios[0];
    const alli = (s, r) => Math.abs(f.x - s.x) < r && Math.abs(f.y - s.y) < .6, enLoSuyo = !o || alli(o, 1.6);
    if (m.rol !== mio) {
      if (!enLoSuyo) return false;
      const propia = m.listas[mio].find(p => p.o > m.prestado);
      m.rol = mio; m.k = propia ? propia.k : m.listas[mio].length; m.s = 0; m.buscando = 0;
      return false;
    }
    if (enLoSuyo || m.av[q].quieta < 60 || !alli(t.sitios.at(-1), 1.2) || v.o > t.o) return false;
    // Lo que en su ruta va antes lo tendría que haber hecho la otra, que ahora sigue la de este bot.
    if (v.cede && v.antes >= 0 && m.tandas[v.antes].k > m.k) return false;
    const fin = v.sitios.at(-1);
    if (Math.abs(yo.y - o.y) < .05 && Math.abs(yo.x - o.x) < 8 && v.tramitos.some(t => t.de === 0 && planea(e, v, t, hasta(yo, o, t.teclas)))) return true;
    return Math.abs(yo.y - fin.y) < .05 && Math.abs(yo.x - fin.x) < 9 && camina(e, fin, v.k + 1, 0, suya);
  }
  /** Va por la ruta de la otra. En cuanto pasa cerca de la suya, vuelve a ella. */
  function prestada(e, t, solo = false) {
    const f = e.frutas[fruta], propia = m.listas[mio].find(v => v.o > m.prestado), o = propia?.sitios[0];
    if (o && m.reloj % 10 === 0 && Math.abs(f.y - o.y) < .05 && Math.abs(f.x - o.x) < 7) {
      if (propia.tramitos.some(p => p.de === 0 && planea(e, propia, p, hasta(f, o, p.teclas)))) return sigue(e);
    }
    if (solo) return null;
    if (++m.trabada > 420) { m.rol = mio; m.k = propia ? propia.k : m.listas[mio].length - 1; m.s = 0; return flota(e, m.k, propia ? 0 : m.listas[mio][m.k].sitios.length - 1); }
    return sale();
  }

  /* ── Perdida: no está donde empieza nada ── */

  /** Si puede caminar hasta ese sitio sin peligro, queda de plan. */
  function camina(e, sitio, k, s, rol = m.rol) {
    const f = e.frutas[fruta];
    if (Math.abs(f.y - sitio.y) > .05 || Math.abs(f.x - sitio.x) > 14) return false;
    const teclas = Uint8Array.from(corrida(f, sitio.x, sitio.signo)), traza = [], g = copia(e);
    if (ensaya(m.tramo, g, fruta, teclas, sitio, { traza }) !== 'bien' || llegaTarde(g) || entierra(e, g)) return false;
    m.plan = { teclas, c: 0, traza, sitio, rol, k, s };
    return true;
  }
  function perdida(e, sitio) {
    const f = e.frutas[fruta], lista = m.listas[m.rol];
    if (alcanza(e, f.y) < 60) return flota(e, m.k, m.s);
    if (m.andan && m.andan < 400 && typeof apoyo(m.tramo, e, f) === 'number') return sale();          // va en un ascensor: a ver dónde la deja
    if (m.buscando++ % 4) return sale();
    const n = m.buscando >> 2;                    // uno por vez, para no gastar todo en un paso
    // Los sitios de su ruta que están en este mismo piso: primero el que tocaba, luego los que siguen y al final los de atrás.
    const cerca = [];
    for (let k = Math.max(0, m.k - 3); k < Math.min(lista.length, m.k + 3); k++) {
      lista[k].sitios.slice(0, -1).forEach((o, s) => { if (Math.abs(f.y - o.y) < .05 && Math.abs(f.x - o.x) < 14) cerca.push({ o, k, s, orden: k === m.k && s === m.s ? -1 : k > m.k || (k === m.k && s > m.s) ? k - m.k + s * .1 : 10 + m.k - k }); });
    }
    if (m.k >= lista.length && Math.abs(f.y - sitio.y) < .05) cerca.push({ o: sitio, k: lista.length, s: 0, orden: -1 });
    cerca.sort((a, b) => a.orden - b.orden);
    if (n < cerca.length) { const c = cerca[n]; if (camina(e, c.o, c.k, c.s)) return sigue(e); return sale(); }
    // Ninguno: a ver si puede seguir la tanda desde aquí.
    if (m.retoma !== null && lista[m.k]) {
      m.retoma ??= retoma(m.tramo, e, fruta, lista[m.k]);
      const { value: o, done } = m.retoma.next();
      if (done) m.retoma = m.semueve && ++m.otra < 9 ? undefined : null;          // las galletas vuelven, y las moscas pasan
      else return planea(e, lista[m.k], o) ? sigue(e) : sale();
    }
    // O si un salto la deja en un piso conocido.
    const salto = m.saltos++;
    if (salto < 18) {
      const lado = (sitio.x >= f.x) === (salto % 2 === 0) ? 2 : 1, corre = [0, 8, 16][Math.floor(salto / 2) % 3], vuela = [14, 26, 40][Math.floor(salto / 6)];
      const teclas = Uint8Array.from([...Array(corre).fill(lado), ...Array(vuela).fill(lado | 4), ...Array(4).fill(0)]), g = copia(e), traza = [];
      if (ensaya(m.tramo, g, fruta, teclas, null, { traza, cola: 80 }) === 'bien' && apoyo(m.tramo, g, g.frutas[fruta]) !== null) {
        if (conocido(g.frutas[fruta])) { m.buscando = 0; m.plan = { teclas, c: 0, traza, suelto: true }; return sigue(e); }
      }
      return sale();
    }
    const [a, b] = [sitio, lista[m.k]?.sitios[m.s + 1]].map(o => o && Math.hypot(o.x - f.x, o.y - f.y));
    return flota(e, m.k, m.s + (b < a && !faltaElla(e, lista[m.k])));
  }
  /** ¿Es un piso de su ruta, cerca de donde va? */
  const conocido = ({ x, y }) => m.listas[m.rol].slice(Math.max(0, m.k - 2), m.k + 3).some(t => t.sitios.some(o => Math.abs(o.y - y) < .05 && Math.abs(o.x - x) < 10));

  /* ── En camino ── */

  function sigue(e) {
    if (m.vuela) {
      const atras = m.vuela === 'atras', d = flota(e, m.k, atras ? 0 : m.listas[m.rol][m.k].sitios.length - 1, atras);
      m.vuela = false;
      // Que a ella le alcance el tiempo: un ascensor se demora en bajar.
      if (atras) { m.ultima = m.reloj; m.cedio = m.reloj + HARTA; m.nadie = -HARTA; }
      return d;
    }
    const p = m.plan, f = e.frutas[fruta];
    if (p && p.c % VIGILA === 0 && !comoSeEnsayo(p, e, f)) revisa(e, p);
    if (m.burbuja) { const b = m.burbuja; m.burbuja = m.plan = null; return sale(0, b); }
    if (m.plan !== p) return m.plan ? sigue(e) : sale();
    if (p.c < p.teclas.length) return sale(p.teclas[p.c++]);
    p.c++;
    if (f.suelo && Math.abs(f.vx) < .3 && (p.suelto || enSitio(m.tramo, e, f, p.sitio, .5))) llega(p);
    else if (p.c > p.teclas.length + 90) m.plan = null;
    return sale();
  }
  const comoSeEnsayo = ({ traza, c }, e, f) => {
    const n = c / VIGILA * 3;
    return n + 2 < traza.length && Math.abs(traza[n] - f.x) < 1e-6 && Math.abs(traza[n + 1] - f.y) < 1e-6 && Math.abs(traza[n + 2] - marca(e)) < 1e-6;
  };
  /** Algo cambió desde el ensayo. Si ya no sirve deja otro plan, ninguno si puede quedarse quieta aquí, o una burbuja. */
  function revisa(e, p) {
    const traza = Array(p.c / VIGILA * 3).fill(0), g = copia(e), como = ensaya(m.tramo, g, fruta, p.teclas, p.suelto ? null : p.sitio, { de: Math.min(p.c, p.teclas.length), traza });
    if (como === 'cae' || (como === 'bien' && llegaTarde(g))) salva(e, p);
    else if (como === 'bien' && !entierra(e, g)) p.traza = traza;
    // Ya no llega a donde iba, o le echaría la caja encima a la otra. Si está en el piso, mejor parar y pensar otra vez.
    else if (e.frutas[fruta].suelo && aSalvo(e)) m.plan = null;
  }
  const aSalvo = e => ensaya(m.tramo, copia(e), fruta, [], null, { cola: HORIZONTE }) !== 'cae';
  /** Iba a caer: se prueba parar, devolverse o saltar. Si nada sirve y ya casi cae, burbuja. */
  function salva(e, p) {
    const hacia = e.frutas[fruta].vx < 0 ? 1 : 2, atras = 3 - hacia;
    const maneras = [[0, 0], [atras, 12], [atras, 26], [hacia, 14], [hacia, 30], [atras | 4, 24], [hacia | 4, 24], [4, 20], [atras, 45], [hacia, 50]];
    for (const [tecla, n] of maneras) {
      const teclas = new Uint8Array(n).fill(tecla), traza = [], g = copia(e);
      if (ensaya(m.tramo, g, fruta, teclas, null, { cola: HORIZONTE, traza }) === 'cae' || !g.frutas[fruta].suelo) continue;
      m.plan = { teclas, c: 0, traza, suelto: true };
      return;
    }
    // Mientras no vaya a caer ya, puede que se vuelva a abrir el paso.
    if (ensaya(m.tramo, copia(e), fruta, p.teclas.slice(p.c, p.c + VIGILA + 2), null, { cola: VIGILA + 2 - Math.max(0, Math.min(VIGILA + 2, p.teclas.length - p.c)) }) === 'cae') m.burbuja = destino(e, p.suelto ? m.k : p.k, p.suelto ? m.s : p.s);
  }
  function llega(p) {
    m.plan = null;
    if (p.juega) return;
    if (p.suelto) { m.pausa = Math.max(m.pausa, entre(6, 20)); return; }
    m.rol = p.rol; m.k = p.k; m.s = p.s;
    const t = m.listas[m.rol][m.k];
    m.trabada = m.espera = m.turno = m.buscando = m.saltos = m.otra = 0; m.retoma = undefined; m.huella = null;
    if (t && m.s >= t.sitios.length - 1) {
      if (m.rol !== mio) m.prestado = t.o;
      m.k++; m.s = m.nadie = m.pidio = 0; m.paso.clear(); m.aLaVez = 0; m.ultima = m.reloj;
      const sig = m.listas[m.rol][m.k];
      // Si la otra va adelante, no se queda pensando.
      m.pausa = piensaLo(sig && demas().every(q => atraso(q, sig) === 0)) + (fruta > 1 ? entre(10, 30) : 0) + calma(m.tramo);
    } else m.pausa = entre(0, 6);
  }
  /** Lo que se queda pensando entre una tanda y otra: a veces sigue de corrido, a veces se toma su tiempo. */
  const piensaLo = corre => { const n = azar(); return corre ? demora(2, 14) : m.tramo.marea ? demora(10, 36) : n < .3 ? demora(0, 6) : n < .9 ? demora(14, 48) : demora(48, 90); };
  /** Cae, resbala o la llevan. No hace nada, salvo que así vaya a arruinarse. */
  function enElAire(e) {
    m.aire = (m.aire ?? 0) + 1;
    if (m.aire % VIGILA === 1 && !aSalvo(e)) {
      salva(e, { teclas: [], c: 0, suelto: true });
      if (m.burbuja) { const b = m.burbuja; m.burbuja = null; return sale(0, b); }
      if (m.plan) return sigue(e);
    }
    // La tiene flotando un ventilador: sale de ahí hacia donde iba.
    if (m.aire > 40 && m.aire % 6 === 0) {
      const f = e.frutas[fruta], t = m.listas[m.rol][m.k], n = m.aire / 6 - 7, lado = (t && t.sitios.at(-1).x < f.x) === (n % 2 === 0) ? 1 : 2, traza = [], g = copia(e);
      const teclas = new Uint8Array(12 + (n >> 1) % 7 * 7).fill(lado);
      if (ensaya(m.tramo, g, fruta, teclas, null, { traza, cola: 90 }) !== 'cae' && apoyo(m.tramo, g, g.frutas[fruta]) !== null && conocido(g.frutas[fruta])) { m.plan = { teclas, c: 0, traza, suelto: true }; return sigue(e); }
    }
    return m.aire > 240 ? flota(e, m.k, m.s) : sale();
  }

  /** Un saltito en el puesto, si no es peligroso. */
  function salta(e, juega = false) {
    const teclas = new Uint8Array(juega ? entre(5, 14) : 12).fill(4), g = copia(e), traza = [], f = e.frutas[fruta];
    if (ensaya(m.tramo, g, fruta, teclas, null, { traza }) === 'cae' || Math.abs(g.frutas[fruta].y - f.y) > .05) return false;
    if (juega && marca(g) !== marca(e)) return false;
    m.plan = { teclas, c: 0, traza, suelto: true, juega };
    return true;
  }
  /** Mientras espera no se queda como una estatua: de vez en cuando salta o da un pasito, como hace la gente. Solo en piso firme, y sin
   *  soltar ni mover nada: junto a un botón o una palanca no salta. */
  function juguetea(e) {
    const f = e.frutas[fruta], { tramo } = m;
    if (m.reloj < m.brinco) return false;
    const uno = !m.brinco || azar() < .7;         // a veces son dos seguidos
    m.brinco = m.reloj + (uno ? Math.round(entre(300, 900) / (.4 + inquieto)) : entre(40, 60));
    if (m.espera < 60 || m.andan || tramo.marea || m.cuida || apoyo(tramo, e, f) !== 'piso') return false;
    const cerca = o => Math.abs(f.y - o.y) < 1.5 && Math.abs(f.x - o.x) < 1.6;
    return tramo.botones.some(cerca) || tramo.palancas.some(cerca) || azar() < .3 ? pasito(e) : salta(e, true);
  }
  /** Hacia el otro lado de su sitio, sin alejarse de él. Si por ahí no se puede, porque soltaría el botón, hacia este. */
  function pasito(e) {
    const f = e.frutas[fruta], { x } = m.listas[m.rol][m.k]?.sitios[m.s] ?? m.tramo.vasos[mio], lado = f.x > x ? -1 : 1, cuanto = .1 + azar() * .3;
    return [lado, -lado].some(s => {
      const teclas = Uint8Array.from(corrida(f, x + s * cuanto)), g = copia(e), traza = [];
      if (ensaya(m.tramo, g, fruta, teclas, null, { traza }) === 'cae' || Math.abs(g.frutas[fruta].y - f.y) > .05 || marca(g) !== marca(e)) return false;
      m.plan = { teclas, c: 0, traza, suelto: true, juega: true };
      return true;
    });
  }

  /* ── La burbuja ── */

  /** Pide una burbuja hasta el sitio `s` de la tanda `k`, o el siguiente donde se pueda quedar parada. */
  function flota(e, k, s, deshace = false) {
    m.trabada = m.espera = 0; m.plan = null; m.aire = 0;
    // Si ya flotó dos veces al mismo sitio y sigue ahí, desde ese sitio no se puede: va al siguiente.
    const suya = m.listas[m.rol][k], cual = `${m.rol} ${k} ${s}`, veces = m.vuelos.get(cual) ?? 0;
    m.vuelos.set(cual, veces + 1);
    const b = destino(e, k, veces > 1 && !deshace ? s + 1 : s);
    if (!b) return sale();
    if (deshace) b.palancas = suya.palancas.map(([n, prendida]) => [n, !prendida]);
    return sale(0, b);
  }
  function destino(e, k, s) {
    const lista = m.listas[m.rol], fin = lista.length - 1, cajas = new Map(), palancas = new Map();
    const deja = t => { for (const c of t.cajas) cajas.set(c[0], c); for (const p of t.palancas) palancas.set(p[0], p); };
    for (let n = m.k; n < k && n <= fin; n++) deja(lista[n]);
    if (k > fin || (k === fin && s >= lista[k].sitios.length)) { k = fin; s = lista[k].sitios.length - 1; }
    for (let pruebas = 0; pruebas < 8; s++) {
      if (s >= lista[k].sitios.length) { if (k === fin) break; deja(lista[k++]); s = 0; }
      const t = lista[k], o = t.sitios[s], b = { x: o.x, y: o.asc === undefined ? o.y : e.ascensores[o.asc].y, signo: o.signo };
      if (alcanza(e, b.y) < 180) continue;         // la espuma pudo cubrir muchos: esos no se cuentan
      const llega = s === t.sitios.length - 1;
      pruebas++;
      if (llega) deja(t);
      Object.assign(b, { cajas: [...cajas.values()], palancas: [...palancas.values()] });
      if (cabe(e, b)) {
        m.k = k; m.s = s; m.nadie = 0;
        if (llega) { if (m.rol !== mio) m.prestado = t.o; m.k++; m.s = 0; m.paso.clear(); m.aLaVez = 0; }
        m.pausa = 70; m.huella = null; m.buscando = m.saltos = 0; m.retoma = undefined;          // lo que se demora flotando
        return b;
      }
    }
    return null;
  }
  /** Ahí puede quedarse quieta un rato, y las cajas que se corren no caen encima de nadie. */
  function cabe(e, b) {
    if (alcanza(e, b.y) < 180) return false;
    const pone = b.cajas.length > 0 && b.cajas.every(([, x, y]) => e.frutas.every((f, q) => q === fruta || Math.abs(f.x - x) > CAJA.medio + FRUTA.medio - 1e-4 || f.y < y - 1.5 || f.y - 1.35 > y));
    if (!pone) b.cajas = [];
    const g = copia(e), f = g.frutas[fruta];
    for (const [n, x, y] of b.cajas) Object.assign(g.cajas[n], { x, y, vy: 0 });
    for (const [n, p] of b.palancas) g.palancas[n] = p;
    Object.assign(f, { x: b.x, y: b.y, px: b.x, py: b.y, vx: 0, vy: 0, suelo: true, enAire: 0 });
    return ensaya(m.tramo, g, fruta, new Uint8Array(0), null, { cola: 80 }) !== 'cae' && f.suelo && Math.abs(f.x - b.x) < .1;
  }

  return {
    decide,
    /** La persona dijo una frase: es su número en textos.FRASES. `quien` es la fruta que mueve. */
    oye(n, quien = persona) {
      const oyo = reloj + demora(12, 36);          // lo que se demora en darse cuenta
      if (n === 0 || n === 3) { llaman = { q: quien, en: oyo, dijo: reloj }; alto = 0; } else if (n === 1) { alto = 300; prisa = 0; llaman = null; responde(BIEN); } else if (n === 2 && reloj >= salto) brinca = oyo;
      else if (n === 4 || n === 5) responde(BIEN);
    },
    /** Para las pruebas: por dónde va. */
    get va() { return m && { av: m.av.map(a => a.k.join('-')).join(), paso: [...m.paso].join(), rol: m.rol, k: m.k, s: m.s, de: m.listas[m.rol].length, trabada: m.trabada, espera: m.espera, plan: !!m.plan && !m.plan.juega, perdida: m.buscando, nada: m.nadie, cuida: !!m.cuida }; },
  };
}
