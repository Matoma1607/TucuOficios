import { supabase } from './supabase';
import { SITIO } from './alias';
import { jobPath } from './slug';

// Entregar una publicación que creó el admin a su dueño real (link de un solo uso, 7 días)

export interface EntregaInfo {
  valida: boolean;
  id?: string;
  title?: string;
  nombre?: string;
  negocio?: string | null;
  category?: string;
  zone?: string;
  alias?: string | null;
  image_path?: string | null;
  vence?: string;
}

const msg = (e: unknown) => (e as { message?: string })?.message?.replace(/^.*?:\s*/, '') || 'No se pudo completar.';

export async function crearEntrega(jobId: string): Promise<string> {
  const { data, error } = await supabase.rpc('crear_entrega', { p_job: jobId });
  if (error) throw new Error(msg(error));
  return data as string;
}

export async function anularEntrega(jobId: string): Promise<void> {
  const { error } = await supabase.rpc('anular_entrega', { p_job: jobId });
  if (error) throw new Error(msg(error));
}

export async function verEntrega(codigo: string): Promise<EntregaInfo> {
  const { data, error } = await supabase.rpc('ver_entrega', { p_codigo: codigo });
  if (error) throw new Error(msg(error));
  return data as EntregaInfo;
}

export async function reclamarEntrega(codigo: string): Promise<void> {
  const { error } = await supabase.rpc('reclamar_entrega', { p_codigo: codigo });
  if (error) throw new Error(error.message || 'No se pudo completar.');
}

/** Quitar la publicación desde el link de entrega (sin iniciar sesión) */
export async function quitarPorEntrega(codigo: string): Promise<void> {
  const { error } = await supabase.rpc('quitar_por_entrega', { p_codigo: codigo });
  if (error) throw new Error(msg(error));
}

export const linkEntrega = (codigo: string) => `https://${SITIO}/entregar/${codigo}`;

/**
 * Mensaje único para mandarle por WhatsApp: bienvenida + aviso de que ya está publicada + link para quedársela.
 * El link del perfil va primero para que WhatsApp muestre la vista previa con su foto.
 */
export function mensajeEntrega(
  job: { id: string; professionalName: string; title: string; alias?: string | null; estado?: string },
  codigo: string,
) {
  const nombre = job.professionalName.trim();
  const primer = nombre.split(/\s+/)[0] || nombre;
  const perfil = `https://${SITIO}${jobPath(job)}`;
  const lineas = [`¡Hola ${primer}! 👋 Te escribo de TucuOficios.`, ''];
  if (job.estado === undefined || job.estado === 'aprobado') {
    lineas.push(`Tu publicación "${job.title}" ya está publicada y la gente la puede ver acá:`, perfil, '');
  }
  lineas.push(
    'Para que quede a tu nombre y la manejes vos, entrá a este link e iniciá sesión con tu Google (vence en 7 días):',
    linkEntrega(codigo),
    '',
    'Desde "Mis publicaciones" la podés editar y descargar tu QR e imagen para historias.',
    '',
    'Si en algún momento no querés aparecer más, la podés quitar desde ese mismo link o escribinos y la sacamos.',
  );
  return lineas.join('\n');
}
