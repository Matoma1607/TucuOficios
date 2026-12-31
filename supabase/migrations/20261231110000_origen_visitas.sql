-- Origen de cada visita: la palabra del link de la publicidad (?de=ig-electricidad).
-- Sirve para saber cuánta gente trajo cada publicidad y cuántos tocaron WhatsApp.

alter table public.eventos add column if not exists origen text
  check (origen is null or origen ~ '^[a-z0-9][a-z0-9-]{1,39}$');

-- Se reemplaza por una sola versión con un dato más (opcional): el sitio anterior sigue funcionando.
drop function if exists public.registrar_evento(text, uuid, text, text);
create function public.registrar_evento(p_tipo text, p_job uuid default null, p_visitante text default null, p_dispositivo text default 'otro', p_origen text default null)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_ventana interval;
begin
  if public.is_admin() then return; end if;
  if p_tipo not in ('visita', 'perfil', 'whatsapp') or p_visitante is null or char_length(p_visitante) not between 8 and 64 then return; end if;
  if p_dispositivo not in ('celu', 'compu', 'otro') then p_dispositivo := 'otro'; end if;
  if p_origen is not null and p_origen !~ '^[a-z0-9][a-z0-9-]{1,39}$' then p_origen := null; end if;
  if p_tipo <> 'visita' then
    if p_job is null or not exists (select 1 from public.jobs where id = p_job and estado = 'aprobado') then return; end if;
    -- El dueño mirando su propia publicación no cuenta
    if auth.uid() is not null and exists (select 1 from public.jobs where id = p_job and owner_id = auth.uid()) then return; end if;
  else
    p_job := null;
  end if;
  v_ventana := case p_tipo when 'visita' then interval '30 minutes' when 'perfil' then interval '30 minutes' else interval '2 minutes' end;
  if exists (select 1 from public.eventos where visitante = p_visitante and tipo = p_tipo and job_id is not distinct from p_job and creado > now() - v_ventana) then return; end if;
  if (select count(*) from public.eventos where visitante = p_visitante and creado > now() - interval '1 hour') >= 60 then return; end if;
  if (select count(*) from public.eventos where creado > now() - interval '1 hour') >= 2000 then return; end if;
  insert into public.eventos (tipo, job_id, visitante, dispositivo, origen) values (p_tipo, p_job, p_visitante, p_dispositivo, p_origen);
end;
$function$;
revoke execute on function public.registrar_evento(text, uuid, text, text, text) from public;
grant execute on function public.registrar_evento(text, uuid, text, text, text) to anon, authenticated;

-- Totales por origen (solo admin)
create or replace function public.estadisticas_origen(p_dias integer default 30)
 returns table (origen text, personas bigint, vieron_perfil bigint, whatsapp bigint, ultimo date)
 language plpgsql
 stable
 security definer
 set search_path to 'public'
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Solo para administradores'; end if;
  return query
    select e.origen, count(distinct e.visitante),
           count(distinct e.visitante) filter (where e.tipo = 'perfil'),
           count(distinct e.visitante) filter (where e.tipo = 'whatsapp'),
           (max(e.creado) at time zone 'America/Argentina/Tucuman')::date
    from public.eventos e
    where e.origen is not null and e.creado > now() - make_interval(days => greatest(1, least(coalesce(p_dias, 30), 90)))
    group by e.origen
    order by 2 desc, 1
    limit 50;
end;
$$;
revoke execute on function public.estadisticas_origen(integer) from public, anon;
grant execute on function public.estadisticas_origen(integer) to authenticated;
