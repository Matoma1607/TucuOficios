-- Tiendas: formas de entrega y de pago, y tienda de ejemplo (demo).
alter table public.tiendas
  add column entrega_retiro boolean not null default true,
  add column entrega_envio boolean not null default false,
  add column envio_zonas text not null default '' check (char_length(envio_zonas) <= 80),
  add column pagos text not null default '' check (char_length(pagos) <= 80),
  -- Solo el admin la marca (no está en los permisos de edición): los pedidos no se mandan, se muestran de ejemplo
  add column es_demo boolean not null default false;

create or replace function public.tiendas_antes_de_guardar()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.nombre := btrim(new.nombre);
  new.descripcion := btrim(new.descripcion);
  new.zona := btrim(new.zona);
  new.envio_zonas := btrim(new.envio_zonas);
  new.pagos := btrim(new.pagos);
  new.categorias := array(select distinct on (lower(btrim(c))) btrim(c) from unnest(new.categorias) c where btrim(c) <> '');
  if new.logo_path is not null and new.logo_path not like new.id::text || '/%' then
    raise exception 'logo invalido';
  end if;
  return new;
end $$;
revoke execute on function public.tiendas_antes_de_guardar() from public, anon, authenticated;

grant update (entrega_retiro, entrega_envio, envio_zonas, pagos) on public.tiendas to authenticated;

create or replace function public.tienda_publica(p_alias text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', t.id, 'alias', t.alias, 'nombre', t.nombre, 'descripcion', t.descripcion, 'zona', t.zona,
    'whatsapp', t.whatsapp, 'instagram', t.instagram, 'color', t.color, 'estilo', t.estilo,
    'logo_path', t.logo_path, 'categorias', to_jsonb(t.categorias),
    'entrega_retiro', t.entrega_retiro, 'entrega_envio', t.entrega_envio, 'envio_zonas', t.envio_zonas,
    'pagos', t.pagos, 'es_demo', t.es_demo,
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

-- La tienda de ejemplo usa fotos fijas del sitio ("/tienda-demo/..."): no gasta el tráfico de Supabase.
create or replace function public.productos_antes_de_guardar()
returns trigger language plpgsql set search_path = '' as $$
declare f text; demo boolean;
begin
  new.updated_at := now();
  new.nombre := btrim(new.nombre);
  new.descripcion := btrim(new.descripcion);
  new.categoria := nullif(btrim(coalesce(new.categoria, '')), '');
  new.opciones := array(select btrim(o) from unnest(new.opciones) o where btrim(o) <> '');
  select t.es_demo into demo from public.tiendas t where t.id = new.tienda_id;
  foreach f in array new.fotos loop
    if not (f like new.tienda_id::text || '/%' or (coalesce(demo, false) and f ~ '^/tienda-demo/[a-z0-9_-]+\.webp$')) then
      raise exception 'foto invalida';
    end if;
  end loop;
  if tg_op = 'INSERT' and (select count(*) from public.productos where tienda_id = new.tienda_id) >= 80 then
    raise exception 'limite de productos';
  end if;
  return new;
end $$;
revoke execute on function public.productos_antes_de_guardar() from public, anon, authenticated;

-- El botón "Catálogo y precios" del directorio nunca lleva a la tienda de ejemplo
-- (es del admin, y las publicaciones que el admin carga para otros son suyas hasta entregarlas).
create or replace function public.tiendas_activas()
returns table (job_id uuid, tienda text)
language sql stable security definer set search_path = ''
as $$
  select j.id, t.alias
  from public.tiendas t
  join public.catalogo_solicitudes s on s.user_id = t.user_id and s.estado = 'activo'
  join public.jobs j on j.owner_id = t.user_id
  where j.estado = 'aprobado' and not t.es_demo
$$;
revoke all on function public.tiendas_activas() from public;
grant execute on function public.tiendas_activas() to anon, authenticated;

-- Las categorías mantienen el orden en que las carga el emprendedor (antes quedaban en orden alfabético)
create or replace function public.tiendas_antes_de_guardar()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.nombre := btrim(new.nombre);
  new.descripcion := btrim(new.descripcion);
  new.zona := btrim(new.zona);
  new.envio_zonas := btrim(new.envio_zonas);
  new.pagos := btrim(new.pagos);
  new.categorias := array(
    select c from (
      select distinct on (lower(btrim(x.c))) btrim(x.c) as c, x.n
      from unnest(new.categorias) with ordinality as x(c, n)
      where btrim(x.c) <> ''
      order by lower(btrim(x.c)), x.n
    ) u order by u.n
  );
  if new.logo_path is not null and new.logo_path not like new.id::text || '/%' then
    raise exception 'logo invalido';
  end if;
  return new;
end $$;
revoke execute on function public.tiendas_antes_de_guardar() from public, anon, authenticated;
