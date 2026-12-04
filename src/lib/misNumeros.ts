import { supabase } from './supabase';

/** Números de una publicación para su dueño */
export interface Numeros {
  vistas: number;          // personas que vieron el perfil (30 días)
  contactos: number;       // personas que tocaron WhatsApp (30 días)
  vistas_total: number;
  contactos_total: number;
}

/** Números de todas las publicaciones del usuario (id -> números). Si falla, vacío. */
export async function misNumeros(): Promise<Record<string, Numeros>> {
  const { data, error } = await supabase.rpc('mis_estadisticas');
  if (error || !data) return {};
  return data as Record<string, Numeros>;
}
