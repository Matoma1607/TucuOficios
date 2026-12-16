-- =====================================================================
-- Tiendas (catálogo online): tucuoficios.net.ar/tienda/<alias>
--
-- * La tienda se crea sola cuando el admin pasa la solicitud a "activo".
-- * El dueño (y el admin) editan datos, estilo y productos desde /mi-tienda.
-- * El público la ve con UNA sola llamada: tienda_publica(alias).
--   Las tablas no se leen directo sin sesión (no hay select para anon).
-- * Se ve mientras la solicitud esté "activo". "pausado" la oculta
--   (por ejemplo, si no pagó), sin borrar nada.
-- =====================================================================

-- 1) Nuevo estado "pausado" en las solicitudes
alter table public.catalogo_solicitudes drop constraint catalogo_solicitudes_estado_check;
alter table public.catalogo_solicitudes add constraint catalogo_solicitudes_estado_check
  check (estado in ('pendiente', 'contactado', 'activo', 'pausado', 'rechazado'));

-- 1b) /mi-tienda no puede ser el link de una publicación
create or replace function public.alias_reservado(a text) returns boolean language sql immutable set search_path = public as $$
  select a = any (array['p','admin','administrador','administracion','estadisticas','privacidad','publicar','buscar','guardados','cuenta','login','entrar','salir','ayuda','api','assets','sitemap','robots','favicon','manifest','icon','tucuoficios','dev','www','app','perfil','perfiles','inicio','contacto','soporte','terminos','oficios','null','undefined','eventos','supabase','netlify','google','whatsapp','instagram','oficial','moderador','staff','entregar','entrega','nosotros','quienes-somos','rubros','revisar-recomendacion','recomendaciones','pedidos','pedido','revisar-pedido','catalogo','catalogos','tienda','tiendas','mi-tienda','mitienda'])
$$;

-- 2) Tablas
create table public.tiendas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  alias text not null unique check (alias ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 60),
  descripcion text not null default '' check (char_length(descripcion) <= 220),
  zona text not null default '' check (char_length(zona) <= 80),
  whatsapp text not null check (whatsapp ~ '^549[0-9]{10}$'),
  instagram text check (instagram is null or instagram ~ '^[a-z0-9._]{1,30}$'),
  color text not null default 'verde' check (color in ('verde', 'bordo', 'azul', 'terracota', 'negro', 'violeta')),
  estilo text not null default 'moderna' check (estilo in ('moderna', 'clasica', 'simple')),
  logo_path text check (logo_path is null or char_length(logo_path) <= 200),
  categorias text[] not null default '{}' check (cardinality(categorias) <= 12),
  activa_desde timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.productos (
  id uuid primary key default gen_random_uuid(),
  tienda_id uuid not null references public.tiendas(id) on delete cascade,
  nombre text not null check (char_length(btrim(nombre)) between 2 and 80),
  descripcion text not null default '' check (char_length(descripcion) <= 600),
  precio integer check (precio is null or precio between 0 and 100000000), -- null = "Consultar"
  categoria text check (categoria is null or char_length(categoria) between 1 and 30),
  fotos text[] not null default '{}' check (cardinality(fotos) <= 3),
  opciones text[] not null default '{}' check (cardinality(opciones) <= 8),
  destacado boolean not null default false,
  disponible boolean not null default true,
  orden integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index productos_tienda_idx on public.productos (tienda_id, orden);

-- 3) Quién puede editar una tienda
create or replace function public.es_mi_tienda(p_tienda uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.tiendas t where t.id = p_tienda and t.user_id = (select auth.uid())
  )
$$;
revoke all on function public.es_mi_tienda(uuid) from public, anon;
grant execute on function public.es_mi_tienda(uuid) to authenticated;

-- 4) Controles al guardar
create or replace function public.tiendas_antes_de_guardar()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.nombre := btrim(new.nombre);
  new.descripcion := btrim(new.descripcion);
  new.zona := btrim(new.zona);
  new.categorias := array(select distinct on (lower(btrim(c))) btrim(c) from unnest(new.categorias) c where btrim(c) <> '');
  if new.logo_path is not null and new.logo_path not like new.id::text || '/%' then
    raise exception 'logo invalido';
  end if;
  return new;
end $$;
create trigger tiendas_antes_de_guardar before insert or update on public.tiendas
  for each row execute function public.tiendas_antes_de_guardar();

create or replace function public.productos_antes_de_guardar()
returns trigger language plpgsql set search_path = '' as $$
declare f text;
begin
  new.updated_at := now();
  new.nombre := btrim(new.nombre);
  new.descripcion := btrim(new.descripcion);
  new.categoria := nullif(btrim(coalesce(new.categoria, '')), '');
  new.opciones := array(select btrim(o) from unnest(new.opciones) o where btrim(o) <> '');
  foreach f in array new.fotos loop
    if f not like new.tienda_id::text || '/%' then raise exception 'foto invalida'; end if;
  end loop;
  if tg_op = 'INSERT' and (select count(*) from public.productos where tienda_id = new.tienda_id) >= 80 then
    raise exception 'limite de productos';
  end if;
  return new;
end $$;
create trigger productos_antes_de_guardar before insert or update on public.productos
  for each row execute function public.productos_antes_de_guardar();

revoke execute on function public.tiendas_antes_de_guardar() from public, anon, authenticated;
revoke execute on function public.productos_antes_de_guardar() from public, anon, authenticated;

-- 5) Permisos (RLS): solo el dueño y el admin leen y editan las tablas
alter table public.tiendas enable row level security;
alter table public.productos enable row level security;

create policy tiendas_select on public.tiendas for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy tiendas_update on public.tiendas for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

create policy productos_select on public.productos for select to authenticated
  using (public.es_mi_tienda(tienda_id));
create policy productos_insert on public.productos for insert to authenticated
  with check (public.es_mi_tienda(tienda_id));
create policy productos_update on public.productos for update to authenticated
  using (public.es_mi_tienda(tienda_id)) with check (public.es_mi_tienda(tienda_id));
create policy productos_delete on public.productos for delete to authenticated
  using (public.es_mi_tienda(tienda_id));

revoke all on public.tiendas from anon, authenticated;
revoke all on public.productos from anon, authenticated;
grant select on public.tiendas to authenticated;
-- alias, dueño y fecha de alta no se cambian desde la web
grant update (nombre, descripcion, zona, whatsapp, instagram, color, estilo, logo_path, categorias) on public.tiendas to authenticated;
grant select, insert, delete on public.productos to authenticated;
grant update (nombre, descripcion, precio, categoria, fotos, opciones, destacado, disponible, orden) on public.productos to authenticated;

-- 6) Lo que ve el público: una sola llamada con la tienda y sus productos
create or replace function public.tienda_publica(p_alias text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', t.id, 'alias', t.alias, 'nombre', t.nombre, 'descripcion', t.descripcion, 'zona', t.zona,
    'whatsapp', t.whatsapp, 'instagram', t.instagram, 'color', t.color, 'estilo', t.estilo,
    'logo_path', t.logo_path, 'categorias', to_jsonb(t.categorias),
    'productos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'nombre', p.nombre, 'descripcion', p.descripcion, 'precio', p.precio,
        'categoria', p.categoria, 'fotos', to_jsonb(p.fotos), 'opciones', to_jsonb(p.opciones),
        'destacado', p.destacado, 'disponible', p.disponible
      ) order by p.orden, p.created_at)
      from public.productos p where p.tienda_id = t.id
    ), '[]'::jsonb)
  )
  from public.tiendas t
  where t.alias = lower(p_alias)
    and exists (select 1 from public.catalogo_solicitudes s where s.user_id = t.user_id and s.estado = 'activo')
$$;
revoke all on function public.tienda_publica(text) from public;
grant execute on function public.tienda_publica(text) to anon, authenticated;

-- 7) El botón del directorio sale solo si la tienda existe y está activa
create or replace function public.tiendas_activas()
returns table (job_id uuid, tienda text)
language sql stable security definer set search_path = ''
as $$
  select j.id, t.alias
  from public.tiendas t
  join public.catalogo_solicitudes s on s.user_id = t.user_id and s.estado = 'activo'
  join public.jobs j on j.owner_id = t.user_id
  where j.estado = 'aprobado'
$$;
revoke all on function public.tiendas_activas() from public;
grant execute on function public.tiendas_activas() to anon, authenticated;

-- 8) Al activar una solicitud se crea su tienda con los datos del formulario
create or replace function public.estado_solicitud_catalogo(p_id uuid, p_estado text)
returns void
language plpgsql security definer set search_path = public as $$
declare s public.catalogo_solicitudes;
begin
  if not public.is_admin() then raise exception 'solo admin'; end if;
  if p_estado not in ('pendiente', 'contactado', 'activo', 'pausado', 'rechazado') then raise exception 'estado invalido'; end if;
  update public.catalogo_solicitudes set estado = p_estado where id = p_id returning * into s;
  if s.id is not null and p_estado = 'activo' then
    insert into public.tiendas (user_id, alias, nombre, descripcion, whatsapp, instagram)
    values (s.user_id, s.alias, left(s.emprendimiento, 60), left(s.que_vende, 220), s.whatsapp, s.instagram)
    on conflict (user_id) do nothing;
  end if;
end $$;
revoke execute on function public.estado_solicitud_catalogo(uuid, text) from public, anon;
grant execute on function public.estado_solicitud_catalogo(uuid, text) to authenticated;

-- 9) Fotos de las tiendas: bucket propio, público, solo webp de hasta 1 MB.
--    Cada tienda sube en su carpeta "<id de la tienda>/..." con tope de 600 archivos
--    (cada foto son 2: la grande y "_chica" para la grilla).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tiendas', 'tiendas', true, 1048576, array['image/webp'])
on conflict (id) do nothing;

-- carpeta "<uuid>/..." -> ¿es de una tienda mía? (sin romper con nombres que no son uuid)
create or replace function public.es_carpeta_de_mi_tienda(p_name text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.es_mi_tienda(split_part(p_name, '/', 1)::uuid) else false end
$$;
revoke all on function public.es_carpeta_de_mi_tienda(text) from public, anon;
grant execute on function public.es_carpeta_de_mi_tienda(text) to authenticated;

create policy tiendas_fotos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'tiendas'
    and public.es_carpeta_de_mi_tienda(name)
    and (select count(*) from storage.objects o
         where o.bucket_id = 'tiendas' and (storage.foldername(o.name))[1] = (storage.foldername(name))[1]) < 600
  );
create policy tiendas_fotos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'tiendas' and public.es_carpeta_de_mi_tienda(name));
-- (borrar desde la web necesita poder "ver" el archivo)
create policy tiendas_fotos_select on storage.objects for select to authenticated
  using (bucket_id = 'tiendas' and public.es_carpeta_de_mi_tienda(name));
