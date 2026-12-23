# Limón y Mora

Juego cooperativo para dos frutas en un puesto de jugos. Cada una camina por su propio jugo, el de la otra la arruina y el jabón arruina a las dos. Se gana cuando ambas llenan su vaso a la vez.

Tiene quince niveles, cada uno con su lugar: del puesto de jugos a la gran fiesta. Los cinco primeros enseñan los botones, las palancas, los ascensores y las cajas. Desde el 6 aparecen la **gelatina**, que lanza muy alto; los **botones con reloj**, que siguen activos unos segundos; y los **ventiladores**, que suben a quien se pare encima.

Se juega de dos formas: las dos frutas **en un dispositivo**, o una **en cada dispositivo**, que se juntan con un código de 4 letras.

## Jugar

Necesitas [Node.js](https://nodejs.org) 22 o más nuevo.

```bash
npm start
```

Abre http://localhost:5173. Si ese puerto está ocupado: `PUERTO=5174 npm start`.

| | Caminar | Saltar |
|---|---|---|
| Limón | A y D | W |
| Mora | ← y → | ↑ |

En dos dispositivos cada quien mueve su fruta con cualquiera de los dos grupos de teclas.

### Nombre y estadísticas

La primera vez el juego pide un nombre. El inicio muestra los dos tipos de juego y el panel de quien juega: tiempo en juego, partidas ganadas, partidas perdidas y el nivel más alto que ha jugado. El nombre se cambia ahí mismo.

- El tiempo solo corre mientras se juega, no en pausa ni en los menús.
- Reiniciar un nivel no cuenta como partida perdida.
- Todo se guarda en ese navegador. En otro dispositivo, o si se borran los datos del navegador, empieza de cero.
- Jugando en dos dispositivos, cada quien ve el nombre de la otra persona.

### Teclas

P pausa, R reinicia, M quita el sonido. Las instrucciones completas están en el botón Ayuda, que aparece al empezar y en la pausa. En pantalla táctil cada fruta tiene sus botones.

### En el celular

El juego va siempre horizontal. En Android se pone a pantalla completa al tocar el primer botón. En iPhone el navegador no deja hacerlo, así que la página se gira sola: basta con acostar el celular hacia la izquierda, aunque tenga la rotación bloqueada.

El dedo se puede deslizar de una flecha a la otra sin levantarlo, y tocar entre una flecha y el salto hace las dos cosas. Reiniciar y Sonido están en la pausa.

Si se agrega a la pantalla de inicio, abre como una aplicación, sin las barras del navegador.

Para jugar en dos dispositivos falta conectar Supabase. Ese paso y cómo publicarlo están en [PUBLICAR.md](PUBLICAR.md).

## Probar

```bash
npm install
npm test
```

Un bot juega los quince niveles completos y gana los tres vasos en cada uno. Otras pruebas revisan las reglas, que cada nivel esté bien armado, que las salas junten a los jugadores correctos y que en línea los dos vean la misma partida aunque la red sea mala. No necesitan internet ni cuenta: usan un Supabase simulado.

## Carpetas

```text
publico/            lo único que se publica
  index.html          la página
  app.webmanifest     nombre, icono y posición al agregarlo a la pantalla de inicio
  estilos/            un archivo por zona de la página; celular.css va de último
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
    partida/          la misma partida, en un dispositivo o en dos
      local.js
      en-linea.js
    en-linea/         jugar en dos dispositivos
      config.js         datos de Supabase; se genera desde .env
      menu.js           los pasos en pantalla: crear, entrar, esperar, volver
      codigo.js         las letras del código de una sala
      sala.js           junta a dos jugadores con un código
      directo.js        conexión directa entre los dos navegadores
      sincronia.js      que los dos vean la misma partida
    dibujo/           pinta el mundo, nunca lo cambia; los adornos de fondo están en adornos.js y adornos-viaje.js
    entrada/          teclado y pantalla táctil
    interfaz/         carteles, inicio, niveles, ayuda, marcador, textos y pantalla horizontal
    sonido.js
    perfil.js         nombre y estadísticas, en el navegador
    guardado.js       mejor partida de cada nivel, en el navegador
pruebas/
herramientas/       servidor local, paso de .env a config.js y librería
.env                datos de tu proyecto de Supabase; no se sube a git
vercel.json         cómo se publica
```

## Qué tocar para cada cosa

| Quiero… | Archivo |
|---|---|
| Que salten más, corran menos o reboten más | `publico/src/fisica/constantes.js` |
| Mover una plataforma o un botón | `publico/src/niveles/nivel-1.js` … `nivel-15.js` |
| Dar más o menos tiempo en un nivel | `metaSegundos`, en ese mismo archivo |
| Cambiar los botones del celular | `publico/estilos/celular.css` |
| Cambiar la cara de una fruta | `publico/src/dibujo/frutas.js` |
| Cambiar el inicio o el panel de estadísticas | `publico/src/interfaz/inicio.js` y `publico/estilos/inicio.css` |
| Cambiar un mensaje | `publico/src/interfaz/textos.js` |
| Cambiar las instrucciones | `publico/index.html`, dentro de `<dialog id="ayuda">` |
| Cambiar un sonido | `publico/src/sonido.js` |

## Cómo funciona en línea

Los dos navegadores calculan el juego completo y solo se cuentan qué teclas presionan. Cada quien ve moverse su fruta de inmediato; la del otro se supone y, si la suposición falla, se recalcula desde ese momento.

Por eso todo lo que hay en `fisica/` debe dar **exactamente** lo mismo en cualquier navegador: nada de `Math.random`, la hora, ni `Math.sin`, `Math.exp` o parecidas. Solo sumas, restas, multiplicaciones, divisiones y comparaciones.

## Agregar un nivel

1. Copia `publico/src/niveles/nivel-1.js` como `nivel-16.js`, cámbiale el `id` y dibuja el mapa. La leyenda está arriba del archivo.
2. Conecta los mecanismos por color: un botón **da** `'turquesa'` y una persiana, un ascensor o un ventilador **oye** `'turquesa'`. Hay cuatro colores: turquesa, tomate, lima y azul.
3. Agrégalo a la lista de `publico/src/niveles/index.js`. Con eso ya sale en la pantalla de niveles.
4. Escribe en `pruebas/ayudas/guiones.js` cómo se gana: a dónde va cada fruta y en qué orden. El bot busca solo qué teclas presionar para llegar.
5. Corre `npm test`: avisa si el mapa quedó mal cerrado, si algo no tiene piso, si un botón no abre nada o si el nivel no se puede ganar.

Para que nadie quede atrapado, piensa qué pasa si una fruta avanza sin la otra. En el nivel 3, por ejemplo, hay un botón arriba para que Limón le abra a Mora si subió solo. Con las cajas, un escalón de una casilla evita que las empujen hasta donde ya no sirven, como en el nivel 11.
