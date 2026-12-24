// © 2026 FilyRincon. Todos los derechos reservados.
// La firma va en todo lo propio y nunca en lo que es de otros, y lo de otros se publica con su licencia.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { sinContacto } from '../herramientas/configura.js';
import { INSTALAR, versionReal } from '../herramientas/revisa.js';

const RAIZ = new URL('../', import.meta.url), FIRMA = '© 2026 FilyRincon. Todos los derechos reservados.';
const lee = ruta => readFileSync(new URL(ruta, RAIZ), 'utf8');
const archivos = carpeta => readdirSync(new URL(carpeta, RAIZ), { recursive: true }).map(a => `${carpeta}${a}`);

test('todo el código propio lleva la firma arriba', () => {
  const propios = ['publico/src/', 'publico/estilos/', 'publico/legal/', 'herramientas/', 'pruebas/', 'supabase/'].flatMap(archivos).filter(a => /\.(js|css|sql|html)$/.test(a));
  assert.ok(propios.length > 100);
  const faltan = [...propios, 'publico/sw.js', 'publico/index.html'].filter(a => !lee(a).split('\n', 2).join('\n').includes(FIRMA));
  assert.deepEqual(faltan, [], `agrega arriba: ${FIRMA}`);
});

test('las piezas de terceros van con su licencia y sin la firma', () => {
  assert.match(lee('publico/vendor/supabase-realtime.js').split('\n', 1)[0], /LICENCIAS\.txt/);
  const licencias = lee('publico/vendor/LICENCIAS.txt');
  for (const parte of ['(c) 2020 Supabase', '(c) 2014 Chris McCord', '(c) Microsoft', 'The above copyright notice and this permission notice']) assert.ok(licencias.includes(parte), parte);
  // Si se actualiza la librería, su licencia y su versión se actualizan también.
  assert.ok(licencias.includes(`@supabase/realtime-js ${JSON.parse(lee('package.json')).devDependencies['@supabase/realtime-js']}`));
  for (const letra of ['figtree', 'shrikhand']) assert.match(lee(`publico/fuentes/OFL-${letra}.txt`), /SIL OPEN FONT LICENSE/);
  for (const ajeno of ['publico/vendor/supabase-realtime.js', 'publico/fuentes/OFL-figtree.txt', 'publico/fuentes/OFL-shrikhand.txt']) assert.ok(!lee(ajeno).includes(FIRMA), ajeno);
});

test('los enlaces de las páginas legales existen', () => {
  for (const pagina of ['publico/index.html', ...['terminos', 'privacidad', 'derechos'].map(p => `publico/legal/${p}.html`)]) {
    for (const [, enlace] of lee(pagina).matchAll(/(?:href|src)="(?!https?:|mailto:|#)([^"]+)"/g)) {
      const [ruta, parte] = enlace.split('#'), destino = new URL(ruta, new URL(pagina, RAIZ));
      assert.ok(existsSync(destino), `${pagina} → ${enlace}`);
      if (parte) assert.ok(readFileSync(destino, 'utf8').includes(`id="${parte}"`), `${pagina} → ${enlace}`);
    }
  }
});

test('no se publica sin decir a dónde escribir', () => {
  assert.equal(sinContacto('escribe a CORREO-DE-CONTACTO'), true);
  assert.equal(sinContacto('escribe a alguien@ejemplo.com'), false);
});

test('la firma no cambia la versión de instalar.sql, pero cualquier otra cosa sí', () => {
  assert.equal(versionReal(INSTALAR), versionReal(INSTALAR.replace(/^.*\n/, '')));
  assert.notEqual(versionReal(INSTALAR), versionReal(INSTALAR + '\nselect 1;'));
});
