-- =====================================================================
-- Mantenimiento y copia de seguridad
--
-- 1. Limpieza diaria del historial de tareas programadas (queda 1 semana)
-- 2. Orden interno: funciones auxiliares con search_path fijo y reglas de
--    permisos que calculan "quién sos" una sola vez por consulta
-- 3. Copia de seguridad: una función que devuelve todos los datos, solo
--    para quien tenga la clave del respaldo (la guarda el Apps Script de
--    Matías; acá queda solo su huella, no la clave)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Historial de tareas programadas: queda la última semana
-- ---------------------------------------------------------------------
select cron.unschedule('limpiar-historial-cron') where exists (select 1 from cron.job where jobname = 'limpiar-historial-cron');
select cron.schedule('limpiar-historial-cron', '23 7 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);

-- ---------------------------------------------------------------------
-- 2a. Funciones auxiliares con search_path fijo
-- ---------------------------------------------------------------------
alter function public.alias_reservado(text) set search_path = public;
alter function public.alias_slug(text) set search_path = public;
alter function public.categorias_validas(text[], text) set search_path = public;
alter function public.html_escape(text) set search_path = public;
alter function public.url_encode(text) set search_path = public;

-- ---------------------------------------------------------------------
-- 2b. Reglas de permisos: mismo criterio, calculado una vez por consulta
-- ---------------------------------------------------------------------
alter policy admins_select_self on public.admins
  using (user_id = (select auth.uid()));

alter policy jobs_select on public.jobs
  using (estado = 'aprobado' or owner_id = (select auth.uid()) or (select public.is_admin()));

alter policy jobs_insert on public.jobs
  with check (owner_id = (select auth.uid()));

alter policy jobs_update on public.jobs
  using (owner_id = (select auth.uid()) or (select public.is_admin()))
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));

alter policy jobs_delete on public.jobs
  using (owner_id = (select auth.uid()) or (select public.is_admin()));

-- ---------------------------------------------------------------------
-- 3. Copia de seguridad
-- ---------------------------------------------------------------------
create table if not exists public.respaldo_clave (
  id          boolean primary key default true check (id),
  huella      text not null check (char_length(huella) = 64),
  creada      timestamptz not null default now(),
  ultimo_uso  timestamptz
);
alter table public.respaldo_clave enable row level security;
revoke all on public.respaldo_clave from anon, authenticated;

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
