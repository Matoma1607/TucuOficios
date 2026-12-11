-- Segunda capa de seguridad: los visitantes sin cuenta (anon) nunca escriben directo en estas tablas.
-- Ya lo impedían las reglas (RLS), pero además se les quita el permiso de base.
revoke insert, update, delete, truncate, references, trigger on table public.jobs from anon;
revoke insert, update, delete, truncate, references, trigger on table public.admins from anon;
