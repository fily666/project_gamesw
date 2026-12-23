// Pasa los datos de Supabase del archivo .env a publico/src/en-linea/config.js, porque el navegador
// no puede leer .env. Corre solo con npm start, npm test y al publicar. En Vercel no hay .env:
// los datos salen de sus variables de entorno.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DESTINO = new URL('../publico/src/en-linea/config.js', import.meta.url);

/** Devuelve qué está mal, o '' si todo está bien. Lo que pasa por aquí lo podrá leer cualquiera. */
export function revisa({ url, clave }) {
  if (!url && !clave) return 'vacio';
  if (!url) return 'Falta SUPABASE_URL.';
  if (!clave) return 'Falta SUPABASE_PUBLISHABLE_KEY.';
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) return 'SUPABASE_URL debe ser como https://xxxxxxxx.supabase.co';
  if (!esPublica(clave)) return 'SUPABASE_PUBLISHABLE_KEY no es la clave pública. Usa la que empieza por sb_publishable_';
  return '';
}

function esPublica(clave) {
  if (clave.startsWith('sb_')) return /^sb_publishable_\w/.test(clave);
  // Las claves viejas son un JWT que dice su rol adentro.
  try { return JSON.parse(Buffer.from(clave.split('.')[1], 'base64url')).role === 'anon'; } catch { return false; }
}

function configura() {
  try { process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url))); } catch { /* sin .env: se usan las variables que haya */ }
  // Supabase muestra estos nombres con NEXT_PUBLIC_ adelante: sirven de las dos formas.
  const dato = nombre => (process.env[nombre] || process.env[`NEXT_PUBLIC_${nombre}`] || '').trim();
  const datos = { url: dato('SUPABASE_URL'), clave: dato('SUPABASE_PUBLISHABLE_KEY') };
  const problema = revisa(datos);
  if (problema && problema !== 'vacio') { console.error(`Revisa ${process.env.VERCEL ? 'las variables de Vercel' : '.env'}: ${problema}`); process.exit(1); }
  if (problema) {
    const aviso = process.env.VERCEL
      ? 'Faltan SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY. Agrégalas en Vercel, en Environment Variables, y vuelve a desplegar.'
      : 'Supabase sin configurar: llena .env para jugar en dos dispositivos.';
    // Publicar así dejaría el juego a medias sin que nadie se dé cuenta.
    if (process.env.VERCEL || process.argv.includes('--exige')) { console.error(aviso); process.exit(1); }
    console.warn(aviso);
  }
  writeFileSync(DESTINO, `// Generado por herramientas/configura.js desde .env. No lo edites aquí: se vuelve a escribir.\nexport const SUPABASE = ${JSON.stringify(datos, null, 2)};\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) configura();
