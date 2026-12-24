// © 2026 FilyRincon. Todos los derechos reservados.
// Mantiene la cuenta al día: avisa que la persona sigue ahí, manda lo pendiente y oye la campana de los mensajes.
import { clienteDeSupabase } from '../en-linea/cliente.js';

const CADA = 40000;
const VIEJO = 600000;          // ms desde los que se vuelve a pedir todo: el regalo y las misiones cambian de un día a otro

/** `alAviso(que)` se llama cuando llega algo: 'texto', 'sala' o 'amigos'. */
export function crearPulso({ cuenta, alAviso, creaCliente = clienteDeSupabase }) {
  let cliente = null, canal = null, buzon = '', quiere = false;

  async function late() {
    if (!cuenta.activa || document.hidden) return;
    cuenta.envia();
    try { await (Date.now() - (cuenta.yo.a ?? 0) > VIEJO ? cuenta.refresca() : cuenta.late()); } catch { /* sin internet: se intenta en la próxima */ }
  }
  /** Solo hay campana en el inicio. Durante la partida no se gasta otra conexión. */
  async function acomoda() {
    const toca = quiere && !document.hidden && cuenta.activa ? cuenta.yo.buzon : '';
    if (toca === buzon) return;
    buzon = toca;
    canal?.unsubscribe(); cliente?.disconnect();
    canal = cliente = null;
    if (!toca) return;
    try {
      const nuevo = await creaCliente();
      if (buzon !== toca) return;
      cliente = nuevo;
      canal = nuevo.channel(`buzon:${toca}`);
      canal.on('broadcast', { event: 'aviso' }, async ({ payload }) => { await late(); alAviso(payload?.que); });
      canal.subscribe();
    } catch { buzon = ''; }
  }

  setInterval(() => { late(); acomoda(); }, CADA);
  document.addEventListener('visibilitychange', () => { acomoda(); late(); });
  addEventListener('online', late);
  cuenta.escucha(que => { if (que !== 'late') acomoda(); });
  return { late, escucha(si) { quiere = si; acomoda(); } };
}
