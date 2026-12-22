-- Prueba real: ¿cuántas personas corrigen su fallo con Tickora?
-- Solo lee y solo devuelve totales. Cuenta únicamente a quien dio permiso (docs: col «prueba», id «permiso», {"ok": true}).
-- Con menos de 5 personas no enseña resultados, para que no se pueda adivinar quién es quién. La práctica no cuenta.
with src as (
  select d.user_id, d.data from public.docs d
  where d.col = 'mejorar' and d.id = 'ahora'
    and exists (select 1 from public.docs p where p.user_id = d.user_id and p.col = 'prueba' and p.id = 'permiso' and p.data->>'ok' = 'true')
), hist as (
  select s.user_id, h->>'k' as k, h->>'st' as st,
         (h->'before'->>'bad')::numeric / nullif((h->'before'->>'n')::numeric, 0) as antes,
         (h->'after'->>'bad')::numeric / nullif((h->'after'->>'n')::numeric, 0) as despues
  from src s cross join lateral jsonb_array_elements(coalesce(s.data->'hist', '[]'::jsonb)) h
  where coalesce(h->>'acct', '') not like 'p:%'
), persona as (
  select s.user_id,
         exists (select 1 from hist h where h.user_id = s.user_id)
           or (jsonb_typeof(s.data->'cur'->'rule') = 'object' and coalesce(s.data->'cur'->>'acct', '') not like 'p:%') as empezo,
         exists (select 1 from hist h where h.user_id = s.user_id and h.st in ('superada', 'no')) as supo,
         exists (select 1 from hist h where h.user_id = s.user_id and h.st = 'superada') as corrigio
  from src s
), n as (select count(*) as c from persona)
select n.c as personas_con_permiso,
       case when n.c >= 5 then (select count(*) from persona where empezo) end as eligieron_regla,
       case when n.c >= 5 then (select count(*) from persona where supo) end as llegaron_a_saberlo,
       case when n.c >= 5 then (select count(*) from persona where corrigio) end as corrigieron_un_fallo,
       case when n.c >= 5 then (select round(100 * percentile_cont(0.5) within group (order by antes)::numeric) from hist where st in ('superada', 'no')) end as fallaban_antes_pct,
       case when n.c >= 5 then (select round(100 * percentile_cont(0.5) within group (order by despues)::numeric) from hist where st in ('superada', 'no')) end as fallan_con_regla_pct
from n;
