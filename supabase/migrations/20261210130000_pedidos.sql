-- =====================================================================
-- Pedidos de vecinos
--   * Un vecino cuenta qué necesita (sin cuenta) y deja su WhatsApp.
--   * Queda pendiente hasta que el admin lo aprueba desde el link de Telegram.
--   * Aprobado, se ve 7 días en /pedidos. El WhatsApp solo lo ve quien tiene
--     cuenta (los profesionales), nunca la lista pública.
--   * A los 30 días de vencido se borra solo.
-- =====================================================================

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  texto text not null check (char_length(texto) between 10 and 280),
  rubro text check (rubro is null or char_length(rubro) between 2 and 60),
  zona text not null check (char_length(zona) between 2 and 60),
  nombre text not null check (char_length(nombre) between 2 and 40),
  whatsapp text not null check (whatsapp ~ '^549[0-9]{10}$'),
  visitante text check (visitante is null or char_length(visitante) <= 64),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'rechazado')),
  mod_token_hash text,
  contactos integer not null default 0,
  created_at timestamptz not null default now(),
  revisado_at timestamptz,
  vence timestamptz not null default now() + interval '7 days'
);
create index if not exists pedidos_estado_vence on public.pedidos (estado, vence);
create index if not exists pedidos_whatsapp_fecha on public.pedidos (whatsapp, created_at);

alter table public.pedidos enable row level security;

-- Nadie lee ni escribe la tabla directo: todo pasa por las funciones de abajo.
-- El admin la puede ver completa desde el panel de Supabase.
drop policy if exists "pedidos solo admin" on public.pedidos;
create policy "pedidos solo admin" on public.pedidos
  for select to authenticated using ((select public.is_admin()));
revoke all on public.pedidos from anon, authenticated;
grant select on public.pedidos to authenticated;

-- Dejar un pedido (sin cuenta)
create or replace function public.crear_pedido(
  p_texto text, p_rubro text, p_zona text, p_nombre text, p_whatsapp text, p_visitante text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_txt text := btrim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g'));
  v_rubro text := nullif(btrim(coalesce(p_rubro, '')), '');
  v_zona text := btrim(coalesce(p_zona, ''));
  v_nombre text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_wa text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_vis text := left(nullif(btrim(coalesce(p_visitante, '')), ''), 64);
  v_id uuid; v_token text; v_tg text; v_chat text; v_msg text;
begin
  -- Número argentino: acepta 381..., 0381 15..., +54 9 381..., y lo deja como 549XXXXXXXXXX
  v_wa := regexp_replace(v_wa, '^0', '');
  if v_wa ~ '^54' then v_wa := substr(v_wa, 3); end if;
  if v_wa ~ '^9' then v_wa := substr(v_wa, 2); end if;
  -- con el 15 del celular (12 dígitos): 381 15 4123456 → 3814123456
  if char_length(v_wa) = 12 then v_wa := regexp_replace(v_wa, '^(\d{2,4}?)15(\d{6,8})$', '\1\2'); end if;
  if char_length(v_wa) <> 10 then raise exception 'whatsapp invalido'; end if;
  v_wa := '549' || v_wa;

  if char_length(v_txt) not between 10 and 280 then raise exception 'texto invalido'; end if;
  if char_length(v_zona) not between 2 and 60 then raise exception 'zona invalida'; end if;
  if char_length(v_nombre) not between 2 and 40 then raise exception 'nombre invalido'; end if;
  if v_rubro is not null and char_length(v_rubro) > 60 then v_rubro := null; end if;

  -- Freno a abusos: hasta 3 pedidos por día por número y por navegador
  if (select count(*) from public.pedidos where whatsapp = v_wa and created_at > now() - interval '1 day') >= 3
     or (v_vis is not null and (select count(*) from public.pedidos where visitante = v_vis and created_at > now() - interval '1 day') >= 3) then
    raise exception 'limite diario';
  end if;

  v_token := encode(extensions.gen_random_bytes(18), 'hex');
  insert into public.pedidos (texto, rubro, zona, nombre, whatsapp, visitante, mod_token_hash)
  values (v_txt, v_rubro, v_zona, v_nombre, v_wa, v_vis, encode(extensions.digest(v_token, 'sha256'), 'hex'))
  returning id into v_id;

  -- Aviso al admin (si Telegram falla, el pedido igual queda guardado)
  begin
    select decrypted_secret into v_tg from vault.decrypted_secrets where name = 'telegram_bot_token';
    select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
    if v_tg is not null and v_chat is not null then
      v_msg := '📣 Nuevo pedido para revisar'
        || E'\n\n💬 ' || public.html_escape(v_txt)
        || coalesce(E'\n🧰 ' || public.html_escape(v_rubro), '')
        || E'\n📍 ' || public.html_escape(v_zona)
        || E'\n👤 ' || public.html_escape(v_nombre)
        || E'\n\n👉 <a href="https://tucuoficios.net.ar/revisar-pedido?id=' || v_id || '&t=' || v_token || '">Revisar y aprobar</a>';
      perform net.http_post(
        url := 'https://api.telegram.org/bot' || v_tg || '/sendMessage',
        body := jsonb_build_object('chat_id', v_chat, 'text', v_msg, 'parse_mode', 'HTML', 'disable_web_page_preview', true),
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 20000);
    end if;
  exception when others then null;
  end;
end $$;
revoke execute on function public.crear_pedido(text, text, text, text, text, text) from public;
grant execute on function public.crear_pedido(text, text, text, text, text, text) to anon, authenticated;

-- Lista pública: pedidos aprobados y vigentes, sin el WhatsApp
create or replace function public.listar_pedidos()
returns table (id uuid, texto text, rubro text, zona text, nombre text, created_at timestamptz, vence timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.texto, p.rubro, p.zona, split_part(p.nombre, ' ', 1), p.created_at, p.vence
  from public.pedidos p
  where p.estado = 'aprobado' and p.vence > now()
  order by p.created_at desc
  limit 100
$$;
revoke execute on function public.listar_pedidos() from public;
grant execute on function public.listar_pedidos() to anon, authenticated;

-- El WhatsApp del vecino, solo para quien tiene cuenta
create or replace function public.contacto_pedido(p_id uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare v_wa text;
begin
  if auth.uid() is null then raise exception 'Iniciá sesión para ver el contacto'; end if;
  update public.pedidos set contactos = contactos + 1
  where id = p_id and estado = 'aprobado' and vence > now()
  returning whatsapp into v_wa;
  if v_wa is null then raise exception 'Este pedido ya no está disponible'; end if;
  return v_wa;
end $$;
revoke execute on function public.contacto_pedido(uuid) from public, anon;
grant execute on function public.contacto_pedido(uuid) to authenticated;

-- Ver un pedido para moderarlo (con el código del link de Telegram)
create or replace function public.ver_pedido_moderar(p_id uuid, p_token text)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r record;
begin
  select p.id, p.texto, p.rubro, p.zona, p.nombre, p.whatsapp, p.estado, p.created_at, p.vence, p.contactos
    into r
  from public.pedidos p
  where p.id = p_id and p.mod_token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if not found then perform pg_sleep(0.5); return null; end if;
  return to_jsonb(r);
end $$;
revoke execute on function public.ver_pedido_moderar(uuid, text) from public;
grant execute on function public.ver_pedido_moderar(uuid, text) to anon, authenticated;

-- Aprobar (cuenta 7 días desde la aprobación) o rechazar / bajar
create or replace function public.moderar_pedido(p_id uuid, p_token text, p_aprobar boolean)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_estado text := case when p_aprobar then 'aprobado' else 'rechazado' end;
begin
  update public.pedidos
     set estado = v_estado,
         revisado_at = now(),
         vence = case when p_aprobar then now() + interval '7 days' else vence end
  where id = p_id and mod_token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if not found then perform pg_sleep(0.5); raise exception 'Link inválido'; end if;
  return v_estado;
end $$;
revoke execute on function public.moderar_pedido(uuid, text, boolean) from public;
grant execute on function public.moderar_pedido(uuid, text, boolean) to anon, authenticated;

-- Limpieza diaria: se borran a los 30 días de vencidos (o de rechazados)
select cron.unschedule('limpiar-pedidos') where exists (select 1 from cron.job where jobname = 'limpiar-pedidos');
select cron.schedule('limpiar-pedidos', '41 7 * * *',
  $$delete from public.pedidos where vence < now() - interval '30 days'
       or (estado = 'rechazado' and created_at < now() - interval '30 days')$$);

-- El respaldo semanal también guarda los pedidos (sin el código de moderación)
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
    'pedidos', coalesce((select jsonb_agg(to_jsonb(t) - 'mod_token_hash' order by t.created_at) from public.pedidos t), '[]'),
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

-- Links reservados para las páginas nuevas
create or replace function public.alias_reservado(a text) returns boolean language sql immutable set search_path = public as $$
  select a = any (array['p','admin','administrador','administracion','estadisticas','privacidad','publicar','buscar','guardados','cuenta','login','entrar','salir','ayuda','api','assets','sitemap','robots','favicon','manifest','icon','tucuoficios','dev','www','app','perfil','perfiles','inicio','contacto','soporte','terminos','oficios','null','undefined','eventos','supabase','netlify','google','whatsapp','instagram','oficial','moderador','staff','entregar','entrega','nosotros','quienes-somos','rubros','revisar-recomendacion','recomendaciones','pedidos','pedido','revisar-pedido'])
$$;
