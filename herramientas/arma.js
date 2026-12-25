// © 2026 FilyRincon. Todos los derechos reservados.
// `npm run arma` deja en dist/ lo que se publica: el código de publico/ en un solo archivo, comprimido y sin comentarios. Aparte van solo
// las rutas de los bots, que se descargan al jugar con uno.
// Solo pasa lo que se nombra aquí. Un archivo de otro tipo detiene todo, para que nada se publique por descuido.
import { build, transform } from 'esbuild';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configura, leeDatos } from './configura.js';

const ORIGEN = fileURLToPath(new URL('../publico', import.meta.url));
export const DESTINO = fileURLToPath(new URL('../dist', import.meta.url));
const FIRMA = '/*! © 2026 FilyRincon. Todos los derechos reservados. */';
const TAL_CUAL = ['.png', '.svg', '.woff2', '.txt', '.webmanifest'];
const COMUN = { minify: true, charset: 'utf8', target: 'es2022', legalComments: 'inline' };

/** Lo de src/ que no va dentro de main.js, y dónde queda en dist/. Si alguno falta, no se publica nada. */
const SUELTOS = { 'src/sin-servidor.js': 'src/sin-servidor.js', 'src/bot/rutas-datos.js': 'src/rutas-datos.js' };
/**
 * Lo que main.js descarga solo cuando hace falta. La librería de Supabase, al jugar en línea, y conserva la licencia de sus autores.
 * Las rutas de los bots, al jugar con uno: pesan casi tanto como el juego.
 */
export const APARTE = {
  name: 'aparte',
  setup(b) {
    b.onResolve({ filter: /\/vendor\/[\w-]+\.js$/ }, ({ path }) => ({ path: `../vendor/${path.split('/').at(-1)}`, external: true }));
    b.onResolve({ filter: /\/rutas-datos\.js$/ }, ({ kind }) => kind === 'dynamic-import' ? { path: './rutas-datos.js', external: true }
      : { errors: [{ text: 'rutas-datos.js solo se pide con import(): si no, se descargaría siempre, aunque nadie juegue con un bot.' }] });
  },
};

/** Sin comentarios ni sangría. La portada solo se puede conectar con tu proyecto de Supabase, no con cualquiera. */
export function limpiaPagina(html, url = '') {
  const suyo = url.replace(/\/+$/, ''), permiso = ["'self'", ...suyo ? [suyo, suyo.replace(/^http/, 'ws')] : []].join(' ');
  return html.replace(/<!--(?! ©)[\s\S]*?-->/g, '').replace(/\n\s*/g, '\n')
    .replace('<meta charset="utf-8">', todo => `${todo}\n<meta http-equiv="Content-Security-Policy" content="connect-src ${permiso}">`);
}

export async function arma(destino = DESTINO, { url } = leeDatos()) {
  await rm(destino, { recursive: true, force: true });
  await build({
    ...COMUN, entryPoints: [join(ORIGEN, 'src/main.js')], outfile: join(destino, 'src/main.js'),
    bundle: true, format: 'esm', plugins: [APARTE], banner: { js: FIRMA }, logLevel: 'warning',
  });
  const archivos = (await readdir(ORIGEN, { recursive: true, withFileTypes: true })).filter(a => a.isFile() && !a.name.startsWith('.'))
    .map(a => join(a.parentPath, a.name).slice(ORIGEN.length + 1).split(sep).join('/'))
    .filter(a => !a.startsWith('src/')).concat(Object.keys(SUELTOS));                // el resto de src/ ya va dentro de main.js
  for (const a of archivos) {
    const desde = join(ORIGEN, a), hasta = join(destino, SUELTOS[a] ?? a), tipo = extname(a);
    await mkdir(dirname(hasta), { recursive: true });
    if (TAL_CUAL.includes(tipo) || a.startsWith('vendor/')) await copyFile(desde, hasta);
    else if (tipo === '.html') await writeFile(hasta, limpiaPagina(await readFile(desde, 'utf8'), url));
    else if (tipo === '.js' || tipo === '.css') await writeFile(hasta, `${FIRMA}\n${(await transform(await readFile(desde, 'utf8'), { ...COMUN, loader: tipo.slice(1) })).code}`);
    else throw new Error(`No sé si publico/${a} se puede publicar. Si sí, agrega su tipo en herramientas/arma.js.`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  configura();
  await arma();
  console.log('Listo: lo que se publica quedó en dist/.');
}
