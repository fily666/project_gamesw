// © 2026 FilyRincon. Todos los derechos reservados.
// De dos a cuatro jugadores unidos por una red de mentira: con demora, variación y relojes desparejos.
import { crearSincronia } from '../../publico/src/en-linea/sincronia.js';
import { crearMundo } from '../../publico/src/fisica/mundo.js';
import nivel1 from '../../publico/src/niveles/cuartos/cuarto-1.js';

export const QUIETA = { izq: false, der: false, salta: false };
export const cuenta = (eventos, tipo) => eventos.filter(e => e.tipo === tipo).length;

export const REDES = {
  'misma casa': { demora: 1, varia: 1 },
  'misma ciudad': { demora: 4, varia: 3 },
  'datos móviles': { demora: 9, varia: 12 },
  'muy mala': { demora: 20, varia: 40 },
  'pierde mensajes': { demora: 6, varia: 6, pierde: .2, latido: 12 },
};

export function azarDe(semilla) {
  let s = semilla % 2147483646 + 1;
  return () => (s = s * 16807 % 2147483647) / 2147483647;
}

export function estadoJugando(prepara, nivel = nivel1, cuantos = 2) {
  const { estado } = crearMundo(nivel, { cuantos });
  estado.fase = 'juega';
  prepara?.(estado);
  return estado;
}

/**
 * Hay un lado por cada fruta de `estado`. `mando(lado, sinc)` da las teclas de cada uno. `demora` y `varia` van en pasos (1/60 s).
 * `pierde` es la fracción de mensajes que no llegan.
 * `ritmo[lado]` menor que 1 simula un computador lento. `atraso` es cuánto tarda el último lado en arrancar.
 */
export function juegaEnRed({ nivel = nivel1, estado = estadoJugando(null, nivel), mando, pasos, demora = 4, varia = 3, pierde = 0, latido = 6, ritmo = [], atraso = 0, semilla = 1, cadaTic }) {
  const azar = azarDe(semilla), todos = estado.frutas.map((_, i) => i), lista = () => todos.map(() => []);
  const enCamino = todos.map(lista), eventos = lista(), usadas = lista(), cuentas = todos.map(() => 0);      // enCamino[para][de]
  let tic = 0, mensajes = 0, bytes = 0;
  const lados = todos.map(yo => crearSincronia({
    nivel, estado, yo, latido: () => latido,
    manda: m => {
      const texto = JSON.stringify(m);
      mensajes++; bytes += texto.length;
      for (const para of todos) {
        if (para === yo || azar() < pierde) continue;
        // La conexión entrega en orden: ninguno puede llegar antes que el anterior.
        const cola = enCamino[para][yo], llega = Math.max(cola.at(-1)?.llega ?? 0, tic + demora + Math.floor(azar() * (varia + 1)));
        cola.push({ llega, texto });
      }
    },
  }));
  // Si al final solo algunos vieron el desenlace, se da tiempo a que les llegue a los demás.
  const falta = () => tic < pasos ? !lados.every(l => l.terminada) : (tic < pasos + 400 && lados.some(l => l.terminada !== lados[0].terminada));
  for (; falta(); tic++) {
    for (const yo of todos) {
      for (const cola of enCamino[yo]) while (cola[0]?.llega <= tic) eventos[yo].push(...lados[yo].recibe(JSON.parse(cola.shift().texto)));
      if (yo === todos.at(-1) && tic < atraso) continue;
      cuentas[yo] += ritmo[yo] ?? 1;
      if (cuentas[yo] < 1) continue;
      cuentas[yo] -= 1;
      const m = mando(yo, lados[yo]), n = lados[yo].ahora;
      eventos[yo].push(...lados[yo].avanza(m));
      if (lados[yo].ahora > n) usadas[yo][n] = m;
    }
    cadaTic?.(lados, tic);
  }
  return { lados, eventos, usadas, mensajes, bytes };
}
