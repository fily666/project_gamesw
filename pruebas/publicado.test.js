// © 2026 FilyRincon. Todos los derechos reservados.
// Lo que sale a internet: nada de más, nada secreto, y el mismo juego que se prueba aquí.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { arma, limpiaPagina } from '../herramientas/arma.js';
import { leePartida } from './ayudas/partidas.js';

const RAIZ = new URL('../', import.meta.url);
const { headers: [{ source, headers }], outputDirectory } = JSON.parse(readFileSync(new URL('vercel.json', RAIZ), 'utf8'));
const encabezado = nombre => headers.find(h => h.key === nombre)?.value ?? '';

describe('lo que se publica', () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'salpicon-')), lee = a => readFileSync(join(carpeta, a), 'utf8');
  let archivos = [];
  before(async () => {
    await arma(carpeta, { url: 'https://abcdefgh.supabase.co' });
    archivos = readdirSync(carpeta, { recursive: true, withFileTypes: true }).filter(a => a.isFile()).map(a => join(a.parentPath, a.name).slice(carpeta.length + 1).replaceAll('\\', '/'));
  });
  after(() => rmSync(carpeta, { recursive: true, force: true }));

  test('el código va en un solo archivo, sin la carpeta de trabajo ni mapas para reconstruirla', () => {
    assert.deepEqual(archivos.filter(a => a.startsWith('src/')).sort(), ['src/main.js', 'src/sin-servidor.js']);
    assert.deepEqual(archivos.filter(a => !['.html', '.css', '.js', '.png', '.svg', '.woff2', '.txt', '.webmanifest'].includes(extname(a))), []);
    for (const a of archivos.filter(a => /\.(js|css|html)$/.test(a))) assert.doesNotMatch(lee(a), /sourceMappingURL/, a);
  });
  test('no lleva claves secretas ni notas del código, y conserva las firmas', () => {
    for (const a of archivos.filter(a => /\.(js|css|html|webmanifest)$/.test(a))) assert.doesNotMatch(lee(a), /sb_secret_|service_role|postgres(ql)?:\/\/|BEGIN [A-Z ]*PRIVATE KEY/, a);
    for (const a of archivos.filter(a => /\.(js|css|html)$/.test(a) && !a.startsWith('vendor/'))) {
      const texto = lee(a);
      assert.ok(texto.slice(0, 120).includes('© 2026 FilyRincon'), a);
      assert.ok((texto.match(a.endsWith('.html') ? /<!--/g : /\/\*/g) ?? []).length === 1, `${a}: solo queda el comentario de la firma`);
    }
    assert.match(lee('vendor/supabase-realtime.js').split('\n', 1)[0], /LICENCIAS\.txt/);
    assert.ok(archivos.includes('vendor/LICENCIAS.txt'));
  });
  test('cada página encuentra lo que pide, y la librería está donde main.js la busca', () => {
    for (const pagina of archivos.filter(a => a.endsWith('.html'))) for (const [, enlace] of lee(pagina).matchAll(/(?:href|src)="(?!https?:|mailto:|#)([^"]+)"/g)) {
      assert.ok(existsSync(new URL(enlace.split('#')[0], pathToFileURL(join(carpeta, pagina)))), `${pagina} → ${enlace}`);
    }
    const [, libreria] = lee('src/main.js').match(/import\("([^"]+)"\)/);
    assert.ok(existsSync(join(carpeta, 'src', libreria)), libreria);
  });
  test('la portada solo se conecta con su proyecto de Supabase', () => {
    assert.ok(lee('index.html').includes('content="connect-src \'self\' https://abcdefgh.supabase.co wss://abcdefgh.supabase.co"'));
    assert.ok(limpiaPagina('<meta charset="utf-8">').includes('connect-src \'self\'"'));
  });
});

test('comprimido, el juego da exactamente lo mismo', async () => {
  const contenido = `export { crearMundo, paso } from './fisica/mundo.js'; export { NIVELES, PISTAS } from './niveles/index.js';`;
  const { outputFiles: [{ text }] } = await build({
    stdin: { contents: contenido, resolveDir: fileURLToPath(new URL('publico/src', RAIZ)) }, bundle: true, minify: true, format: 'esm', target: 'es2022', write: false,
  });
  const chico = await import(`data:text/javascript;base64,${Buffer.from(text).toString('base64')}`);
  const normal = { ...await import('../publico/src/fisica/mundo.js'), ...await import('../publico/src/niveles/index.js') };
  const juega = ({ crearMundo, paso }, nivel, teclas) => {
    const mundo = crearMundo(nivel);
    mundo.estado.fase = 'juega';
    for (let n = 0; n < teclas[0].length; n++) paso(mundo, teclas.map(t => t[n]));
    return mundo.estado;
  };
  for (const [lista, k, archivo] of [['NIVELES', 0, 'nivel-1'], ['NIVELES', 14, 'nivel-15'], ['NIVELES', 29, 'nivel-30'], ['PISTAS', 7, 'pista-8']]) {
    const { teclas } = leePartida(archivo), bien = juega(normal, normal[lista][k], teclas);
    assert.equal(bien.fase, 'gana', archivo);
    assert.deepEqual(juega(chico, chico[lista][k], teclas), bien, archivo);
  }
});

test('Vercel publica solo dist/, y sus encabezados no dejan copiar ni enmarcar el juego desde otro sitio', () => {
  assert.equal(outputDirectory, 'dist');
  assert.equal(source, '/(.*)');
  const politica = encabezado('Content-Security-Policy');
  for (const regla of ["default-src 'self'", "script-src 'self'", "style-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"]) assert.ok(politica.includes(regla), regla);
  assert.doesNotMatch(politica, /unsafe|\*(?!\.supabase\.co)/);
  assert.equal(encabezado('X-Frame-Options'), 'DENY');
  assert.equal(encabezado('X-Content-Type-Options'), 'nosniff');
  assert.equal(encabezado('Cross-Origin-Resource-Policy'), 'same-origin');
  assert.match(encabezado('Access-Control-Allow-Origin'), /^https:\/\/[\w.-]+$/);
});

test('nada depende de código o estilos escritos dentro de la página, que la política bloquea', () => {
  for (const a of ['index.html', 'legal/terminos.html', 'legal/privacidad.html', 'legal/derechos.html']) {
    assert.doesNotMatch(readFileSync(new URL(`publico/${a}`, RAIZ), 'utf8'), /\sstyle="|\son\w+="|<style|<script(?![^>]*\ssrc=)|javascript:/, a);
  }
});
