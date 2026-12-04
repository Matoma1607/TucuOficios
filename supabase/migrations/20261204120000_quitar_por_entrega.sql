-- =====================================================================
-- La persona a la que le armamos la publicación puede quitarla desde el
-- mismo link de entrega, sin iniciar sesión. El link llega solo a su
-- WhatsApp y tiene un código único: eso prueba que es ella.
-- La publicación queda oculta (rechazada), no borrada: el admin puede
-- reactivarla si fue un error. Llega un aviso por Telegram.
-- =====================================================================

create or replace function public.jobs_before_update() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  -- Baja pedida por su dueño real desde el link de entrega: solo se oculta
  if current_setting('tucu.baja', true) = new.id::text then
    new := old;
    new.estado := 'rechazado';
    new.updated_at := now();
    return new;
  end if;
  if current_setting('tucu.entrega', true) = new.id::text then
    new.created_at := old.created_at; new.updated_at := now();
    new.estado := old.estado; new.verificado := old.verificado;
    return new;
  end if;
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  new.updated_at := now();
  if not public.is_admin() then
    new.estado := 'pendiente';
    new.verificado := old.verificado;
  end if;
  return new;
end;
$function$;

create or replace function public.quitar_por_entrega(p_codigo text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_job uuid; v_title text; v_nombre text; v_token text; v_chat text;
begin
  select e.job_id into v_job from public.entregas e
  where e.codigo_hash = public.entrega_hash(p_codigo) and e.vence > now()
  for update;
  if v_job is null then raise exception 'Este link ya se usó o venció. Escribinos y la quitamos nosotros.'; end if;

  perform set_config('tucu.baja', v_job::text, true);
  update public.jobs set estado = 'rechazado' where id = v_job returning title, professional_name into v_title, v_nombre;
  perform set_config('tucu.baja', '', true);
  delete from public.entregas where job_id = v_job;

  begin
    select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token';
    select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
    if v_token is not null and v_chat is not null then
      perform net.http_post(
        url := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
        body := jsonb_build_object('chat_id', v_chat, 'parse_mode', 'HTML',
          'text', '🚪 <b>' || public.html_escape(v_nombre) || '</b> quitó su publicación «' || public.html_escape(v_title)
            || '» desde el link de entrega. Quedó oculta (rechazada): si fue un error, la podés volver a aprobar.'),
        headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 20000);
    end if;
  exception when others then null;
  end;
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.quitar_por_entrega(text) from public;
grant execute on function public.quitar_por_entrega(text) to anon, authenticated;
