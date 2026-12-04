-- =====================================================================
-- Cada profesional ve los números de SUS publicaciones en "Mis publicaciones":
-- cuántas personas vieron su perfil y cuántas tocaron su WhatsApp
-- (últimos 30 días, personas distintas) y el total desde que publicó.
-- Solo devuelve publicaciones del usuario que la llama.
-- =====================================================================

create or replace function public.mis_estadisticas()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_desde timestamptz := now() - interval '30 days';
begin
  if auth.uid() is null then return '{}'::jsonb; end if;

  return coalesce((
    select jsonb_object_agg(j.id, jsonb_build_object(
      'vistas',    (select count(distinct e.visitante) from public.eventos e
                    where e.job_id = j.id and e.tipo = 'perfil' and e.creado >= v_desde),
      'contactos', (select count(distinct e.visitante) from public.eventos e
                    where e.job_id = j.id and e.tipo = 'whatsapp' and e.creado >= v_desde),
      'vistas_total',
                   (select count(*) from public.eventos e where e.job_id = j.id and e.tipo = 'perfil')
                   + coalesce((select sum(d.cantidad) from public.eventos_diarios d where d.job_id = j.id and d.tipo = 'perfil'), 0),
      'contactos_total',
                   (select count(*) from public.eventos e where e.job_id = j.id and e.tipo = 'whatsapp')
                   + coalesce((select sum(d.cantidad) from public.eventos_diarios d where d.job_id = j.id and d.tipo = 'whatsapp'), 0)
    ))
    from public.jobs j
    where j.owner_id = auth.uid()
  ), '{}'::jsonb);
end;
$$;

revoke execute on function public.mis_estadisticas() from public, anon;
grant execute on function public.mis_estadisticas() to authenticated;
