// © 2026 FilyRincon. Todos los derechos reservados.
// Conexión directa entre los dos navegadores (WebRTC). Más rápida, y no gasta mensajes de Supabase.
// Supabase solo lleva la presentación: una oferta de ida y una respuesta de vuelta.

// Le dicen a cada dispositivo cuál es su dirección en internet. No ven la partida.
const AYUDANTES = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const BUSCANDO = 1500;      // ms que se espera a reunir direcciones antes de mandar lo que haya

export const hayDirecto = () => typeof RTCPeerConnection === 'function';

/** `manda` lleva la presentación. Devuelve { recibe, envia, cierra }. */
export function crearDirecto({ inicia, manda, alAbrir, alMensaje, alCaer }) {
  const par = new RTCPeerConnection({ iceServers: AYUDANTES });
  let canal = null, cerrado = false;

  function cierra() {
    cerrado = true;
    try { canal?.close(); par.close(); } catch { /* ya estaba cerrado */ }
  }
  function cae() { if (!cerrado) { cierra(); alCaer(); } }

  function usa(c) {
    canal = c;
    canal.onopen = () => { if (!cerrado) alAbrir(); };
    canal.onclose = cae;
    canal.onmessage = ({ data }) => { if (!cerrado) alMensaje(data); };
  }
  par.onconnectionstatechange = () => { if (par.connectionState === 'failed') cae(); };

  async function presenta(descripcion) {
    await par.setLocalDescription(descripcion);
    if (par.iceGatheringState !== 'complete') {
      await new Promise(listo => {
        setTimeout(listo, BUSCANDO);
        par.onicegatheringstatechange = () => { if (par.iceGatheringState === 'complete') listo(); };
      });
    }
    if (!cerrado) manda({ tipo: par.localDescription.type, sdp: par.localDescription.sdp });
  }

  if (inicia) {
    usa(par.createDataChannel('juego'));
    par.createOffer().then(presenta).catch(cae);
  } else {
    par.ondatachannel = e => usa(e.channel);
  }

  return {
    cierra,
    envia(texto) { if (canal?.readyState === 'open') canal.send(texto); },
    async recibe({ tipo, sdp }) {
      try {
        await par.setRemoteDescription({ type: tipo, sdp });
        if (tipo === 'offer') await presenta(await par.createAnswer());
      } catch { cae(); }
    },
  };
}
