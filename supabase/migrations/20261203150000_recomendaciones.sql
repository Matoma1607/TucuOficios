-- =====================================================================
-- Recomendaciones de clientes
--   * Un vecino (con cuenta de Google) recomienda a un profesional: una vez por
--     publicación, nunca la propia, máximo 5 por día.
--   * Quedan pendientes hasta que el admin las revisa desde el link que le llega
--     por Telegram (link con código de un solo dueño, guardado como hash).
--   * El profesional puede responder una vez a cada recomendación aprobada.
--   * El total se lee como campo calculado: jobs → total_recomendaciones(jobs).
-- =====================================================================

create table if not exists public.recomendaciones (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre_mostrado text not null check (char_length(nombre_mostrado) between 1 and 60),
  zona text not null check (char_length(zona) between 2 and 60),
  comentario text not null check (char_length(comentario) between 10 and 280),
  respuesta text check (respuesta is null or char_length(respuesta) between 2 and 280),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  mod_token_hash text,
  created_at timestamptz not null default now(),
  revisada_at timestamptz,
  respondida_at timestamptz,
  unique (job_id, user_id)
);
create index if not exists recomendaciones_job_estado on public.recomendaciones (job_id, estado);
create index if not exists recomendaciones_user_fecha on public.recomendaciones (user_id, created_at);

alter table public.recomendaciones enable row level security;

-- Lectura: todos ven las aprobadas; el admin ve todas. Nadie escribe directo: solo por las funciones.
drop policy if exists "recomendaciones aprobadas visibles" on public.recomendaciones;
create policy "recomendaciones aprobadas visibles" on public.recomendaciones
  for select to anon, authenticated
  using (estado = 'aprobada' or (select public.is_admin()));

-- Solo estas columnas se pueden leer desde la web (no el usuario ni el código de moderación)
revoke all on public.recomendaciones from anon, authenticated;
grant select (id, job_id, nombre_mostrado, zona, comentario, respuesta, estado, created_at) on public.recomendaciones to anon, authenticated;

-- Total de recomendaciones aprobadas (campo calculado para la web)
create or replace function public.total_recomendaciones(j public.jobs)
returns integer language sql stable set search_path = public as $$
  select count(*)::int from public.recomendaciones r where r.job_id = j.id and r.estado = 'aprobada'
$$;
grant execute on function public.total_recomendaciones(public.jobs) to anon, authenticated;

-- Dejar una recomendación
create or replace function public.recomendar(p_job uuid, p_comentario text, p_zona text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid uuid := auth.uid();
  v_job public.jobs;
  v_meta jsonb; v_full text; v_nombre text; v_p1 text; v_p2 text;
  v_id uuid; v_token text; v_tg text; v_chat text; v_txt text;
  v_com text := btrim(coalesce(p_comentario, ''));
  v_zona text := btrim(coalesce(p_zona, ''));
begin
  if v_uid is null then raise exception 'Iniciá sesión para recomendar'; end if;
  select * into v_job from public.jobs where id = p_job and estado = 'aprobado';
  if not found then raise exception 'Publicación no disponible'; end if;
  if v_job.owner_id = v_uid then raise exception 'No podés recomendar tu propia publicación'; end if;
  if char_length(v_com) not between 10 and 280 then raise exception 'comentario inválido'; end if;
  if char_length(v_zona) not between 2 and 60 then raise exception 'zona inválida'; end if;
  if exists (select 1 from public.recomendaciones where job_id = p_job and user_id = v_uid) then
    raise exception 'ya_recomendaste';
  end if;
  if (select count(*) from public.recomendaciones where user_id = v_uid and created_at > now() - interval '1 day') >= 5 then
    raise exception 'limite diario';
  end if;

  -- "Laura Gómez" → "Laura G."
  select raw_user_meta_data into v_meta from auth.users where id = v_uid;
  v_full := btrim(coalesce(v_meta->>'full_name', v_meta->>'name', ''));
  v_p1 := split_part(v_full, ' ', 1);
  v_p2 := split_part(v_full, ' ', 2);
  v_nombre := case when v_p1 = '' then 'Vecino'
                   when v_p2 = '' then v_p1
                   else v_p1 || ' ' || upper(left(v_p2, 1)) || '.' end;
  v_nombre := left(v_nombre, 60);

  v_token := encode(extensions.gen_random_bytes(18), 'hex');
  insert into public.recomendaciones (job_id, user_id, nombre_mostrado, zona, comentario, mod_token_hash)
  values (p_job, v_uid, v_nombre, v_zona, v_com, encode(extensions.digest(v_token, 'sha256'), 'hex'))
  returning id into v_id;

  -- Aviso al admin (si Telegram falla, la recomendación igual queda guardada)
  begin
    select decrypted_secret into v_tg from vault.decrypted_secrets where name = 'telegram_bot_token';
    select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
    if v_tg is not null and v_chat is not null then
      v_txt := '👍 Nueva recomendación para revisar'
        || E'\n\n🛠 ' || public.html_escape(coalesce(nullif(v_job.negocio, ''), v_job.professional_name))
        || E'\n👤 ' || public.html_escape(v_nombre) || ' · ' || public.html_escape(v_zona)
        || E'\n💬 ' || public.html_escape(v_com)
        || E'\n\n👉 <a href="https://tucuoficios.net.ar/revisar-recomendacion?id=' || v_id || '&t=' || v_token || '">Revisar y aprobar</a>';
      perform net.http_post(
        url := 'https://api.telegram.org/bot' || v_tg || '/sendMessage',
        body := jsonb_build_object('chat_id', v_chat, 'text', v_txt, 'parse_mode', 'HTML', 'disable_web_page_preview', true),
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 20000);
    end if;
  exception when others then null;
  end;
end $$;
revoke execute on function public.recomendar(uuid, text, text) from public, anon;
grant execute on function public.recomendar(uuid, text, text) to authenticated;

-- Ver una recomendación para moderarla (con el código del link de Telegram)
create or replace function public.ver_recomendacion_moderar(p_id uuid, p_token text)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r record;
begin
  select rc.id, rc.nombre_mostrado, rc.zona, rc.comentario, rc.estado, rc.created_at,
         coalesce(nullif(j.negocio, ''), j.professional_name) as profesional, j.id as job_id
    into r
  from public.recomendaciones rc join public.jobs j on j.id = rc.job_id
  where rc.id = p_id and rc.mod_token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if not found then perform pg_sleep(0.5); return null; end if;
  return to_jsonb(r);
end $$;
revoke execute on function public.ver_recomendacion_moderar(uuid, text) from public;
grant execute on function public.ver_recomendacion_moderar(uuid, text) to anon, authenticated;

-- Aprobar o rechazar
create or replace function public.moderar_recomendacion(p_id uuid, p_token text, p_aprobar boolean)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_estado text := case when p_aprobar then 'aprobada' else 'rechazada' end;
begin
  update public.recomendaciones set estado = v_estado, revisada_at = now()
  where id = p_id and mod_token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if not found then perform pg_sleep(0.5); raise exception 'Link inválido'; end if;
  return v_estado;
end $$;
revoke execute on function public.moderar_recomendacion(uuid, text, boolean) from public;
grant execute on function public.moderar_recomendacion(uuid, text, boolean) to anon, authenticated;

-- El profesional responde (una vez) a una recomendación aprobada de su publicación
create or replace function public.responder_recomendacion(p_id uuid, p_texto text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_txt text := btrim(coalesce(p_texto, ''));
begin
  if auth.uid() is null then raise exception 'Iniciá sesión'; end if;
  if char_length(v_txt) not between 2 and 280 then raise exception 'Escribí entre 2 y 280 caracteres'; end if;
  update public.recomendaciones rc set respuesta = v_txt, respondida_at = now()
  from public.jobs j
  where rc.id = p_id and j.id = rc.job_id and j.owner_id = auth.uid()
    and rc.estado = 'aprobada' and rc.respuesta is null;
  if not found then raise exception 'No se pudo responder'; end if;
end $$;
revoke execute on function public.responder_recomendacion(uuid, text) from public, anon;
grant execute on function public.responder_recomendacion(uuid, text) to authenticated;

-- El respaldo semanal también guarda las recomendaciones (sin el código de moderación)
create or replace function public.respaldo_datos(p_clave text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_huella text;
begin
  select huella into v_huella from public.respaldo_clave where id;
  if v_huella is null or p_clave is null or char_length(p_clave) < 32
     or encode(extensions.digest(p_clave, 'sha256'), 'hex') <> v_huella then
    perform pg_sleep(1);  -- frena a quien pruebe claves
    raise exception 'Clave de respaldo incorrecta' using errcode = '42501';
  end if;
  update public.respaldo_clave set ultimo_uso = now() where id;

  return jsonb_build_object(
    'generado', now(),
    'version', 1,
    'jobs', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from public.jobs t), '[]'),
    'recomendaciones', coalesce((select jsonb_agg(to_jsonb(t) - 'mod_token_hash' order by t.created_at) from public.recomendaciones t), '[]'),
    'admins', coalesce((select jsonb_agg(to_jsonb(t)) from public.admins t), '[]'),
    'entregas', coalesce((select jsonb_agg(to_jsonb(t)) from public.entregas t), '[]'),
    'eventos', coalesce((select jsonb_agg(to_jsonb(t)) from public.eventos t), '[]'),
    'eventos_diarios', coalesce((select jsonb_agg(to_jsonb(t)) from public.eventos_diarios t), '[]'),
    'busquedas_vacias', coalesce((select jsonb_agg(to_jsonb(t)) from public.busquedas_vacias t), '[]'),
    'errores_sitio', coalesce((select jsonb_agg(to_jsonb(t)) from public.errores_sitio t), '[]'),
    'telegram_envios', coalesce((select jsonb_agg(to_jsonb(t)) from public.telegram_envios t), '[]'),
    'top_semana_envios', coalesce((select jsonb_agg(to_jsonb(t)) from public.top_semana_envios t), '[]'),
    'resumen_busquedas_envios', coalesce((select jsonb_agg(to_jsonb(t)) from public.resumen_busquedas_envios t), '[]'),
    'fotos', coalesce((select jsonb_agg(jsonb_build_object('nombre', o.name, 'bytes', (o.metadata->>'size')::bigint) order by o.name)
                       from storage.objects o where o.bucket_id = 'job-images'), '[]')
  );
end;
$$;
revoke execute on function public.respaldo_datos(text) from public;
grant execute on function public.respaldo_datos(text) to anon;

-- Link reservado para la página de moderación
create or replace function public.alias_reservado(a text) returns boolean language sql immutable set search_path = public as $$
  select a = any (array['p','admin','administrador','administracion','estadisticas','privacidad','publicar','buscar','guardados','cuenta','login','entrar','salir','ayuda','api','assets','sitemap','robots','favicon','manifest','icon','tucuoficios','dev','www','app','perfil','perfiles','inicio','contacto','soporte','terminos','oficios','null','undefined','eventos','supabase','netlify','google','whatsapp','instagram','oficial','moderador','staff','entregar','entrega','nosotros','quienes-somos','rubros','revisar-recomendacion','recomendaciones'])
$$;
