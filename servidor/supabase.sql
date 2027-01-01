-- Buzón cifrado para igualar los aparatos de la tienda.
-- El servidor solo guarda texto cifrado: la clave vive en el iPad y el iPhone.
-- Nadie puede leer ni escribir las tablas directamente, solo pasar por estas funciones.
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create table if not exists privado.tiendas (id text primary key, creada timestamptz not null default now());
create sequence if not exists privado.turno;
create table if not exists privado.registros (
  tienda text not null references privado.tiendas on delete cascade,
  id text not null, turno bigint not null, m bigint not null, dato text not null,
  primary key (tienda, id));
create index if not exists registros_turno on privado.registros (tienda, turno);
-- Cada aparato unido tiene su propio pase. Al quitarlo, el servidor deja de atenderlo.
create table if not exists privado.aparatos (
  tienda text not null references privado.tiendas on delete cascade,
  id text not null, nombre text not null default '', alta timestamptz not null default now(), visto timestamptz not null default now(),
  primary key (tienda, id));
create table if not exists privado.enlaces (id text primary key, tienda text not null references privado.tiendas on delete cascade, dato text not null, vence timestamptz not null);
create table if not exists privado.fallos (at timestamptz not null default now());
alter table privado.tiendas enable row level security;
alter table privado.registros enable row level security;
alter table privado.aparatos enable row level security;
alter table privado.enlaces enable row level security;
alter table privado.fallos enable row level security;

create or replace function privado.llave(p text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;

-- Comprueba la llave de la tienda y el pase del aparato antes de cualquier cosa.
create or replace function privado.pase(p_llave text, p_aparato text) returns text language plpgsql set search_path = '' as $$
declare t text := privado.llave(p_llave); a text := privado.llave(p_aparato);
begin
  if t is null or not exists (select 1 from privado.tiendas where id = t) then raise exception 'sin tienda'; end if;
  if a is null or not exists (select 1 from privado.aparatos where tienda = t and id = a) then raise exception 'retirado'; end if;
  update privado.aparatos set visto = now() where tienda = t and id = a and visto < now() - interval '30 seconds';
  return t;
end $$;

-- El primer aparato crea la tienda. El tope evita que un extraño llene el espacio.
create or replace function public.crear_tienda(p_llave text, p_aparato text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(p_llave !~ '^[0-9a-f]{64}$' or p_aparato !~ '^[0-9a-f]{64}$', true) then raise exception 'llave'; end if;
  perform pg_advisory_xact_lock(7001);
  if exists (select 1 from privado.tiendas where id = privado.llave(p_llave)) then perform privado.pase(p_llave, p_aparato); return true; end if;
  if (select count(*) from privado.tiendas) >= 1 then raise exception 'ocupada'; end if;
  insert into privado.tiendas (id) values (privado.llave(p_llave));
  insert into privado.aparatos (tienda, id) values (privado.llave(p_llave), privado.llave(p_aparato));
  return true;
end $$;

-- Guarda cada registro una sola vez; si ya existe, solo cambia con una versión más nueva.
-- El candado por tienda hace que los turnos se publiquen en orden y nadie se salte uno.
create or replace function public.subir(p_llave text, p_aparato text, p_filas jsonb) returns integer language plpgsql security definer set search_path = '' as $$
declare t text := privado.pase(p_llave, p_aparato); f jsonb; n integer := 0;
begin
  if jsonb_typeof(p_filas) <> 'array' or jsonb_array_length(p_filas) > 500 then raise exception 'lote'; end if;
  perform pg_advisory_xact_lock(hashtextextended(t, 0));
  for f in select * from jsonb_array_elements(p_filas) loop
    if length(f->>'id') > 200 or length(f->>'dato') > 1500000 then raise exception 'tamaño'; end if;
    insert into privado.registros as r (tienda, id, turno, m, dato)
      values (t, f->>'id', nextval('privado.turno'), (f->>'m')::bigint, f->>'dato')
      on conflict (tienda, id) do update set turno = excluded.turno, m = excluded.m, dato = excluded.dato where excluded.m > r.m;
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.bajar(p_llave text, p_aparato text, p_desde bigint) returns table (id text, turno bigint, dato text) language plpgsql security definer set search_path = '' as $$
declare t text := privado.pase(p_llave, p_aparato);
begin
  return query select q.id, q.turno, q.dato from (
    select r.id, r.turno, r.dato, sum(length(r.dato)) over (order by r.turno) - length(r.dato) as antes
    from (select * from privado.registros z where z.tienda = t and z.turno > p_desde order by z.turno limit 500) r) q
    where q.antes < 2000000 order by q.turno;
end $$;

-- Para unir otro aparato: un código de 8 números que dura 10 minutos y sirve una vez.
create or replace function public.ofrecer_enlace(p_llave text, p_aparato text, p_id text, p_dato text) returns boolean language plpgsql security definer set search_path = '' as $$
declare t text := privado.pase(p_llave, p_aparato);
begin
  if length(p_id) > 100 or length(p_dato) > 1000 then raise exception 'tamaño'; end if;
  delete from privado.enlaces where true; -- solo vale el último código
  insert into privado.enlaces (id, tienda, dato, vence) values (p_id, t, p_dato, now() + interval '10 minutes');
  return true;
end $$;
create or replace function public.tomar_enlace(p_id text, p_aparato text) returns text language plpgsql security definer set search_path = '' as $$
declare r text; t text;
begin
  if coalesce(p_aparato !~ '^[0-9a-f]{64}$', true) then raise exception 'aparato'; end if;
  perform pg_advisory_xact_lock(7002);
  delete from privado.fallos where at < now() - interval '10 minutes';
  if (select count(*) from privado.fallos) >= 20 then return 'espera'; end if;
  delete from privado.enlaces where id = p_id and vence > now() returning dato, tienda into r, t;
  if r is null then insert into privado.fallos default values; return null; end if;
  if (select count(*) from privado.aparatos where tienda = t) >= 20 then raise exception 'aparatos'; end if;
  insert into privado.aparatos (tienda, id) values (t, privado.llave(p_aparato)) on conflict do nothing;
  return r;
end $$;

-- Lista de aparatos unidos. El nombre viaja cifrado, como todo lo demás.
create or replace function public.aparatos(p_llave text, p_aparato text) returns table (id text, nombre text, visto timestamptz, ahora timestamptz, este boolean) language plpgsql security definer set search_path = '' as $$
declare t text := privado.pase(p_llave, p_aparato);
begin
  return query select a.id, a.nombre, a.visto, now(), a.id = privado.llave(p_aparato) from privado.aparatos a where a.tienda = t order by a.alta;
end $$;
create or replace function public.nombrar_aparato(p_llave text, p_aparato text, p_id text, p_nombre text) returns boolean language plpgsql security definer set search_path = '' as $$
declare t text := privado.pase(p_llave, p_aparato);
begin
  if p_nombre is null or length(p_nombre) > 500 then raise exception 'tamaño'; end if;
  update privado.aparatos set nombre = p_nombre where tienda = t and id = coalesce(nullif(p_id, ''), privado.llave(p_aparato));
  return true;
end $$;
-- Sin id se quita a sí mismo. Si era el último, se borra la copia del servidor para poder activar otra vez.
create or replace function public.quitar_aparato(p_llave text, p_aparato text, p_id text) returns boolean language plpgsql security definer set search_path = '' as $$
declare t text := privado.pase(p_llave, p_aparato);
begin
  perform pg_advisory_xact_lock(7002);
  delete from privado.aparatos where tienda = t and id = coalesce(nullif(p_id, ''), privado.llave(p_aparato));
  delete from privado.enlaces where tienda = t; -- un código pendiente no debe volver a abrir la puerta
  if not exists (select 1 from privado.aparatos where tienda = t) then delete from privado.tiendas where id = t; end if;
  return true;
end $$;

revoke all on all functions in schema privado from public, anon, authenticated;
revoke all on function public.crear_tienda(text, text), public.subir(text, text, jsonb), public.bajar(text, text, bigint), public.ofrecer_enlace(text, text, text, text), public.tomar_enlace(text, text), public.aparatos(text, text), public.nombrar_aparato(text, text, text, text), public.quitar_aparato(text, text, text) from public, authenticated;
grant execute on function public.crear_tienda(text, text), public.subir(text, text, jsonb), public.bajar(text, text, bigint), public.ofrecer_enlace(text, text, text, text), public.tomar_enlace(text, text), public.aparatos(text, text), public.nombrar_aparato(text, text, text, text), public.quitar_aparato(text, text, text) to anon;
