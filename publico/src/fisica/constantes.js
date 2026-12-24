// © 2026 FilyRincon. Todos los derechos reservados.
// Unidades: casillas y segundos. Los números de movimiento salen de ../logica-del-juego.md.
export const DT = 1 / 60;

export const GRAVEDAD = 26;
export const CAIDA_MAX = 18;
export const SALTO = 13;            // sube unas 3,1 casillas
export const VELOCIDAD = 7;
export const ACELERACION = 21.4;
export const GIRO = 3;              // multiplica la aceleración al cambiar de sentido
// Lo que queda de la velocidad en cada paso al soltar las teclas: Math.exp(-8.8 * DT). Va escrito porque
// Math.exp puede variar en el último decimal entre navegadores, y en línea los dos deben calcular lo mismo.
export const FRENO = 0.8635817900415641;

export const MARGEN_BORDE = .08;    // aún puede saltar justo después de dejar el piso
export const MARGEN_SALTO = .1;     // guarda el salto pedido justo antes de tocar el piso

export const FRUTA = { medio: .4, alto: 1.35 };
export const CAJA = { medio: .8, alto: 1.6, empuje: 3.2 };

export const HONDURA_CHARCO = .3;
export const HONDURA_ASCENSOR = .5;
export const ESCALON = HONDURA_CHARCO + .1;   // desnivel que se sube caminando

export const PERSIANA = { medio: .25, minimo: .35, sube: 4, baja: 10 };
export const ASCENSOR = { grosor: .5, velocidad: 2.4, aviso: .9, retroceso: .8 };
export const REBOTE = 18.6;         // la gelatina lanza unas 6,5 casillas hacia arriba
export const VIENTO = { empuje: 62, maxima: 7.5 };
export const LLENAR_VASO = .85;

// Lo que se mueve solo en los recorridos: ver moviles.js.
export const MOSCA = { medio: .3, alto: .3 };
export const GALLETA = { aguanta: .75, vuelve: 3.2 };   // segundos desde que alguien la pisa
export const SUSTO = .9;            // lo que se detiene el mundo cuando alguien cae, antes de volver al inicio del tramo
export const VIAJE = { rapidez: 24, minimo: 1.3, maximo: 2.8, arco: 3 };   // por el pitillo, de un tramo al otro
