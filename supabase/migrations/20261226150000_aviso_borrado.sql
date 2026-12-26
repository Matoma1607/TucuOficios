-- Aviso por Telegram cuando el dueño borra su propia publicación.
-- No avisa si la borra el admin. No manda el WhatsApp: la persona ya sacó sus datos del sitio.
create or replace function public.avisar_borrado() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_token text; v_chat text; v_dias integer; v_quedan integer;
begin
  if auth.uid() is null or auth.uid() <> old.owner_id or public.is_admin() then return null; end if;

  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token';
  select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
  if v_token is null or v_chat is null then return null; end if;

  v_dias := greatest(0, extract(day from now() - old.created_at)::integer);
  select count(*) into v_quedan from public.jobs where owner_id = old.owner_id;

  perform net.http_post(
    url := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
    body := jsonb_build_object('chat_id', v_chat, 'parse_mode', 'HTML', 'disable_web_page_preview', true,
      'text', '🚪 Borraron una publicación'
        || E'\n\n👤 ' || public.html_escape(old.professional_name)
        || E'\n🛠 ' || public.html_escape(old.title)
        || E'\n📍 ' || public.html_escape(old.zone)
        || E'\n📅 ' || case v_dias when 0 then 'Se publicó hoy' when 1 then 'Estuvo 1 día' else 'Estuvo ' || v_dias || ' días' end
        || E'\n\n' || case v_quedan when 0 then 'No le queda ninguna otra: se fue del sitio.'
                                    when 1 then 'Todavía tiene 1 publicación más.'
                                    else 'Todavía tiene ' || v_quedan || ' publicaciones más.' end),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 20000);
  return null;
exception when others then
  return null; -- un aviso que falla nunca frena el borrado
end $$;
revoke execute on function public.avisar_borrado() from public, anon, authenticated;

drop trigger if exists jobs_avisar_borrado on public.jobs;
create trigger jobs_avisar_borrado after delete on public.jobs
  for each row execute function public.avisar_borrado();
