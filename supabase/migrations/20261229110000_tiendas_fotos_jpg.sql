-- El iPhone no puede crear fotos WebP: el sitio las manda en JPG. Las tiendas solo aceptaban WebP.
update storage.buckets
   set allowed_mime_types = array['image/webp', 'image/jpeg']
 where id = 'tiendas';
