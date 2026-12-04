-- =====================================================================
-- Para el resumen mensual que el admin le manda a cada profesional por
-- WhatsApp: los números de todas las publicaciones aprobadas (30 días,
-- personas distintas). Solo admin.
-- =====================================================================

create or replace function public.numeros_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_desde timestamptz := now() - interval '30 days';
begin
  if not public.is_admin() then raise exception 'Solo para administradores'; end if;

  return coalesce((
    select jsonb_object_agg(x.id, jsonb_build_object('vistas', x.vistas, 'contactos', x.contactos))
    from (
      select j.id,
        count(distinct e.visitante) filter (where e.tipo = 'perfil')   as vistas,
        count(distinct e.visitante) filter (where e.tipo = 'whatsapp') as contactos
      from public.jobs j
      left join public.eventos e on e.job_id = j.id and e.creado >= v_desde
      where j.estado = 'aprobado'
      group by j.id
    ) x
  ), '{}'::jsonb);
end;
$$;

revoke execute on function public.numeros_admin() from public, anon;
grant execute on function public.numeros_admin() to authenticated;
