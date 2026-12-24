// © 2026 FilyRincon. Todos los derechos reservados.
// La lista de amigos y las charlas. Vive mientras la página esté abierta; la verdadera está en Supabase.
const NADA = { amigos: [], piden: [], pedidos: [], bloqueados: [] };

export function crearAmigos(cuenta) {
  let lista = { ...NADA, lista: false };         // `lista` es si ya llegó del servidor
  const oyentes = new Set();
  function pon({ amigos, piden, pedidos, bloqueados }) {
    lista = { amigos, piden, pedidos, bloqueados, lista: true, a: Date.now() };
    for (const oye of oyentes) oye(lista);
    return lista;
  }
  cuenta.escucha(que => { if (que === 'sale' || que === 'sesion') lista = { ...NADA, lista: false }; });

  return {
    get todos() { return lista; },
    de: id => lista.amigos.find(a => a.id === id),
    escucha(oye) { oyentes.add(oye); return () => oyentes.delete(oye); },
    refresca: async () => pon(await cuenta.pide('lm_amigos')),
    /** `que` es 'pide', 'acepta', 'quita', 'bloquea' o 'desbloquea'. */
    hace: async (id, que) => pon(await cuenta.pide('lm_amigo', { otro: id, que })),
    /** Devuelve { ficha, estado }: estado null si todavía no hay nada entre las dos personas. */
    busca: id => cuenta.pide('lm_busca', { otro: id }),
    charla: (id, desde = 0) => cuenta.pide('lm_charla', { otro: id, desde }).then(r => r.mensajes),
    escribe: (id, texto) => cuenta.pide('lm_escribe', { otro: id, texto }).then(r => r.mensaje),
    invita: (id, codigo) => cuenta.pide('lm_escribe', { otro: id, texto: codigo, tipo: 'sala' }).then(r => r.mensaje),
  };
}

/** Se cuenta como en línea a quien dio señales hace poco: el juego avisa cada 40 segundos. */
export const enLinea = ({ hace }) => hace < 75;
