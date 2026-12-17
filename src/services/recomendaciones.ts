import { supabase } from '../lib/supabase';

export interface Recomendacion {
  id: string;
  nombre: string;        // "Laura G."
  zona: string;
  comentario: string;
  respuesta: string | null;
  createdAt: string;
}

interface Fila {
  id: string;
  nombre_mostrado: string;
  zona: string;
  comentario: string;
  respuesta: string | null;
  created_at: string;
}

/** Recomendaciones aprobadas de una publicación (las más nuevas primero). */
export async function fetchRecomendaciones(jobId: string): Promise<Recomendacion[]> {
  const { data, error } = await supabase
    .from('recomendaciones')
    .select('id, nombre_mostrado, zona, comentario, respuesta, created_at')
    .eq('job_id', jobId)
    .eq('estado', 'aprobada')
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return (data as Fila[]).map((r) => ({
    id: r.id,
    nombre: r.nombre_mostrado,
    zona: r.zona,
    comentario: r.comentario,
    respuesta: r.respuesta,
    createdAt: r.created_at,
  }));
}

/** Deja una recomendación. Queda pendiente hasta que la revise el admin. */
export async function recomendar(jobId: string, comentario: string, zona: string): Promise<void> {
  const { error } = await supabase.rpc('recomendar', { p_job: jobId, p_comentario: comentario.trim(), p_zona: zona });
  if (error) throw new Error(mensajeError(error.message));
}

function mensajeError(m: string): string {
  if (m.includes('ya_recomendaste')) return 'Ya recomendaste a este profesional. ¡Gracias!';
  if (m.includes('propia')) return 'No podés recomendar tu propia publicación.';
  if (m.includes('limite')) return 'Llegaste al límite de recomendaciones por hoy. Probá mañana.';
  if (m.includes('comentario')) return 'Contá en pocas palabras cómo te fue (entre 10 y 280 caracteres).';
  return 'No pudimos guardar tu recomendación. Probá de nuevo en un rato.';
}

/** "Laura Gómez Pérez" → "Laura G." */
export function nombreCorto(completo: string | undefined | null): string {
  const partes = (completo || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return 'Vecino';
  return partes.length > 1 ? `${partes[0]} ${partes[1][0].toUpperCase()}.` : partes[0];
}

/** El profesional responde una vez a una recomendación de su publicación. */
export async function responder(id: string, texto: string): Promise<void> {
  const { error } = await supabase.rpc('responder_recomendacion', { p_id: id, p_texto: texto.trim() });
  if (error) throw new Error('No pudimos guardar tu respuesta. Probá de nuevo.');
}

export interface ParaModerar {
  id: string;
  job_id: string;
  profesional: string;
  nombre_mostrado: string;
  zona: string;
  comentario: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  created_at: string;
}

export async function verParaModerar(id: string, token: string): Promise<ParaModerar | null> {
  const { data, error } = await supabase.rpc('ver_recomendacion_moderar', { p_id: id, p_token: token });
  if (error) throw error;
  return (data as ParaModerar | null) ?? null;
}

export async function moderar(id: string, token: string, aprobar: boolean): Promise<string> {
  const { data, error } = await supabase.rpc('moderar_recomendacion', { p_id: id, p_token: token, p_aprobar: aprobar });
  if (error) throw error;
  return data as string;
}

export interface UltimaRecomendacion {
  id?: string;
  jobId: string;
  nombre: string;
  zona: string;
  comentario: string;
  createdAt: string;
}

/** Las recomendaciones aprobadas más nuevas de todo el sitio (para el inicio). */
export async function ultimasRecomendaciones(cuantas = 30): Promise<UltimaRecomendacion[]> {
  const { data, error } = await supabase
    .from('recomendaciones')
    .select('id, job_id, nombre_mostrado, zona, comentario, created_at')
    .eq('estado', 'aprobada')
    .order('created_at', { ascending: false })
    .limit(cuantas);
  if (error || !data) return [];
  return (data as { id: string; job_id: string; nombre_mostrado: string; zona: string; comentario: string; created_at: string }[])
    .map((r) => ({ id: r.id, jobId: r.job_id, nombre: r.nombre_mostrado, zona: r.zona, comentario: r.comentario, createdAt: r.created_at }));
}

