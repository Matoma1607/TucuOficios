-- Botón de baja y botón de arrepentimiento del catálogo (Disposición SSDCyLC 954/2025 y DNDCyAC 3/2026).
-- Se usan sin cuenta ni registro: nombre, WhatsApp y link de la tienda. Cada pedido recibe un número de gestión
-- y le llega un aviso al admin por Telegram, con la marca de si el WhatsApp coincide con el de la tienda.

-- 1) Las páginas nuevas no pueden ser alias de una publicación ni de una tienda
create or replace function public.alias_reservado(a text) returns boolean language sql immutable set search_path = public as $$
  select a = any (array['p','admin','administrador','administracion','estadisticas','privacidad','publicar','buscar','guardados','cuenta','login','entrar','salir','ayuda','api','assets','sitemap','robots','favicon','manifest','icon','tucuoficios','dev','www','app','perfil','perfiles','inicio','contacto','soporte','terminos','oficios','null','undefined','eventos','supabase','netlify','google','whatsapp','instagram','oficial','moderador','staff','entregar','entrega','nosotros','quienes-somos','rubros','revisar-recomendacion','recomendaciones','pedidos','pedido','revisar-pedido','catalogo','catalogos','tienda','tiendas','mi-tienda','mitienda','arrepentimiento','baja','baja-catalogo','bajas'])
$$;

-- 2) Tabla: solo la lee el admin; se escribe únicamente con la función de abajo
create table if not exists public.bajas_catalogo (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  tipo text not null check (tipo in ('baja', 'arrepentimiento')),
  nombre text not null check (char_length(nombre) between 3 and 80),
  whatsapp text not null check (whatsapp ~ '^549[0-9]{10}$'),
  alias text not null check (alias ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  motivo text check (motivo is null or char_length(motivo) <= 300),
  coincide boolean not null default false,
  estado text not null default 'recibida' check (estado in ('recibida', 'resuelta')),
  created_at timestamptz not null default now()
);
create index if not exists bajas_catalogo_wa_idx on public.bajas_catalogo (whatsapp, created_at desc);

alter table public.bajas_catalogo enable row level security;
drop policy if exists bajas_catalogo_admin on public.bajas_catalogo;
create policy bajas_catalogo_admin on public.bajas_catalogo
  for select to authenticated using (public.is_admin());
revoke all on public.bajas_catalogo from anon, authenticated;
grant select on public.bajas_catalogo to authenticated;

-- 3) Pedir la baja o el arrepentimiento (sin sesión). Devuelve el número de gestión.
create or replace function public.pedir_baja_catalogo(p_tipo text, p_nombre text, p_whatsapp text, p_alias text, p_motivo text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_tipo text := lower(btrim(coalesce(p_tipo, '')));
  v_nombre text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_wa text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  -- Acepta el link entero (tucuoficios.net.ar/tienda/mi-tienda) o solo el final
  v_alias text := lower(btrim(regexp_replace(coalesce(p_alias, ''), '^.*/tienda/', '')));
  v_motivo text := nullif(left(btrim(regexp_replace(coalesce(p_motivo, ''), '\s+', ' ', 'g')), 300), '');
  v_codigo text; v_coincide boolean; v_tg text; v_chat text; v_msg text;
begin
  if v_tipo not in ('baja', 'arrepentimiento') then raise exception 'tipo invalido'; end if;
  v_alias := regexp_replace(v_alias, '[/?#].*$', '');

  -- Mismo formato de WhatsApp que el resto del sitio: queda 549XXXXXXXXXX
  v_wa := regexp_replace(v_wa, '^0', '');
  if v_wa ~ '^54' then v_wa := substr(v_wa, 3); end if;
  if v_wa ~ '^9' then v_wa := substr(v_wa, 2); end if;
  if char_length(v_wa) = 12 then v_wa := regexp_replace(v_wa, '^(\d{2,4}?)15(\d{6,8})$', '\1\2'); end if;
  if char_length(v_wa) <> 10 then raise exception 'whatsapp invalido'; end if;
  v_wa := '549' || v_wa;

  if char_length(v_nombre) not between 3 and 80 then raise exception 'nombre invalido'; end if;
  if v_alias !~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' then raise exception 'alias invalido'; end if;

  -- Freno contra abusos: 3 pedidos por WhatsApp por día y 30 por hora en total
  if (select count(*) from public.bajas_catalogo where whatsapp = v_wa and created_at > now() - interval '1 day') >= 3
     or (select count(*) from public.bajas_catalogo where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'limite';
  end if;

  v_coincide := exists (select 1 from public.catalogo_solicitudes s
                        where s.alias = v_alias and s.whatsapp = v_wa and s.estado <> 'rechazado')
             or exists (select 1 from public.tiendas t where t.alias = v_alias and t.whatsapp = v_wa);

  loop
    v_codigo := case v_tipo when 'baja' then 'B-' else 'A-' end
             || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.bajas_catalogo where codigo = v_codigo);
  end loop;

  insert into public.bajas_catalogo (codigo, tipo, nombre, whatsapp, alias, motivo, coincide)
  values (v_codigo, v_tipo, v_nombre, v_wa, v_alias, v_motivo, v_coincide);

  -- Aviso al admin por Telegram (si falla, el pedido igual queda guardado)
  begin
    select decrypted_secret into v_tg from vault.decrypted_secrets where name = 'telegram_bot_token';
    select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat_id';
    if v_tg is not null and v_chat is not null then
      v_msg := case v_tipo when 'baja' then '🔴 Pedido de BAJA del catálogo' else '↩️ ARREPENTIMIENTO del catálogo' end
        || E'\n\n🔖 Gestión ' || v_codigo
        || E'\n🔗 tucuoficios.net.ar/tienda/' || v_alias
        || E'\n👤 ' || public.html_escape(v_nombre)
        || case when v_coincide then E'\n✅ El WhatsApp coincide con el de la tienda'
                else E'\n⚠️ El WhatsApp NO coincide con el de la tienda: confirmá antes de dar de baja' end
        || coalesce(E'\n📝 ' || public.html_escape(v_motivo), '')
        || E'\n\n💬 <a href="https://wa.me/' || v_wa || '">Confirmarle por WhatsApp</a>';
      perform net.http_post(
        url := 'https://api.telegram.org/bot' || v_tg || '/sendMessage',
        body := jsonb_build_object('chat_id', v_chat, 'text', v_msg, 'parse_mode', 'HTML', 'disable_web_page_preview', true),
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 20000);
    end if;
  exception when others then null;
  end;

  return v_codigo;
end $$;
revoke execute on function public.pedir_baja_catalogo(text, text, text, text, text) from public;
grant execute on function public.pedir_baja_catalogo(text, text, text, text, text) to anon, authenticated;

-- 4) Los pedidos de baja y arrepentimiento se guardan 1 año (por si hay un reclamo) y después se borran solos
select cron.schedule('limpiar-bajas-catalogo', '47 7 * * *',
  $$delete from public.bajas_catalogo where created_at < now() - interval '1 year'$$);
