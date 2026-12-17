import { supabase } from '../lib/supabase';

/** Versión de las condiciones que acepta el emprendedor. Cambiarla si se modifica el texto. */
export const CONDICIONES_VERSION = '2026-12-14';
export const ABONO_MENSUAL = 15000;

export type EstadoAliasTienda = 'libre' | 'usado' | 'reservado' | 'corto';

export async function aliasTiendaDisponible(alias: string): Promise<EstadoAliasTienda> {
  const { data, error } = await supabase.rpc('alias_tienda_disponible', { p_alias: alias });
  if (error) throw error;
  return data as EstadoAliasTienda;
}

export interface NuevaSolicitud {
  nombre: string;
  documento: string;
  emprendimiento: string;
  queVende: string;
  whatsapp: string;
  instagram: string;
  alias: string;
  enDirectorio: boolean;
}

export async function enviarSolicitud(s: NuevaSolicitud): Promise<void> {
  const { error } = await supabase.rpc('crear_solicitud_catalogo', {
    p_nombre: s.nombre,
    p_documento: s.documento,
    p_emprendimiento: s.emprendimiento,
    p_que_vende: s.queVende,
    p_whatsapp: s.whatsapp,
    p_instagram: s.instagram,
    p_alias: s.alias,
    p_en_directorio: s.enDirectorio,
    p_condiciones: CONDICIONES_VERSION,
  });
  if (error) throw new Error(mensajeError(error.message));
}

export interface Solicitud {
  id: string;
  user_id: string;
  email: string;
  nombre: string;
  documento: string;
  emprendimiento: string;
  que_vende: string;
  whatsapp: string;
  instagram: string | null;
  alias: string;
  en_directorio: boolean;
  condiciones_version: string;
  acepto_en: string;
  estado: 'pendiente' | 'contactado' | 'activo' | 'pausado' | 'rechazado';
  created_at: string;
}

/** La solicitud en curso de quien entró (si ya mandó una). */
export async function miSolicitud(userId: string): Promise<Solicitud | null> {
  const { data, error } = await supabase
    .from('catalogo_solicitudes')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as Solicitud | null) ?? null;
}

/** Admin: todas las solicitudes, las más nuevas primero. */
export async function listarSolicitudes(): Promise<Solicitud[]> {
  const { data, error } = await supabase
    .from('catalogo_solicitudes')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as Solicitud[];
}

export async function cambiarEstadoSolicitud(id: string, estado: Solicitud['estado']): Promise<void> {
  const { error } = await supabase.rpc('estado_solicitud_catalogo', { p_id: id, p_estado: estado });
  if (error) throw error;
}

function mensajeError(m: string): string {
  if (m.includes('sesion')) return 'Entrá con tu cuenta de Google para enviar la solicitud.';
  if (m.includes('condiciones')) return 'Tenés que aceptar las condiciones.';
  if (m.includes('whatsapp')) return 'Revisá el WhatsApp (con código de área, por ejemplo 381 4123456).';
  if (m.includes('nombre')) return 'Escribí tu nombre y apellido.';
  if (m.includes('documento')) return 'Revisá el DNI o CUIT (solo números).';
  if (m.includes('emprendimiento')) return 'Escribí el nombre de tu emprendimiento.';
  if (m.includes('que vende')) return 'Contá en pocas palabras qué vendés.';
  if (m.includes('instagram')) return 'Revisá el usuario de Instagram (sin espacios).';
  if (m.includes('alias')) return 'Ese link ya está tomado. Probá con otro.';
  if (m.includes('ya enviada')) return 'Ya tenés una solicitud en curso. Te vamos a escribir por WhatsApp.';
  return 'No pudimos enviar la solicitud. Probá de nuevo en un rato.';
}

export type TipoBaja = 'baja' | 'arrepentimiento';

/** Botón de baja / de arrepentimiento: no pide cuenta. Devuelve el número de gestión. */
export async function pedirBajaCatalogo(d: { tipo: TipoBaja; nombre: string; whatsapp: string; alias: string; motivo: string }): Promise<string> {
  const { data, error } = await supabase.rpc('pedir_baja_catalogo', {
    p_tipo: d.tipo, p_nombre: d.nombre, p_whatsapp: d.whatsapp, p_alias: d.alias, p_motivo: d.motivo,
  });
  if (error) {
    const m = error.message;
    if (m.includes('whatsapp')) throw new Error('Revisá el WhatsApp: tiene que ser el número con característica, por ejemplo 381 555-1234.');
    if (m.includes('nombre')) throw new Error('Escribí tu nombre y apellido.');
    if (m.includes('alias')) throw new Error('Revisá el link de tu tienda, por ejemplo tucuoficios.net.ar/tienda/mi-tienda.');
    if (m.includes('limite')) throw new Error('Ya recibimos varios pedidos desde este número hoy. Si necesitás algo más, escribinos por WhatsApp.');
    throw new Error('No pudimos enviar el pedido. Probá de nuevo en un rato o escribinos por WhatsApp.');
  }
  return data as string;
}
