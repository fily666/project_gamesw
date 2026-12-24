// © 2026 FilyRincon. Todos los derechos reservados.
// Las piezas del avatar. Un avatar es una pieza por capa: { fruta, gesto, gorro, gafas, fondo, marco }.
// Las que valen 0 las tiene todo el mundo. Los precios se repiten en supabase/instalar.sql, que es el que cobra;
// una prueba revisa que digan lo mismo.
export const CAPAS = {
  fruta: {
    nombre: 'Fruta',
    piezas: {
      limon: ['Limón', 0], mora: ['Mora', 0], naranja: ['Naranja', 0], fresa: ['Fresa', 0],
      sandia: ['Sandía', 150], kiwi: ['Kiwi', 150], pina: ['Piña', 300], aguacate: ['Aguacate', 300],
    },
  },
  gorro: {
    nombre: 'Gorro', opcional: true,
    piezas: {
      gorra: ['Gorra', 0], flor: ['Flor', 80], lana: ['Gorro de lana', 120], chef: ['Chef', 150], fiesta: ['Fiesta', 150],
      audifonos: ['Audífonos', 200], vueltiao: ['Vueltiao', 250], mago: ['Mago', 300], sombrilla: ['Sombrilla', 350], corona: ['Corona', 600],
    },
  },
  gafas: {
    nombre: 'Gafas', opcional: true,
    piezas: { redondas: ['Redondas', 80], sol: ['De sol', 150], corazon: ['Corazones', 200], estrella: ['Estrellas', 250], antifaz: ['Antifaz', 300] },
  },
  gesto: {
    nombre: 'Gesto',
    piezas: { feliz: ['Feliz', 0], guino: ['Guiño', 0], sorpresa: ['Sorpresa', 60], lengua: ['Lengua', 60], enamorado: ['Enamorado', 120], dormido: ['Dormido', 120] },
  },
  fondo: {
    nombre: 'Fondo',
    piezas: {
      coral: ['Coral', 0], menta: ['Menta', 0], cielo: ['Cielo', 0], uva: ['Uva', 0],
      rayas: ['Toldo', 100], rodajas: ['Rodajas', 150], confeti: ['Confeti', 200], noche: ['Noche', 250],
    },
  },
  marco: {
    nombre: 'Marco', opcional: true,
    piezas: { madera: ['Madera', 150], luces: ['Luces', 300], hielo: ['Hielo', 300], dorado: ['Dorado', 500] },
  },
};

export const AVATAR = { fruta: 'limon', gesto: 'feliz', gorro: '', gafas: '', fondo: 'coral', marco: '' };

/** Cualquier cosa que llegue de afuera sale como un avatar completo y con piezas que existen. */
export function avatarBueno(a) {
  const bueno = { ...AVATAR };
  for (const [capa, { piezas, opcional }] of Object.entries(CAPAS)) {
    const pieza = a?.[capa];
    if (typeof pieza === 'string' && (Object.hasOwn(piezas, pieza) || (opcional && pieza === ''))) bueno[capa] = pieza;
  }
  return bueno;
}

export const precio = (capa, pieza) => pieza === '' ? 0 : CAPAS[capa].piezas[pieza][1];
