import { supabase } from '../lib/supabase';
import type { Job } from '../types';
import { compressImage } from '../lib/image';

const BUCKET = 'job-images';
export const MAX_PHOTOS = 5; // portada + 4 de galería (el plan gratis tiene 1 GB para fotos; la base acepta gallery <= 4)

interface JobRow {
  id: string;
  title: string;
  category: string;
  categorias_extra: string[] | null;
  rubro_otro?: string | null;
  zone: string;
  professional_name: string;
  negocio: string | null;
  alias: string | null;
  whatsapp: string;
  instagram: string | null;
  description: string;
  image_path: string | null;
  gallery: string[] | null;
  estado: Job['estado'];
  verificado: boolean | null;
  recomendaciones?: number | null;
  created_at: string;
}

export interface JobInput {
  title: string;
  category: string;
  extraCategories?: string[];
  rubroOtro?: string | null; // qué hace, si eligió "Otros"
  zone: string;
  professionalName: string;
  negocio?: string | null; // '' o null = sin negocio
  whatsapp: string;
  instagram?: string | null; // usuario sin @, '' o null = sin Instagram
  alias?: string; // link corto; vacío = lo arma la base
  description: string;
}

// Las publicaciones migradas del sistema viejo guardan la URL completa de Cloudinary.
const isExternal = (path: string) => /^https?:\/\//.test(path);

/** Cloudinary achica y convierte la imagen por URL (los originales de los avisos migrados pesan varios MB). */
const cloudinary = (url: string, transform: string) =>
  url.includes('res.cloudinary.com') && url.includes('/upload/') ? url.replace('/upload/', `/upload/${transform}/`) : url;

/** Foto para verla grande (detalle, galería): hasta 1600px de ancho. */
export const publicImageUrl = (path: string | null) => {
  if (!path) return '';
  return isExternal(path)
    ? cloudinary(path, 'c_limit,w_1600,f_auto,q_auto')
    : supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
};

/** Versión mediana (640px) para la tarjeta del listado en compu: "<foto>_card.webp" al lado de la original. */
export const cardPathFor = (path: string) => path.replace(/\.webp$/, '_card.webp');

/** Foto para la tarjeta del listado en compu: hasta 640px (si falta la mediana, la tarjeta usa la grande). */
export const cardImageUrl = (path: string | null) => {
  if (!path) return '';
  return isExternal(path) ? cloudinary(path, 'c_limit,w_640,f_auto,q_auto') : publicImageUrl(cardPathFor(path));
};

/**
 * Miniatura para el listado (la foto completa pesa hasta ~250 KB).
 * - Cloudinary (avisos migrados): se pide recortada por URL.
 * - Supabase: al subir guardamos "<foto>_thumb.webp" al lado de la original.
 */
export const thumbPathFor = (path: string) => path.replace(/\.webp$/, '_thumb.webp');

export const thumbImageUrl = (path: string | null) => {
  if (!path) return '';
  if (isExternal(path)) {
    return cloudinary(path, 'c_fill,w_240,h_240,f_auto,q_auto');
  }
  return publicImageUrl(thumbPathFor(path));
};

const toJob = (r: JobRow): Job => {
  const paths = [r.image_path, ...(r.gallery ?? [])].filter((p): p is string => Boolean(p));
  return {
    id: r.id,
    ownerId: '', // lo completa marcarPropias (owner_id no se expone a otros usuarios)
    title: r.title,
    category: r.category,
    extraCategories: (r.categorias_extra ?? []).filter((c) => c !== r.category),
    zone: r.zone,
    professionalName: r.professional_name,
    negocio: r.negocio?.trim() || null,
    alias: r.alias ?? null,
    whatsapp: r.whatsapp,
    instagram: r.instagram ?? null,
    description: r.description,
    imagePath: r.image_path,
    imageUrl: publicImageUrl(r.image_path),
    thumbUrl: thumbImageUrl(r.image_path),
    cardUrl: cardImageUrl(r.image_path),
    photoPaths: paths,
    photoUrls: paths.map(publicImageUrl),
    estado: r.estado,
    verificado: r.verificado === true,
    recomendaciones: r.recomendaciones ?? 0,
    tienda: null,
    rubroOtro: r.rubro_otro?.trim() || null,
    createdAt: r.created_at,
  };
};

const toRow = (input: JobInput) => ({
  title: input.title.trim(),
  category: input.category,
  ...(input.extraCategories !== undefined
    ? { categorias_extra: [...new Set(input.extraCategories)].filter((c) => c !== input.category).slice(0, 3) }
    : {}),
  ...(input.rubroOtro !== undefined ? { rubro_otro: input.rubroOtro?.trim() || null } : {}),
  zone: input.zone.trim(),
  professional_name: input.professionalName.trim(),
  ...(input.negocio !== undefined ? { negocio: input.negocio?.trim() || null } : {}),
  whatsapp: input.whatsapp,
  instagram: input.instagram ? input.instagram : null,
  description: input.description.trim(),
  ...(input.alias !== undefined ? { alias: input.alias.trim() || null } : {}),
});

/** Traduce los errores de Postgres a mensajes entendibles. */
function friendlyError(error: { message: string; code?: string }): Error {
  if (error.message.includes('límite') || error.message.includes('Esperá') || error.message.includes('link')) {
    return new Error(error.message);
  }
  if (error.code === '23505' && error.message.includes('alias')) {
    return new Error('Ese link ya lo usa otra publicación. Probá con otro.');
  }
  if (error.code === '23514') return new Error('Algún dato no es válido. Revisá el formulario.');
  if (error.code === '42501') return new Error('No tenés permiso para hacer esto.');
  return new Error('Hubo un problema de conexión. Probá de nuevo.');
}

export { normalizeWhatsapp, formatWhatsappForInput } from '../lib/whatsapp';

// Columnas públicas: owner_id no se pide (la base no lo deja leer). Las propias salen de mis_publicaciones().
const COLUMNAS = 'id, title, category, categorias_extra, rubro_otro, zone, professional_name, negocio, alias, whatsapp, instagram, description, image_path, gallery, estado, verificado, created_at';

type Tienda = { job_id: string; tienda: string };

/** Marca cuáles son de quien está logueado y suma las recomendaciones aprobadas. */
async function completar(jobs: Job[]): Promise<Job[]> {
  if (!jobs.length) return jobs;
  const { data: { session } } = await supabase.auth.getSession();
  const [propias, totales, tiendas] = await Promise.all([
    session ? supabase.rpc('mis_publicaciones').then((r) => (r.data ?? []) as string[]) : Promise.resolve([] as string[]),
    supabase.rpc('totales_recomendaciones').then((r) => (r.data ?? []) as { job_id: string; total: number }[]),
    // Si falla (o la función todavía no existe), simplemente no se muestra el botón
    supabase.rpc('tiendas_activas').then((r) => (r.data ?? []) as Tienda[], () => [] as Tienda[]),
  ]);
  const mias = new Set(propias);
  const reco = new Map(totales.map((t) => [t.job_id, t.total]));
  const tienda = new Map(tiendas.map((t) => [t.job_id, t.tienda]));
  return jobs.map((j) => ({
    ...j,
    ownerId: session && mias.has(j.id) ? session.user.id : '',
    recomendaciones: reco.get(j.id) ?? 0,
    tienda: tienda.get(j.id) ?? null,
  }));
}

export async function fetchJobs(): Promise<Job[]> {
  // RLS ya filtra: aprobadas para todos + las propias + todo si sos admin.
  const { data, error } = await supabase
    .from('jobs')
    .select(COLUMNAS)
    .order('created_at', { ascending: false });

  if (error) throw friendlyError(error);
  return completar((data as JobRow[]).map(toJob));
}

/** Una sola publicación (para la página del profesional). null si no existe o no es visible. */
export async function fetchJob(id: string): Promise<Job | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await supabase.from('jobs').select(COLUMNAS).eq('id', id).maybeSingle();
  if (error) throw friendlyError(error);
  return data ? (await completar([toJob(data as JobRow)]))[0] : null;
}

/** Publicación por su link corto (tucuoficios.net.ar/<alias>). */
export async function fetchJobByAlias(alias: string): Promise<Job | null> {
  const a = alias.toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(a)) return null;
  const { data, error } = await supabase.from('jobs').select(COLUMNAS).eq('alias', a).maybeSingle();
  if (error) throw friendlyError(error);
  return data ? (await completar([toJob(data as JobRow)]))[0] : null;
}

// Los nombres son únicos y nunca cambian: el navegador puede guardarlas un año (menos tráfico)
const OPCIONES_FOTO = { contentType: 'image/webp', upsert: false, cacheControl: '31536000' };

/** Comprime la foto y sube tres versiones: grande, mediana (tarjeta en compu) y miniatura. Devuelve la ruta de la grande. */
export async function uploadJobImage(userId: string, file: File): Promise<string> {
  const [full, card, thumb] = await Promise.all([
    compressImage(file),
    compressImage(file, 640, 0.8),
    compressImage(file, 320, 0.75),
  ]);
  const path = `${userId}/${crypto.randomUUID()}.webp`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, full, { ...OPCIONES_FOTO, contentType: full.type });
  if (error) throw new Error('No se pudo subir una de las fotos. Probá con otra.');

  // Si fallan las chicas no pasa nada: el listado usa la foto grande.
  await Promise.all([
    supabase.storage.from(BUCKET).upload(cardPathFor(path), card, { ...OPCIONES_FOTO, contentType: card.type }),
    supabase.storage.from(BUCKET).upload(thumbPathFor(path), thumb, { ...OPCIONES_FOTO, contentType: thumb.type }),
  ]);
  return path;
}

/**
 * Solo admin, una vez: crea la versión mediana de las fotos que se subieron antes de que existiera.
 * Devuelve cuántas creó; las que ya la tenían se saltean.
 */
export async function generarVersionesMedianas(paths: string[], onProgreso?: (hechas: number, total: number) => void): Promise<number> {
  const propias = [...new Set(paths.filter((p) => p && !isExternal(p)))];
  let creadas = 0;
  for (let i = 0; i < propias.length; i++) {
    const p = propias[i];
    try {
      const resp = await fetch(publicImageUrl(p));
      if (resp.ok) {
        const card = await compressImage(await resp.blob(), 640, 0.8);
        const { error } = await supabase.storage.from(BUCKET).upload(cardPathFor(p), card, { ...OPCIONES_FOTO, contentType: card.type });
        if (!error) creadas++;
      }
    } catch { /* sigue con la próxima */ }
    onProgreso?.(i + 1, propias.length);
  }
  return creadas;
}

/** Borra fotos del storage (ignora las externas de Cloudinary). */
export async function removeImages(paths: string[]): Promise<void> {
  const own = paths.filter(p => p && !isExternal(p));
  if (own.length) await supabase.storage.from(BUCKET).remove([...own, ...own.map(thumbPathFor), ...own.map(cardPathFor)]);
}

/** photoPaths: la primera es la portada, el resto la galería. */
export async function createJob(input: JobInput, photoPaths: string[]): Promise<Job> {
  const [cover, ...gallery] = photoPaths;
  const { data, error } = await supabase
    .from('jobs')
    .insert({ ...toRow(input), image_path: cover, gallery })
    .select(COLUMNAS)
    .single();

  if (error) {
    // Si falla el alta, borramos las fotos para no dejar basura
    await removeImages(photoPaths);
    throw friendlyError(error);
  }
  return (await completar([toJob(data as JobRow)]))[0];
}

export async function updateJob(
  id: string,
  input: JobInput,
  photoPaths: string[],
  admin?: { estado: Job['estado']; verificado: boolean } // solo lo respeta la base si sos admin
): Promise<void> {
  const [cover, ...gallery] = photoPaths;
  const { error } = await supabase
    .from('jobs')
    .update({ ...toRow(input), image_path: cover ?? null, gallery, ...(admin ?? {}) })
    .eq('id', id);

  if (error) throw friendlyError(error);
}

/** Aprobar / rechazar (la base solo lo permite si sos admin). */
export async function setJobStatus(id: string, estado: Job['estado']): Promise<void> {
  const { data, error } = await supabase.from('jobs').update({ estado }).eq('id', id).select('estado').single();
  if (error) throw friendlyError(error);
  if (data?.estado !== estado) throw new Error('No tenés permiso para cambiar el estado.');
}

export async function deleteJob(job: Job): Promise<void> {
  const { error } = await supabase.from('jobs').delete().eq('id', job.id);
  if (error) throw friendlyError(error);
  await removeImages(job.photoPaths);
}
