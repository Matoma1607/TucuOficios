-- "Otros servicios" / "Otros productos": la persona escribe qué hace (se muestra en lugar de "Otros").
-- No crea rubros: el admin lo ve en el aviso de Telegram y decide si lo mueve o crea un rubro nuevo.
alter table public.jobs add column if not exists rubro_otro text;
alter table public.jobs drop constraint if exists jobs_rubro_otro_largo;
alter table public.jobs add constraint jobs_rubro_otro_largo check (rubro_otro is null or char_length(btrim(rubro_otro)) between 2 and 40);

-- El aviso de Telegram muestra "Rubro sugerido" debajo de la zona
do $m$ declare d text; begin
  select pg_get_functiondef('public.enviar_aviso_telegram(public.jobs,text,integer)'::regprocedure) into d;
  if position('Rubro sugerido' in d) = 0 then
    if (length(d) - length(replace(d, 'public.html_escape(j.zone)', ''))) / length('public.html_escape(j.zone)') <> 1 then raise exception 'zona aparece más de una vez'; end if;
    d := replace(d, 'public.html_escape(j.zone)', '(public.html_escape(j.zone) || case when j.rubro_otro is not null then E''\n🏷 Rubro sugerido: '' || public.html_escape(j.rubro_otro) else '''' end)');
    if position('Rubro sugerido' in d) = 0 then raise exception 'no se encontró dónde agregar el rubro'; end if;
    execute d;
  end if;
end $m$;
