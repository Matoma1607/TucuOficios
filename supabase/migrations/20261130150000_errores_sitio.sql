-- =====================================================================
-- Errores del sitio: cuando a alguien le falla la página, queda anotado
-- y llega un aviso por Telegram.
--
-- Nada de la persona: solo el mensaje del error (sin mails ni números
-- largos), la pantalla, el navegador y la versión del sitio. El mismo
-- error se agrupa en una sola fila y se cuentan las veces.
-- =====================================================================

create table if not exists public.errores_sitio (
  id              bigint generated always as identity primary key,
  firma           text not null unique,
  mensaje         text not null check (char_length(mensaje) between 1 and 300),
  donde           text check (donde is null or char_length(donde) <= 200),
  pantalla        text check (pantalla is null or char_length(pantalla) <= 120),
  navegador       text check (navegador is null or char_length(navegador) <= 60),
  version         text check (version is null or char_length(version) <= 20),
  veces           integer not null default 1,
  primero         timestamptz not null default now(),
  ultimo          timestamptz not null default now(),
  aviso_request   bigint,
  aviso_intentos  integer not null default 0,
  avisado         boolean not null default false
);
create index if not exists errores_sitio_pendientes_idx on public.errores_sitio (avisado, primero);

-- Para frenar abusos: cuántos errores manda cada dispositivo
create table if not exists public.errores_eventos (
  visitante  text not null,
  creado     timestamptz not null default now()
);
create index if not exists errores_eventos_idx on public.errores_eventos (visitante, creado);
create index if not exists errores_eventos_creado_idx on public.errores_eventos (creado);

alter table public.errores_sitio enable row level security;
alter table public.errores_eventos enable row level security;
revoke all on public.errores_sitio from anon, authenticated;
revoke all on public.errores_eventos from anon, authenticated;

-- ---------------------------------------------------------------------
-- Registrar (lo llama el sitio, también sin sesión)
-- ---------------------------------------------------------------------
create or replace function public.registrar_error(
  p_mensaje text, p_donde text, p_pantalla text, p_navegador text, p_version text, p_visitante text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_firma text;
begin
  if p_visitante is null or char_length(p_visitante) not between 8 and 64 then return; end if;

  -- Sin mails ni números largos (teléfonos, ids)
  p_mensaje := btrim(regexp_replace(coalesce(p_mensaje, ''), '\s+', ' ', 'g'));
  p_mensaje := regexp_replace(p_mensaje, '[^\s@]+@[^\s@]+', '[mail]', 'g');
  p_mensaje := regexp_replace(p_mensaje, '[0-9]{6,}', '#', 'g');
  p_mensaje := left(p_mensaje, 300);
  if p_mensaje = '' then return; end if;

  p_donde     := nullif(left(regexp_replace(btrim(coalesce(p_donde, '')), '[0-9]{6,}', '#', 'g'), 200), '');
  p_pantalla  := nullif(left(split_part(split_part(btrim(coalesce(p_pantalla, '')), '?', 1), '#', 1), 120), '');
  p_navegador := nullif(left(btrim(coalesce(p_navegador, '')), 60), '');
  p_version   := nullif(left(btrim(coalesce(p_version, '')), 20), '');

  -- Frenos: 10 por dispositivo y 300 en total por hora
  if (select count(*) from public.errores_eventos
      where visitante = p_visitante and creado > now() - interval '1 hour') >= 10 then return; end if;
  if (select count(*) from public.errores_eventos where creado > now() - interval '1 hour') >= 300 then return; end if;
  insert into public.errores_eventos (visitante) values (p_visitante);

  -- El mismo error es el mismo aunque cambie el nombre del archivo en cada versión
  v_firma := md5(lower(p_mensaje) || '|' ||
                 coalesce(regexp_replace(p_donde, '-[A-Za-z0-9_-]{6,}\.js', '.js', 'g'), ''));

  insert into public.errores_sitio (firma, mensaje, donde, pantalla, navegador, version)
  values (v_firma, p_mensaje, p_donde, p_pantalla, p_navegador, p_version)
  on conflict (firma) do update
    set veces = public.errores_sitio.veces + 1,
        ultimo = now(),
        pantalla = coalesce(excluded.pantalla, public.errores_sitio.pantalla),
        navegador = coalesce(excluded.navegador, public.errores_sitio.navegador),
        version = coalesce(excluded.version, public.errores_sitio.version);
end;
$$;
revoke execute on function public.registrar_error(text, text, text, text, text, text) from public;
grant execute on function public.registrar_error(text, text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Aviso por Telegram (cada 5 minutos, un resumen de los errores nuevos)
-- ---------------------------------------------------------------------
create or replace function public.avisar_errores_sitio()
returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token text; v_chat text; v_id bigint; v_txt text := ''; r record; v_ids bigint[] := '{}';
begin
  -- Los avisos que ya salieron: confirmados, o a reintentar si fallaron (hasta 3 veces)
  update public.errores_sitio e set avisado = true
  from net._http_response h
  where h.id = e.aviso_request and not e.avisado and h.status_code = 200;

  update public.errores_sitio e set aviso_request = null
  from net._http_response h
  where h.id = e.aviso_request and not e.avisado and e.aviso_intentos < 4
    and (h.status_code is null or h.status_code >= 500 or h.status_code = 429);

  -- Si Telegram no confirmó después de 3 intentos, no insistimos más
  update public.errores_sitio set avisado = true
  where not avisado and aviso_request is not null and aviso_intentos >= 4;

  -- Limpieza
  delete from public.errores_eventos where creado < now() - interval '1 day';
  delete from public.errores_sitio where ultimo < now() - interval '90 days';

  for r in
    select * from public.errores_sitio
    where not avisado and aviso_request is null
    order by primero
    limit 5
  loop
    v_ids := v_ids || r.id;
    v_txt := v_txt || E'\n\n❗ <code>' || public.html_escape(left(r.mensaje, 200)) || '</code>'
      || E'\n📄 ' || public.html_escape(coalesce(r.pantalla, '¿?'))
      || ' · ' || public.html_escape(coalesce(r.navegador, 'navegador desconocido'))
      || case when r.veces > 1 then ' · ' || r.veces || ' veces' else '' end
      || case when r.version is not null then ' · v' || public.html_escape(r.version) else '' end;
  end loop;
  if cardinality(v_ids) = 0 then return null; end if;

  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token';
  select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
  if v_token is null or v_chat is null then return null; end if;

  v_txt := '⚠️ <b>A alguien le falló la página</b>' || v_txt
    || E'\n\nSe agrupan los iguales. El detalle está en la tabla errores_sitio de Supabase.';

  v_id := net.http_post(
    url := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
    body := jsonb_build_object('chat_id', v_chat, 'text', v_txt, 'parse_mode', 'HTML', 'disable_web_page_preview', true),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 20000);

  update public.errores_sitio
  set aviso_request = v_id, aviso_intentos = aviso_intentos + 1
  where id = any (v_ids);
  return v_id;
end;
$$;
revoke execute on function public.avisar_errores_sitio() from public, anon, authenticated;

select cron.unschedule('avisar-errores-sitio') where exists (select 1 from cron.job where jobname = 'avisar-errores-sitio');
select cron.schedule('avisar-errores-sitio', '*/5 * * * *', 'select public.avisar_errores_sitio()');
