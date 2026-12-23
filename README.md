# Limón y Mora

Juego cooperativo para dos frutas en un puesto de jugos. Cada una camina por su propio jugo, el de la otra la arruina y el jabón arruina a las dos. Se gana cuando ambas llenan su vaso a la vez.

Tiene treinta niveles, cada uno con su lugar: del puesto de jugos a la gran fiesta, y de ahí un viaje del muelle a la luna. Los cinco primeros enseñan los botones, las palancas, los ascensores y las cajas. Desde el 6 aparecen la **gelatina**, que lanza muy alto; los **botones con reloj**, que siguen activos unos segundos; y los **ventiladores**, que suben a quien se pare encima. Del 16 en adelante no hay piezas nuevas, sino maneras nuevas de usarlas: una caja que hace de puente en el charco ajeno, lanchas que suben por turnos, palancas que toca saltar para no moverlas.

Se juega de dos formas: las dos frutas **en un dispositivo**, o una **en cada dispositivo**, que se juntan con un código de 4 letras o invitando a un amigo.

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

En dos dispositivos cada quien mueve su fruta con cualquiera de los dos grupos de teclas.

### Cuenta, monedas y energía

Al abrir el juego por primera vez se pide un nombre, una fruta y una clave, y se recibe un ID de 8 números. No se pide correo ni teléfono. También se puede jugar sin inscribirse: el avance queda solo en ese navegador, y pasa a la cuenta si después la persona se inscribe.

| | Cómo funciona |
|---|---|
| **Monedas** | Se ganan al ganar partidas, con el regalo de cada día, con tres misiones diarias y al subir de rango. No se compran con dinero |
| **Energía** | Hay 10. Cada partida ganada con premio gasta 1 y vuelve 1 cada 8 minutos. Sin energía se sigue jugando y se guarda el avance, pero no se ganan monedas. Llenarla cuesta 60 monedas |
| **Rango** | Sube con la experiencia. Cada rango nuevo trae 50 monedas |
| **Avatar** | Seis capas: fruta, gesto, gorro, gafas, fondo y marco. El gorro y las gafas también se ven durante la partida |
| **Estadísticas** | Tiempo en juego, partidas ganadas y perdidas, nivel más alto y vasos. El tiempo solo corre jugando, y reiniciar no cuenta como perder |

Sin internet se puede jugar en un dispositivo; lo ganado se manda solo cuando vuelve la conexión.

### Amigos y charla

Se agregan con el ID, con el enlace que manda el botón Compartir, o al terminar una partida con alguien que entró por código. Solo se puede charlar con quien aceptó ser amigo, y cualquiera puede quitar o bloquear. Desde la lista se invita a jugar: a la otra persona le sale un aviso para entrar, sin escribir el código.

Durante la partida, Decir algo (o las teclas 1 a 6) muestra una frase corta sobre la fruta.

### Teclas

P pausa, R reinicia, M quita el sonido. Las instrucciones completas están en el botón Ayuda, que aparece al empezar y en la pausa. En pantalla táctil cada fruta tiene sus botones.

### En el celular

El inicio se usa con el celular derecho. La partida va siempre horizontal. En Android se pone a pantalla completa al tocar el primer botón. En iPhone el navegador no deja hacerlo, así que la página se gira sola: basta con acostar el celular hacia la izquierda, aunque tenga la rotación bloqueada.

El dedo se puede deslizar de una flecha a la otra sin levantarlo, y tocar entre una flecha y el salto hace las dos cosas. Reiniciar y Sonido están en la pausa.

Si se agrega a la pantalla de inicio, abre como una aplicación, sin las barras del navegador.

Las cuentas y el juego en dos dispositivos necesitan Supabase. Cómo conectarlo y publicar está en [PUBLICAR.md](PUBLICAR.md).

## Probar

```bash
npm install
npm test
```

Un bot juega los treinta niveles completos y gana los tres vasos en cada uno. Otras pruebas revisan las reglas, que cada nivel esté bien armado, que las salas junten a los jugadores correctos y que en línea los dos vean la misma partida aunque la red sea mala. Las de cuentas corren `supabase/instalar.sql` en una base de datos Postgres de verdad, dentro de la prueba. No necesitan internet ni tu proyecto de Supabase.

## Carpetas

```text
publico/            lo único que se publica
  index.html          la página
  app.webmanifest     nombre, icono y posición al agregarlo a la pantalla de inicio
  estilos/            un archivo por zona de la página; celular.css va de último y solo actúa durante la partida
  vendor/             la librería oficial de Supabase, empaquetada
  src/
    main.js           arranque y ciclo del juego: conecta todo lo demás
    niveles/          un archivo por nivel: mapa, mecanismos y adornos
    fisica/           las reglas, sin nada del navegador
      constantes.js     gravedad, salto, velocidades
      colisiones.js     qué toca qué
      frutas.js         caminar, saltar, empujar, rebotar, subir con el viento
      mecanismos.js     botones, relojes, palancas, persianas, ascensores, cajas
      mundo.js          un paso de juego, perder, ganar y resultado
    lobby/            el inicio: inscripción, tienda, premios, amigos, charla y perfil
    cuenta/           lo que se sabe de quien juega
      api.js            llama las funciones de Supabase
      cuenta.js         avance, monedas y compras; guarda lo pendiente si no hay internet
      amigos.js         la lista de amigos y las charlas
      pulso.js          enterarse de mensajes e invitaciones
    avatar/           las piezas, sus precios y cómo se dibujan
    partida/          la misma partida, en un dispositivo o en dos
      local.js
      en-linea.js
    en-linea/         jugar en dos dispositivos
      config.js         datos de Supabase; se genera desde .env
      cliente.js        la conexión con Supabase, una para todo
      menu.js           los pasos en pantalla: crear, invitar, entrar, esperar, volver
      codigo.js         las letras del código de una sala
      sala.js           junta a dos jugadores con un código
      directo.js        conexión directa entre los dos navegadores
      sincronia.js      que los dos vean la misma partida
    dibujo/           pinta el mundo, nunca lo cambia; los adornos de fondo están en adornos.js, adornos-viaje.js y adornos-mundo.js
    entrada/          teclado y pantalla táctil
    interfaz/         carteles, avisos, niveles, ayuda, marcador, textos y pantalla horizontal
    sonido.js
    perfil.js         quien juega sin cuenta, en el navegador
    guardado.js       mejor partida de cada nivel sin cuenta, en el navegador
supabase/
  instalar.sql        tablas, reglas y permisos de las cuentas; se pega en Supabase
pruebas/
herramientas/       servidor local (también el de la demo), paso de .env a config.js y librería
.env                datos de tu proyecto de Supabase; no se sube a git
vercel.json         cómo se publica
```

## Qué tocar para cada cosa

| Quiero… | Archivo |
|---|---|
| Que salten más, corran menos o reboten más | `publico/src/fisica/constantes.js` |
| Mover una plataforma o un botón | `publico/src/niveles/nivel-1.js` … `nivel-30.js` |
| Dar más o menos tiempo en un nivel | `metaSegundos`, en ese mismo archivo |
| Cambiar los botones del celular | `publico/estilos/celular.css` |
| Cambiar la cara de Limón o de Mora en la partida | `publico/src/dibujo/frutas.js` |
| Cambiar el inicio | `publico/src/lobby/inicio.js` y `publico/estilos/lobby.css` |
| Cambiar la tienda, los premios, los amigos o el perfil | el archivo de ese nombre en `publico/src/lobby/` y `publico/estilos/secciones.css` |
| Cambiar cuánta energía hay, el regalo diario o las misiones | `reglas()` y `misiones_de()`, en `supabase/instalar.sql` * |
| Cambiar cuántas monedas da una partida | `lm_partida`, en `supabase/instalar.sql` * |
| Cambiar un precio | `publico/src/avatar/catalogo.js` y la lista de precios de `supabase/instalar.sql` * |
| Cambiar un mensaje | `publico/src/interfaz/textos.js` en la partida, `publico/src/lobby/textos.js` en el inicio |
| Cambiar las instrucciones | `publico/index.html`, dentro de `<dialog id="ayuda">` |
| Cambiar un sonido | `publico/src/sonido.js` |

\* Después de cambiar `instalar.sql` hay que pegarlo otra vez en Supabase. No borra nada de lo guardado.

**Agregar una pieza al avatar:** ponla en `catalogo.js`, dibújala en `accesorios.js` o `frutas.js` (carpeta `avatar`) y agrégale el precio en `instalar.sql`. `npm test` avisa si los precios no coinciden.

## Cómo funcionan las cuentas

El navegador nunca toca las tablas: solo llama las funciones `lm_…`, y cada una revisa quién llama. Las monedas, la energía, las compras y las misiones las calcula la base de datos, así que cambiar un número en el navegador no sirve de nada. Lo que sí le cree al navegador es que la partida se ganó; por eso las monedas no deben valer dinero.

La clave se guarda cifrada con bcrypt. Al entrar, el navegador recibe una llave larga al azar y en la base solo queda su huella.

## Cómo funciona en línea

Los dos navegadores calculan el juego completo y solo se cuentan qué teclas presionan. Cada quien ve moverse su fruta de inmediato; la del otro se supone y, si la suposición falla, se recalcula desde ese momento.

Por eso todo lo que hay en `fisica/` debe dar **exactamente** lo mismo en cualquier navegador: nada de `Math.random`, la hora, ni `Math.sin`, `Math.exp` o parecidas. Solo sumas, restas, multiplicaciones, divisiones y comparaciones.

## Agregar un nivel

1. Copia `publico/src/niveles/nivel-1.js` como `nivel-31.js`, cámbiale el `id` y dibuja el mapa. La leyenda está arriba del archivo.
2. Conecta los mecanismos por color: un botón **da** `'turquesa'` y una persiana, un ascensor o un ventilador **oye** `'turquesa'`. Hay cuatro colores: turquesa, tomate, lima y azul.
3. Agrégalo a la lista de `publico/src/niveles/index.js`. Con eso ya sale en la pantalla de niveles. Sube también `niveles` en `reglas()` de `supabase/instalar.sql` y pégalo otra vez en Supabase: sin eso, la cuenta no guarda el nivel nuevo.
4. Escribe en `pruebas/ayudas/guiones.js` cómo se gana: a dónde va cada fruta y en qué orden. El bot busca solo qué teclas presionar para llegar.
5. Corre `npm test`: avisa si el mapa quedó mal cerrado, si algo no tiene piso, si un botón no abre nada o si el nivel no se puede ganar.

Para que nadie quede atrapado, piensa qué pasa si una fruta avanza sin la otra. En el nivel 3, por ejemplo, hay un botón arriba para que Limón le abra a Mora si subió solo. Con las cajas, un escalón de una casilla evita que las empujen hasta donde ya no sirven, como en el nivel 11. Y ojo con las que caen: si las dos frutas empujan a la vez, la caja llega hasta 4 casillas más allá del borde.
