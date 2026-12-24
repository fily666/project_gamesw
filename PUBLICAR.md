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

Mientras no hagas el paso 5, el juego funciona, pero sin cuentas, monedas, amigos, charla ni juego al azar: el avance queda en cada navegador. Cuando `instalar.sql` cambie, pégalo otra vez; no pierde lo guardado.

> **Si vienes de la versión 0.8 o una anterior, pégalo otra vez antes de publicar.** El juego al azar lo necesita. Si se te olvida, lo que la gente gane en los niveles nuevos espera en su dispositivo y se anota cuando lo pegues.

Para saber si Supabase está al día con el archivo de esta carpeta:

```bash
npm run revisa
```

Solo pregunta, no cambia nada. Conviene correrlo después de pegar el archivo y antes de publicar.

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

> Mientras `publico/legal/privacidad.html` diga `CORREO-DE-CONTACTO`, no se publica: ni con `npm run publicar` ni desde GitHub. La ley pide un lugar a donde escribir por los datos personales.

## 4. Probar ya publicado

Hazlo con **dos dispositivos en redes distintas**, por ejemplo un computador con wifi y un celular con datos:

- Inscribirse en los dos, agregarse como amigos y mandarse un mensaje.
- Jugar con un amigo: mandar el enlace o invitarlo, y entrar.
- Mover las dos frutas, poner pausa y seguir.
- Tocar **Juego al azar** en los dos, con el mismo modo: se deben encontrar en unos segundos.
- Con cuatro dispositivos, una carrera.
- Recargar la página en uno de los dos y volver a entrar.
- Ganar una partida y ver que llegan las monedas.
- Entrar con el mismo ID en otro celular y ver que está todo.
- Con el juego ya abierto una vez, poner el celular en modo avión, abrirlo de nuevo y jugar en este dispositivo.

## Límites del plan gratis

| | Qué pasa |
|---|---|
| Supabase, 200 conexiones a la vez | Unas 200 personas con el juego abierto al tiempo. A quien no alcance, los mensajes y las invitaciones le llegan con hasta 40 segundos de demora, y no puede jugar en línea hasta que haya cupo |
| Supabase, 500 MB de base de datos | De cada charla se guardan los últimos 200 mensajes, así que alcanza para muchas cuentas |
| Supabase, 2 millones de mensajes al mes | Casi no se gastan: la partida va directo entre los dispositivos. Si la red de alguien no lo permite, pasa por Supabase, y ahí alcanzan para unas 24 horas de juego en pareja al mes y unas 4 partidas a la vez. Entre tres o cuatro personas se gasta algo más del doble |
| Supabase pausa el proyecto tras 7 días sin usar la base de datos | Mientras entre gente con cuenta no pasa. Si se pausa, llega un correo antes y se reactiva desde el panel con **Resume project** |
| Vercel gratis (Hobby) | Es para uso personal o no comercial. Para ganar dinero con el juego hace falta un plan pago |

## Si algo falla

| Mensaje | Qué revisar |
|---|---|
| «Falta conectar Supabase» | `.env` está vacío, o no reiniciaste con `npm start` después de llenarlo |
| Vercel dice «Faltan SUPABASE_URL…» y «exited with 1» | Agrega las dos variables en **Environment Variables** del proyecto y luego, en **Deployments**, toca **Redeploy** |
| «No se pudo conectar» | La dirección o la clave en `.env`, si el proyecto de Supabase está pausado y el paso 4 de Supabase |
| «Las cuentas todavía no están encendidas en este juego» | Falta el paso 5 de Supabase. Si ya lo hiciste, recarga la página |
| Alguien gana un nivel y su cuenta no lo guarda, o lo anota en otro | Supabase tiene un `instalar.sql` anterior: corre `npm run revisa` |
| No llegan las monedas | Se mandan solas cuando vuelve la conexión. Si ganó sin energía, esa partida no da monedas |
| «El juego al azar todavía no está encendido» | Pega otra vez `instalar.sql` y confirma con `npm run revisa` |
| Nadie aparece en «Juego al azar» | Solo junta a quienes buscan el mismo modo en ese momento. Si hay más gente en otro, ahí mismo sale el botón para pasarse |
| Los mensajes llegan con demora | El paso 4 de Supabase |
| «Esperando a la otra persona» y no avanza | Que el código sea el mismo y que quien creó la sala tenga el juego abierto |

## Si alguien olvida su clave

El juego no pide correo, así que no puede recuperarla sola. Tú le puedes poner una nueva en **SQL Editor**, cambiando el ID y la clave:

```sql
update limonymora.jugadores set clave = extensions.crypt('clave-nueva', extensions.gen_salt('bf', 10)) where id = 12345678;
delete from limonymora.sesiones where jugador = 12345678;
```

Antes asegúrate de que quien la pide es dueño de la cuenta: el ID no es secreto, lo tienen todos sus amigos.

## Derechos de autor y parte legal

El juego lleva la firma **© 2026 FilyRincon** en [LICENSE](LICENSE), en cada archivo propio, en la pantalla de inscripción, en Perfil, en Ayuda y en `publico/legal/`. En Colombia la obra está protegida desde que se crea, y se presume que es de quien aparece firmándola, aunque sea con seudónimo (Ley 23 de 1982, artículo 10). Registrarla no es obligatorio, pero deja una prueba con fecha.

Lo que solo puede hacer FilyRincon en persona:

1. **Mantener al día el correo de contacto** de `publico/legal/privacidad.html` y responder lo que llegue. La norma (Decreto 1074 de 2015, artículo 2.2.2.25.3.1, antes artículo 13 del Decreto 1377 de 2013) también pide nombre, domicilio, dirección y teléfono de quien responde por los datos: pregúntale a un abogado cómo cumplirlo si no quieres mostrar tu nombre.
2. **Declarar el seudónimo y luego registrar el juego.** El seudónimo se declara por escritura pública en una notaría y se anota en tu registro civil de nacimiento; esa escritura se adjunta a la solicitud. Después, en la Dirección Nacional de Derecho de Autor, https://www.derechodeautor.gov.co, un videojuego se registra por partes: el código como software, y los personajes y dibujos como obras artísticas. El orden importa: la ley dice que una obra con seudónimo sin registrar se inscribe a nombre del editor (Ley 23, artículo 201).
3. **Decir en el registro que se usó inteligencia artificial** para programar, y qué decidiste y creaste tú: personajes, reglas, niveles. La DNDA solo reconoce como autoras a las personas y ha negado registros de obras hechas solo con instrucciones a una IA.
4. **Registrar «Limón y Mora» como marca** en la Superintendencia de Industria y Comercio, si va a ser un negocio. El derecho de autor protege el juego, no el uso del nombre en el comercio. Antes, busca que nadie lo tenga ya.
5. **Revisar tu contrato de trabajo**, si tienes uno. Lo que se crea para cumplirlo se presume del empleador (Ley 23, artículo 20). Es más claro si el juego se hace fuera del horario, en equipo propio y con un correo personal.

No uses los nombres Fireboy, Watergirl ni Friv para anunciar el juego: son de otros.

**Menores de edad.** Es un juego que van a usar niños y tiene charla. En Colombia la autorización para usar sus datos la da su representante legal: la mamá, el papá o el tutor (Decreto 1074 de 2015, artículo 2.2.2.25.2.9, antes artículo 12 del Decreto 1377), y el Decreto 769 de 2026 les pide a los videojuegos medidas de protección. Lo que hay hoy: solo se charla con amigos aceptados, se puede bloquear, no se piden datos reales, la inscripción pide aceptar con permiso del acudiente y hay cómo reportar. Faltaría comprobar la edad o el permiso de verdad, un control para el acudiente y reportar desde el mismo juego. El decreto también pide enviar cada seis meses un informe de estas medidas al Ministerio TIC (artículo 2.2.31.3.5 del Decreto 1078 de 2015): pregúntale a un abogado si te toca y desde cuándo.

**Si cambias los términos o la privacidad**, cambia la fecha de arriba de la página y avisa en el juego antes, si el cambio es importante. Las cuentas creadas antes del 24 de diciembre de 2026 no los aceptaron al inscribirse.

Esto es una guía, no la opinión de un abogado. Si el juego va a crecer o a ganar dinero, vale la pena que uno la revise.

## Privacidad

Lo que se le dice a quien juega está en `publico/legal/privacidad.html`. Si cambias qué se guarda, cambia también esa página.

De cada cuenta, Supabase guarda el nombre, que puede ser inventado, el avatar, la clave cifrada, las estadísticas, la lista de amigos y los últimos 200 mensajes de cada charla. No se pide correo, teléfono ni edad.

- Quien administra el proyecto de Supabase puede leer los mensajes. No hay filtro de groserías, pero solo se escriben las personas que se aceptaron como amigas, y cualquiera puede bloquear.
- Quitar o bloquear a alguien borra la charla para los dos.
- En Perfil, **Borrar cuenta** elimina todo lo de esa persona.
- Quien juega sin inscribirse solo guarda datos en su navegador. Al jugar en línea, su nombre y su avatar les llegan a las demás personas.
- En el juego al azar se juega con gente que no se conoce: ven el nombre, el avatar y el ID, y solo se pueden mandar las frases cortas de la partida. Para charlar hay que aceptarse como amigos, y a quien se bloquea no vuelve a tocar.

El juego no le pide nada a otros sitios para abrir: las tipografías y la librería van adentro.

En la conexión directa los dispositivos se intercambian su dirección IP, como en una videollamada, también en el juego al azar; para encontrarla le preguntan a un servidor de Google y a uno de Cloudflare.
