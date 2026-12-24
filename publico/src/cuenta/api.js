// © 2026 FilyRincon. Todos los derechos reservados.
// Llama las funciones lm_... de supabase/instalar.sql. Responden siempre un objeto; si algo sale mal lanza una Falla.
import { SUPABASE } from '../en-linea/config.js';
import { direccion, hayConfiguracion } from '../en-linea/cliente.js';

const PLAZO = 12000;

/** `codigo` es el de la base ('sesion', 'sin-monedas'…), 'sin-red' o 'sin-cuentas' si falta correr el SQL. */
export class Falla extends Error {
  constructor(codigo) { super(codigo); this.codigo = codigo; }
}

export async function llama(funcion, datos = {}) {
  if (!hayConfiguracion()) throw new Falla('sin-cuentas');
  let respuesta, hay;
  try {
    respuesta = await fetch(`${direccion()}/rest/v1/rpc/${funcion}`, {
      method: 'POST', signal: AbortSignal.timeout(PLAZO),
      headers: { apikey: SUPABASE.clave, 'Content-Type': 'application/json' }, body: JSON.stringify(datos),
    });
    hay = await respuesta.json();
  } catch { throw new Falla('sin-red'); }
  if (respuesta.status === 404 || hay?.code === 'PGRST202') throw new Falla('sin-cuentas');
  if (!respuesta.ok || !hay) throw new Falla('sin-red');
  if (hay.error) throw new Falla(hay.error);
  return hay;
}
