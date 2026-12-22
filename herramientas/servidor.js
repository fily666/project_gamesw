// Servidor local mínimo. El navegador no carga módulos de JavaScript desde file://,
// por eso el juego se abre con `npm start` y no con doble clic.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PUERTO = Number(process.env.PUERTO) || 5173;
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

const servidor = createServer(async (pedido, respuesta) => {
  try {
    const ruta = decodeURIComponent(new URL(pedido.url, 'http://local').pathname);
    const archivo = resolve(RAIZ, '.' + (ruta === '/' ? '/index.html' : ruta));
    const tipo = TIPOS[extname(archivo)];
    if (!archivo.startsWith(RAIZ + sep) || !tipo) throw new Error('fuera del proyecto');
    const datos = await readFile(archivo);
    respuesta.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-store' }).end(datos);
  } catch {
    respuesta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No encontrado');
  }
});

servidor.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`El puerto ${PUERTO} está ocupado. Prueba con otro: PUERTO=5174 npm start`);
  process.exit(1);
});
servidor.listen(PUERTO, '127.0.0.1', () => console.log(`Limón y Mora: http://localhost:${PUERTO}`));
