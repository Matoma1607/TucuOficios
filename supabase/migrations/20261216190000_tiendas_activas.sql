-- Botón "Ver catálogo" en el directorio: qué publicaciones tienen tienda activa.
-- No se guarda en jobs (cada edición ahí dispara revisión y avisos): sale de las
-- solicitudes en estado 'activo', unidas por dueño. Devuelve solo id de la
-- publicación y alias de la tienda, nunca el dueño.
create or replace function public.tiendas_activas()
returns table (job_id uuid, tienda text)
language sql stable security definer set search_path = ''
as $$
  select j.id, s.alias
  from public.catalogo_solicitudes s
  join public.jobs j on j.owner_id = s.user_id
  where s.estado = 'activo' and j.estado = 'aprobado'
$$;

revoke all on function public.tiendas_activas() from public;
grant execute on function public.tiendas_activas() to anon, authenticated;
