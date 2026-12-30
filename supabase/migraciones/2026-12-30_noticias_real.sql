-- Resultado («Real») de las noticias. Solo lo lee y escribe la función «noticias» (service_role): sin políticas, nadie más entra.
create table if not exists public.news_real (
  id text primary key,            -- "2026-12-30T13:30|USD|Unemployment Claims", o "try|bls" para no preguntar demasiado seguido
  val text,
  at timestamptz not null default now()
);
alter table public.news_real enable row level security;
revoke all on public.news_real from anon, authenticated;
grant select, insert, update on public.news_real to service_role;
