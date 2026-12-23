# Publicar el juego

**Vercel** muestra la página. **Supabase** guarda las cuentas y junta a los jugadores. Los dos tienen plan gratis.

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
5. **Crea las tablas de las cuentas.** Abre **SQL Editor**, pega TODO el contenido de [supabase/instalar.sql](supabase/instalar.sql) y toca **Run**. Si sale un aviso de que la consulta puede borrar datos, confirma: es por las funciones de borrar mensajes y cuentas, y al instalar no se borra nada. Al final debe decir «Listo: ya se pueden crear cuentas en Limón y Mora».

Mientras no hagas el paso 5, el juego funciona, pero sin cuentas, monedas, amigos ni charla: el avance queda en cada navegador. Cuando `instalar.sql` cambie, pégalo otra vez; no pierde lo guardado.

> Usa solo la clave **publishable**: llega al navegador y cualquiera la puede ver, para eso está hecha. La que empieza por `sb_secret_` da acceso a todo el proyecto. Si la pones por error, el juego no arranca ni se publica.
>
> El `.env` no se sube a git. La contraseña de la base de datos no va en ningún archivo del juego.
>
> El panel de Supabase puede marcar las funciones `lm_…` como abiertas a cualquiera. Es a propósito: son la única puerta del juego, y cada una revisa quién llama. Las tablas no se pueden leer desde internet.

## 2. Probar en tu computador

```bash
npm install
npm start
```

Abre http://localhost:5173 en dos navegadores distintos, o en una ventana normal y una de incógnito. Inscribe a una persona en cada uno, agrégalas como amigas, manda un mensaje e invita a jugar.

Las cuentas que crees así quedan en tu Supabase de verdad. Para probar sin dejar nada, usa `npm run demo`.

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

- Inscribirse en los dos, agregarse como amigos y mandarse un mensaje.
- Jugar con un amigo: mandar el enlace o invitarlo, y entrar.
- Mover las dos frutas, poner pausa y seguir.
- Recargar la página en uno de los dos y volver a entrar.
- Ganar una partida y ver que llegan las monedas.
- Entrar con el mismo ID en otro celular y ver que está todo.

## Límites del plan gratis

| | Qué pasa |
|---|---|
| Supabase, 200 conexiones a la vez | Unas 200 personas con el juego abierto al tiempo. A quien no alcance, los mensajes y las invitaciones le llegan con hasta 40 segundos de demora, y no puede jugar en dos dispositivos hasta que haya cupo |
| Supabase, 500 MB de base de datos | De cada charla se guardan los últimos 200 mensajes, así que alcanza para muchas cuentas |
| Supabase, 2 millones de mensajes al mes | Casi no se gastan: la partida va directo entre los dos dispositivos. Si su red no lo permite, pasa por Supabase, y ahí alcanzan para unas 24 horas de juego al mes y unas 4 partidas a la vez |
| Supabase pausa el proyecto tras 7 días sin usar la base de datos | Mientras entre gente con cuenta no pasa. Si se pausa, llega un correo antes y se reactiva desde el panel con **Resume project** |
| Vercel gratis (Hobby) | Es para uso personal o no comercial. Para ganar dinero con el juego hace falta un plan pago |

## Si algo falla

| Mensaje | Qué revisar |
|---|---|
| «Falta conectar Supabase» | `.env` está vacío, o no reiniciaste con `npm start` después de llenarlo |
| Vercel dice «Faltan SUPABASE_URL…» y «exited with 1» | Agrega las dos variables en **Environment Variables** del proyecto y luego, en **Deployments**, toca **Redeploy** |
| «No se pudo conectar» | La dirección o la clave en `.env`, si el proyecto de Supabase está pausado y el paso 4 de Supabase |
| «Las cuentas todavía no están encendidas en este juego» | Falta el paso 5 de Supabase. Si ya lo hiciste, recarga la página |
| No llegan las monedas | Se mandan solas cuando vuelve la conexión. Si ganó sin energía, esa partida no da monedas |
| Los mensajes llegan con demora | El paso 4 de Supabase |
| «Esperando a la otra persona» y no avanza | Que el código sea el mismo y que quien creó la sala tenga el juego abierto |

## Si alguien olvida su clave

El juego no pide correo, así que no puede recuperarla sola. Tú le puedes poner una nueva en **SQL Editor**, cambiando el ID y la clave:

```sql
update limonymora.jugadores set clave = extensions.crypt('clave-nueva', extensions.gen_salt('bf', 10)) where id = 12345678;
delete from limonymora.sesiones where jugador = 12345678;
```

Antes asegúrate de que quien la pide es dueño de la cuenta: el ID no es secreto, lo tienen todos sus amigos.

## Privacidad

De cada cuenta, Supabase guarda el nombre, que puede ser inventado, el avatar, la clave cifrada, las estadísticas, la lista de amigos y los últimos 200 mensajes de cada charla. No se pide correo, teléfono ni edad.

- Quien administra el proyecto de Supabase puede leer los mensajes. No hay filtro de groserías, pero solo se escriben las personas que se aceptaron como amigas, y cualquiera puede bloquear.
- Quitar o bloquear a alguien borra la charla para los dos.
- En Perfil, **Borrar cuenta** elimina todo lo de esa persona.
- Quien juega sin inscribirse solo guarda datos en su navegador. Al jugar en dos dispositivos, su nombre y su avatar le llegan a la otra persona.

En la conexión directa los dos dispositivos se intercambian su dirección IP, como en una videollamada; para encontrarla le preguntan a un servidor de Google y a uno de Cloudflare.
