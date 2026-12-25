// © 2026 FilyRincon. Todos los derechos reservados.
// La conexión con Supabase: los datos del proyecto y su librería, que se descarga solo cuando hace falta.
import { SUPABASE } from './config.js';

export const hayConfiguracion = () => /^https?:\/\//.test(SUPABASE.url) && !!SUPABASE.clave;
export const direccion = () => SUPABASE.url.replace(/\/+$/, '');

/** Si la descarga falla, el navegador recuerda la falla y no vuelve a pedir esa dirección: al reintentar se le cambia un poco. */
let fallas = 0;
const trae = () => fallas ? import(new URL(`vendor/supabase-realtime.js?${fallas}`, document.baseURI).href) : import('../../vendor/supabase-realtime.js');

export async function clienteDeSupabase() {
  const { RealtimeClient } = await trae().catch(falla => { fallas++; throw falla; });
  return new RealtimeClient(`${direccion().replace(/^http/, 'ws')}/realtime/v1`, {
    params: { apikey: SUPABASE.clave }, accessToken: async () => SUPABASE.clave,
  });
}
