-- Hasta 5 fotos por publicación: portada + 4 en la galería (antes 3: portada + 2).
alter table public.jobs drop constraint jobs_gallery_max;
alter table public.jobs add constraint jobs_gallery_max check (cardinality(gallery) <= 4);
