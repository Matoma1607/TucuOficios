-- El respaldo semanal también guarda los catálogos: tiendas, productos, altas, bajas y la lista de sus fotos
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
    'recomendaciones', coalesce((select jsonb_agg(to_jsonb(t) - 'mod_token_hash' order by t.created_at) from public.recomendaciones t), '[]'),
    'pedidos', coalesce((select jsonb_agg(to_jsonb(t) - 'mod_token_hash' order by t.created_at) from public.pedidos t), '[]'),
    'tiendas', coalesce((select jsonb_agg(to_jsonb(t)) from public.tiendas t), '[]'),
    'productos', coalesce((select jsonb_agg(to_jsonb(t)) from public.productos t), '[]'),
    'catalogo_solicitudes', coalesce((select jsonb_agg(to_jsonb(t)) from public.catalogo_solicitudes t), '[]'),
    'bajas_catalogo', coalesce((select jsonb_agg(to_jsonb(t)) from public.bajas_catalogo t), '[]'),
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
                       from storage.objects o where o.bucket_id = 'job-images'), '[]'),
    -- Aparte de las otras: están en otra carpeta de Storage
    'fotos_tiendas', coalesce((select jsonb_agg(jsonb_build_object('nombre', o.name, 'bytes', (o.metadata->>'size')::bigint) order by o.name)
                       from storage.objects o where o.bucket_id = 'tiendas'), '[]')
  );
end;
$$;
revoke execute on function public.respaldo_datos(text) from public;
grant execute on function public.respaldo_datos(text) to anon;
