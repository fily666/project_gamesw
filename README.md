# Limón y Mora

Juego cooperativo para dos frutas en un puesto de jugos. Cada una camina por su propio jugo, el de la otra la arruina y el jabón arruina a las dos. Se gana cuando ambas llenan su vaso a la vez.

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

P pausa, R reinicia, M quita el sonido. Las instrucciones completas están en el botón Ayuda, que aparece al empezar y en la pausa. En pantalla táctil cada fruta tiene sus botones.

Para jugar en dos dispositivos falta conectar Supabase. Ese paso y cómo publicarlo están en [PUBLICAR.md](PUBLICAR.md).

## Probar

```bash
npm install
npm test
```

Un bot juega el nivel 1 completo. Otras pruebas revisan las reglas, que cada nivel esté bien armado, que las salas junten a los jugadores correctos y que en línea los dos vean la misma partida aunque la red sea mala. No necesitan internet ni cuenta: usan un Supabase simulado.

## Carpetas

```text
publico/            lo único que se publica
  index.html          la página
  estilos/            un archivo por zona de la página
  vendor/             la librería oficial de Supabase, empaquetada
  src/
    main.js           arranque y ciclo del juego: conecta todo lo demás
    niveles/          un archivo por nivel: mapa, mecanismos y adornos
    fisica/           las reglas, sin nada del navegador
      constantes.js     gravedad, salto, velocidades
      colisiones.js     qué toca qué
      frutas.js         caminar, saltar, empujar
      mecanismos.js     botones, palancas, persianas, ascensores, cajas
      mundo.js          un paso de juego, perder, ganar y resultado
    partida/          la misma partida, en un dispositivo o en dos
      local.js
      en-linea.js
    en-linea/         jugar en dos dispositivos
      config.js         datos de Supabase; se genera desde .env
      menu.js           los pasos en pantalla: crear, entrar, esperar, volver
      sala.js           junta a dos jugadores con un código
      directo.js        conexión directa entre los dos navegadores
      sincronia.js      que los dos vean la misma partida
    dibujo/           pinta el mundo, nunca lo cambia
    entrada/          teclado y pantalla táctil
    interfaz/         carteles, ayuda, marcador y textos
    sonido.js
    guardado.js       mejor partida, en el navegador
pruebas/
herramientas/       servidor local, paso de .env a config.js y librería
.env                datos de tu proyecto de Supabase; no se sube a git
vercel.json         cómo se publica
```

## Qué tocar para cada cosa

| Quiero… | Archivo |
|---|---|
| Que salten más o corran menos | `publico/src/fisica/constantes.js` |
| Mover una plataforma o un botón | `publico/src/niveles/nivel-1.js` |
| Cambiar la cara de una fruta | `publico/src/dibujo/frutas.js` |
| Cambiar un mensaje | `publico/src/interfaz/textos.js` |
| Cambiar las instrucciones | `publico/index.html`, dentro de `<dialog id="ayuda">` |
| Cambiar un sonido | `publico/src/sonido.js` |

## Cómo funciona en línea

Los dos navegadores calculan el juego completo y solo se cuentan qué teclas presionan. Cada quien ve moverse su fruta de inmediato; la del otro se supone y, si la suposición falla, se recalcula desde ese momento.

Por eso todo lo que hay en `fisica/` debe dar **exactamente** lo mismo en cualquier navegador: nada de `Math.random`, la hora, ni `Math.sin`, `Math.exp` o parecidas. Solo sumas, restas, multiplicaciones, divisiones y comparaciones.

## Agregar un nivel

1. Copia `publico/src/niveles/nivel-1.js` como `nivel-2.js`, cámbiale el `id` y dibuja el mapa. La leyenda está arriba del archivo.
2. Conecta los mecanismos por color: un botón **da** `'turquesa'` y una persiana **oye** `'turquesa'`.
3. Agrégalo a la lista de `publico/src/niveles/index.js`.
4. Corre `npm test`: avisa si el mapa quedó mal cerrado, si algo no tiene piso o si un botón no abre nada.

Todavía falta el paso de un nivel al siguiente: `publico/src/main.js` siempre abre el primero. La ayuda de `publico/index.html` también menciona los 60 segundos y las 8 calcomanías del nivel 1.
