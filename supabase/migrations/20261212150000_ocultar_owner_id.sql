-- owner_id deja de ser legible para visitantes y otros usuarios.
-- Cada quien sabe cuáles son las suyas con mis_publicaciones(), y el total de
-- recomendaciones sale de totales_recomendaciones() (las columnas calculadas
-- que reciben la fila entera dejan de andar sin permiso sobre todas las columnas).
--
-- OJO: de ahora en más, cada columna nueva de jobs hay que habilitarla a mano:
--   grant select (nueva_columna) on public.jobs to anon, authenticated;

-- Parte A (se aplica antes de subir la web nueva)
create or replace function public.mis_publicaciones()
returns setof uuid
language sql stable security definer set search_path = ''
as $$ select id from public.jobs where owner_id = (select auth.uid()) $$;

revoke all on function public.mis_publicaciones() from public, anon;
grant execute on function public.mis_publicaciones() to authenticated;

create or replace function public.totales_recomendaciones()
returns table (job_id uuid, total int)
language sql stable security definer set search_path = ''
as $$
  select r.job_id, count(*)::int
  from public.recomendaciones r
  join public.jobs j on j.id = r.job_id
  where r.estado = 'aprobada' and j.estado = 'aprobado'
  group by r.job_id
$$;

revoke all on function public.totales_recomendaciones() from public;
grant execute on function public.totales_recomendaciones() to anon, authenticated;

-- Parte B (se aplica con la web nueva ya publicada)
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'jobs' and column_name <> 'owner_id';

  revoke select on public.jobs from anon, authenticated;
  execute format('grant select (%s) on public.jobs to anon, authenticated', cols);
end $$;
