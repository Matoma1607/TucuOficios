-- Estadísticas del panel con el mismo criterio que el mensaje de los lunes:
-- se cuentan personas distintas (por publicación), no toques repetidos.
-- El histórico (más de 90 días) sigue siendo la suma de toques: ya está resumido así.

create or replace function public.estadisticas(p_dias integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_desde timestamptz;
  v_res jsonb;
begin
  if not public.is_admin() then
    raise exception 'Solo para administradores';
  end if;

  p_dias := greatest(1, least(coalesce(p_dias, 30), 90));
  v_desde := date_trunc('day', now() at time zone 'America/Argentina/Tucuman')
             at time zone 'America/Argentina/Tucuman' - make_interval(days => p_dias - 1);

  with ev as (
    select *, (creado at time zone 'America/Argentina/Tucuman')::date as dia
    from public.eventos
    where creado >= v_desde
  ),
  dias as (
    select generate_series(
      (v_desde at time zone 'America/Argentina/Tucuman')::date,
      (now() at time zone 'America/Argentina/Tucuman')::date,
      interval '1 day'
    )::date as dia
  ),
  por_dia as (
    select d.dia,
      count(distinct e.visitante) filter (where e.tipo = 'visita') as personas,
      count(distinct (e.visitante, e.job_id)) filter (where e.tipo = 'perfil')   as perfiles,
      count(distinct (e.visitante, e.job_id)) filter (where e.tipo = 'whatsapp') as whatsapp
    from dias d
    left join ev e on e.dia = d.dia
    group by d.dia
    order by d.dia
  ),
  top as (
    select j.id, j.professional_name as nombre, j.title as titulo,
      count(distinct e.visitante) filter (where e.tipo = 'perfil')   as vistas,
      count(distinct e.visitante) filter (where e.tipo = 'whatsapp') as whatsapp
    from ev e
    join public.jobs j on j.id = e.job_id
    group by j.id, j.professional_name, j.title
    order by count(distinct e.visitante) filter (where e.tipo = 'whatsapp') desc,
             count(distinct e.visitante) filter (where e.tipo = 'perfil') desc
    limit 15
  )
  select jsonb_build_object(
    'dias', p_dias,
    'personas', (select count(distinct visitante) from ev where tipo = 'visita'),
    'visitas',  (select count(*) from ev where tipo = 'visita'),
    'perfiles', (select count(distinct (visitante, job_id)) from ev where tipo = 'perfil'),
    'whatsapp', (select count(distinct (visitante, job_id)) from ev where tipo = 'whatsapp'),
    'celu',     (select count(*) from ev where tipo = 'visita' and dispositivo = 'celu'),
    'compu',    (select count(*) from ev where tipo = 'visita' and dispositivo = 'compu'),
    'por_dia',  (select coalesce(jsonb_agg(jsonb_build_object(
                   'dia', dia, 'personas', personas, 'perfiles', perfiles, 'whatsapp', whatsapp)
                   order by dia), '[]'::jsonb) from por_dia),
    'top',      (select coalesce(jsonb_agg(to_jsonb(top)), '[]'::jsonb) from top),
    'historico', jsonb_build_object(
      'visitas',  (select count(*) from public.eventos where tipo = 'visita')
                  + coalesce((select sum(cantidad) from public.eventos_diarios where tipo = 'visita'), 0),
      'whatsapp', (select count(*) from public.eventos where tipo = 'whatsapp')
                  + coalesce((select sum(cantidad) from public.eventos_diarios where tipo = 'whatsapp'), 0),
      'desde',    least(
                    (select min(creado) from public.eventos),
                    (select min(dia)::timestamptz from public.eventos_diarios))
    )
  ) into v_res;

  return v_res;
end;
$$;
