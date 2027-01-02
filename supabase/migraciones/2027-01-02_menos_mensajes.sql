-- Menos mensajes en vivo desde MetaTrader, con el mismo ritmo cuando el precio se mueve.
-- Cada escritura en bridge_live y bridge_accts es un mensaje de Realtime, y el plan tiene un cupo al mes. Con el mercado quieto
-- o cerrado se escribía lo mismo 5 veces por segundo. Ahora solo si hay algo nuevo. No hay que cambiar nada en el programa de MT5.

create or replace function public.bridge_sync(p_key text, p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $function$
declare uid uuid; w public.bridge_watch; lk text; e jsonb; tk jsonb; ords text; out jsonb; kh text; lg text; was text; lg2 text; mine boolean;
begin
  if p_key is null or char_length(p_key) > 100 then raise exception 'Clave no válida'; end if;
  kh := encode(extensions.digest(p_key, 'sha256'), 'hex');
  select user_id, login, coalesce(login, last_info->>'account') into uid, was, lg from public.bridge_keys where key_hash = kh;
  if uid is null then raise exception 'Clave no válida'; end if;
  if jsonb_typeof(p_data->'acct') = 'object' then lg2 := p_data->'acct'->>'login'; end if;
  if lg2 ~ '^[0-9]{1,20}$' then lg := lg2; end if;
  update public.bridge_keys set last_seen = now(), login = lg
    where key_hash = kh and (last_seen is null or last_seen < now() - interval '60 seconds' or was is distinct from lg);
  select * into w from public.bridge_watch where user_id = uid;
  mine := w.login is null or lg is null or w.login = lg; -- ¿el mercado que miras es de esta cuenta?
  if mine and jsonb_typeof(p_data->'live') = 'object' and jsonb_typeof(p_data->'live'->'bars') = 'array'
     and jsonb_array_length(p_data->'live'->'bars') <= 5 then
    tk := case when jsonb_typeof(p_data->'live'->'ticks') = 'array' and jsonb_array_length(p_data->'live'->'ticks') <= 400
               then p_data->'live'->'ticks' else null end;
    insert into public.bridge_live as l(user_id, sym, tf, bars, ticks, updated_at)
      values (uid, left(p_data->'live'->>'sym', 32), left(p_data->'live'->>'tf', 4), p_data->'live'->'bars', tk, now())
    on conflict (user_id) do update set sym = excluded.sym, tf = excluded.tf, bars = excluded.bars, ticks = excluded.ticks, updated_at = now()
      -- sin precios nuevos no se escribe: cada escritura es un mensaje que se paga
      where coalesce(jsonb_array_length(tk), 0) > 0 or (l.sym, l.tf, l.bars) is distinct from (excluded.sym, excluded.tf, excluded.bars);
  end if;
  if mine and jsonb_typeof(p_data->'hist') = 'object' and jsonb_typeof(p_data->'hist'->'bars') = 'array'
     and jsonb_array_length(p_data->'hist'->'bars') <= 1600 then
    insert into public.bridge_hist(user_id, req, sym, tf, bars, updated_at)
      values (uid, left(p_data->'hist'->>'req', 40), left(p_data->'hist'->>'sym', 32), left(p_data->'hist'->>'tf', 4), p_data->'hist'->'bars', now())
    on conflict (user_id) do update set req = excluded.req, sym = excluded.sym, tf = excluded.tf, bars = excluded.bars, updated_at = now();
  end if;
  if jsonb_typeof(p_data->'lockev') = 'array' and jsonb_array_length(p_data->'lockev') <= 20 then
    for e in select * from jsonb_array_elements(p_data->'lockev') loop
      if jsonb_typeof(e) = 'object' and (e->>'t') ~ '^[0-9]{10,14}$' then
        insert into public.bridge_lockev(user_id, ts, kind, sym, reason, cost)
          values (uid, to_timestamp((e->>'t')::bigint / 1000.0), left(coalesce(e->>'k', ''), 16), left(e->>'s', 32), left(e->>'r', 24),
                  case when (e->>'c') ~ '^-?[0-9]+(\.[0-9]+)?$' then (e->>'c')::numeric else null end);
      end if;
    end loop;
  end if;
  if jsonb_typeof(p_data->'acct') = 'object' and octet_length((p_data->'acct')::text) <= 40000 then
    insert into public.bridge_acct(user_id, data, updated_at) values (uid, p_data->'acct', now())
    on conflict (user_id) do update set data = excluded.data, updated_at = now();
    if lg is not null then
      insert into public.bridge_accts as c(user_id, login, data, updated_at) values (uid, lg, p_data->'acct', now())
      on conflict (user_id, login) do update set data = excluded.data, updated_at = now()
        -- igual que antes: solo una señal cada 8 segundos (la web da el precio por parado a los 15)
        where c.data is distinct from excluded.data or c.updated_at < now() - interval '8 seconds';
    end if;
  end if;
  if jsonb_typeof(p_data->'ordres') = 'array' and jsonb_array_length(p_data->'ordres') <= 20 then
    for e in select * from jsonb_array_elements(p_data->'ordres') loop
      if jsonb_typeof(e) = 'object' and (e->>'i') ~ '^[0-9]{1,18}$' then
        update public.bridge_orders set status = case when (e->>'ok') = '1' then 'done' else 'error' end,
               result = jsonb_build_object('ok', (e->>'ok') = '1', 'c', left(e->>'c', 12), 'm', left(e->>'m', 200), 't', left(e->>'t', 24), 'p', left(e->>'p', 24)),
               done_at = now()
          where id = (e->>'i')::bigint and user_id = uid and status in ('new', 'taken');
      end if;
    end loop;
  end if;
  update public.bridge_orders set status = 'expired', done_at = now()
    where user_id = uid and status = 'new' and created_at < now() - interval '10 seconds';
  with picked as (
    update public.bridge_orders o set status = 'taken'
      where o.id in (select id from public.bridge_orders where user_id = uid and status = 'new' and (login is null or login = lg) order by id limit 5 for update skip locked)
      returning o.id, o.line
  ) select string_agg(id::text || '|' || line, ';' order by id) into ords from picked;
  select cfg into lk from public.bridge_lock where user_id = uid;
  if w.user_id is null or not mine or w.seen_at <= now() - interval '60 seconds' then out := jsonb_build_object('lock', lk);
  else out := jsonb_build_object('sym', w.sym, 'tf', w.tf, 'req', w.req, 'to', w.req_to, 'n', w.req_n, 'lock', lk); end if;
  return jsonb_strip_nulls(out || jsonb_build_object('ord', ords));
end $function$;
