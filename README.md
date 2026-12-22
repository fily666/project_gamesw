# Limón y Mora

Juego cooperativo para dos frutas en un puesto de jugos. Cada una camina por su propio jugo, el de la otra la arruina y el jabón arruina a las dos. Se gana cuando ambas llenan su vaso a la vez.

## Jugar

Necesitas [Node.js](https://nodejs.org) 22 o más nuevo. No hay que instalar nada más.

```bash
npm start
```

Abre http://localhost:5173. Si ese puerto está ocupado: `PUERTO=5174 npm start`.

| | Caminar | Saltar |
|---|---|---|
| Limón | A y D | W |
| Mora | ← y → | ↑ |

P pausa, R reinicia, M quita el sonido. Las instrucciones completas están en el botón Ayuda, que aparece al empezar y en la pausa. En pantalla táctil aparecen botones.

## Probar

```bash
npm test
```

Un bot juega el nivel 1 completo, y otras pruebas revisan las reglas y que cada nivel esté bien armado.

## Carpetas

```text
index.html          la página
estilos/            un archivo por zona de la página
src/
  main.js           arranque y ciclo del juego: conecta todo lo demás
  niveles/          un archivo por nivel: mapa, mecanismos y adornos
  fisica/           las reglas, sin nada del navegador
    constantes.js     gravedad, salto, velocidades
    colisiones.js     qué toca qué
    frutas.js         caminar, saltar, empujar
    mecanismos.js     botones, palancas, persianas, ascensores, cajas
    mundo.js          un paso de juego, perder, ganar y resultado
  dibujo/           pinta el mundo, nunca lo cambia
  entrada/          teclado y pantalla táctil
  interfaz/         carteles, ayuda, marcador y textos
  sonido.js
  guardado.js       mejor partida, en el navegador
pruebas/
herramientas/       servidor local
```

## Qué tocar para cada cosa

| Quiero… | Archivo |
|---|---|
| Que salten más o corran menos | `src/fisica/constantes.js` |
| Mover una plataforma o un botón | `src/niveles/nivel-1.js` |
| Cambiar la cara de una fruta | `src/dibujo/frutas.js` |
| Cambiar un mensaje | `src/interfaz/textos.js` |
| Cambiar las instrucciones | `index.html`, dentro de `<dialog id="ayuda">` |
| Cambiar un sonido | `src/sonido.js` |

## Agregar un nivel

1. Copia `src/niveles/nivel-1.js` como `nivel-2.js`, cámbiale el `id` y dibuja el mapa. La leyenda está arriba del archivo.
2. Conecta los mecanismos por color: un botón **da** `'turquesa'` y una persiana **oye** `'turquesa'`.
3. Agrégalo a la lista de `src/niveles/index.js`.
4. Corre `npm test`: avisa si el mapa quedó mal cerrado, si algo no tiene piso o si un botón no abre nada.

Todavía falta el paso de un nivel al siguiente: `src/main.js` siempre abre el primero. La ayuda de `index.html` también menciona los 60 segundos y las 8 calcomanías del nivel 1.
