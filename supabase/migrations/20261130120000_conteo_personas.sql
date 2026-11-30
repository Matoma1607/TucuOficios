-- Conteo más honesto para el mensaje semanal a los profesionales
-- 1) Lo que hace el dueño en su propia publicación (con la sesión iniciada) no se cuenta.
-- 2) El resumen de los lunes cuenta PERSONAS distintas, no toques repetidos.
-- 3) El mensaje aclara que abrir WhatsApp no siempre significa que escribieron.

create or replace function public.registrar_evento(p_tipo text, p_job uuid default null::uuid, p_visitante text default null::text, p_dispositivo text default 'otro'::text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_ventana interval;
begin
  if public.is_admin() then return; end if;
  if p_tipo not in ('visita', 'perfil', 'whatsapp') or p_visitante is null or char_length(p_visitante) not between 8 and 64 then return; end if;
  if p_dispositivo not in ('celu', 'compu', 'otro') then p_dispositivo := 'otro'; end if;
  if p_tipo <> 'visita' then
    if p_job is null or not exists (select 1 from public.jobs where id = p_job and estado = 'aprobado') then return; end if;
    -- El dueño mirando su propia publicación no cuenta
    if auth.uid() is not null and exists (select 1 from public.jobs where id = p_job and owner_id = auth.uid()) then return; end if;
  else
    p_job := null;
  end if;
  v_ventana := case p_tipo when 'visita' then interval '30 minutes' when 'perfil' then interval '30 minutes' else interval '2 minutes' end;
  if exists (select 1 from public.eventos where visitante = p_visitante and tipo = p_tipo and job_id is not distinct from p_job and creado > now() - v_ventana) then return; end if;
  if (select count(*) from public.eventos where visitante = p_visitante and creado > now() - interval '1 hour') >= 60 then return; end if;
  if (select count(*) from public.eventos where creado > now() - interval '1 hour') >= 2000 then return; end if;
  insert into public.eventos (tipo, job_id, visitante, dispositivo) values (p_tipo, p_job, p_visitante, p_dispositivo);
end;
$function$;

create or replace function public.enviar_top_semana()
returns bigint
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare
  v_token text; v_chat text; v_id bigint; v_txt text := ''; r record; n integer := 0;
  v_nombre text; v_wa text;
  v_semana date := date_trunc('week', now() at time zone 'America/Argentina/Tucuman')::date;
  v_previo bigint;
begin
  -- Si el de esta semana ya salió bien (o no había nada que mandar), no se repite
  select request_id into v_previo from public.top_semana_envios where semana = v_semana;
  if v_previo = -1 or (v_previo is not null and exists (
    select 1 from net._http_response where id = v_previo and status_code between 200 and 299
  )) then
    return null;
  end if;

  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token';
  select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
  if v_token is null or v_chat is null then return null; end if;

  for r in
    select j.id, j.professional_name, j.category, j.alias, j.whatsapp,
           count(distinct e.visitante) filter (where e.tipo = 'perfil')   as personas,
           count(distinct e.visitante) filter (where e.tipo = 'whatsapp') as abrieron
    from public.eventos e
    join public.jobs j on j.id = e.job_id and j.estado = 'aprobado'
    where e.creado > now() - interval '7 days'
    group by j.id, j.professional_name, j.category, j.alias, j.whatsapp
    having count(distinct e.visitante) filter (where e.tipo = 'perfil') >= 8
    order by count(distinct e.visitante) filter (where e.tipo = 'perfil') desc,
             count(distinct e.visitante) filter (where e.tipo = 'whatsapp') desc
    limit 5
  loop
    n := n + 1;
    v_nombre := split_part(btrim(coalesce(r.professional_name, '')), ' ', 1);
    if length(v_nombre) <= 2 then v_nombre := btrim(coalesce(r.professional_name, '')); end if;

    v_wa := '¡Hola ' || v_nombre || '! 👋 Desde TucuOficios te queremos contar que esta semana '
         || r.personas || ' personas vieron tu publicación'
         || case when r.abrieron = 1 then ' y 1 abrió tu WhatsApp desde la página'
                 when r.abrieron > 1 then ' y ' || r.abrieron || ' abrieron tu WhatsApp desde la página'
                 else '' end
         || '. 🙌'
         || case when r.abrieron > 0 then
              E'\n\n' || 'Algunos escriben más tarde y otros no terminan escribiendo. Los que te escriben desde el sitio arrancan con "vi tu publicación en TucuOficios", así los reconocés.'
            else '' end
         || E'\n\n' || 'Si compartís tu link en tus estados, te encuentran todavía más: tucuoficios.net.ar/' || coalesce(r.alias, '')
         || E'\n\n' || '¡Éxitos con los trabajos!';

    v_txt := v_txt || E'\n\n' || '<b>' || n || '. ' || public.html_escape(r.professional_name) || '</b> · '
          || public.html_escape(r.category) || E'\n'
          || r.personas || ' personas la vieron'
          || case when r.abrieron > 0 then ', ' || r.abrieron || ' abrieron WhatsApp' else '' end
          || E'\n' || '<a href="https://wa.me/' || coalesce(r.whatsapp, '') || '?text=' || public.url_encode(v_wa) || '">💬 Avisarle por WhatsApp</a>';
  end loop;

  if n = 0 then
    insert into public.top_semana_envios (semana, request_id) values (v_semana, -1)
    on conflict (semana) do update set request_id = -1, enviado = now();
    return null;
  end if;

  v_txt := '🏆 <b>Las más vistas de la semana</b>' || v_txt;

  v_id := net.http_post(
    url := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
    body := jsonb_build_object('chat_id', v_chat, 'text', v_txt, 'parse_mode', 'HTML', 'disable_web_page_preview', true),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 20000);

  insert into public.top_semana_envios (semana, request_id) values (v_semana, v_id)
  on conflict (semana) do update set request_id = excluded.request_id, enviado = now();
  delete from public.top_semana_envios where semana < v_semana - 60;
  return v_id;
end;
$$;
revoke execute on function public.enviar_top_semana() from public, anon, authenticated;
