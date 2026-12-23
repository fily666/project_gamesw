# Publicar el juego

**Vercel** muestra la página y **Supabase** junta a los jugadores con el código. Los dos tienen plan gratis. No hay que crear tablas ni una base de datos.

## 1. Supabase

1. Entra a https://supabase.com, crea una cuenta y luego un proyecto (**New project**). Elige la región más cercana a quienes van a jugar. La contraseña de la base de datos que te pide no se usa en el juego; guárdala para ti.
2. Cuando el proyecto esté listo, toca **Connect** (arriba). Copia dos datos:
   - **Project URL**: `https://xxxxxxxx.supabase.co`
   - **Publishable key**: empieza por `sb_publishable_`
3. Pégalos en el archivo `.env` de esta carpeta (si no existe, copia `.env.example` con ese nombre):

   ```
   SUPABASE_URL=https://xxxxxxxx.supabase.co
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_…
   ```

4. En **Realtime → Settings**, revisa que **Allow public access to channels** esté encendido. Así viene por defecto.

> Usa solo la clave **publishable**: llega al navegador y cualquiera la puede ver, para eso está hecha. La que empieza por `sb_secret_` da acceso a todo el proyecto. Si la pones por error, el juego no arranca ni se publica.
>
> El `.env` no se sube a git. Tampoco hace falta la contraseña de la base de datos: el juego usa la parte de Supabase que conecta jugadores, no las tablas.

## 2. Probar en tu computador

```bash
npm install
npm start
```

Abre http://localhost:5173 en dos ventanas. En una crea la sala; en la otra escribe el código.

## 3. Vercel

Desde esta carpeta:

```bash
npx vercel login
npx vercel link
npx vercel env add SUPABASE_URL production
npx vercel env add SUPABASE_PUBLISHABLE_KEY production
npm run publicar
```

`link` pregunta en qué cuenta va y qué proyecto usar: elige crear uno nuevo y no cambies los ajustes, ya están en `vercel.json`. Cada `env add` pide el valor: pega el mismo que tienes en `.env`. Eso se hace una sola vez. Al final, `publicar` muestra la dirección del juego.

Para publicar un cambio, otra vez `npm run publicar`. Primero corre las pruebas y, si algo falla, no publica.

**Con GitHub:** si subes el proyecto a un repositorio, en https://vercel.com/new lo eliges, agregas las dos variables en **Environment Variables** y tocas **Deploy**. Desde ahí, cada cambio en `main` se publica solo. En ese camino las pruebas no corren: hazlo tú antes con `npm test`.

## 4. Probar ya publicado

Hazlo con **dos dispositivos en redes distintas**, por ejemplo un computador con wifi y un celular con datos:

- Crear sala, mandar el enlace y entrar.
- Mover las dos frutas, poner pausa y seguir.
- Recargar la página en uno de los dos y volver a entrar.

## Límites del plan gratis

| | Qué pasa |
|---|---|
| Supabase, 200 conexiones a la vez | Unas 100 salas abiertas al tiempo |
| Supabase, 2 millones de mensajes al mes | Casi no se gastan: la partida va directo entre los dos dispositivos. Si su red no lo permite, pasa por Supabase, y ahí alcanzan para unas 24 horas de juego al mes y unas 4 partidas a la vez |
| Supabase pausa el proyecto tras 7 días sin usar la base de datos | Este juego no la usa, así que **puede pausarse aunque haya gente jugando**. Llega un correo antes. Se reactiva desde el panel con **Resume project** |
| Vercel gratis (Hobby) | Es para uso personal o no comercial. Para ganar dinero con el juego hace falta un plan pago |

## Si algo falla

| Mensaje | Qué revisar |
|---|---|
| «Falta conectar Supabase» | `.env` está vacío, o no reiniciaste con `npm start` después de llenarlo |
| Vercel dice «Faltan SUPABASE_URL…» y «exited with 1» | Agrega las dos variables en **Environment Variables** del proyecto y luego, en **Deployments**, toca **Redeploy** |
| «No se pudo conectar» | La dirección o la clave en `.env`, si el proyecto de Supabase está pausado y el paso 4 de Supabase |
| «Esperando a la otra persona» y no avanza | Que el código sea el mismo y que quien creó la sala tenga el juego abierto |

## Privacidad

El juego pide un nombre, que puede ser inventado, y lleva unas estadísticas. Se guardan solo en el navegador de cada quien. Al jugar en dos dispositivos, el nombre pasa por Supabase para que lo vea la otra persona; no queda guardado allá. En la conexión directa los dos dispositivos se intercambian su dirección IP, como en una videollamada; para encontrarla le preguntan a un servidor de Google y a uno de Cloudflare.
