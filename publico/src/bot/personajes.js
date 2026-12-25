// © 2026 FilyRincon. Todos los derechos reservados.
// Con qué nombre y avatar salen los bots: apodos y piezas como los que pone la gente. En la partida no se señala cuáles son bots, pero
// tampoco se inventa nada para darlos por personas de verdad: ni ID, ni ciudad, ni «En línea». El aviso va en la Ayuda y en legal/.
import { AVATAR, CAPAS, precio } from '../avatar/catalogo.js';

// Para agregar: apodos o nombres sueltos, sin apellido, de máximo 14 letras. Ni famosos, ni marcas, ni groserías de ningún país, ni
// ciudades, ni frutas (se confunden con las del juego), ni un número que parezca la edad de un niño.
export const APODOS = `
  Santi, Cami, Valen, Dani, Juanda, Majo, Mateo, Sofi, Nico, Lau, Andrés, Isa, Seba, Caro, Tomás, Naty, Juanpa, Mafe, Migue, Dana, Samu,
  Luisa, Alejo, Rafa, Gaby, Kevin, Angie, Brayan, Yuli, Jhon, Leidy, Esteban, Paula, Nacho, Karen, Memo, Lina, Lucho, Marce, Checho, Tati,
  Quique, Vicky, Toño, Diana, Beto, Sara, Facu, Cande, Lautaro, Mica, Joaco, Guada, Thiago, Rodri, Renata, Chava, Lupita, Iván, Ximena,
  Hugo, Abi, Emilia, Martín, Luciana, Gael, Regina, Bruno, Antonella, Maxi, Dylan, Zoe, Ian, Elena,
  mari, juanjo, sebas, camilo, juli, felipe, vero, mile, simón, eli, jero, manu, fer, lore, jose, dieguito, martu, agus, nahu, ceci, lalo,
  monse, tefi, edu, yesi, jime, clau, sami, pacho, joha, mauro, omar, vale, pau, emi, leo,
  kathe22, jdavid94, cris_21, Mafer33, Alex123, stiven99, lili_02, Oscar90, yeimi23, andrea_24, Edwin55, romi77, juanma_80, vane27, fabi.21, julian100,
  el capi, la jefa, Panda, gatito, Lunita, solecito, ojitos, pollito, Tortuguita, Rayito, chispitas, Pancito, nubecita, cafecito, pantuflas,
  Chocolate, mi_gato, osito, Peluche, Canelita, Chiqui, Pecas, rulos, Colibrí, Pingüino, saltamontes, Buñuelo, mapache, Capibara, michi,
  ranita, Koala, lobito, asdf`.trim().split(/,\s*/);

const RECUERDA = 40;                   // nombres que no se repiten en las partidas que siguen
const SENCILLO = 12, ARREGLADO = 250;  // monedas: entre más, menos importa lo que vale cada pieza
const recientes = [];

/** «Andrés», «andres» y «andres_3» son el mismo. */
const igual = nombre => String(nombre ?? '').normalize('NFD').replace(/\P{L}/gu, '').toLowerCase();

/** Una pieza de la capa. Sale más la que trae todo el mundo al inscribirse, y menos entre más cara. La fruta no: esa sí se escoge. */
function pieza(capa, azar, gasta, usadas) {
  const { piezas, opcional } = CAPAS[capa], bolsa = [...opcional ? [''] : [], ...Object.keys(piezas)].filter(p => !usadas.includes(p))
    .map(p => ({ p, peso: (capa !== 'fruta' && p === AVATAR[capa] ? 3 : 1) * gasta / (gasta + precio(capa, p)) }));
  let cae = azar() * bolsa.reduce((suma, { peso }) => suma + peso, 0);
  return (bolsa.find(({ peso }) => (cae -= peso) < 0) ?? bolsa.at(-1)).p;
}

/** `cuantos` bots con nombre y fruta distintos. `azar()` da números de 0 a 1 y `evita` son los nombres que no pueden salir. */
export function escogeBots(cuantos, azar = Math.random, evita = []) {
  const no = new Set([...evita, ...recientes].map(igual)), quedan = APODOS.filter(a => !no.has(igual(a))), frutas = [];
  return Array.from({ length: cuantos }, () => {
    const [nombre] = quedan.splice(Math.floor(azar() * quedan.length), 1), gasta = azar() < 1 / 7 ? ARREGLADO : SENCILLO;
    const avatar = Object.fromEntries(Object.keys(AVATAR).map(capa => [capa, pieza(capa, azar, gasta, capa === 'fruta' ? frutas : [])]));
    frutas.push(avatar.fruta);
    recientes.push(nombre);
    if (recientes.length > RECUERDA) recientes.shift();
    return { nombre, avatar };
  });
}
