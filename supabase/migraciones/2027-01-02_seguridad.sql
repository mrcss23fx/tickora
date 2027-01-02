-- Seguridad (2-ene-2027). Aplicada en Supabase como «seguridad_enero_2027». No borra datos de nadie.

-- 1. Precio en vivo: canal privado. Con sesión se escucha; nadie puede mandar (no hay regla de INSERT), solo el servidor.
create policy "vivo: escuchar con sesión" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and realtime.topic() like 'vivo:%');

-- 2. Código para conectar MetaTrader: al azar de verdad (random() se puede adivinar) y claves antiguas con tope.
create or replace function public.bridge_pair_start(p_secret text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text; n int := 0;
begin
  if p_secret is null or char_length(p_secret) < 20 or char_length(p_secret) > 100 then raise exception 'Secreto no válido'; end if;
  delete from public.bridge_pairings where created_at < now() - interval '15 minutes';
  if (select count(*) from public.bridge_pairings) > 2000 then raise exception 'Demasiadas peticiones, prueba en unos minutos'; end if;
  delete from public.bridge_pairings where pair_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex');
  loop
    c := lpad(((('x' || encode(extensions.gen_random_bytes(6), 'hex'))::bit(48)::bigint) % 1000000)::text, 6, '0');
    exit when not exists (select 1 from public.bridge_pairings where code = c);
    n := n + 1; if n > 20 then raise exception 'Prueba otra vez'; end if;
  end loop;
  insert into public.bridge_pairings(code, pair_hash) values (c, encode(extensions.digest(p_secret, 'sha256'), 'hex'));
  return c;
end $$;

-- 3. Topes por persona: nadie puede llenar la base de datos y dejar a los demás sin servicio.
create or replace function public.tope_docs() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if pg_column_size(new.data) > 8000000 then raise exception 'Esto ocupa demasiado (máximo 8 MB). Prueba con imágenes más pequeñas.'; end if;
  if tg_op = 'INSERT' and (select count(*) from docs where user_id = new.user_id) >= 20000 then raise exception 'Has llegado al máximo de páginas y ajustes guardados.'; end if;
  if pg_column_size(new.data) > 100000 and (select coalesce(sum(pg_column_size(data)), 0) from docs where user_id = new.user_id and not (col = new.col and id = new.id)) + pg_column_size(new.data) > 80000000 then
    raise exception 'Has llegado al máximo de espacio (80 MB). Borra alguna página con imágenes.'; end if;
  return new;
end $$;
create or replace trigger tope_docs before insert or update of data on public.docs for each row execute function public.tope_docs();

create or replace function public.tope_filas() returns trigger language plpgsql security definer set search_path = public as $$
declare n bigint;
begin
  execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using new.user_id;
  if n >= tg_argv[0]::bigint then raise exception 'Has llegado al máximo que se puede guardar aquí.'; end if;
  return new;
end $$;
create or replace trigger tope_filas before insert on public.trades      for each row execute function public.tope_filas('50000');
create or replace trigger tope_filas before insert on public.sim_trades  for each row execute function public.tope_filas('100000');
create or replace trigger tope_filas before insert on public.bridge_keys for each row execute function public.tope_filas('30');
create or replace trigger tope_filas before insert on public.push_subs   for each row execute function public.tope_filas('20');
revoke execute on function public.tope_docs(), public.tope_filas() from public, anon, authenticated;

-- 4. Fotos: solo imágenes y hasta 8 MB (antes, cualquier archivo de hasta 20 MB).
update storage.buckets set file_size_limit = 8388608, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif'] where id = 'media';

-- 5. Sin sesión no se toca ninguna tabla (las reglas ya lo impedían; esto es una segunda puerta).
revoke all on all tables in schema public from anon;
alter default privileges for role postgres in schema public revoke all on tables from anon;

-- 6. Grupos: solo los usaba la versión antigua. Cerrados hasta que vuelvan con su pantalla nueva.
revoke execute on function public.create_group(text, text), public.join_group(text, text) from public, authenticated;
revoke insert, update on public.groups, public.group_members, public.shares, public.comments from authenticated;

-- 7. Limpieza diaria del registro de tareas: ocupa 89 de los 107 MB y crece cada minuto.
select cron.schedule('tickora-limpieza', '17 4 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
