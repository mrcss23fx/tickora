-- Operar con varias cuentas de MT5 a la vez (por ejemplo, la tuya y la de una empresa de fondeo).
-- Antes todo iba por usuario: con dos MetaTrader abiertos, la orden la cogía el primero que preguntaba y los datos de las dos
-- cuentas se pisaban. Ahora cada orden lleva el número de su cuenta y solo la recoge el MetaTrader de esa cuenta; lo mismo con
-- el mercado que se está mirando. Las páginas abiertas con la versión anterior siguen funcionando (sin número: como antes).
-- No hay que cambiar nada en el programa de MT5.

alter table public.bridge_keys   add column if not exists login text;
alter table public.bridge_orders add column if not exists login text;
alter table public.bridge_watch  add column if not exists login text;

create table if not exists public.bridge_accts (
  user_id uuid not null references auth.users(id) on delete cascade,
  login text not null check (char_length(login) <= 20),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, login)
);
alter table public.bridge_accts enable row level security;
drop policy if exists "bridge_accts: ver lo mío" on public.bridge_accts;
create policy "bridge_accts: ver lo mío" on public.bridge_accts for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.bridge_accts from anon, authenticated;
grant select on public.bridge_accts to authenticated;
do $$ begin
  begin alter publication supabase_realtime add table public.bridge_accts; exception when duplicate_object then null; end;
end $$;

-- La app dice qué mercado mira y, si opera, en qué cuenta (p_login).
drop function if exists public.bridge_watch_set(text, text, text, bigint, integer);
create or replace function public.bridge_watch_set(p_sym text, p_tf text, p_req text default null, p_to bigint default null, p_n integer default 1000, p_login text default null)
returns boolean language plpgsql security definer set search_path to 'public' as $function$
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión'; end if;
  insert into public.bridge_watch(user_id, sym, tf, req, req_to, req_n, seen_at, login)
    values (auth.uid(), left(p_sym, 32), p_tf, left(p_req, 40), p_to, least(greatest(coalesce(p_n, 1000), 10), 1500), now(), nullif(left(p_login, 20), ''))
  on conflict (user_id) do update set
    sym = excluded.sym, tf = excluded.tf, seen_at = now(), login = excluded.login,
    req    = coalesce(excluded.req, bridge_watch.req),
    req_to = case when excluded.req is not null then excluded.req_to else bridge_watch.req_to end,
    req_n  = case when excluded.req is not null then excluded.req_n  else bridge_watch.req_n  end;
  return true;
end $function$;
revoke all on function public.bridge_watch_set(text, text, text, bigint, integer, text) from public, anon;
grant execute on function public.bridge_watch_set(text, text, text, bigint, integer, text) to authenticated, service_role;

-- La app pide una orden. Devuelve su número.
create or replace function public.trade_send(p_cmd jsonb)
returns bigint language plpgsql security definer set search_path to 'public' as $function$
declare
  uid uuid := auth.uid(); op text; sym text; side text; kind text; lots numeric; price numeric; sl numeric; tp numeric; tk bigint;
  num_re text := '^[0-9]+(\.[0-9]+)?$'; ln text; nid bigint; ver numeric; lg text;
begin
  if uid is null then raise exception 'Necesitas iniciar sesión'; end if;
  if jsonb_typeof(p_cmd) <> 'object' then raise exception 'Orden no válida'; end if;
  op := p_cmd->>'op';
  if op not in ('open', 'close', 'modify', 'cancel', 'omodify') then raise exception 'Orden no válida'; end if;
  sym := p_cmd->>'sym';
  if sym is null or sym !~ '^[A-Za-z0-9._#+-]{1,32}$' then raise exception 'Mercado no válido'; end if;
  lg := nullif(p_cmd->>'login', '');
  if lg is not null and lg !~ '^[0-9]{1,20}$' then raise exception 'Cuenta no válida'; end if;
  select max(case when (last_info->>'version') ~ '^[0-9]+(\.[0-9]+)?$' then (last_info->>'version')::numeric else 0 end) into ver
    from public.bridge_keys where user_id = uid and last_seen > now() - interval '3 minutes' and (lg is null or coalesce(login, last_info->>'account') = lg);
  if coalesce(ver, 0) < 2.2 then
    raise exception '%', case when lg is null then 'Tu MT5 no está conectado con el programa 2.2' else 'El MetaTrader de la cuenta ' || lg || ' no está conectado' end;
  end if;
  if (select count(*) from public.bridge_orders where user_id = uid and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Demasiadas órdenes seguidas: espera un minuto';
  end if;
  update public.bridge_orders set status = 'expired', done_at = now()
    where user_id = uid and status = 'new' and created_at < now() - interval '15 seconds';
  lots  := case when coalesce(p_cmd->>'lots', '')  ~ num_re then (p_cmd->>'lots')::numeric  else 0 end;
  price := case when coalesce(p_cmd->>'price', '') ~ num_re then (p_cmd->>'price')::numeric else 0 end;
  sl    := case when coalesce(p_cmd->>'sl', '')    ~ num_re then (p_cmd->>'sl')::numeric    else 0 end;
  tp    := case when coalesce(p_cmd->>'tp', '')    ~ num_re then (p_cmd->>'tp')::numeric    else 0 end;
  tk    := case when coalesce(p_cmd->>'ticket', '') ~ '^[0-9]{1,20}$' then (p_cmd->>'ticket')::bigint else 0 end;
  side := coalesce(p_cmd->>'side', ''); kind := coalesce(p_cmd->>'kind', 'mkt');
  if op = 'open' then
    if side not in ('buy', 'sell') or kind not in ('mkt', 'lim', 'stp') then raise exception 'Orden no válida'; end if;
    if lots <= 0 or lots > 1000 then raise exception 'Lote no válido'; end if;
    if sl <= 0 then raise exception 'Sin stop no se abre: es tu plan'; end if;
    if kind <> 'mkt' and price <= 0 then raise exception 'Falta el precio de la orden'; end if;
  else
    if tk <= 0 then raise exception 'Falta la operación'; end if;
    if op = 'close' and (lots < 0 or lots > 1000) then raise exception 'Lote no válido'; end if;
  end if;
  ln := op || '|' || sym || '|' || side || '|' || kind || '|' || lots::text || '|' || price::text || '|' || sl::text || '|' || tp::text || '|' || tk::text;
  insert into public.bridge_orders(user_id, cmd, line, login)
    values (uid, jsonb_build_object('op', op, 'sym', sym, 'side', side, 'kind', kind, 'lots', lots, 'price', price, 'sl', sl, 'tp', tp, 'ticket', tk), ln, lg)
    returning id into nid;
  return nid;
end $function$;

-- Lo que manda y recibe el programa de MT5, cada uno con lo de su cuenta (lg).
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
    insert into public.bridge_live(user_id, sym, tf, bars, ticks, updated_at)
      values (uid, left(p_data->'live'->>'sym', 32), left(p_data->'live'->>'tf', 4), p_data->'live'->'bars', tk, now())
    on conflict (user_id) do update set sym = excluded.sym, tf = excluded.tf, bars = excluded.bars, ticks = excluded.ticks, updated_at = now();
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
      insert into public.bridge_accts(user_id, login, data, updated_at) values (uid, lg, p_data->'acct', now())
      on conflict (user_id, login) do update set data = excluded.data, updated_at = now();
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
