// © 2026 FilyRincon. Todos los derechos reservados.
// Un Supabase de mentira, con lo justo para probar sin cuenta ni internet. Realtime: entrar a un canal, lista de
// presentes y mensajes, en el mismo formato que la librería oficial. Con `cuentas`, también una base de datos de verdad
// con supabase/instalar.sql, que se llama igual: POST /rest/v1/rpc/lm_...
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';

/** `pagina(pedido, respuesta)` atiende lo que no es de Supabase, para que `npm run demo` use un solo puerto. */
export async function supabaseSimulado(puerto = 0, { cuentas = false, pagina = noHay } = {}) {
  const canales = new Map();                                   // tema → Map(conexión → { clave, datos, ref })
  const base = cuentas && await (await import('./base-de-datos.js')).baseDeDatos({
    avisa: (tema, evento, carga) => aTodos(`realtime:${tema}`, 'broadcast', { type: 'broadcast', event: evento, payload: carga }),
  });
  const web = createServer(async (pedido, respuesta) => {
    const [, funcion] = pedido.url.match(/^\/rest\/v1\/rpc\/(\w+)$/) ?? [];
    if (!funcion) return pagina(pedido, respuesta);
    respuesta.setHeader('Access-Control-Allow-Origin', '*');
    respuesta.setHeader('Access-Control-Allow-Headers', '*');
    respuesta.setHeader('Content-Type', 'application/json');
    if (pedido.method === 'OPTIONS') return respuesta.end();
    if (!base) { respuesta.statusCode = 404; return respuesta.end('{"code":"PGRST202"}'); }
    let cuerpo = '';
    for await (const parte of pedido) cuerpo += parte;
    try { respuesta.end(JSON.stringify(await base.llama(funcion, JSON.parse(cuerpo)))); } catch (error) {
      respuesta.statusCode = 400;
      respuesta.end(JSON.stringify({ message: error.message }));
    }
  });
  const servidor = new WebSocketServer({ server: web });
  const cuenta = { mensajes: 0 };

  const estado = tema => {
    const lista = {};
    for (const { clave, datos, ref } of canales.get(tema)?.values() ?? []) {
      if (datos) (lista[clave] ??= { metas: [] }).metas.push({ phx_ref: ref, ...datos });
    }
    return lista;
  };
  const manda = (ws, ...trama) => ws.send(JSON.stringify(trama));
  const aTodos = (tema, evento, datos) => { for (const ws of canales.get(tema)?.keys() ?? []) manda(ws, null, null, tema, evento, datos); };
  const unMeta = p => ({ [p.clave]: { metas: [{ phx_ref: p.ref, ...p.datos }] } });

  function sale(ws, tema) {
    const p = canales.get(tema)?.get(ws);
    canales.get(tema)?.delete(ws);
    if (p?.datos) aTodos(tema, 'presence_diff', { joins: {}, leaves: unMeta(p) });
  }

  servidor.on('connection', ws => {
    ws.on('message', (bruto, binario) => {
      if (binario) return reparte(ws, bruto);
      const [juntaRef, ref, tema, evento, datos] = JSON.parse(bruto);
      const responde = (status = 'ok', response = {}) => manda(ws, juntaRef, ref, tema, 'phx_reply', { status, response });
      if (evento === 'phx_join') {
        if (!canales.has(tema)) canales.set(tema, new Map());
        canales.get(tema).set(ws, { clave: datos.config.presence.key || randomUUID() });
        responde('ok', { postgres_changes: [] });
        manda(ws, null, null, tema, 'presence_state', estado(tema));
      } else if (evento === 'presence') {
        const p = canales.get(tema).get(ws), antes = p.datos && unMeta(p);
        p.ref = randomUUID(); p.datos = datos.payload;
        responde();
        aTodos(tema, 'presence_diff', { joins: unMeta(p), leaves: antes ?? {} });
      } else if (evento === 'phx_leave') { sale(ws, tema); responde(); } else responde();
    });
    ws.on('close', () => { for (const tema of canales.keys()) sale(ws, tema); });
  });

  /** Los mensajes viajan en binario: tipo 3 al mandar y tipo 4 al recibir. */
  function reparte(ws, bruto) {
    const [, junta, ref, tema, evento, meta] = bruto;
    let i = 7 + junta + ref;
    const nombreTema = bruto.subarray(i, i += tema), nombreEvento = bruto.subarray(i, i += evento);
    const carga = bruto.subarray(i + meta);
    const trama = Buffer.concat([Buffer.from([4, tema, evento, 0, bruto[6]]), nombreTema, nombreEvento, carga]);
    for (const otro of canales.get(nombreTema.toString())?.keys() ?? []) if (otro !== ws) { otro.send(trama); cuenta.mensajes += 2; }
  }

  return new Promise((listo, falla) => web.on('error', falla).listen(puerto, '127.0.0.1', () => listo({
    url: `http://127.0.0.1:${web.address().port}`, cuenta, base,
    /** Corta todas las conexiones, como si se fuera internet. */
    corta() { for (const ws of servidor.clients) ws.terminate(); },
    cierra() { for (const ws of servidor.clients) ws.terminate(); servidor.close(); web.close(); return base && base.cierra(); },
  })));
}

const noHay = (_, respuesta) => respuesta.writeHead(404).end();
