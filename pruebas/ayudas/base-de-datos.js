// © 2026 FilyRincon. Todos los derechos reservados.
// Un Postgres de verdad dentro de Node, con lo justo de Supabase para correr supabase/instalar.sql y llamar
// sus funciones igual que las llama el juego desde internet: con el rol `anon` y nada más.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const INSTALAR = readFileSync(new URL('../../supabase/instalar.sql', import.meta.url), 'utf8');
const COMO_SUPABASE = `
  do $$ begin create role anon; exception when duplicate_object then null; end $$;
  do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
  grant usage on schema public to anon, authenticated;
  create schema if not exists realtime;
  create or replace function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language sql as
    $$ select pg_notify('realtime', jsonb_build_object('tema', topic, 'evento', event, 'carga', payload)::text) $$;`;

/** `avisa(tema, evento, carga)` recibe lo que la base manda por Realtime. Con `carpeta`, los datos quedan guardados ahí. */
export async function baseDeDatos({ carpeta, avisa = () => {} } = {}) {
  const db = await PGlite.create({ dataDir: carpeta, extensions: { pgcrypto } });
  await db.exec(COMO_SUPABASE);
  await db.listen('realtime', texto => { const { tema, evento, carga } = JSON.parse(texto); avisa(tema, evento, carga); });
  await db.exec(INSTALAR);

  /** Como POST /rest/v1/rpc/fn. */
  function llama(fn, datos = {}, ip = '10.0.0.1') {
    const nombres = Object.keys(datos);
    if (![fn, ...nombres].every(n => /^[a-z_]+$/.test(n)) || !fn.startsWith('lm_')) throw new Error('no existe');
    const valores = nombres.map(n => datos[n] !== null && typeof datos[n] === 'object' ? JSON.stringify(datos[n]) : datos[n]?.toString() ?? null);
    return db.transaction(async t => {
      await t.query(`select set_config('request.headers', $1, true)`, [JSON.stringify({ 'cf-connecting-ip': ip })]);
      await t.exec('set local role anon');
      const { rows: [fila] } = await t.query(`select public.${fn}(${nombres.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`, valores);
      return fila.r;
    });
  }
  return { db, llama, instala: () => db.exec(INSTALAR), cierra: () => db.close() };
}
