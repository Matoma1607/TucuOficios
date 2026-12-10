import { supabase } from '../lib/supabase';
import { visitante } from '../lib/contador';

export interface Pedido {
  id: string;
  texto: string;
  rubro: string | null;
  zona: string;
  nombre: string;     // solo el primer nombre
  createdAt: string;
  vence: string;
}

interface Fila {
  id: string;
  texto: string;
  rubro: string | null;
  zona: string;
  nombre: string;
  created_at: string;
  vence: string;
}

/** Pedidos aprobados y vigentes (sin el WhatsApp del vecino). */
export async function listarPedidos(): Promise<Pedido[]> {
  const { data, error } = await supabase.rpc('listar_pedidos');
  if (error) throw error;
  return ((data ?? []) as Fila[]).map((r) => ({
    id: r.id,
    texto: r.texto,
    rubro: r.rubro,
    zona: r.zona,
    nombre: r.nombre,
    createdAt: r.created_at,
    vence: r.vence,
  }));
}

export interface NuevoPedido {
  texto: string;
  rubro: string | null;
  zona: string;
  nombre: string;
  whatsapp: string;
}

/** Deja un pedido. Queda pendiente hasta que lo revise el admin. */
export async function crearPedido(p: NuevoPedido): Promise<void> {
  const { error } = await supabase.rpc('crear_pedido', {
    p_texto: p.texto.trim(),
    p_rubro: p.rubro,
    p_zona: p.zona,
    p_nombre: p.nombre.trim(),
    p_whatsapp: p.whatsapp,
    p_visitante: visitante(),
  });
  if (error) throw new Error(mensajeError(error.message));
}

/** El WhatsApp del vecino; solo para quien inició sesión. */
export async function contactoPedido(id: string): Promise<string> {
  const { data, error } = await supabase.rpc('contacto_pedido', { p_id: id });
  if (error) throw new Error(error.message.includes('sesión') ? 'Iniciá sesión para ver el contacto.' : 'Este pedido ya no está disponible.');
  return data as string;
}

function mensajeError(m: string): string {
  if (m.includes('whatsapp')) return 'Revisá el número de WhatsApp (con código de área, por ejemplo 381 4123456).';
  if (m.includes('texto')) return 'Contá qué necesitás en pocas palabras (entre 10 y 280 caracteres).';
  if (m.includes('nombre')) return 'Escribí tu nombre.';
  if (m.includes('zona')) return 'Elegí tu zona.';
  if (m.includes('limite')) return 'Ya dejaste varios pedidos hoy. Probá de nuevo mañana.';
  return 'No pudimos guardar tu pedido. Probá de nuevo en un rato.';
}

export interface PedidoModerar {
  id: string;
  texto: string;
  rubro: string | null;
  zona: string;
  nombre: string;
  whatsapp: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  created_at: string;
  vence: string;
  contactos: number;
}

export async function verPedidoModerar(id: string, token: string): Promise<PedidoModerar | null> {
  const { data, error } = await supabase.rpc('ver_pedido_moderar', { p_id: id, p_token: token });
  if (error) throw error;
  return (data as PedidoModerar | null) ?? null;
}

export async function moderarPedido(id: string, token: string, aprobar: boolean): Promise<string> {
  const { data, error } = await supabase.rpc('moderar_pedido', { p_id: id, p_token: token, p_aprobar: aprobar });
  if (error) throw error;
  return data as string;
}

/** "hace 3 horas", "hace 2 días" */
export function hace(fecha: string): string {
  const min = Math.max(1, Math.round((Date.now() - new Date(fecha).getTime()) / 60000));
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} ${h === 1 ? 'hora' : 'horas'}`;
  const d = Math.round(h / 24);
  return `hace ${d} ${d === 1 ? 'día' : 'días'}`;
}
