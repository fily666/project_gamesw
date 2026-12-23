// Cómo se gana cada nivel con los tres vasos. 0 es Limón y 1 es Mora.
export const GUIONES = {
  1({ ve, presiona, espera, mandos, estado, frutas }) {
    // Piso 1: cada una camina por su jugo y salta lo demás.
    ve(0, 28.4, [13.4, 20.4, 27]); ve(0, 30.3, [28.6]);
    ve(1, 28.4, [7.5, 20.4, 27]); ve(1, 30.3, [28.6]);
    // Piso 2: relevo de botones y ascensor.
    ve(0, 25.4, [30.2]); ve(1, 13, [30.2]); ve(0, 12, [23.4]);
    ve(1, 7, [11.4]); ve(0, 7);
    mandos[1].izq = true;
    presiona(0, { izq: true }, () => frutas.every(f => f.x < 3.4), 'subir al ascensor');
    mandos[1].izq = false;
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
};
