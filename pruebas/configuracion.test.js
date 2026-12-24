// © 2026 FilyRincon. Todos los derechos reservados.
// Evita publicar con la clave equivocada: la que llega al navegador la puede leer cualquiera.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { revisa } from '../herramientas/configura.js';

const url = 'https://abcdefgh.supabase.co';
const vieja = role => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.x`;

test('acepta la clave pública, nueva o vieja', () => {
  assert.equal(revisa({ url, clave: 'sb_publishable_abc123' }), '');
  assert.equal(revisa({ url: url + '/', clave: vieja('anon') }), '');
});

test('rechaza las claves secretas y cualquier otra cosa', () => {
  for (const clave of ['sb_secret_abc123', vieja('service_role'), 'micontraseña', 'sb_publishable_']) {
    assert.match(revisa({ url, clave }), /no es la clave pública/, clave);
  }
});

test('avisa si falta un dato o la dirección es otra', () => {
  assert.match(revisa({ url, clave: '' }), /Falta SUPABASE_PUBLISHABLE_KEY/);
  assert.match(revisa({ url: '', clave: 'sb_publishable_abc' }), /Falta SUPABASE_URL/);
  assert.match(revisa({ url: 'postgresql://postgres@db.abc.supabase.co:5432/postgres', clave: 'sb_publishable_abc' }), /debe ser como/);
  assert.equal(revisa({ url: '', clave: '' }), 'vacio');
});

test('la página no depende de otros sitios, para que abra sin internet', () => {
  const lee = ruta => readFileSync(new URL(`../publico/${ruta}`, import.meta.url), 'utf8');
  assert.doesNotMatch(lee('index.html'), /(?:src|href)="(?:https?:)?\/\//);
  for (const hoja of readdirSync(new URL('../publico/estilos/', import.meta.url))) assert.doesNotMatch(lee(`estilos/${hoja}`), /url\(['"]?(?:https?:)?\/\//, hoja);
});
