-- Subida de fotos:
-- * Tope por usuario de 30 a 90 archivos: con 5 fotos por publicación cada foto guarda
--   3 versiones (grande, mediana y miniatura) y se pueden tener hasta 5 publicaciones.
-- * El admin puede subir en cualquier carpeta (para crear las versiones medianas de fotos viejas).
drop policy job_images_insert on storage.objects;
create policy job_images_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'job-images' and (
    public.is_admin()
    or ((storage.foldername(name))[1] = (select auth.uid())::text
        and (select count(*) from storage.objects o where o.bucket_id = 'job-images' and (storage.foldername(o.name))[1] = (select auth.uid())::text) < 90)
  )
);
