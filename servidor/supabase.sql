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
create table if not exists privado.enlaces (id text primary key, dato text not null, vence timestamptz not null);
create table if not exists privado.fallos (at timestamptz not null default now());
alter table privado.tiendas enable row level security;
alter table privado.registros enable row level security;
alter table privado.enlaces enable row level security;
alter table privado.fallos enable row level security;

create or replace function privado.llave(p text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;

-- El primer aparato crea la tienda. El tope evita que un extraño llene el espacio.
create or replace function public.crear_tienda(p_llave text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_llave !~ '^[0-9a-f]{64}$' then raise exception 'llave'; end if;
  perform pg_advisory_xact_lock(7001);
  if exists (select 1 from privado.tiendas where id = privado.llave(p_llave)) then return true; end if;
  if (select count(*) from privado.tiendas) >= 1 then raise exception 'ocupada'; end if;
  insert into privado.tiendas (id) values (privado.llave(p_llave));
  return true;
end $$;

-- Guarda cada registro una sola vez; si ya existe, solo cambia con una versión más nueva.
-- El candado por tienda hace que los turnos se publiquen en orden y nadie se salte uno.
create or replace function public.subir(p_llave text, p_filas jsonb) returns integer language plpgsql security definer set search_path = '' as $$
declare t text := privado.llave(p_llave); f jsonb; n integer := 0;
begin
  if not exists (select 1 from privado.tiendas where id = t) then raise exception 'sin tienda'; end if;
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

create or replace function public.bajar(p_llave text, p_desde bigint) returns table (id text, turno bigint, dato text) language plpgsql security definer set search_path = '' as $$
declare t text := privado.llave(p_llave);
begin
  if not exists (select 1 from privado.tiendas x where x.id = t) then raise exception 'sin tienda'; end if;
  return query select q.id, q.turno, q.dato from (
    select r.id, r.turno, r.dato, sum(length(r.dato)) over (order by r.turno) - length(r.dato) as antes
    from (select * from privado.registros z where z.tienda = t and z.turno > p_desde order by z.turno limit 500) r) q
    where q.antes < 2000000 order by q.turno;
end $$;

-- Para unir otro aparato: un código de 8 números que dura 10 minutos y sirve una vez.
create or replace function public.ofrecer_enlace(p_llave text, p_id text, p_dato text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from privado.tiendas where id = privado.llave(p_llave)) then raise exception 'sin tienda'; end if;
  if length(p_id) > 100 or length(p_dato) > 1000 then raise exception 'tamaño'; end if;
  delete from privado.enlaces where true; -- solo vale el último código
  insert into privado.enlaces values (p_id, p_dato, now() + interval '10 minutes');
  return true;
end $$;
create or replace function public.tomar_enlace(p_id text) returns text language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  perform pg_advisory_xact_lock(7002);
  delete from privado.fallos where at < now() - interval '10 minutes';
  if (select count(*) from privado.fallos) >= 20 then return 'espera'; end if;
  delete from privado.enlaces where id = p_id and vence > now() returning dato into r;
  if r is null then insert into privado.fallos default values; end if;
  return r;
end $$;

revoke all on all functions in schema privado from public, anon, authenticated;
revoke all on function public.crear_tienda(text), public.subir(text, jsonb), public.bajar(text, bigint), public.ofrecer_enlace(text, text, text), public.tomar_enlace(text) from public, authenticated;
grant execute on function public.crear_tienda(text), public.subir(text, jsonb), public.bajar(text, bigint), public.ofrecer_enlace(text, text, text), public.tomar_enlace(text) to anon;
