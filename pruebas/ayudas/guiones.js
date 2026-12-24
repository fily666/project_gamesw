// © 2026 FilyRincon. Todos los derechos reservados.
// Cómo se gana cada nivel con los tres vasos. 0 es Limón y 1 es Mora.
export const GUIONES = {
  1({ ve, presiona, espera, sostiene, estado }) {
    // Piso 1: cada una camina por su jugo y salta lo demás.
    ve(0, 28.4, [13.4, 20.4, 27]); ve(0, 30.3, [28.6]);
    ve(1, 28.4, [7.5, 20.4, 27]); ve(1, 30.3, [28.6]);
    // Piso 2: relevo de botones y ascensor.
    ve(0, 25.4, [30.2]); ve(1, 13, [30.2]); ve(0, 12, [23.4]);
    ve(1, 7, [11.4]); ve(0, 7);
    sostiene(1, { izq: true });
    presiona(0, { izq: true }, () => estado.frutas.every(f => f.x < 3.4), 'subir al ascensor');
    sostiene(1, {});
    espera(() => estado.ascensores[0].y <= 8, 'esperar el ascensor');
    // Piso 3: la caja cae sobre el botón.
    ve(0, 9.4, [5.4]); ve(0, 10.5, [9.45]);
    presiona(0, { der: true }, () => estado.botones[2], 'empujar la caja al hueco');
    ve(1, 9.4); ve(1, 10.5, [9.45]); ve(1, 14.2);
    ve(0, 10.5, [12.8]); ve(0, 13.7, [11.2]);
    ve(0, 17.3, [14.4]); ve(1, 17.3, [14.4]);
    // Final: jabón, escalones y vasos.
    ve(0, 23.3, [19.4]); ve(0, 26.4, [23.35, 24.3]);
    ve(1, 23.3, [19.4]); ve(1, 29, [23.35, 24.3]);
  },
  2({ ve }) {
    // Se turnan los botones: Limón abre abajo a la derecha, Mora abajo a la izquierda, Limón arriba.
    ve(0, 9, [4.3]);
    ve(1, 19.6, [27.7, 20.6]); ve(1, 17.6, [18.8]); ve(1, 21.5, [17.7]);
    ve(0, 12.4, [11.5]); ve(0, 14.3, [13.2]); ve(0, 4.6, [14.2]);
    ve(0, 1.6, [4.9, 2.7]); ve(0, 6.5, [1.6]);
    ve(1, 27.4); ve(1, 30.4, [27.1, 29.3]); ve(1, 25.5, [30.4]);
    // Arriba: los charcos, la torre y las dos repisas.
    ve(0, 13.5, [9.5]); ve(0, 16, [13.2, 13.4]);
    ve(1, 18.5, [22.4]); ve(1, 16.4, [18.8, 18.6]);
    ve(1, 8.5, [14.4]); ve(0, 23.5, [17.6]);
    ve(1, 11.5); ve(1, 14.9, [12.3, 13.3]);
    ve(0, 20.5); ve(0, 17.1, [19.7, 18.7]);
  },
  3({ ve, presiona, espera, estado }) {
    // La caja de abajo es el escalón de Limón. Mora va por el pasillo y él le abre la persiana.
    presiona(0, { der: true }, () => estado.cajas[0].x > 13.1, 'empujar la primera caja');
    ve(0, 8); ve(0, 9.6, [8.2]); ve(0, 12.8, [11.2]); ve(0, 14.7, [12.9]); ve(0, 22.9);
    ve(1, 11.6, [5.2]); ve(1, 12.8, [11.7]); ve(1, 29.8);
    // La palanca sube el ascensor y las dos se montan.
    ve(0, 29.3, [24.2]); ve(0, 27.6);
    ve(1, 25.2);
    espera(() => estado.ascensores[0].y < 14.3, 'recoger a Limón');
    ve(0, 26);
    espera(() => estado.ascensores[0].y <= 7, 'esperar el ascensor');
    // Limón sostiene la persiana y Mora pasa la segunda caja hasta la repisa.
    ve(1, 28.8); ve(0, 21.9);
    ve(1, 20.6);
    presiona(1, { izq: true }, () => estado.cajas[1].x < 7.85, 'llevar la segunda caja');
    ve(1, 12.7, [9.1]);
    ve(0, 13.4, [19.6]); ve(0, 7.8, [11.6]); ve(0, 2.2, [7.6]);
    ve(1, 7.8, [9.5]); ve(1, 4.8, [7.6]);
  },
  4({ ve, espera, estado }) {
    const llega = (i, y) => espera(() => estado.ascensores[i].y === y, `esperar el ascensor ${i}`);
    // Las calcomanías de abajo a la derecha: cada una salta el jugo de la otra.
    ve(0, 29, [24.4]); ve(0, 11, [27.6]);
    ve(1, 22.6, [18.4]); ve(1, 15.5, [21.6]);
    // Limón sube a Mora y luego ella lo sube a él.
    ve(0, 2, [10.6]); ve(0, 4);
    llega(0, 12);
    ve(1, 18);
    ve(0, 11, [7.5]); llega(0, 18); ve(0, 15.5);
    ve(1, 12.8, [17.5]); llega(0, 12);
    // Se separan: cada una cruza su jugo y sube a la otra.
    ve(0, 7); ve(1, 29.5, [13.6]); ve(0, 4.5);
    llega(2, 8);
    ve(1, 25.8);
    ve(0, 2.2); llega(1, 8);
    // Arriba se cruzan: el vaso de cada una está en la torre del otro lado.
    ve(0, 5.8);
    ve(1, 22.8, [25.3]); ve(1, 18.8, [22.3]); ve(1, 13.2, [18.2]);
    ve(0, 9, [6.6]); ve(0, 13, [9.6]);
    ve(1, 10.6); ve(1, 9, [10.9]); ve(1, 6.4); ve(1, 9, [7.2]);
    ve(0, 18.8, [13.8]); ve(0, 21.5); ve(0, 23, [21.55]);
  },
  5({ ve, presiona, espera, estado }) {
    const llega = (i, y) => espera(() => estado.ascensores[i].y === y, `esperar el ascensor ${i}`);
    ve(1, 27.5);
    // Limón empuja la caja al hueco: cae sobre el botón que le abre a Mora.
    presiona(0, { der: true }, () => estado.botones[1], 'empujar la caja al hueco');
    ve(1, 23.4); ve(1, 9.6, [23.3]);
    ve(1, 6.3, [9.2]); ve(1, 4.2);
    // Se encuentran y se turnan los botones azules.
    ve(0, 6.5, [7.4]); ve(0, 7.5);
    ve(1, 8.8); ve(1, 11.3, [9]); ve(1, 13.6); ve(1, 19.6, [14.3]);
    ve(0, 8.8); ve(0, 11.3, [9]); ve(0, 20);
    // El último ascensor, de a una.
    ve(1, 29.5); ve(0, 25.6, [21.4]); llega(1, 5);
    ve(1, 27.7); ve(0, 27); llega(1, 11); ve(0, 29.5);
    ve(1, 25.6); llega(1, 5);
    ve(0, 14.4, [23.4]); ve(1, 17.2, [23.4]);
  },

  // De aquí en adelante el bot busca solo el camino: a(fruta, x, y) es "llega ahí".
  6({ a, calcos }) {
    calcos(1, 0, 1); a(1, 11.5, 13);
    calcos(0, 2, 3); a(0, 20.5, 13);
    calcos(1, 7); a(1, 20.9, 8);
    calcos(0, 4, 6);
    calcos(1, 5); a(1, 7.4, 8); a(0, 5.1, 8);
  },
  7({ a, calcos, presiona, espera, estado }) {
    a(0, 5.4, 18);
    calcos(1, 4); a(1, 12, 6);
    calcos(0, 0); a(0, 14, 18); calcos(0, 1); a(0, 20.5, 18);
    calcos(1, 5); a(1, 24.2, 6);
    calcos(0, 2); a(0, 30.5, 14); a(0, 25.5, 12);
    calcos(1, 6, 7); a(1, 23.5, 12);
    presiona(1, { izq: true }, () => estado.botones[4], 'empujar la caja al hueco');
    a(1, 4.4, 12); calcos(0, 3); a(0, 2.1, 12);
  },
  8({ a, calcos, espera, estado }) {
    a(0, 10.4, 18); calcos(0, 0); a(0, 26, 18); calcos(0, 1); a(1, 2.4, 18); a(0, 23, 18);
    espera(() => estado.ascensores[0].y === 13, 'subir a Mora');
    calcos(1, 4); a(1, 13.4, 13);
    a(0, 24.6, 13);
    a(1, 14.4, 13); calcos(1, 5); a(1, 25.2, 13); calcos(1, 6); a(1, 21.9, 8); a(0, 22.2, 8);
    calcos(0, 2, 3); a(0, 13, 8); a(1, 20.8, 8);
    a(0, 6, 8); calcos(1, 7); a(1, 4, 8); a(0, 1.8, 8);
  },
  9({ a, calcos, espera, estado }) {
    calcos(0, 0, 1); a(0, 7.5, 18);
    espera(() => estado.ascensores[0].y === 13, 'subir la plataforma');
    calcos(1, 2); a(1, 15, 13); calcos(1, 3);
    a(0, 14.6, 13);
    calcos(1, 4); a(1, 25.4, 18);
    espera(() => estado.ascensores[1].y === 13, 'subir la segunda plataforma');
    calcos(0, 5); a(0, 29.5, 13);
    a(1, 19.5, 18);
    espera(() => estado.ascensores[2].y === 7, 'subir a Limón');
    a(0, 26.7, 7);
    a(1, 27.6, 15); espera(() => estado.ascensores[2].y === 13, 'que baje'); a(1, 29.5, 13);
    a(0, 25.4, 7); espera(() => estado.ascensores[2].y === 7, 'subir a Mora');
    calcos(1, 6); a(1, 7.3, 7); calcos(0, 7); a(0, 5, 7);
  },
  10({ a, calcos }) {
    calcos(0, 0, 1); a(0, 9.4, 8);
    calcos(1, 4, 5); a(1, 22.4, 8);
    calcos(0, 2, 3); a(0, 16, 4);
    calcos(1, 6, 7); a(1, 14.4, 4); a(0, 17.6, 4);
  },
  11({ a, calcos, presiona, espera, estado }) {
    const sube = y => espera(() => estado.ascensores[0].y === y, 'esperar el ascensor');
    calcos(0, 0); calcos(1, 1); a(1, 20.5, 17);
    // Limón mete la caja al ascensor y Mora lo sube.
    a(0, 6.6, 17); presiona(0, { der: true }, () => estado.cajas[0].x > 14.6, 'meter la caja al ascensor');
    a(1, 18.8, 18); sube(13);
    presiona(0, { der: true }, () => estado.cajas[0].x > 23.5, 'dejar la caja sobre el botón');
    calcos(0, 2); a(0, 19.6, 13);
    // Ahora Limón la sube a ella.
    a(1, 11.5, 18); sube(18); a(1, 14.5, 18); a(0, 17.6, 13); sube(13);
    calcos(1, 3); a(1, 12, 13); a(0, 27, 13); calcos(0, 4);
    a(1, 27, 13); calcos(1, 5); a(1, 24, 8);
    presiona(1, { izq: true }, () => estado.cajas[1].x < 16.4, 'dejar la otra caja sobre el botón');
    a(0, 24, 8); calcos(0, 6); a(0, 1.9, 4); calcos(1, 7); a(1, 4.1, 4);
  },
  12({ a, calcos }) {
    a(0, 6.6, 5); a(1, 5.5, 5);
    calcos(1, 1); a(1, 24.4, 5); calcos(0, 0); a(0, 23.4, 5);
    calcos(1, 2); a(1, 22, 18);
    calcos(0, 3, 4); a(0, 9, 11);
    calcos(1, 5, 6); a(1, 10.6, 18);
    a(0, 8, 11); a(1, 5.5, 18);
    calcos(0, 7); a(1, 4.5, 18); a(0, 2.1, 18);
  },
  13({ a, calcos, espera, estado }) {
    const sube = (i, y) => espera(() => estado.ascensores[i].y === y, 'esperar el ascensor');
    calcos(1, 1); a(1, 29.5, 18); calcos(0, 0); a(0, 9, 18); sube(0, 12);
    a(1, 25.5, 12);
    a(0, 11.5, 14); calcos(0, 2); a(0, 2.4, 14);
    calcos(1, 3); a(1, 19.6, 7); calcos(1, 5); a(1, 27, 7); sube(1, 9);
    calcos(0, 4, 6); a(0, 14.7, 5);
    calcos(1, 7); a(1, 17.2, 5);
  },
  14({ a, calcos }) {
    a(0, 6.6, 18); calcos(1, 4, 5); a(1, 20, 12);
    calcos(0, 0, 1); a(0, 16.5, 12);
    // En el cuarto de arriba a la derecha se turnan la puerta tomate.
    a(1, 13.8, 6); calcos(0, 2); a(0, 23.6, 6); calcos(1, 6); a(1, 24.6, 6); a(1, 20.5, 6); a(1, 13.8, 6); a(0, 20.5, 6);
    // Mora baja a sostener la puerta lima y luego Limón le abre desde adentro.
    a(0, 12.6, 6); calcos(1, 7); a(1, 15.9, 18);
    a(0, 9, 6); a(1, 9.6, 6); calcos(0, 3); a(0, 9, 6); a(1, 4.4, 6); a(0, 2, 6);
  },
  15({ a, calcos, presiona, espera, estado }) {
    a(1, 2.5, 18); calcos(0, 0); a(0, 16.6, 18);
    espera(() => estado.ascensores[0].y === 13, 'subir a Mora');
    calcos(1, 4, 5); a(1, 12.5, 12);
    a(0, 24.5, 18); calcos(0, 1); a(0, 15, 13);
    a(1, 17.5, 13); presiona(1, { der: true }, () => estado.botones[3], 'tirar la caja');
    a(1, 24.8, 13); a(1, 17, 8); a(0, 12.4, 8); calcos(0, 2); a(0, 4.6, 8);
    calcos(1, 6); a(1, 26.8, 4); calcos(1, 7); a(1, 25.6, 4);
    a(0, 4.6, 4); calcos(0, 3); a(1, 14.7, 4); a(0, 17.3, 4);
  },
  16({ a, calcos, espera, estado }) {
    const sube = (i, y) => espera(() => estado.ascensores[i].y === y, 'esperar la lancha');
    // Limón alterna los dos botones y Mora va de lancha en lancha.
    calcos(0, 0); a(0, 5, 18); a(1, 12.5, 16); a(0, 3.3, 18); sube(0, 12);
    calcos(1, 4); a(1, 17.5, 12); calcos(1, 5); a(1, 17.5, 12); a(0, 7.3, 18); sube(1, 8);
    calcos(1, 6); a(1, 21.6, 8);
    // Ahora le toca a ella subirlo.
    a(0, 12.5, 16); a(1, 23, 8); sube(0, 12);
    a(0, 17.5, 12); calcos(0, 1); a(0, 17.5, 12); a(1, 28.4, 8); sube(1, 8);
    calcos(0, 2, 3); a(0, 9, 8); calcos(1, 7); a(1, 3.9, 8); a(0, 1.8, 8);
  },
  17({ a, calcos, presiona, estado }) {
    // La caja cae al charco de mora y ella la acomoda; en el de limón es al revés.
    presiona(0, { der: true }, () => estado.cajas[0].y > 18, 'tirar la caja al charco');
    presiona(1, { der: true }, () => estado.cajas[0].x > 15.2, 'acomodar la caja');
    calcos(1, 4); a(1, 24, 18); calcos(0, 0); a(0, 22, 18);
    a(1, 25.5, 13); presiona(1, { izq: true }, () => estado.cajas[1].y > 13, 'tirar la otra caja');
    a(0, 22, 13); presiona(0, { izq: true }, () => estado.cajas[1].x < 15.2, 'acomodar la otra caja');
    calcos(0, 1); a(0, 6, 13); calcos(1, 5); a(1, 6, 13);
    // Mora pasa por el techo de la cabina y le abre desde el otro lado.
    calcos(0, 2); calcos(1, 6, 7); a(1, 26.6, 8);
    a(0, 14.4, 8); a(1, 18.1, 8); a(1, 14.4, 8); calcos(0, 3); a(0, 15.9, 8); a(1, 18.1, 8);
  },
  18({ a, calcos }) {
    calcos(0, 0, 2, 1); a(0, 2.6, 12);
    calcos(1, 4, 6, 5, 7); a(1, 13, 7);
    calcos(0, 3); a(0, 14.8, 7); a(1, 17.2, 7);
  },
  19({ a, calcos }) {
    calcos(0, 0); a(0, 10, 18); calcos(1, 4); a(1, 17.5, 18);
    calcos(1, 6, 5); a(1, 22.4, 13); a(0, 17.5, 18); calcos(0, 3, 1); a(0, 5.5, 13);
    calcos(1, 7); calcos(0, 2);
    // Una pisa el botón de la cueva mientras la otra entra al cuarto de los vasos.
    a(0, 3, 13); a(1, 6, 8); a(0, 1.8, 8); a(1, 3.9, 8);
  },
  20({ a, calcos }) {
    a(0, 5.4, 5); calcos(1, 4, 5); a(1, 15.6, 18);
    calcos(0, 0); a(0, 16.4, 5); calcos(1, 6); a(1, 6, 18);
    calcos(0, 1, 2, 3); a(0, 27.6, 12); calcos(1, 7); a(1, 12.4, 12);
    a(0, 17, 12); a(1, 14.6, 12);
  },
  21({ a, calcos, espera, estado }) {
    const mueve = (i, y) => espera(() => estado.ascensores[i].y === y, 'esperar el tronco');
    calcos(0, 0, 1); a(0, 16.5, 13); mueve(0, 7);
    calcos(1, 4, 5, 6, 7); a(1, 29, 7); mueve(1, 13);
    calcos(0, 2, 3); a(0, 22.5, 13);
    // Al soltar el botón, el tronco vuelve a subir con Limón encima.
    a(1, 27.6, 7); mueve(1, 7);
    a(0, 17, 7); a(1, 14.9, 7);
  },
  22({ a, calcos, presiona, estado }) {
    const caja = () => estado.cajas[0];
    calcos(0, 0); a(0, 5, 6); a(1, 6.6, 6);
    presiona(1, { der: true }, () => caja().x > 17, 'llevar la caja al botón');
    calcos(1, 4); a(0, 15.2, 6); presiona(0, { der: true }, () => caja().y > 11, 'bajar la caja');
    calcos(1, 5, 6); a(1, 11.6, 12); calcos(0, 1);
    a(0, 28.4, 11); presiona(0, { izq: true }, () => caja().x < 13.4, 'cruzar el puente con la caja');
    a(1, 17, 12); calcos(0, 2); a(0, 16, 12); presiona(0, { izq: true }, () => caja().y > 17, 'bajar la caja otra vez');
    calcos(1, 7); a(0, 3.4, 17); a(1, 3.4, 17);
    presiona(0, { der: true }, () => caja().x > 20.6, 'llevar la caja al altar');
    calcos(0, 3); a(1, 29.3, 17); a(0, 27, 17);
  },
  23({ a, calcos, espera, estado }) {
    const sube = (i, y) => espera(() => estado.ascensores[i].y === y, 'esperar el ascensor');
    calcos(0, 0, 1); calcos(1, 4, 5); a(1, 30, 18);
    calcos(0, 2); a(0, 9.4, 13); a(1, 26.5, 18); a(0, 7.8, 13); sube(0, 13);
    calcos(1, 6); a(1, 24.5, 13); a(0, 13.4, 8);
    a(1, 22.5, 13); a(0, 12, 8); sube(1, 8);
    calcos(1, 7); a(1, 17, 5); calcos(0, 3); a(0, 14.7, 5);
  },
  24({ a, calcos, espera, estado }) {
    const sube = (i, y) => espera(() => estado.ascensores[i].y === y, 'esperar que se mueva');
    a(1, 26, 18); sube(0, 13); calcos(0, 0); a(0, 18.6, 13);
    calcos(1, 4, 6, 5); calcos(0, 1);
    a(0, 29.5, 13); a(1, 24, 13); sube(1, 8); calcos(0, 2);
    a(0, 27, 8); sube(1, 8); a(1, 26, 13); sube(1, 13); a(1, 29.5, 13); a(0, 25.6, 8); sube(1, 8);
    a(1, 21, 8); calcos(0, 3); a(0, 20, 4); calcos(1, 7); a(1, 26.4, 4); a(0, 24, 4);
  },
  25({ a, calcos }) {
    calcos(0, 0, 3, 1, 2); a(0, 6.5, 6);
    calcos(1, 4, 7, 5, 6); a(1, 25.5, 6);
    a(1, 17, 18); a(0, 14.7, 18);
  },
  26({ a, calcos, logra, espera, estado }) {
    const sube = (i, y) => espera(() => estado.ascensores[i].y === y, 'esperar el carro');
    const { palancas } = estado;
    const prende = (i, k, x, y) => palancas[k] || logra(i, e => e.palancas[k], `prender la palanca ${k}`, x, y);
    const apaga = (i, k, x, y) => palancas[k] && logra(i, e => !e.palancas[k], `apagar la palanca ${k}`, x, y);
    // El carro de la derecha: Mora sube a Limón y luego él la sube a ella.
    calcos(0, 0); a(0, 29.5, 18); prende(1, 0, 10, 18); sube(0, 12);
    a(0, 26, 12); apaga(1, 0, 10, 18); calcos(1, 4); a(1, 26, 18); sube(0, 18); a(1, 29.5, 18);
    prende(0, 1, 16.5, 12); sube(0, 12); calcos(1, 6);
    // El de la izquierda: lo mismo, pero sin tocar de más la palanca azul.
    calcos(0, 1, 2); apaga(1, 2, 20.5, 12); a(0, 6, 12); sube(1, 12); a(0, 2.5, 12);
    prende(1, 2, 20.5, 12); sube(1, 6); a(0, 6, 6);
    calcos(1, 5); apaga(1, 2, 20.5, 12);
    logra(1, e => !e.palancas[2] && e.frutas[1].suelo && e.frutas[1].x < 7, 'saltar la palanca', 6, 12); sube(1, 12); a(1, 2.5, 12);
    calcos(0, 3); prende(0, 3, 9, 6); sube(1, 6);
    calcos(1, 7); a(1, 29, 6); a(0, 26.6, 6);
  },
  27({ a, calcos, presiona, estado }) {
    calcos(0, 0); presiona(1, { der: true }, () => estado.cajas[0].y > 13, 'tirar la caja al vagón');
    calcos(1, 4, 5); a(0, 12.6, 18); a(1, 15.3, 12); calcos(0, 1);
    a(1, 19.6, 12); calcos(0, 2); a(0, 15.4, 12);
    calcos(1, 6, 7); a(1, 28, 18); calcos(0, 3); a(0, 26.5, 12);
    a(1, 30, 12); a(0, 28, 12);
  },
  28({ a, calcos }) {
    calcos(0, 0); a(0, 5, 14); calcos(1, 4, 5); a(1, 10.4, 14);
    calcos(0, 1); a(0, 12.6, 14); a(1, 12.4, 9); a(0, 19.6, 9);
    calcos(0, 2, 3); a(0, 26, 5); calcos(1, 6, 7); a(1, 20.4, 5);
    a(0, 17, 5); a(1, 14.7, 5);
  },
  29({ a, calcos, logra, presiona, espera, estado }) {
    a(0, 5.4, 18); calcos(1, 4); a(1, 27.8, 11);
    presiona(1, { izq: true }, () => estado.cajas[1].y > 11, 'tirar la caja de Mora');
    calcos(1, 5); a(1, 20.6, 11); calcos(0, 0); a(0, 4.2, 11);
    presiona(0, { der: true }, () => estado.cajas[0].y > 11, 'tirar la caja de Limón');
    calcos(0, 1); a(0, 15, 18); a(1, 17, 18);        // al pasar hacia el cohete la palanca queda apagada
    // Sale a prender la palanca y vuelve por encima de ella antes de que despegue.
    logra(0, e => e.palancas[0] && e.frutas[0].suelo && Math.abs(e.frutas[0].x - 14.9) < .5 && Math.abs(e.frutas[0].vx) < 2 && e.frutas[0].y === e.ascensores[0].y,
      'prender la palanca y montarse', 14.9, 18);
    espera(() => estado.ascensores[0].y === 5, 'despegar');
    calcos(0, 3); a(0, 3.4, 5); calcos(1, 7); a(1, 28.6, 5);
  },
  30({ a, calcos, presiona, espera, estado }) {
    const sube = y => espera(() => estado.ascensores[0].y === y, 'esperar el ascensor');
    presiona(0, { der: true }, () => estado.cajas[0].y > 18, 'tirar la caja al charco');
    presiona(1, { der: true }, () => estado.cajas[0].x > 12.6, 'acomodar la caja');
    calcos(1, 4); a(1, 18.6, 18); calcos(0, 0); a(0, 23.6, 18); calcos(0, 1); a(0, 23.6, 18); a(1, 22.4, 18);
    a(0, 29.5, 18); a(1, 26, 18); sube(13);
    a(0, 24.6, 13); a(1, 27.4, 18); sube(18); a(1, 29.5, 18); a(0, 26, 13); sube(13); calcos(1, 5); a(1, 25, 13);
    // La carrera: quien pasa la puerta le abre a la otra.
    calcos(0, 2); a(0, 22.8, 13); a(0, 11, 13); a(1, 9, 13);
    a(0, 7, 13); calcos(1, 6); a(1, 6, 8); calcos(0, 3); a(0, 8.6, 8);
    calcos(1, 7); a(1, 18.6, 4); a(0, 24.4, 4); a(1, 26.8, 4);
  },
};
