-- Copia de seguridad diaria (función «copia»). Aplicar después de publicar la función.
-- El almacén es privado y no tiene reglas: solo entra el servidor.
insert into storage.buckets (id, name, public, file_size_limit) values ('copias', 'copias', false, 52428800) on conflict (id) do nothing;
select cron.schedule('copia-diaria', '41 3 * * *', $$select net.http_post(url:='https://xsvezicjksfrklwjskfv.supabase.co/functions/v1/copia', headers:=jsonb_build_object('Content-Type','application/json','x-cron',(select v from public.app_secrets where k='cron')), body:='{}'::jsonb, timeout_milliseconds:=60000)$$);
