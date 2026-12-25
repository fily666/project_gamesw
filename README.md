# Salpicón

Juego cooperativo de dos a cuatro frutas en un puesto de jugos. Cada una camina por su propio jugo, el de las otras la arruina y el jabón arruina a todas. Se gana cuando todas están a la vez frente a su vaso.

Tiene treinta niveles de unos **5 a 9 minutos**, cada uno un viaje: el mapa se va corriendo hacia la derecha, hacia arriba por una torre o hacia abajo por un pozo, y en el camino hay cuartos con acertijo. Cada nivel tiene cinco o seis partes unidas por un pitillo. Si alguien cae, se repite solo esa parte. Los primeros solo van hacia la derecha; las torres llegan en el 4, los pozos en el 7 y la espuma que sube en el 13, y todo se va haciendo más largo, más angosto y más rápido.

| Forma de jugar | Cómo es |
|---|---|
| **Juego al azar** | Junta con 1, 2 o 3 personas que también estén buscando, sin conocerse ni pasarse códigos. También hay carrera al azar. Si a los 40 segundos, más o menos, no aparece nadie, el juego completa la partida con bots |
| **Con amigos** | De 2 a 4, cada quien en su dispositivo, con un código de 4 letras o una invitación |
| **Carrera** | Pareja contra pareja en la misma pista, cada una por su lado. Gana la que llegue primero, y cada cinco calcomanías le lanzan espuma a la pantalla de la otra. Hay ocho pistas |
| **En este dispositivo** | Las dos frutas en un celular, o de 2 a 4 en un teclado. Si se deja a medias, se puede seguir desde esa parte |

Cada persona tiene una cuenta con un **ID**: ahí quedan su avance, sus monedas, su avatar y sus amigos, y la abre en cualquier celular.

## Jugar

Necesitas [Node.js](https://nodejs.org) 22 o más nuevo.

```bash
npm start
```

Abre http://localhost:5173. Si ese puerto está ocupado: `PUERTO=5174 npm start`.

Eso usa tu proyecto de Supabase. Para probar todo **sin Supabase**, con cuentas de mentira que se borran al cerrar:

```bash
npm install
npm run demo
```

Para ver los amigos y la charla, abre el juego en dos navegadores distintos o en una ventana normal y una de incógnito.

| | Caminar | Saltar |
|---|---|---|
| Limón | A y D | W |
| Mora | ← y → | ↑ |
| Naranja | J y L | I |
| Fresa | F y H | T |

Naranja camina por el jugo de limón y Fresa por el de mora. En línea cada quien mueve su fruta con las flechas o con A, W y D.

### Cuenta, monedas y energía

Al abrir el juego por primera vez se pide un nombre, una fruta y una clave, y se recibe un ID de 8 números. No se pide correo ni teléfono. También se puede jugar sin inscribirse: el avance queda solo en ese navegador, y pasa a la cuenta si después la persona se inscribe.

| | Cómo funciona |
|---|---|
| **Monedas** | Se ganan al ganar partidas (una carrera también paga algo si se pierde), con el regalo de cada día, con tres misiones diarias y al subir de rango. No se compran con dinero |
| **Energía** | Hay 10. Cada partida ganada con premio gasta 1 y vuelve 1 cada 8 minutos. Sin energía se sigue jugando y se guarda el avance, pero no se ganan monedas. Llenarla cuesta 60 monedas |
| **Rango** | Sube con la experiencia. Cada rango nuevo trae 50 monedas |
| **Avatar** | Seis capas: fruta, gesto, gorro, gafas, fondo y marco. El gorro y las gafas también se ven durante la partida |
| **Estadísticas** | Tiempo en juego, partidas ganadas y perdidas, nivel más alto y vasos. El tiempo solo corre jugando, y reiniciar no cuenta como perder |

Los niveles tienen récords nuevos: los de los niveles cortos que hubo hasta la versión 0.8 se guardan aparte y no se mezclan.

Sin internet se puede jugar en un dispositivo; lo ganado se manda solo cuando vuelve la conexión. Después de la primera visita, el juego publicado también abre sin internet.

### Los bots

Cuando no hay nadie buscando, el juego al azar no deja esperando: a los 40 segundos, más o menos, asigna bots y la partida empieza sola. Si ya hay alguien esperando y solo falta que se complete el grupo, espera unos 60. Lo mismo pasa si la búsqueda falla. Sirve para los cuatro modos. En la carrera, tu pareja es un bot que juega de verdad y el avance de la pareja rival es simulado.

- Nadie escoge jugar con un bot, y en la partida no se señala quién lo es. Tampoco se afirma que sea una persona. La Ayuda, los Términos y la Política de privacidad dicen, en general, que el juego puede completar una partida con bots. Ese aviso no se quita: el porqué está en `documentos/bots.md`.
- Dan las monedas normales, sin las 15 extra por jugar con alguien. Tampoco cuentan para la misión «Gana con alguien en otro dispositivo».
- Si uno se traba, una burbuja lo lleva a donde debe estar. No hay que repetir nada por su culpa.
- La pausa detiene todo, como en un solo dispositivo.
- Todo pasa en el dispositivo de quien juega. No gasta cupo de Supabase.

### Amigos y charla

Se agregan con el ID, con el enlace que manda el botón Compartir, o al terminar una partida con alguien que entró por código o por el juego al azar. Solo se puede charlar con quien aceptó ser amigo, y cualquiera puede quitar o bloquear. A quien se bloquea no vuelve a tocar en el juego al azar. Desde la lista se invita a jugar: a la otra persona le sale un aviso para entrar, sin escribir el código.

Durante la partida, Decir algo (o las teclas 1 a 6) muestra una frase corta sobre la fruta.

### Teclas

P pausa, R reinicia la parte donde van, M quita el sonido, y así se queda la próxima vez. Las instrucciones completas están en el botón Ayuda, que aparece al empezar y en la pausa. En pantalla táctil cada fruta tiene sus botones.

### En el celular

El inicio se usa con el celular derecho. La partida va siempre horizontal. En Android se pone a pantalla completa al tocar el primer botón. En iPhone el navegador no deja hacerlo, así que la página se gira sola: basta con acostar el celular hacia la izquierda, aunque tenga la rotación bloqueada.

El dedo se puede deslizar de una flecha a la otra sin levantarlo, y tocar entre una flecha y el salto hace las dos cosas. Reiniciar y Sonido están en la pausa.

Si se agrega a la pantalla de inicio, abre como una aplicación, sin las barras del navegador.

Las cuentas y el juego en línea necesitan Supabase.

## Publicar

Cada cambio en `main` se publica solo en Vercel, que corre `npm run arma` y muestra la carpeta `dist/`. Para verla antes en tu computador:

```bash
npm run publicado
```

La guía completa, la parte legal y la de seguridad están fuera de este repositorio, en la carpeta `documentos/` que queda al lado.

## Derechos de autor

© 2026 FilyRincon. Todos los derechos reservados. No es un proyecto de código abierto: que el código se pueda ver no da permiso para usarlo. Las condiciones están en [LICENSE](LICENSE).

Las tipografías Figtree y Shrikhand y las librerías de `publico/vendor/` son de otros autores y conservan su licencia.

## Probar

```bash
npm install
npm test
```

Un bot ya jugó los treinta niveles y las ocho pistas, y sus partidas quedaron grabadas en `pruebas/partidas/`. Las pruebas las repiten: si un cambio vuelve imposible un nivel, dicen cuál y en qué parte. Otras revisan las reglas, que cada nivel esté bien armado, que las salas y el juego al azar junten a las personas correctas y que en línea todas vean la misma partida aunque la red sea mala. Las de cuentas corren `supabase/instalar.sql` en una base de datos Postgres de verdad, dentro de la prueba. No necesitan internet ni tu proyecto de Supabase.

Si cambias la física, un cuarto o una pieza **a propósito**, el bot tiene que volver a jugar lo que cambió:

```bash
npm run graba          # todo; tarda bastante
npm run graba 6 7 p2   # solo los niveles 6 y 7 y la pista 2
npm run rutas          # siempre después: le pasa lo grabado a los bots que juegan con la gente
```

Son dos bots distintos. El que graba está en `pruebas/ayudas/`, mueve todas las frutas y nunca sale a internet. El que juega con la gente está en `publico/src/bot/` y solo mueve la suya. `node herramientas/mide-bot.js` lo pone a jugar con personas simuladas y dice cómo le fue.

## Carpetas

```text
publico/            el juego, como se edita
  index.html          la página
  app.webmanifest     nombre, icono y posición al agregarlo a la pantalla de inicio
  sw.js               abre el juego sin internet con la copia que quedó en el dispositivo
  estilos/            un archivo por zona de la página; celular.css va de último y solo actúa durante la partida
  fuentes/            las tipografías, con su licencia
  vendor/             la librería oficial de Supabase, empaquetada, con las licencias de sus autores
  legal/              términos de uso, política de privacidad y derechos de autor
  src/
    main.js           arranque y ciclo del juego: conecta todo lo demás
    niveles/          de qué está hecho cada nivel
      viajes.js         qué partes trae cada nivel y cada pista, y desde cuál aparece cada pieza
      cuartos/          los treinta cuartos con acertijo: mapa, mecanismos y adornos
      piezas-llano.js   las piezas de los recorridos hacia la derecha
      piezas-alto.js    las de las torres y los pozos
      armar.js          une las partes en un solo mapa
      medidas.js        lo que encontró el bot; lo escribe npm run graba
    fisica/           las reglas, sin nada del navegador
      constantes.js     gravedad, salto, velocidades
      colisiones.js     qué toca qué
      frutas.js         caminar, saltar, empujar, rebotar, subir con el viento
      mecanismos.js     botones, relojes, palancas, persianas, ascensores, cajas
      moviles.js        tablas, barcas, galletas, moscas y la espuma que sube
      mundo.js          un paso de juego, las partes del nivel, ganar y resultado
    lobby/            el inicio: inscripción, tienda, premios, amigos, charla y perfil
    cuenta/           lo que se sabe de quien juega
      api.js            llama las funciones de Supabase
      cuenta.js         avance, monedas y compras; guarda lo pendiente si no hay internet
      amigos.js         la lista de amigos y las charlas
      pulso.js          enterarse de mensajes e invitaciones
    avatar/           las piezas, sus precios y cómo se dibujan
    partida/          la misma partida, según cómo se juegue
      local.js          en un dispositivo
      en-linea.js       de dos a cuatro, cada quien en el suyo
      carrera.js        pareja contra pareja
      con-bot.js        una persona y uno o más bots, sin conexión con nadie
      carrera-con-bot.js  carrera con un bot de pareja y un rival simulado
    bot/              quien juega cuando no hay con quién
      cerebro.js        qué tecla presiona en cada paso
      ensayo.js         prueba un movimiento con la física antes de hacerlo
      burbuja.js        lo lleva a donde debe estar si se traba
      rutas.js          descarga las rutas cuando hacen falta
      rutas-datos.js    las rutas de todos los niveles; lo escribe npm run rutas
      rival.js          el avance simulado de la pareja rival
      personajes.js     los apodos, y un avatar al azar para cada uno
    en-linea/         jugar en varios dispositivos
      config.js         datos de Supabase; se genera desde .env
      cliente.js        la conexión con Supabase, una para todo
      menu.js           los pasos en pantalla: crear, invitar, buscar al azar, entrar, esperar, volver
      modos.js          cuántas personas caben en cada modo
      espera.js         a los cuántos segundos entran los bots
      sala-con-bots.js  una sala sin conexión con nadie, que por fuera es igual a la otra
      codigo.js         las letras del código de una sala
      sala.js           junta a las personas de una sala
      directo.js        conexión directa entre dos navegadores
      sincronia.js      que todas vean la misma partida
    dibujo/           pinta el mundo, nunca lo cambia; camara.js sigue a las frutas y los adornos de fondo están en adornos.js, adornos-viaje.js y adornos-mundo.js
    entrada/          teclado y pantalla táctil
    interfaz/         carteles, avisos, niveles, ayuda, marcador, textos, pantalla horizontal y copia para jugar sin internet
    sonido.js
    perfil.js         quien juega sin cuenta, en el navegador
    guardado.js       mejor partida de cada nivel sin cuenta, en el navegador
supabase/
  instalar.sql        tablas, reglas y permisos de las cuentas; se pega en Supabase
pruebas/
herramientas/       un programa por comando
  servidor.js         npm start, npm run demo y npm run publicado
  configura.js        pasa los datos de .env a config.js
  arma.js             hace dist/ con lo que se publica
  revisa.js           dice si Supabase está al día
  graba.js            el bot de las pruebas juega y graba los niveles
  rutas.js            pasa lo grabado a los bots que juegan con la gente
  mide-bot.js         mide qué tan bien juegan esos bots
  libreria.js         empaqueta la librería de Supabase
dist/               lo único que se publica; se genera, no se edita ni se sube a git
.env                datos de tu proyecto de Supabase; no se sube a git
vercel.json         cómo se publica, y los bloqueos de seguridad del navegador
LICENSE             de quién es el juego y qué no se puede hacer con él
```

## Qué tocar para cada cosa

| Quiero… | Archivo |
|---|---|
| Que salten más, corran menos o reboten más | `publico/src/fisica/constantes.js` |
| Cambiar qué trae un nivel, o hacerlo más largo o más difícil | `LLEVA`, `FORMAS` y `dificultad()`, en `publico/src/niveles/viajes.js` ** |
| Cambiar una pieza de los recorridos | `piezas-llano.js` o `piezas-alto.js`, en `publico/src/niveles/` ** |
| Mover una plataforma o un botón de un cuarto | `publico/src/niveles/cuartos/cuarto-1.js` … `cuarto-30.js` ** |
| Dar más o menos tiempo | el `1.7` de `herramientas/graba.js`: es cuánto más que el bot se le da a la gente ** |
| Cambiar cuánta gente cabe en un modo | `publico/src/en-linea/modos.js` y `lm_empareja`, en `supabase/instalar.sql` * |
| Cambiar a los cuántos segundos entran los bots | `ENTRA` (40), `CON_GENTE` (60, si ya hay alguien más esperando) y `MARGEN` (4, lo que puede variar), en `publico/src/en-linea/espera.js` |
| Cambiar los nombres o los avatares de los bots | `publico/src/bot/personajes.js` |
| Cambiar las frases de la partida, que son las mismas para las personas y los bots | `FRASES`, en `publico/src/interfaz/textos.js`. Solo se agregan al final: entre dispositivos viaja el número |
| Que la pareja rival simulada sea más rápida o más lenta | `HOLGURA`, `HOLGURA_MARCA` y `ajusta()`, en `publico/src/partida/carrera-con-bot.js` |
| Cambiar cuánto dura la espuma o la cuenta regresiva de la carrera | `publico/src/partida/carrera.js` y `salpicaEspuma()`, en `publico/src/main.js` |
| Cambiar los botones del celular | `publico/estilos/celular.css` |
| Cambiar la cara de Limón o de Mora en la partida | `publico/src/dibujo/frutas.js` |
| Cambiar el inicio | `publico/src/lobby/inicio.js` y `publico/estilos/lobby.css` |
| Cambiar la tienda, los premios, los amigos o el perfil | el archivo de ese nombre en `publico/src/lobby/` y `publico/estilos/secciones.css` |
| Cambiar cuánta energía hay, el regalo diario o las misiones | `reglas()` y `misiones_de()`, en `supabase/instalar.sql` * |
| Cambiar cuántas monedas da una partida | `lm_partida`, en `supabase/instalar.sql` * |
| Cambiar un precio | `publico/src/avatar/catalogo.js` y la lista de precios de `supabase/instalar.sql` * |
| Cambiar un mensaje | `publico/src/interfaz/textos.js` en la partida, `publico/src/lobby/textos.js` en el inicio |
| Avisar que cambiaron los Términos o la Privacidad | `CAMBIO` y el texto, en `publico/src/interfaz/aviso-legal.js`. Le sale una vez a quien ya jugaba |
| Cambiar las instrucciones | `publico/index.html`, dentro de `<dialog id="ayuda">` |
| Cambiar un sonido | `publico/src/sonido.js` |
| Cambiar los términos, la privacidad o el correo de contacto | `publico/legal/`, y la fecha de arriba de la página |

\* Después de cambiar `instalar.sql`, corre `npm test`: dice qué versión ponerle. Luego pégalo otra vez en Supabase; no borra nada de lo guardado. `npm run revisa` confirma que quedó.

Si cambias los niveles, la física o los mensajes entre dispositivos, súbele uno a `VERSION`, en `publico/src/en-linea/sala.js`. Así, a quien tenga el juego abierto desde antes le avisa que debe recargar la página.

\*\* Después corre `npm run graba` con los niveles que cambiaste, luego `npm run rutas` y por último `npm test`. Si se te olvida `npm run rutas`, una prueba avisa.

**El nombre viejo:** el juego se llamó Limón y Mora hasta la versión 0.9.0. Por dentro siguen el esquema `limonymora` de la base de datos y las claves `limon-y-mora:…` del navegador. No los cambies: ahí están las cuentas y el avance de la gente.

**Agregar una pieza al avatar:** ponla en `catalogo.js`, dibújala en `accesorios.js` o `frutas.js` (carpeta `avatar`) y agrégale el precio en `instalar.sql`. `npm test` avisa si los precios no coinciden.

## Cómo funcionan las cuentas

El navegador nunca toca las tablas: solo llama las funciones `lm_…`, y cada una revisa quién llama. Las monedas, la energía, las compras y las misiones las calcula la base de datos, así que cambiar un número en el navegador no sirve de nada. Lo que sí le cree al navegador es que la partida se ganó; por eso las monedas no deben valer dinero.

La clave se guarda cifrada con bcrypt. Al entrar, el navegador recibe una llave larga al azar y en la base solo queda su huella.

## Cómo funciona en línea

Todos los navegadores calculan el juego completo y solo se cuentan qué teclas presionan. Cada quien ve moverse su fruta de inmediato; las otras se suponen y, si la suposición falla, se recalcula desde ese momento. En la carrera cada pareja tiene su propia partida, y entre las dos solo viaja cuánto llevan.

En el juego al azar cada navegador pregunta cada 2 segundos por la función `lm_empareja`. Cuando hay gente suficiente en el mismo modo, la base de datos les da el código de una sala y un puesto a cada quien. Quien deja de preguntar sale de la fila.

Por eso todo lo que hay en `fisica/` debe dar **exactamente** lo mismo en cualquier navegador: nada de `Math.random`, la hora, ni `Math.sin`, `Math.exp` o parecidas. Solo sumas, restas, multiplicaciones, divisiones y comparaciones.

## Cómo funcionan los bots

El bot corre en el navegador de quien juega. No hay servidor ni inteligencia artificial: sigue una ruta que ya se sabe que gana, sacada de las partidas grabadas en `pruebas/partidas/`.

- **Prueba antes de moverse.** Copia la partida, corre la física de verdad con las teclas que piensa presionar y solo se mueve si sale bien.
- **Mira a la persona.** Le sostiene los botones, la espera si se quedó atrás y, si ella suelta algo, vuelve a pensar.
- **Si nada sirve,** pide la burbuja.

Las rutas pesan casi tanto como el juego. Por eso van en un archivo aparte, que solo se descarga al jugar con bots. Sin internet, si no alcanzaron a descargarse, sale un cartel para reintentar o salir, y lo demás del juego sigue igual.

El detalle está fuera de este repositorio, en `documentos/bots.md`.

## Agregar un nivel

1. Copia `publico/src/niveles/cuartos/cuarto-1.js` como `cuarto-31.js`, cámbiale el `id` y dibuja el mapa. La leyenda está arriba del archivo. Ese será el cuarto con acertijo del nivel.
2. Conecta los mecanismos por color: un botón **da** `'turquesa'` y una persiana, un ascensor o un ventilador **oye** `'turquesa'`. Hay cuatro colores: turquesa, tomate, lima y azul.
3. Agrégalo a la lista de `publico/src/niveles/index.js` y dile en `viajes.js` qué piezas lleva (`LLEVA`). Las partes de antes y de después se arman solas. Caben hasta cien niveles.
4. Escribe en `pruebas/ayudas/guiones.js` cómo se gana el cuarto: a dónde va cada fruta y en qué orden. El bot busca solo qué teclas presionar para llegar.
5. Corre `npm run graba 31`, luego `npm run rutas` y por último `npm test`: avisan si el mapa quedó mal cerrado, si algo no tiene piso, si un botón no abre nada o si no se puede ganar.

Para que nadie quede atrapado, piensa qué pasa si una fruta avanza sin la otra. En el cuarto 3, por ejemplo, hay un botón arriba para que Limón le abra a Mora si subió solo. Con las cajas, un escalón de una casilla evita que las empujen hasta donde ya no sirven, como en el cuarto 11. Y ojo con las que caen: si las dos frutas empujan a la vez, la caja llega hasta 4 casillas más allá del borde. Si de todos modos una caja queda mal puesta, siempre está **Reiniciar esta parte**.
