// Dos jugadores unidos por una red de mentira: con demora, variación y relojes desparejos.
import { crearSincronia } from '../../publico/src/en-linea/sincronia.js';
import { crearMundo } from '../../publico/src/fisica/mundo.js';
import nivel1 from '../../publico/src/niveles/nivel-1.js';

export function azarDe(semilla) {
  let s = semilla % 2147483646 + 1;
  return () => (s = s * 16807 % 2147483647) / 2147483647;
}

export function estadoJugando(prepara, nivel = nivel1) {
  const { estado } = crearMundo(nivel);
  estado.fase = 'juega';
  prepara?.(estado);
  return estado;
}

/**
 * `mando(lado, sinc)` da las teclas de cada lado. `demora` y `varia` van en pasos (1/60 s).
 * `pierde` es la fracción de mensajes que no llegan.
 * `ritmo[lado]` menor que 1 simula un computador lento. `atraso` es cuánto tarda el lado 1 en arrancar.
 */
export function juegaEnRed({ nivel = nivel1, estado = estadoJugando(null, nivel), mando, pasos, demora = 4, varia = 3, pierde = 0, latido = 6, ritmo = [1, 1], atraso = 0, semilla = 1, cadaTic }) {
  const azar = azarDe(semilla), enCamino = [[], []], eventos = [[], []], usadas = [[], []];
  let tic = 0, mensajes = 0, bytes = 0;
  const lados = [0, 1].map(yo => crearSincronia({
    nivel, estado, yo, latido: () => latido,
    manda: m => {
      const texto = JSON.stringify(m), cola = enCamino[1 - yo];
      mensajes++; bytes += texto.length;
      if (azar() < pierde) return;
      // La conexión entrega en orden: ninguno puede llegar antes que el anterior.
      const llega = Math.max(cola.at(-1)?.llega ?? 0, tic + demora + Math.floor(azar() * (varia + 1)));
      cola.push({ llega, texto });
    },
  }));
  const cuentas = [0, 0];
  // Si al final solo un lado vio el desenlace, se da tiempo a que le llegue al otro.
  const falta = () => tic < pasos || (tic < pasos + 400 && lados[0].terminada !== lados[1].terminada);
  for (; falta(); tic++) {
    for (const yo of [0, 1]) {
      while (enCamino[yo][0]?.llega <= tic) eventos[yo].push(...lados[yo].recibe(JSON.parse(enCamino[yo].shift().texto)));
      if (yo === 1 && tic < atraso) continue;
      cuentas[yo] += ritmo[yo];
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
