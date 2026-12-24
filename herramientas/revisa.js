// © 2026 FilyRincon. Todos los derechos reservados.
// `npm run revisa` dice si Supabase tiene instalado el supabase/instalar.sql de esta carpeta. Solo pregunta: no cambia nada.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { leeDatos, revisa as problemaDe } from './configura.js';

const ESCRITA = /"version": "([0-9a-f]{8})"/;
export const INSTALAR = readFileSync(new URL('../supabase/instalar.sql', import.meta.url), 'utf8');

/** La versión que dice el archivo y la que debería decir: sale de su contenido, así que cambia con cualquier cambio. */
export const versionEscrita = sql => sql.match(ESCRITA)[1];
/** La firma del comienzo no cuenta: cambiarla no obliga a pegar el archivo otra vez. */
export const versionReal = sql => createHash('sha256').update(sql.replace(/\r\n/g, '\n').replace(/^-- ©.*\n/, '').replace(ESCRITA, '')).digest('hex').slice(0, 8);

/** `llama(funcion, datos)` responde { estado, datos }. Devuelve 'al-dia', 'vieja' o 'sin-cuentas'. */
export async function comoEsta(llama) {
  const { estado, datos } = await llama('lm_version', {});
  if (estado === 200) return datos.version === versionEscrita(INSTALAR) ? 'al-dia' : 'vieja';
  if (estado !== 404) throw new Error(`Supabase respondió ${estado}`);
  // Sin lm_version puede ser una instalación de antes de que existiera, o que nunca se haya instalado.
  return (await llama('lm_yo', { llave: '' })).estado === 404 ? 'sin-cuentas' : 'vieja';
}

const DICE = {
  'al-dia': 'Supabase está al día con supabase/instalar.sql.',
  vieja: 'Supabase tiene una versión anterior. Abre SQL Editor, pega TODO supabase/instalar.sql y toca Run. No se pierde nada de lo guardado.',
  'sin-cuentas': 'Las cuentas no están instaladas. Abre SQL Editor en Supabase, pega TODO supabase/instalar.sql y toca Run.',
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const datos = leeDatos(), problema = problemaDe(datos);
  if (problema) { console.error(problema === 'vacio' ? 'Llena .env con los datos de Supabase.' : problema); process.exit(1); }
  try {
    const como = await comoEsta(async (funcion, cuerpo) => {
      const r = await fetch(`${datos.url.replace(/\/+$/, '')}/rest/v1/rpc/${funcion}`, {
        method: 'POST', signal: AbortSignal.timeout(12000), headers: { apikey: datos.clave, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
      });
      return { estado: r.status, datos: await r.json().catch(() => null) };
    });
    console.log(DICE[como]);
    process.exitCode = como === 'al-dia' ? 0 : 1;
  } catch (error) {
    console.error(`No se pudo preguntar: ${error.message}. Revisa tu internet y que el proyecto de Supabase no esté pausado.`);
    process.exitCode = 1;
  }
}
