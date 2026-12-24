// © 2026 FilyRincon. Todos los derechos reservados.
// En línea cada navegador calcula la partida por su cuenta. Estas funciones pueden dar distinto en cada uno.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

test('la física solo usa operaciones que dan lo mismo en todos los navegadores', () => {
  const carpeta = new URL('../publico/src/fisica/', import.meta.url);
  for (const archivo of readdirSync(carpeta)) {
    const codigo = readFileSync(new URL(archivo, carpeta), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
    const usadas = codigo.match(/Math\.\w+|Date\b|performance\b|\*\*/g) ?? [];
    const prohibidas = usadas.filter(u => !/^Math\.(abs|ceil|floor|max|min|sign)$/.test(u));
    assert.deepEqual(prohibidas, [], archivo);
  }
});
