// Los pasos para jugar en dos dispositivos: crear o entrar a una sala, esperar, jugar y volver si se corta.
import { esTactil } from '../entrada/tactil.js';
import * as textos from '../interfaz/textos.js';
import { mantenEncendida } from '../interfaz/pantalla.js';
import { NIVELES } from '../niveles/index.js';
import { partidaEnLinea } from '../partida/en-linea.js';
import { leePerfil } from '../perfil.js';
import { codigoCompleto, limpiaCodigo } from './codigo.js';
import { abreSala, hayConfiguracion } from './sala.js';

/** `muestra` pone un cartel, `usa` cambia la partida que se ve y `alSalir` vuelve al inicio. */
export function crearMenu({ muestra, usa, avisa, alSalir }) {
  let sala = null, partida = null, jugaron = false;

  /** El nombre de la otra persona, o el de su fruta si su juego no lo mandó. */
  const companero = () => sala?.companero || textos.NOMBRES[1 - (sala?.puesto ?? 0)];
  const salir = texto => ({ texto, al: sale, suave: true });

  function abre(error, valor = '') {
    if (!hayConfiguracion()) error = 'sin-configurar';
    muestra({
      ...textos.EN_LINEA, ...error && { texto: textos.ERRORES[error] },
      entrada: { valor, al: entra },
      botones: [{ texto: 'Crear sala', al: () => conecta('') }, salir('Volver')],
    });
  }
  function entra(texto) {
    const codigo = limpiaCodigo(texto);
    if (codigoCompleto(codigo)) conecta(codigo); else abre('corto', texto);
  }

  function conecta(codigo) {
    if (!hayConfiguracion()) return abre();
    cierra();
    muestra({ ...textos.CONECTANDO, botones: [salir('Cancelar')] });
    const esta = sala = abreSala({ codigo, nombre: leePerfil().nombre, avisa: (que, dato) => { if (sala === esta) atiende[que]?.(dato); } });
    const yo = esta.puesto;
    partida = partidaEnLinea({
      nivel: NIVELES[0], yo, manda: esta.manda,
      // Por Supabase se manda menos seguido, para cuidar el cupo de mensajes.
      latido: () => esta.via === 'supabase' ? 12 : 6,
      avisa(que) { if (que === 'juega') jugaron = true; avisa(que); },
    });
    usa(partida);
    mantenEncendida(true);           // si se apaga mientras espera, se cae la sala
  }

  const atiende = {
    codigo(codigo) {
      history.replaceState(null, '', `?sala=${codigo}`);
      if (sala.puesto === 1) muestra({ ...textos.buscando(codigo), botones: [salir('Cancelar')] });
      else muestra({ ...textos.SALA_ABIERTA, codigo, botones: [{ texto: esTactil() ? 'Mandar enlace' : 'Copiar enlace', al: comparte }, salir('Cancelar')] });
    },
    juntas() { muestra({ ...textos.enlazando(companero()), botones: [salir('Salir')] }); },
    lista() {
      if (jugaron) muestra({ ...textos.VOLVIO, botones: [{ texto: 'Seguir', al: () => partida.seguir() }, salir('Salir')] });
      else muestra({ ...textos.listos(sala.puesto, companero(), esTactil()), niveles: n => partida.elige(n), botones: [salir('Salir')] });
    },
    mensaje(m) { partida.recibe(m); },
    caida() {
      partida.detiene();
      muestra({ ...textos.seFue(companero(), sala.codigo), botones: [salir('Salir')] });
    },
    llena() { sala = null; abre('llena'); },
    'sin-red'() { sala = null; abre('sin-red'); },
  };

  async function comparte(boton) {
    const enlace = location.href;
    try {
      if (esTactil() && navigator.share) await navigator.share({ title: 'Limón y Mora', text: `${leePerfil().nombre} te invita a jugar Limón y Mora. Código: ${sala.codigo}`, url: enlace });
      else { await navigator.clipboard.writeText(enlace); boton.textContent = 'Enlace copiado'; }
    } catch (error) {
      if (error.name !== 'AbortError') prompt('Copia este enlace:', enlace);
    }
  }

  function cierra() {
    sala?.sale();
    sala = null; jugaron = false;
    mantenEncendida(false);
  }
  function sale() {
    cierra();
    history.replaceState(null, '', location.pathname);
    alSalir();
  }

  return {
    abre, sale, companero,
    /** Llegó con un enlace ?sala=K7QM. */
    invita(texto) {
      const codigo = limpiaCodigo(texto);
      if (!codigoCompleto(codigo)) return false;
      muestra({ ...textos.invitacion(codigo), botones: [{ texto: 'Entrar', al: () => conecta(codigo) }, salir('Volver')] });
      return true;
    },
  };
}
