-- Uso del asistente (chat de ayuda): solo cantidades por día y por tipo.
-- Nunca se guarda lo que la gente escribe ni quién es.
create table if not exists public.chat_uso (
  dia date not null,
  tipo text not null check (tipo in ('abierto', 'pregunta', 'con_resultados', 'sin_resultados', 'whatsapp', 'pedido')),
  cantidad integer not null default 0,
  primary key (dia, tipo)
);
alter table public.chat_uso enable row level security;
revoke all on table public.chat_uso from anon, authenticated;

create or replace function public.contar_chat(p_tipo text)
returns void language plpgsql security definer set search_path = public as $$
declare v_dia date := (now() at time zone 'America/Argentina/Tucuman')::date;
begin
  if public.is_admin() then return; end if;
  if p_tipo not in ('abierto', 'pregunta', 'con_resultados', 'sin_resultados', 'whatsapp', 'pedido') then return; end if;
  -- Tope diario para que nadie lo infle
  if (select coalesce(sum(cantidad), 0) from public.chat_uso where dia = v_dia) >= 5000 then return; end if;
  insert into public.chat_uso (dia, tipo, cantidad) values (v_dia, p_tipo, 1)
  on conflict (dia, tipo) do update set cantidad = public.chat_uso.cantidad + 1;
end $$;
revoke execute on function public.contar_chat(text) from public;
grant execute on function public.contar_chat(text) to anon, authenticated;

create or replace function public.estadisticas_chat(p_dias integer)
returns table (tipo text, cantidad bigint) language sql security definer set search_path = public as $$
  select c.tipo, sum(c.cantidad)::bigint
  from public.chat_uso c
  where public.is_admin()
    and c.dia > (now() at time zone 'America/Argentina/Tucuman')::date - least(greatest(p_dias, 1), 400)
  group by c.tipo
$$;
revoke execute on function public.estadisticas_chat(integer) from public, anon;
grant execute on function public.estadisticas_chat(integer) to authenticated;
