import { supabase } from './supabase';
import type { Job } from '../types';
import { rubrosDe, sectionOf } from '../types';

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

/** Números de todas las publicaciones aprobadas (solo admin). Si falla, vacío. */
export async function numerosAdmin(): Promise<Record<string, Pick<Numeros, 'vistas' | 'contactos'>>> {
  const { data, error } = await supabase.rpc('numeros_admin');
  if (error || !data) return {};
  return data as Record<string, Pick<Numeros, 'vistas' | 'contactos'>>;
}

/** Rubros donde se venden productos: a esos se les ofrece el catálogo */
const SECCIONES_CON_PRODUCTOS = new Set(['Emprendimientos', 'Gastronomía']);
export function vendeProductos(job: { category: string; extraCategories?: string[] }): boolean {
  return rubrosDe(job).some((r) => SECCIONES_CON_PRODUCTOS.has(sectionOf(r).id));
}

/** Mensaje del resumen mensual para mandarle al profesional por WhatsApp */
export function mensajeResumen(job: Job, n: Pick<Numeros, 'vistas' | 'contactos'>): string {
  const partes = job.professionalName.trim().split(/\s+/);
  const nombre = partes[0] && partes[0].length > 2 ? partes[0] : job.professionalName.trim();
  const link = `tucuoficios.net.ar/${job.alias ? job.alias : `p/${job.id}`}`;
  const lineas = [
    `¡Hola ${nombre}! 👋 Te paso cómo le fue a tu publicación en TucuOficios en los últimos 30 días:`,
    '',
    `👀 ${n.vistas} ${n.vistas === 1 ? 'persona vio' : 'personas vieron'} tu perfil`,
  ];
  if (n.contactos > 0) {
    lineas.push(
      `💬 ${n.contactos} ${n.contactos === 1 ? 'abrió' : 'abrieron'} tu WhatsApp desde la página`,
      '',
      'Algunos escriben más tarde y otros no terminan escribiendo. Los que vienen del sitio arrancan con "vi tu publicación en TucuOficios", así los reconocés.'
    );
  }
  if (vendeProductos(job)) {
    // Va antes que los demás links: WhatsApp arma la vista previa con el primero (la del catálogo)
    lineas.push(
      '',
      'Como vendés productos, te cuento que también podés tener tu catálogo con precios y pedido directo por WhatsApp, para compartir en tus redes. Mirá cómo queda:',
      'https://tucuoficios.net.ar/tienda/demo',
      'Si te interesa, avisame y te lo armo.'
    );
  }
  lineas.push('', `Para que te encuentren más, compartí tu link en tus estados: ${link}`);
  if (!job.recomendaciones) {
    lineas.push('', `Y si tenés clientes contentos, pediles que te recomienden desde acá: ${link}?recomendar=1`);
  }
  lineas.push('', '¡Gracias por estar en TucuOficios! 🙌');
  return lineas.join('\n');
}
