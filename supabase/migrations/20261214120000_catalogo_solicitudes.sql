-- Catálogo web: solicitudes de alta desde tucuoficios.net.ar/catalogo
-- Cada emprendedor entra con Google, completa sus datos y acepta las condiciones.
-- La aceptación queda guardada con fecha y versión de las condiciones (reemplaza la firma).

-- 1) Links reservados: las páginas nuevas no pueden ser alias de una publicación
create or replace function public.alias_reservado(a text) returns boolean language sql immutable set search_path = public as $$
  select a = any (array['p','admin','administrador','administracion','estadisticas','privacidad','publicar','buscar','guardados','cuenta','login','entrar','salir','ayuda','api','assets','sitemap','robots','favicon','manifest','icon','tucuoficios','dev','www','app','perfil','perfiles','inicio','contacto','soporte','terminos','oficios','null','undefined','eventos','supabase','netlify','google','whatsapp','instagram','oficial','moderador','staff','entregar','entrega','nosotros','quienes-somos','rubros','revisar-recomendacion','recomendaciones','pedidos','pedido','revisar-pedido','catalogo','catalogos','tienda','tiendas'])
$$;

-- 2) Tabla de solicitudes
create table if not exists public.catalogo_solicitudes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  nombre text not null check (char_length(nombre) between 3 and 80),
  documento text not null check (documento ~ '^[0-9]{7,11}$'),
  emprendimiento text not null check (char_length(emprendimiento) between 2 and 60),
  que_vende text not null check (char_length(que_vende) between 3 and 200),
  whatsapp text not null check (whatsapp ~ '^549[0-9]{10}$'),
  instagram text check (instagram is null or instagram ~ '^[a-z0-9._]{1,30}$'),
  alias text not null check (alias ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  en_directorio boolean not null default false,
  condiciones_version text not null,
  acepto_en timestamptz not null default now(),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'contactado', 'activo', 'rechazado')),
  created_at timestamptz not null default now()
);

-- Un link de tienda no se repite (salvo en solicitudes rechazadas)
create unique index if not exists catalogo_solicitudes_alias_uk
  on public.catalogo_solicitudes (alias) where estado <> 'rechazado';
-- Una sola solicitud en curso por cuenta
create unique index if not exists catalogo_solicitudes_user_uk
  on public.catalogo_solicitudes (user_id) where estado in ('pendiente', 'contactado');

alter table public.catalogo_solicitudes enable row level security;

-- Solo lectura: cada uno ve la suya, el admin ve todas. Se escribe únicamente por las funciones de abajo.
drop policy if exists catalogo_solicitudes_ver on public.catalogo_solicitudes;
create policy catalogo_solicitudes_ver on public.catalogo_solicitudes
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

revoke all on public.catalogo_solicitudes from anon, authenticated;
grant select on public.catalogo_solicitudes to authenticated;

-- 3) ¿El link de tienda está libre?
create or replace function public.alias_tienda_disponible(p_alias text)
returns text
language plpgsql stable security definer set search_path = public as $$
declare v text := lower(btrim(coalesce(p_alias, '')));
begin
  if v !~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' then return 'corto'; end if;
  if public.alias_reservado(v) then return 'reservado'; end if;
  if exists (select 1 from public.catalogo_solicitudes s
             where s.alias = v and s.estado <> 'rechazado'
               and s.user_id is distinct from auth.uid()) then
    return 'usado';
  end if;
  return 'libre';
end $$;
revoke execute on function public.alias_tienda_disponible(text) from public;
grant execute on function public.alias_tienda_disponible(text) to anon, authenticated;

-- 4) Enviar la solicitud (con sesión de Google)
create or replace function public.crear_solicitud_catalogo(
  p_nombre text, p_documento text, p_emprendimiento text, p_que_vende text,
  p_whatsapp text, p_instagram text, p_alias text, p_en_directorio boolean, p_condiciones text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_email text := coalesce(auth.jwt() ->> 'email', '');
  v_nombre text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_doc text := regexp_replace(coalesce(p_documento, ''), '\D', '', 'g');
  v_emp text := btrim(regexp_replace(coalesce(p_emprendimiento, ''), '\s+', ' ', 'g'));
  v_vende text := btrim(regexp_replace(coalesce(p_que_vende, ''), '\s+', ' ', 'g'));
  v_wa text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_ig text := nullif(lower(regexp_replace(btrim(coalesce(p_instagram, '')), '^@', '')), '');
  v_alias text := lower(btrim(coalesce(p_alias, '')));
  v_cond text := left(btrim(coalesce(p_condiciones, '')), 20);
  v_id uuid; v_tg text; v_chat text; v_msg text;
begin
  if v_uid is null then raise exception 'sesion requerida'; end if;
  if v_cond = '' then raise exception 'condiciones no aceptadas'; end if;

  -- Mismo formato de WhatsApp que los pedidos: queda 549XXXXXXXXXX
  v_wa := regexp_replace(v_wa, '^0', '');
  if v_wa ~ '^54' then v_wa := substr(v_wa, 3); end if;
  if v_wa ~ '^9' then v_wa := substr(v_wa, 2); end if;
  if char_length(v_wa) = 12 then v_wa := regexp_replace(v_wa, '^(\d{2,4}?)15(\d{6,8})$', '\1\2'); end if;
  if char_length(v_wa) <> 10 then raise exception 'whatsapp invalido'; end if;
  v_wa := '549' || v_wa;

  if char_length(v_nombre) not between 3 and 80 then raise exception 'nombre invalido'; end if;
  if v_doc !~ '^[0-9]{7,11}$' then raise exception 'documento invalido'; end if;
  if char_length(v_emp) not between 2 and 60 then raise exception 'emprendimiento invalido'; end if;
  if char_length(v_vende) not between 3 and 200 then raise exception 'que vende invalido'; end if;
  if v_ig is not null and v_ig !~ '^[a-z0-9._]{1,30}$' then raise exception 'instagram invalido'; end if;
  if public.alias_tienda_disponible(v_alias) <> 'libre' then raise exception 'alias no disponible'; end if;

  if exists (select 1 from public.catalogo_solicitudes
             where user_id = v_uid and estado in ('pendiente', 'contactado')) then
    raise exception 'ya enviada';
  end if;

  insert into public.catalogo_solicitudes
    (user_id, email, nombre, documento, emprendimiento, que_vende, whatsapp, instagram, alias, en_directorio, condiciones_version)
  values
    (v_uid, v_email, v_nombre, v_doc, v_emp, v_vende, v_wa, v_ig, v_alias, coalesce(p_en_directorio, false), v_cond)
  returning id into v_id;

  -- Aviso al admin por Telegram (si falla, la solicitud igual queda guardada)
  begin
    select decrypted_secret into v_tg from vault.decrypted_secrets where name = 'telegram_bot_token';
    select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
    if v_tg is not null and v_chat is not null then
      v_msg := '🛍️ Nueva solicitud de catálogo'
        || E'\n\n🏪 ' || public.html_escape(v_emp)
        || E'\n📦 ' || public.html_escape(v_vende)
        || E'\n👤 ' || public.html_escape(v_nombre)
        || E'\n🔗 tucuoficios.net.ar/tienda/' || v_alias
        || E'\n\n💬 <a href="https://wa.me/' || v_wa || '">Escribirle por WhatsApp</a>'
        || E'\n📋 <a href="https://tucuoficios.net.ar/estadisticas">Ver solicitudes</a>';
      perform net.http_post(
        url := 'https://api.telegram.org/bot' || v_tg || '/sendMessage',
        body := jsonb_build_object('chat_id', v_chat, 'text', v_msg, 'parse_mode', 'HTML', 'disable_web_page_preview', true),
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 20000);
    end if;
  exception when others then null;
  end;

  return v_id;
end $$;
revoke execute on function public.crear_solicitud_catalogo(text, text, text, text, text, text, text, boolean, text) from public;
revoke execute on function public.crear_solicitud_catalogo(text, text, text, text, text, text, text, boolean, text) from anon;
grant execute on function public.crear_solicitud_catalogo(text, text, text, text, text, text, text, boolean, text) to authenticated;

-- 5) Admin: cambiar el estado de una solicitud
create or replace function public.estado_solicitud_catalogo(p_id uuid, p_estado text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'solo admin'; end if;
  if p_estado not in ('pendiente', 'contactado', 'activo', 'rechazado') then raise exception 'estado invalido'; end if;
  update public.catalogo_solicitudes set estado = p_estado where id = p_id;
end $$;
revoke execute on function public.estado_solicitud_catalogo(uuid, text) from public;
revoke execute on function public.estado_solicitud_catalogo(uuid, text) from anon;
grant execute on function public.estado_solicitud_catalogo(uuid, text) to authenticated;
