-- © 2026 FilyRincon. Todos los derechos reservados.
-- Limón y Mora: cuentas, monedas, energía, amigos, charla y juego al azar.
--
-- Cómo se usa: en el panel de Supabase abre «SQL Editor», pega TODO este archivo y toca «Run».
-- Se puede correr otra vez sin perder nada: solo crea lo que falta y actualiza las funciones.
--
-- Las tablas quedan en un esquema aparte que no se puede leer desde internet. El juego solo puede llamar
-- las funciones lm_..., y cada una revisa quién llama y qué puede hacer.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists limonymora;
revoke all on schema limonymora from public;

/* ── Tablas ── */

create table if not exists limonymora.jugadores (
  id              bigint primary key,                    -- el ID de 8 números que la gente comparte
  nombre          text not null,
  avatar          jsonb not null,
  clave           text not null,                         -- cifrada: nadie puede leerla, ni desde el panel
  buzon           uuid not null default gen_random_uuid(),
  monedas         int not null default 100 check (monedas >= 0),
  energia         int not null default 10,
  energia_desde   timestamptz not null default now(),
  xp              int not null default 0,
  segundos        float8 not null default 0,
  ganadas         int not null default 0,
  perdidas        int not null default 0,
  maximo          int not null default 0,
  regalo_dia      date,
  regalo_racha    int not null default 0,
  ultima          text not null default '',              -- las últimas 20 partidas anotadas, para no contarlas dos veces
  creado          timestamptz not null default now(),
  visto           timestamptz not null default now()
);
create table if not exists limonymora.sesiones (
  huella   text primary key,
  jugador  bigint not null references limonymora.jugadores on delete cascade,
  usada    timestamptz not null default now()
);
create index if not exists sesiones_jugador on limonymora.sesiones (jugador);
create table if not exists limonymora.niveles (
  jugador  bigint not null references limonymora.jugadores on delete cascade,
  nivel    int not null,
  vasos    int not null,
  segundos float8 not null,
  primary key (jugador, nivel)
);
create table if not exists limonymora.cosas (
  jugador  bigint not null references limonymora.jugadores on delete cascade,
  cosa     text not null,
  primary key (jugador, cosa)
);
create table if not exists limonymora.dias (
  jugador   bigint not null references limonymora.jugadores on delete cascade,
  dia       date not null,
  ganadas   int not null default 0,
  juntos    int not null default 0,
  vasos     int not null default 0,
  calcos    int not null default 0,
  segundos  float8 not null default 0,
  perfectas int not null default 0,
  cobradas  text[] not null default '{}',
  primary key (jugador, dia)
);
create table if not exists limonymora.amistades (
  a       bigint not null references limonymora.jugadores on delete cascade,
  b       bigint not null references limonymora.jugadores on delete cascade,
  estado  text not null check (estado in ('pide', 'amigos', 'bloquea')),
  quien   bigint not null,                               -- quien pidió o quien bloqueó
  desde   timestamptz not null default now(),
  primary key (a, b), check (a < b)
);
create index if not exists amistades_b on limonymora.amistades (b);
create table if not exists limonymora.mensajes (
  id      bigint generated always as identity primary key,
  de      bigint not null references limonymora.jugadores on delete cascade,
  para    bigint not null references limonymora.jugadores on delete cascade,
  tipo    text not null check (tipo in ('texto', 'sala')),
  texto   text not null check (length(texto) <= 200),
  leido   boolean not null default false,
  creado  timestamptz not null default now()
);
create index if not exists mensajes_charla on limonymora.mensajes (least(de, para), greatest(de, para), id);
create index if not exists mensajes_sin_leer on limonymora.mensajes (para) where not leido;
create table if not exists limonymora.frenos (
  que     text not null,
  ventana bigint not null,
  veces   int not null default 1,
  primary key (que, ventana)
);
create table if not exists limonymora.catalogo (cosa text primary key, precio int not null);
create table if not exists limonymora.cola (              -- quienes buscan con quién jugar en este momento
  ficha    text primary key,                             -- la inventa el juego de cada persona; aquí solo queda su huella
  modo     text not null,
  jugador  bigint references limonymora.jugadores on delete cascade,    -- nadie, si juega sin cuenta
  nivel    int not null,
  llego    timestamptz not null default now(),
  visto    timestamptz not null default now(),
  sala     text, puesto int, cuantos int, toca int, suerte int          -- lo que le tocó, cuando ya hay con quién
);

do $$ declare t text; begin
  foreach t in array array['jugadores','sesiones','niveles','cosas','dias','amistades','mensajes','frenos','catalogo','cola'] loop
    execute format('alter table limonymora.%I enable row level security', t);
    execute format('revoke all on limonymora.%I from public', t);
  end loop;
end $$;

-- Los mismos precios de publico/src/avatar/catalogo.js. Lo que vale 0 lo tiene todo el mundo.
insert into limonymora.catalogo (cosa, precio) values
  ('fruta:limon', 0), ('fruta:mora', 0), ('fruta:naranja', 0), ('fruta:fresa', 0),
  ('fruta:sandia', 150), ('fruta:kiwi', 150), ('fruta:pina', 300), ('fruta:aguacate', 300),
  ('gorro:gorra', 0), ('gorro:flor', 80), ('gorro:lana', 120), ('gorro:chef', 150), ('gorro:fiesta', 150),
  ('gorro:audifonos', 200), ('gorro:vueltiao', 250), ('gorro:mago', 300), ('gorro:sombrilla', 350), ('gorro:corona', 600),
  ('gafas:redondas', 80), ('gafas:sol', 150), ('gafas:corazon', 200), ('gafas:estrella', 250), ('gafas:antifaz', 300),
  ('gesto:feliz', 0), ('gesto:guino', 0), ('gesto:sorpresa', 60), ('gesto:lengua', 60), ('gesto:enamorado', 120), ('gesto:dormido', 120),
  ('fondo:coral', 0), ('fondo:menta', 0), ('fondo:cielo', 0), ('fondo:uva', 0),
  ('fondo:rayas', 100), ('fondo:rodajas', 150), ('fondo:confeti', 200), ('fondo:noche', 250),
  ('marco:madera', 150), ('marco:luces', 300), ('marco:hielo', 300), ('marco:dorado', 500)
on conflict (cosa) do update set precio = excluded.precio;

/* ── Reglas del juego: lo que más se puede querer cambiar ── */

create or replace function limonymora.reglas() returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'niveles', 300,               -- hasta qué id se guarda: del 101 en adelante son los niveles y del 201 en adelante las pistas de carreras
    'energia', 10,                -- lo máximo que se guarda
    'energia_cada', 480,          -- segundos para que se recargue una
    'llenar', 60,                 -- monedas que cuesta llenarla
    'regalos', '[20, 25, 30, 40, 50, 60, 100]'::jsonb    -- el regalo de cada día seguido
  )
$$;

/** Las misiones. Cada día salen tres seguidas de esta lista. */
create or replace function limonymora.misiones_de(d date) returns table (id text, meta int, premio int)
language sql immutable set search_path = '' as $$
  select m.id, m.meta, m.premio
  from (values (0, 'ganadas', 2, 50), (1, 'calcos', 60, 50), (2, 'juntos', 1, 60),
               (3, 'vasos', 5, 50), (4, 'segundos', 900, 40), (5, 'perfectas', 1, 60)) m (n, id, meta, premio)
  where (m.n - (d - date '2026-01-01') % 6 + 6) % 6 < 3 order by (m.n - (d - date '2026-01-01') % 6 + 6) % 6
$$;

create or replace function limonymora.hoy() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Bogota')::date
$$;

/** Del rango n al n + 1 se necesitan 50 × n de experiencia. */
create or replace function limonymora.rango(xp int) returns int language sql immutable set search_path = '' as $$
  select floor((1 + sqrt(1 + greatest(xp, 0) * 8 / 50.0)) / 2)::int
$$;

/* ── Piezas internas ── */

create or replace function limonymora.falla(que text) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('error', que)
$$;

create or replace function limonymora.huella(texto text) returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(texto, 'sha256'), 'hex')
$$;

/** Un número dentro de sus límites, aunque llegue basura. */
create or replace function limonymora.numero(v jsonb, minimo float8, maximo float8) returns float8
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'number' then least(maximo, greatest(minimo, (v #>> '{}')::numeric::float8)) else minimo end
$$;

/** Cuenta los intentos en un rato. Devuelve true si ya fueron demasiados. */
create or replace function limonymora.frena(cosa text, maximo int, rato int) returns boolean
language plpgsql set search_path = '' as $$
declare v int; w bigint := floor(extract(epoch from now()) / rato);
begin
  insert into limonymora.frenos as f (que, ventana) values (cosa || '/' || rato, w)
    on conflict (que, ventana) do update set veces = f.veces + 1 returning veces into v;
  -- De paso se borran los ratos que ya pasaron, de cualquiera. El final de `que` dice cuánto duraba cada uno.
  if v = 1 then
    delete from limonymora.frenos x using (
      select y.que, y.ventana from limonymora.frenos y
      where y.ventana < floor(extract(epoch from now()) / substring(y.que from '[0-9]+$')::int) limit 200 for update skip locked) viejo
    where x.que = viejo.que and x.ventana = viejo.ventana;
  end if;
  return v > maximo;
end $$;

/** De qué conexión viene, sin guardar la dirección. */
create or replace function limonymora.origen() returns text language plpgsql stable set search_path = '' as $$
declare h jsonb;
begin
  h := nullif(current_setting('request.headers', true), '')::jsonb;
  return left(limonymora.huella('lm' || coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '')), 16);
exception when others then return 'x';
end $$;

/** Quién llama. También lo marca como visto. */
create or replace function limonymora.quien(llave text) returns limonymora.jugadores
language plpgsql set search_path = '' as $$
declare j limonymora.jugadores; n int;
begin
  update limonymora.sesiones set usada = now() where huella = limonymora.huella(llave) returning jugador into j.id;
  if j.id is null then return null; end if;
  select * into j from limonymora.jugadores where id = j.id for update;
  -- La energía que se recargó sola desde la última vez.
  n := floor(extract(epoch from now() - j.energia_desde) / (limonymora.reglas() ->> 'energia_cada')::int);
  if j.energia >= (limonymora.reglas() ->> 'energia')::int then j.energia_desde := now();
  elsif n > 0 then
    j.energia := least((limonymora.reglas() ->> 'energia')::int, j.energia + n);
    j.energia_desde := j.energia_desde + make_interval(secs => n * (limonymora.reglas() ->> 'energia_cada')::int);
  end if;
  update limonymora.jugadores set visto = now(), energia = j.energia, energia_desde = j.energia_desde where id = j.id returning * into j;
  return j;
end $$;

create or replace function limonymora.abre_sesion(quien bigint) returns text language plpgsql set search_path = '' as $$
declare llave text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into limonymora.sesiones (huella, jugador) values (limonymora.huella(llave), quien);
  -- Quedan abiertas las 10 más recientes.
  delete from limonymora.sesiones where jugador = quien and huella not in
    (select huella from limonymora.sesiones where jugador = quien order by usada desc, huella limit 10);
  return llave;
end $$;

create or replace function limonymora.nombre_bueno(texto text) returns text language sql immutable set search_path = '' as $$
  select left(trim(regexp_replace(regexp_replace(coalesce(texto, ''), '[[:cntrl:]<>&"/\\]', '', 'g'), ' +', ' ', 'g')), 14)
$$;

/** El avatar con solo lo que esa persona puede usar, o null si trae algo que no es suyo. */
create or replace function limonymora.avatar_de(quien bigint, a jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare capa text; pieza text; sale jsonb := '{}';
begin
  foreach capa in array array['fruta', 'gesto', 'gorro', 'gafas', 'fondo', 'marco'] loop
    pieza := coalesce(a ->> capa, '');
    if pieza = '' then
      if capa in ('fruta', 'gesto', 'fondo') then return null; end if;
    elsif not exists (select 1 from limonymora.catalogo c where c.cosa = capa || ':' || pieza and (c.precio = 0
        or exists (select 1 from limonymora.cosas x where x.jugador = quien and x.cosa = c.cosa))) then return null;
    end if;
    sale := sale || jsonb_build_object(capa, pieza);
  end loop;
  return sale;
end $$;

/** Lo que otras personas pueden ver de alguien. */
create or replace function limonymora.ficha(j limonymora.jugadores) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', j.id, 'nombre', j.nombre, 'avatar', j.avatar, 'rango', limonymora.rango(j.xp), 'maximo', j.maximo,
    'ganadas', j.ganadas, 'vasos', (select coalesce(sum(n.vasos), 0) from limonymora.niveles n where n.jugador = j.id and n.nivel between 101 and 200),
    'hace', floor(extract(epoch from now() - j.visto)))
$$;

/** Toca la campana de alguien. No lleva el mensaje: solo le dice a su juego que pregunte. */
create or replace function limonymora.avisa(quien bigint, que text) returns void language plpgsql set search_path = '' as $$
begin
  perform realtime.send(jsonb_build_object('que', que), 'aviso', 'buzon:' || (select buzon from limonymora.jugadores where id = quien), false);
exception when others then null;      -- sin campana el juego pregunta cada tanto
end $$;

create or replace function limonymora.pendientes(yo bigint) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'sin_leer', (select count(*) from limonymora.mensajes where para = yo and not leido),
    'solicitudes', (select count(*) from limonymora.amistades x where yo in (x.a, x.b) and x.estado = 'pide' and x.quien <> yo),
    -- La invitación a jugar más reciente. A los tres minutos se da por vieja.
    'invita', (select jsonb_build_object('mensaje', m.id, 'codigo', m.texto, 'de', limonymora.ficha(j))
      from limonymora.mensajes m join limonymora.jugadores j on j.id = m.de
      where m.para = yo and m.tipo = 'sala' and not m.leido and m.creado > now() - interval '3 minutes' order by m.id desc limit 1))
$$;

/** Todo lo que el juego muestra de quien llama. */
create or replace function limonymora.todo(j limonymora.jugadores) returns jsonb language plpgsql stable set search_path = '' as $$
declare r jsonb := limonymora.reglas(); ra int := limonymora.rango(j.xp); hoy date := limonymora.hoy(); racha int; d limonymora.dias;
begin
  select * into d from limonymora.dias where jugador = j.id and dia = hoy;
  racha := case when j.regalo_dia >= hoy then j.regalo_racha when j.regalo_dia = hoy - 1 then j.regalo_racha % 7 + 1 else 1 end;
  return jsonb_build_object(
    'id', j.id, 'nombre', j.nombre, 'avatar', j.avatar, 'buzon', j.buzon,
    'monedas', j.monedas, 'energia', j.energia, 'energia_max', (r ->> 'energia')::int, 'llenar', (r ->> 'llenar')::int,
    'energia_en', case when j.energia >= (r ->> 'energia')::int then null
      else greatest(0, ceil((r ->> 'energia_cada')::int - extract(epoch from now() - j.energia_desde))) end,
    'rango', ra, 'xp', j.xp - 25 * ra * (ra - 1), 'xp_meta', 50 * ra,
    'tope', (r ->> 'niveles')::int,                    -- así el juego sabe que esta copia ya conoce los niveles largos
    'segundos', j.segundos, 'ganadas', j.ganadas, 'perdidas', j.perdidas, 'maximo', j.maximo,
    'niveles', (select coalesce(jsonb_object_agg(n.nivel, jsonb_build_object('n', n.vasos, 't', n.segundos)), '{}') from limonymora.niveles n where n.jugador = j.id),
    'cosas', (select coalesce(jsonb_agg(c.cosa), '[]') from limonymora.cosas c where c.jugador = j.id),
    'regalo', jsonb_build_object('dia', racha, 'listo', j.regalo_dia is null or j.regalo_dia < hoy, 'premios', r -> 'regalos'),
    'misiones', (select jsonb_agg(jsonb_build_object('id', m.id, 'meta', m.meta, 'premio', m.premio,
        'avance', least(m.meta, floor(coalesce((to_jsonb(d) ->> m.id)::float8, 0))), 'cobrada', m.id = any (coalesce(d.cobradas, '{}'))))
      from limonymora.misiones_de(hoy) m)
  ) || limonymora.pendientes(j.id);
end $$;

/* ── Lo que el juego puede llamar ── */

/** Qué copia de este archivo está instalada. La compara `npm run revisa`; si cambias algo aquí, `npm test` dice qué poner. */
create or replace function public.lm_version() returns jsonb language sql immutable set search_path = '' as $$
  select '{"version": "53e5b05f"}'::jsonb
$$;

/** Inscribe a alguien. `antes` es lo que ya había jugado sin cuenta en ese dispositivo. */
create or replace function public.lm_crea(nombre text, clave text, avatar jsonb, antes jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores; n int; v int; suma int := 0; bueno text := limonymora.nombre_bueno(nombre); a jsonb := limonymora.avatar_de(0, avatar);
begin
  if bueno = '' then return limonymora.falla('nombre'); end if;
  if clave is null or length(clave) < 6 or octet_length(clave) > 72 then return limonymora.falla('clave'); end if;
  if a is null then return limonymora.falla('avatar'); end if;
  if limonymora.frena('crea:' || limonymora.origen(), 30, 3600) or limonymora.frena('crea', 300, 3600) then return limonymora.falla('espera'); end if;
  loop
    j.id := 10000000 + (('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 90000000);
    exit when not exists (select 1 from limonymora.jugadores where id = j.id);
  end loop;
  insert into limonymora.jugadores (id, nombre, avatar, clave, segundos, ganadas, perdidas, maximo) values (
    j.id, bueno, a, extensions.crypt(clave, extensions.gen_salt('bf', 10)),
    limonymora.numero(antes -> 'segundos', 0, 3600000), limonymora.numero(antes -> 'ganadas', 0, 10000)::int,
    limonymora.numero(antes -> 'perdidas', 0, 10000)::int, limonymora.numero(antes -> 'maximo', 0, (limonymora.reglas() ->> 'niveles')::int)::int);
  -- Del 1 al 30 eran los niveles cortos de antes: también valen.
  for n in 1 .. (limonymora.reglas() ->> 'niveles')::int loop
    v := limonymora.numero(antes -> 'niveles' -> n::text -> 'n', 0, 3)::int;
    if v > 0 then
      insert into limonymora.niveles values (j.id, n, v, limonymora.numero(antes -> 'niveles' -> n::text -> 't', 5, 3600));
      if n <= 200 then suma := suma + v; end if;
    end if;
  end loop;
  -- Los vasos que ya tenía también valen.
  update limonymora.jugadores set monedas = monedas + suma * 10, xp = suma * 5 where id = j.id returning * into j;
  return jsonb_build_object('llave', limonymora.abre_sesion(j.id), 'yo', limonymora.todo(j));
end $$;

/** Entra con su ID y su clave desde cualquier dispositivo. */
create or replace function public.lm_entra(id bigint, clave text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores; mio text := 'entra:' || coalesce(id, 0) || ':' || limonymora.origen();
begin
  -- Pocos intentos desde cada conexión, y algunos más en total: así un extraño no la deja por fuera a ella.
  if limonymora.frena('entra:' || limonymora.origen(), 40, 900) or limonymora.frena(mio, 8, 900) or limonymora.frena('entra:' || coalesce(id, 0), 60, 900)
    then return limonymora.falla('espera'); end if;
  select * into j from limonymora.jugadores x where x.id = lm_entra.id;
  -- Si el ID no existe se tarda lo mismo y dice lo mismo, para no contar cuáles existen.
  if extensions.crypt(coalesce(clave, ''), coalesce(j.clave, '$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5BrXhV2o5b1Q0oA7mI8Yy2rWl2J5e')) is distinct from j.clave then
    return limonymora.falla('no-coincide');
  end if;
  delete from limonymora.frenos where que in (mio || '/900', 'entra:' || j.id || '/900');
  return jsonb_build_object('llave', limonymora.abre_sesion(j.id), 'yo', limonymora.todo(j));
end $$;

create or replace function public.lm_yo(llave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave);
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  return jsonb_build_object('yo', limonymora.todo(j));
end $$;

/** Solo lo pendiente: se pregunta seguido, así que es corto. */
create or replace function public.lm_late(llave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave);
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  return limonymora.pendientes(j.id);
end $$;

create or replace function public.lm_sale(llave text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from limonymora.sesiones where huella = limonymora.huella(llave);
  return '{}';
end $$;

create or replace function public.lm_cambia(llave text, nombre text default null, avatar jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave); n text := limonymora.nombre_bueno(nombre); a jsonb;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if nombre is not null and n = '' then return limonymora.falla('nombre'); end if;
  if avatar is not null then
    a := limonymora.avatar_de(j.id, avatar);
    if a is null then return limonymora.falla('avatar'); end if;
  end if;
  update limonymora.jugadores x set nombre = coalesce(nullif(n, ''), x.nombre), avatar = coalesce(a, x.avatar) where x.id = j.id returning * into j;
  return jsonb_build_object('yo', limonymora.todo(j));
end $$;

/** Cambia la clave y cierra las sesiones de los demás dispositivos. */
create or replace function public.lm_clave(llave text, nueva text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave);
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if nueva is null or length(nueva) < 6 or octet_length(nueva) > 72 then return limonymora.falla('clave'); end if;
  if limonymora.frena('clave:' || j.id, 5, 3600) then return limonymora.falla('espera'); end if;
  update limonymora.jugadores set clave = extensions.crypt(nueva, extensions.gen_salt('bf', 10)) where id = j.id;
  delete from limonymora.sesiones where jugador = j.id and huella <> limonymora.huella(llave);
  return '{}';
end $$;

/** Borra la cuenta y todo lo suyo. Pide la clave para que no sea por accidente. */
create or replace function public.lm_borra(llave text, clave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave);
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if limonymora.frena('borra:' || j.id, 5, 900) then return limonymora.falla('espera'); end if;
  if extensions.crypt(coalesce(clave, ''), j.clave) <> j.clave then return limonymora.falla('no-coincide'); end if;
  delete from limonymora.jugadores where id = j.id;
  return '{}';
end $$;

/**
 * Anota una partida y paga el premio. `p` trae { clave, jugados } y, si terminó, { nivel, gana, vasos, segundos, calcos, juntos }.
 * Ganar gasta 1 de energía y da monedas; una carrera también da algo si se pierde. Sin energía se guarda todo igual, pero sin monedas.
 */
create or replace function public.lm_partida(llave text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  j limonymora.jugadores := limonymora.quien(llave); hoy date := limonymora.hoy(); lleno int := (limonymora.reglas() ->> 'energia')::int;
  niv int := limonymora.numero(p -> 'nivel', 0, (limonymora.reglas() ->> 'niveles')::int)::int;
  gana boolean := coalesce(p -> 'gana' = 'true' and niv > 0, false); pierde boolean := coalesce(p -> 'gana' = 'false' and niv > 0, false);
  vas int := limonymora.numero(p -> 'vasos', 1, 3)::int; tiempo float8 := limonymora.numero(p -> 'segundos', 5, 3600);
  con_amigo boolean := coalesce(p -> 'juntos' = 'true', false); jugados float8 := limonymora.numero(p -> 'jugados', 0, 3600);
  cual text := left(replace(p ->> 'clave', ' ', ''), 60);
  cal int := limonymora.numero(p -> 'calcos', 0, 100)::int; tenia int; mon int := 0; exper int := 0; sube int; paga boolean;
  carrera boolean := niv > 200; num int := niv % 100;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if coalesce(cual, '') = '' then return limonymora.falla('datos'); end if;
  if cual = any (string_to_array(j.ultima, ' ')) then return jsonb_build_object('yo', limonymora.todo(j)); end if;
  if limonymora.frena('partida:' || j.id, 40, 300) then return limonymora.falla('espera'); end if;
  paga := j.energia > 0 and (gana or (pierde and carrera));
  if carrera then
    vas := 0;
    if gana or pierde then exper := case when gana then 35 else 15 end; end if;
    if paga then mon := case when gana then 60 else 20 end; end if;
    if gana then
      insert into limonymora.niveles as n (jugador, nivel, vasos, segundos) values (j.id, niv, 1, tiempo)
        on conflict on constraint niveles_pkey do update set segundos = least(n.segundos, excluded.segundos);
    end if;
  elsif gana then
    select n.vasos into tenia from limonymora.niveles n where n.jugador = j.id and n.nivel = niv;
    exper := 20 + 10 * vas + num;
    -- Pagan más los vasos que no tenía y jugar con alguien más.
    if paga then mon := 25 + 15 * vas + num + 30 * greatest(0, vas - coalesce(tenia, 0)) + case when con_amigo then 15 else 0 end; end if;
    insert into limonymora.niveles as n (jugador, nivel, vasos, segundos) values (j.id, niv, vas, tiempo)
      on conflict on constraint niveles_pkey do update set vasos = greatest(n.vasos, excluded.vasos),
        segundos = case when excluded.vasos > n.vasos then excluded.segundos
          when excluded.vasos = n.vasos then least(n.segundos, excluded.segundos) else n.segundos end;
  elsif pierde then exper := 2;
  end if;
  insert into limonymora.dias as d (jugador, dia, ganadas, juntos, vasos, calcos, segundos, perfectas)
    values (j.id, hoy, gana::int, (gana and con_amigo)::int, case when gana then vas else 0 end, case when gana then cal else 0 end,
      jugados, (gana and vas = 3)::int)
    on conflict on constraint dias_pkey do update set ganadas = d.ganadas + excluded.ganadas, juntos = d.juntos + excluded.juntos, vasos = d.vasos + excluded.vasos,
      calcos = d.calcos + excluded.calcos, segundos = d.segundos + excluded.segundos, perfectas = d.perfectas + excluded.perfectas;
  delete from limonymora.dias x where x.jugador = j.id and x.dia < hoy - 7;
  -- Cada rango nuevo trae 50 monedas.
  sube := limonymora.rango(j.xp + exper) - limonymora.rango(j.xp);
  update limonymora.jugadores x set
    ultima = array_to_string((array_prepend(cual, string_to_array(x.ultima, ' ')))[1:20], ' '), segundos = x.segundos + jugados, ganadas = x.ganadas + gana::int, perdidas = x.perdidas + pierde::int,
    maximo = greatest(x.maximo, case when carrera then 0 else niv end), xp = x.xp + exper, monedas = x.monedas + mon + 50 * sube,
    energia = x.energia - paga::int, energia_desde = case when paga and x.energia >= lleno then now() else x.energia_desde end
    where x.id = j.id returning * into j;
  return jsonb_build_object('yo', limonymora.todo(j), 'premio', case when gana or pierde then jsonb_build_object(
    'monedas', mon, 'xp', exper, 'rango', case when sube > 0 then limonymora.rango(j.xp) end, 'extra', 50 * sube, 'sin_energia', (gana or carrera) and not paga) end);
end $$;

create or replace function public.lm_compra(llave text, cosa text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave); vale int;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if lm_compra.cosa = 'energia' then
    if j.energia >= (limonymora.reglas() ->> 'energia')::int then return limonymora.falla('llena'); end if;
    vale := (limonymora.reglas() ->> 'llenar')::int;
  else
    select c.precio into vale from limonymora.catalogo c where c.cosa = lm_compra.cosa;
    if vale is null then return limonymora.falla('datos'); end if;
    if vale = 0 or exists (select 1 from limonymora.cosas c where c.jugador = j.id and c.cosa = lm_compra.cosa) then return limonymora.falla('ya-la-tienes'); end if;
  end if;
  if j.monedas < vale then return limonymora.falla('sin-monedas'); end if;
  if lm_compra.cosa <> 'energia' then insert into limonymora.cosas values (j.id, lm_compra.cosa); end if;
  update limonymora.jugadores x set monedas = x.monedas - vale,
    energia = case when lm_compra.cosa = 'energia' then (limonymora.reglas() ->> 'energia')::int else x.energia end where x.id = j.id returning * into j;
  return jsonb_build_object('yo', limonymora.todo(j));
end $$;

/** El regalo del día: monedas y la energía llena. */
create or replace function public.lm_regalo(llave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave); hoy date := limonymora.hoy(); racha int; da int;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if j.regalo_dia >= hoy then return limonymora.falla('ya-cobrado'); end if;
  racha := case when j.regalo_dia = hoy - 1 then j.regalo_racha % 7 + 1 else 1 end;
  da := (limonymora.reglas() -> 'regalos' ->> (racha - 1))::int;
  update limonymora.jugadores x set regalo_dia = hoy, regalo_racha = racha, monedas = x.monedas + da,
    energia = (limonymora.reglas() ->> 'energia')::int where x.id = j.id returning * into j;
  return jsonb_build_object('yo', limonymora.todo(j), 'premio', jsonb_build_object('monedas', da));
end $$;

create or replace function public.lm_mision(llave text, mision text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave); hoy date := limonymora.hoy(); m record; d limonymora.dias;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  select * into m from limonymora.misiones_de(hoy) x where x.id = mision;
  select * into d from limonymora.dias x where x.jugador = j.id and x.dia = hoy;
  if m.id is null or d.jugador is null or (to_jsonb(d) ->> m.id)::float8 < m.meta then return limonymora.falla('datos'); end if;
  if m.id = any (d.cobradas) then return limonymora.falla('ya-cobrado'); end if;
  update limonymora.dias x set cobradas = x.cobradas || m.id where x.jugador = j.id and x.dia = hoy;
  update limonymora.jugadores x set monedas = x.monedas + m.premio where x.id = j.id returning * into j;
  return jsonb_build_object('yo', limonymora.todo(j), 'premio', jsonb_build_object('monedas', m.premio));
end $$;

/* ── Amigos y charla ── */

create or replace function limonymora.son_amigos(uno bigint, dos bigint) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from limonymora.amistades where a = least(uno, dos) and b = greatest(uno, dos) and estado = 'amigos')
$$;

/** Busca a alguien por su ID, para ver quién es antes de agregarlo. */
create or replace function public.lm_busca(llave text, otro bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave); o limonymora.jugadores;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if limonymora.frena('busca:' || j.id, 30, 600) then return limonymora.falla('espera'); end if;
  select * into o from limonymora.jugadores where id = otro;
  if o.id is null or exists (select 1 from limonymora.amistades x where x.a = least(j.id, otro) and x.b = greatest(j.id, otro)
    and x.estado = 'bloquea' and x.quien = otro) then return limonymora.falla('no-existe'); end if;
  if o.id = j.id then return limonymora.falla('eres-tu'); end if;
  return jsonb_build_object('ficha', limonymora.ficha(o) - 'hace',
    'estado', (select case when x.estado = 'pide' and x.quien = j.id then 'pedido' else x.estado end
      from limonymora.amistades x where x.a = least(j.id, otro) and x.b = greatest(j.id, otro)));
end $$;

create or replace function limonymora.lista_amigos(yo bigint) returns jsonb language sql stable set search_path = '' as $$
  with todos as (
    select x.estado, x.quien, j as persona, j.id, j.visto from limonymora.amistades x
    join limonymora.jugadores j on j.id = case when x.a = yo then x.b else x.a end where yo in (x.a, x.b))
  select jsonb_build_object(
    'amigos', coalesce((select jsonb_agg(limonymora.ficha(t.persona) || jsonb_build_object(
        'sin_leer', (select count(*) from limonymora.mensajes m where m.de = t.id and m.para = yo and not m.leido),
        'ultimo', (select jsonb_build_object('texto', m.texto, 'tipo', m.tipo, 'mio', m.de = yo, 'hace', floor(extract(epoch from now() - m.creado)))
          from limonymora.mensajes m where least(m.de, m.para) = least(yo, t.id) and greatest(m.de, m.para) = greatest(yo, t.id) order by m.id desc limit 1))
        order by t.visto desc) from todos t where t.estado = 'amigos'), '[]'),
    'piden', coalesce((select jsonb_agg(limonymora.ficha(t.persona) - 'hace') from todos t where t.estado = 'pide' and t.quien <> yo), '[]'),
    'pedidos', coalesce((select jsonb_agg(limonymora.ficha(t.persona) - 'hace') from todos t where t.estado = 'pide' and t.quien = yo), '[]'),
    'bloqueados', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nombre', (t.persona).nombre)) from todos t where t.estado = 'bloquea' and t.quien = yo), '[]'))
$$;

create or replace function public.lm_amigos(llave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave);
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  return limonymora.lista_amigos(j.id) || limonymora.pendientes(j.id);
end $$;

/** `que` es 'pide', 'acepta', 'quita', 'bloquea' o 'desbloquea'. Si las dos personas se piden, quedan amigas. */
create or replace function public.lm_amigo(llave text, otro bigint, que text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave); x limonymora.amistades; uno bigint; dos bigint;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if otro = j.id then return limonymora.falla('eres-tu'); end if;
  if not exists (select 1 from limonymora.jugadores where id = otro) then return limonymora.falla('no-existe'); end if;
  uno := least(j.id, otro); dos := greatest(j.id, otro);
  select * into x from limonymora.amistades where a = uno and b = dos for update;
  if que in ('pide', 'acepta') then
    if x.estado = 'bloquea' then return limonymora.falla(case when x.quien = j.id then 'bloqueado' else 'no-existe' end); end if;
    if x.estado = 'pide' and x.quien = otro then
      update limonymora.amistades set estado = 'amigos', desde = now() where a = uno and b = dos;
      perform limonymora.avisa(otro, 'amigos');
    elsif x.a is null and que = 'pide' then
      if limonymora.frena('pide:' || j.id, 20, 3600) then return limonymora.falla('espera'); end if;
      if (select count(*) from limonymora.amistades where j.id in (a, b)) >= 200 then return limonymora.falla('muchos'); end if;
      insert into limonymora.amistades (a, b, estado, quien) values (uno, dos, 'pide', j.id) on conflict do nothing;
      perform limonymora.avisa(otro, 'amigos');
    end if;
  elsif que = 'quita' or que = 'bloquea' then
    -- La charla se borra para las dos personas.
    delete from limonymora.mensajes where least(de, para) = uno and greatest(de, para) = dos;
    if que = 'bloquea' then
      insert into limonymora.amistades as y (a, b, estado, quien) values (uno, dos, 'bloquea', j.id)
        on conflict (a, b) do update set estado = 'bloquea', quien = j.id where y.estado <> 'bloquea';
    else delete from limonymora.amistades where a = uno and b = dos and estado <> 'bloquea';
    end if;
    perform limonymora.avisa(otro, 'amigos');
  elsif que = 'desbloquea' then delete from limonymora.amistades where a = uno and b = dos and estado = 'bloquea' and quien = j.id;
  else return limonymora.falla('datos');
  end if;
  return limonymora.lista_amigos(j.id) || limonymora.pendientes(j.id);
end $$;

/** Los mensajes con un amigo después de `desde`, y los marca como leídos. */
create or replace function public.lm_charla(llave text, otro bigint, desde bigint default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave); hay jsonb;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if not limonymora.son_amigos(j.id, otro) then return limonymora.falla('no-son-amigos'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'mio', m.de = j.id, 'tipo', m.tipo, 'texto', m.texto,
      'hace', floor(extract(epoch from now() - m.creado))) order by m.id), '[]') into hay
    from (select * from limonymora.mensajes x where least(x.de, x.para) = least(j.id, otro) and greatest(x.de, x.para) = greatest(j.id, otro)
      and x.id > desde order by x.id desc limit 80) m;
  update limonymora.mensajes set leido = true where de = otro and para = j.id and not leido;
  return jsonb_build_object('mensajes', hay) || limonymora.pendientes(j.id);
end $$;

/** `tipo` 'sala' invita a jugar: el texto es el código de la sala. */
create or replace function public.lm_escribe(llave text, otro bigint, texto text, tipo text default 'texto') returns jsonb language plpgsql security definer set search_path = '' as $$
declare j limonymora.jugadores := limonymora.quien(llave); m limonymora.mensajes; limpio text;
begin
  if j.id is null then return limonymora.falla('sesion'); end if;
  if not limonymora.son_amigos(j.id, otro) then return limonymora.falla('no-son-amigos'); end if;
  limpio := left(trim(regexp_replace(coalesce(texto, ''), '[[:cntrl:]]+', ' ', 'g')), 200);
  if limpio = '' or tipo is null or tipo not in ('texto', 'sala') or (tipo = 'sala' and limpio !~ '^[A-Z0-9]{4}$') then return limonymora.falla('datos'); end if;
  if limonymora.frena('escribe:' || j.id, 30, 60) then return limonymora.falla('espera'); end if;
  insert into limonymora.mensajes (de, para, tipo, texto) values (j.id, otro, tipo, limpio) returning * into m;
  -- De cada charla se guardan los últimos 200 mensajes.
  if m.id % 20 = 0 then
    delete from limonymora.mensajes x where least(x.de, x.para) = least(j.id, otro) and greatest(x.de, x.para) = greatest(j.id, otro)
      and x.id not in (select y.id from limonymora.mensajes y where least(y.de, y.para) = least(j.id, otro)
        and greatest(y.de, y.para) = greatest(j.id, otro) order by y.id desc limit 200);
  end if;
  perform limonymora.avisa(otro, tipo);
  return jsonb_build_object('mensaje', jsonb_build_object('id', m.id, 'mio', true, 'tipo', m.tipo, 'texto', m.texto, 'hace', 0));
end $$;

/* ── Juego al azar ── */

/**
 * Busca gente para jugar, con cuenta o sin ella. El juego la llama cada dos segundos con la misma `ficha` hasta que le toque una sala:
 * responde { sala, puesto, cuantos, nivel, suerte }, o { esperan, buscan } mientras no hay con quién. Sin `modo` deja de buscar.
 */
create or replace function public.lm_empareja(ficha text, modo text, nivel int default 1, llave text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  mia text := limonymora.huella('cola' || coalesce(ficha, '')); cupo int; quien bigint; codigo text;
  yo limonymora.cola; otra limonymora.cola; grupo text[]; desde timestamptz;
begin
  if length(coalesce(ficha, '')) not between 8 and 80 then return limonymora.falla('datos'); end if;
  if coalesce(modo, '') = '' then delete from limonymora.cola c where c.ficha = mia and c.sala is null; return '{}'; end if;
  cupo := case modo when 'pareja' then 2 when 'trio' then 3 when 'grupo' then 4 when 'carrera' then 4 end;
  if cupo is null then return limonymora.falla('datos'); end if;
  if limonymora.frena('cola:' || limonymora.origen(), 900, 60) then return limonymora.falla('espera'); end if;
  select s.jugador into quien from limonymora.sesiones s where s.huella = limonymora.huella(llave);

  -- De a una persona a la vez, para que nadie quede en dos salas.
  perform pg_advisory_xact_lock(hashtext('lm_empareja'));
  delete from limonymora.cola c where c.visto < now() - case when c.sala is null then interval '7 seconds' else interval '1 minute' end;
  select * into yo from limonymora.cola c where c.ficha = mia;
  -- Desde una conexión no se puede llenar la fila de gente inventada, que nunca entra a la sala.
  if yo.ficha is null and limonymora.frena('azar:' || limonymora.origen(), 30, 60) then return limonymora.falla('espera'); end if;
  if yo.sala is null then
    insert into limonymora.cola as c (ficha, modo, jugador, nivel) values (mia, modo, quien, least(30, greatest(1, coalesce(nivel, 1))))
      on conflict on constraint cola_pkey do update set visto = now(), modo = excluded.modo, jugador = excluded.jugador, nivel = excluded.nivel,
        llego = case when c.modo = excluded.modo then c.llego else now() end returning * into yo;
    grupo := array[mia]; desde := yo.llego;
    for otra in select * from limonymora.cola c where c.modo = yo.modo and c.sala is null and c.ficha <> mia order by c.llego, c.ficha loop
      -- Nadie queda con alguien que bloqueó, ni una cuenta consigo misma.
      continue when exists (select 1 from limonymora.cola g where g.ficha = any (grupo) and (g.jugador = otra.jugador or exists (select 1 from limonymora.amistades x
        where x.a = least(g.jugador, otra.jugador) and x.b = greatest(g.jugador, otra.jugador) and x.estado = 'bloquea')));
      grupo := grupo || otra.ficha; desde := least(desde, otra.llego);
      exit when cardinality(grupo) = cupo;
    end loop;
    -- En grupo no hace falta que se llene: después de 25 segundos empiezan con quienes haya.
    if cardinality(grupo) = cupo or (modo in ('trio', 'grupo') and cardinality(grupo) > 1 and desde < now() - interval '25 seconds') then
      select string_agg(substr('BCDFGHJKMNPQRSTVWXYZ23456789', 1 + get_byte(x.b, i) % 28, 1), '') into codigo
        from (select extensions.gen_random_bytes(4) as b) x, generate_series(0, 3) i;
      -- Juegan el nivel que le toca a quien va más atrás.
      update limonymora.cola c set sala = codigo, puesto = array_position(grupo, c.ficha) - 1, cuantos = cardinality(grupo),
        toca = (select min(g.nivel) from limonymora.cola g where g.ficha = any (grupo)), suerte = get_byte(decode(limonymora.huella(codigo), 'hex'), 0)
        where c.ficha = any (grupo);
      select * into yo from limonymora.cola c where c.ficha = mia;
    end if;
  end if;
  if yo.sala is not null then return jsonb_build_object('sala', yo.sala, 'puesto', yo.puesto, 'cuantos', yo.cuantos, 'nivel', yo.toca, 'suerte', yo.suerte); end if;
  return jsonb_build_object('esperan', (select count(*) from limonymora.cola c where c.modo = yo.modo and c.sala is null),
    'buscan', (select coalesce(jsonb_object_agg(x.modo, x.n), '{}') from (select c.modo, count(*) as n from limonymora.cola c where c.sala is null group by c.modo) x));
end $$;

/* ── Permisos: desde internet solo se pueden llamar las lm_... ── */

do $$ declare f record; begin
  for f in select p.oid::regprocedure as firma, n.nspname as esquema from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'limonymora' or (n.nspname = 'public' and p.proname like 'lm\_%') loop
    execute format('revoke all on function %s from public', f.firma);
    if f.esquema = 'public' then execute format('grant execute on function %s to anon, authenticated', f.firma); end if;
  end loop;
end $$;
notify pgrst, 'reload schema';

select 'Listo: ya se pueden crear cuentas en Limón y Mora.' as resultado;
