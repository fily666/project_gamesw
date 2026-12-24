// © 2026 FilyRincon. Todos los derechos reservados.
// La conexión con Supabase: los datos del proyecto y su librería, que se descarga solo cuando hace falta.
import { SUPABASE } from './config.js';

export const hayConfiguracion = () => /^https?:\/\//.test(SUPABASE.url) && !!SUPABASE.clave;
export const direccion = () => SUPABASE.url.replace(/\/+$/, '');

export async function clienteDeSupabase() {
  const { RealtimeClient } = await import('../../vendor/supabase-realtime.js');
  return new RealtimeClient(`${direccion().replace(/^http/, 'ws')}/realtime/v1`, {
    params: { apikey: SUPABASE.clave }, accessToken: async () => SUPABASE.clave,
  });
}
