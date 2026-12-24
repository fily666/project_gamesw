// © 2026 FilyRincon. Todos los derechos reservados.
// Servidor local mínimo. El navegador no carga módulos de JavaScript desde file://,
// por eso el juego se abre con `npm start` y no con doble clic.
// Con --publicado muestra dist/, tal como queda en internet; con --demo no usa Supabase: trae uno de mentira con cuentas, amigos y salas, y todo se borra al cerrarlo.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL(process.argv.includes('--publicado') ? '../dist' : '../publico', import.meta.url)));
const PUERTO = Number(process.env.PUERTO) || 5173, DEMO = process.argv.includes('--demo');
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

// Los mismos encabezados que pone Vercel, para que un bloqueo de seguridad se note aquí y no al publicar.
const { headers: [{ headers }] } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const ENCABEZADOS = Object.fromEntries(headers.map(({ key, value }) => [key, value]));

async function pagina(pedido, respuesta) {
  try {
    const ruta = decodeURIComponent(new URL(pedido.url, 'http://local').pathname);
    const archivo = resolve(RAIZ, '.' + (ruta === '/' ? '/index.html' : ruta));
    const tipo = TIPOS[extname(archivo)];
    if (!archivo.startsWith(RAIZ + sep) || !tipo) throw new Error('fuera del proyecto');
    // En la demostración, Supabase es esta misma dirección.
    const datos = DEMO && ruta === '/src/en-linea/config.js'
      ? 'export const SUPABASE = { url: globalThis.location.origin, clave: \'demo\' };' : await readFile(archivo);
    respuesta.writeHead(200, { ...ENCABEZADOS, 'Content-Type': tipo, 'Cache-Control': 'no-store' }).end(datos);
  } catch {
    respuesta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No encontrado');
  }
}

try {
  if (DEMO) await (await import('../pruebas/ayudas/supabase-simulado.js')).supabaseSimulado(PUERTO, { cuentas: true, pagina });
  else await new Promise((listo, falla) => createServer(pagina).on('error', falla).listen(PUERTO, '127.0.0.1', listo));
} catch (error) {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`El puerto ${PUERTO} está ocupado. Prueba con otro: PUERTO=5174 npm ${DEMO ? 'run demo' : 'start'}`);
  process.exit(1);
}
console.log(`Salpicón: http://localhost:${PUERTO}`);
if (DEMO) console.log('Es una demostración: las cuentas y los mensajes se borran al cerrarla.');
