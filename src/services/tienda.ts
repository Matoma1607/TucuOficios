import { supabase } from '../lib/supabase';
import { compressImage } from '../lib/image';

const BUCKET = 'tiendas';

export type ColorTienda = 'verde' | 'bordo' | 'azul' | 'terracota' | 'negro' | 'violeta';
export type EstiloTienda = 'moderna' | 'clasica' | 'simple';

/** Colores de marca que se ven bien con la etiqueta amarilla de precio y el texto blanco */
export const COLORES: { id: ColorTienda; nombre: string; hex: string; suave: string }[] = [
  { id: 'verde', nombre: 'Verde', hex: '#2E5A44', suave: '#EEF3EF' },
  { id: 'bordo', nombre: 'Bordó', hex: '#6B2234', suave: '#F6ECEE' },
  { id: 'azul', nombre: 'Azul', hex: '#1F3A68', suave: '#ECF0F7' },
  { id: 'terracota', nombre: 'Terracota', hex: '#A8441F', suave: '#F8EEE9' },
  { id: 'negro', nombre: 'Negro', hex: '#2B2B2B', suave: '#F0F0F0' },
  { id: 'violeta', nombre: 'Violeta', hex: '#5E4690', suave: '#F1EEF7' },
];
export const ACENTO = '#E9B23F';

export const ESTILOS: { id: EstiloTienda; nombre: string; fuente: string; css: string }[] = [
  { id: 'moderna', nombre: 'Moderna', fuente: 'Bricolage Grotesque', css: "'Bricolage Grotesque', system-ui, sans-serif" },
  { id: 'clasica', nombre: 'Clásica', fuente: 'Young Serif', css: "'Young Serif', Georgia, serif" },
  { id: 'simple', nombre: 'Simple', fuente: 'Figtree', css: "'Figtree', system-ui, sans-serif" },
];

export const colorDe = (id: string) => COLORES.find((c) => c.id === id) ?? COLORES[0];
export const estiloDe = (id: string) => ESTILOS.find((e) => e.id === id) ?? ESTILOS[0];

/** Carga las tipografías de la tienda una sola vez (solo en las páginas de tienda) */
export function cargarFuentesTienda() {
  if (document.getElementById('fuentes-tienda')) return;
  const link = document.createElement('link');
  link.id = 'fuentes-tienda';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,600..800&family=Figtree:wght@400..800&family=Young+Serif&display=swap';
  document.head.appendChild(link);
}

/** Las fotos de la tienda de ejemplo son archivos del sitio ("/tienda-demo/..."); las demás están en Supabase. */
export const fotoTiendaUrl = (path: string | null | undefined) =>
  !path ? '' : path.startsWith('/') ? path : supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

/** Versión chica (400px, ~25 KB) que se guarda al lado de cada foto: "<foto>_chica.webp". Para grillas y listas. */
export const chicaPath = (path: string) => path.replace(/\.webp$/, '_chica.webp');
export const fotoChicaUrl = (path: string | null | undefined) => (path ? fotoTiendaUrl(chicaPath(path)) : '');

export interface Producto {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number | null;
  categoria: string | null;
  fotos: string[];
  opciones: string[];
  destacado: boolean;
  disponible: boolean;
  orden?: number;
}

export interface Tienda {
  id: string;
  alias: string;
  nombre: string;
  descripcion: string;
  zona: string;
  whatsapp: string;
  instagram: string | null;
  color: ColorTienda;
  estilo: EstiloTienda;
  logo_path: string | null;
  categorias: string[];
  entrega_retiro: boolean;
  entrega_envio: boolean;
  envio_zonas: string;
  pagos: string;
  es_demo?: boolean;
  activa_desde?: string;
}

export interface TiendaConProductos extends Tienda {
  productos: Producto[];
}

export const formatoPrecio = (n: number | null) =>
  n === null ? 'Consultar' : '$' + n.toLocaleString('es-AR', { maximumFractionDigits: 0 });

/** Lo que ve el público: una sola llamada. null si no existe o no está activa. */
export async function tiendaPublica(alias: string): Promise<TiendaConProductos | null> {
  const { data, error } = await supabase.rpc('tienda_publica', { p_alias: alias });
  if (error) throw error;
  return (data as TiendaConProductos | null) ?? null;
}

// ---------- Panel del emprendedor (y del admin) ----------

/** La tienda de quien entró, o la de un alias si es admin. */
export async function tiendaParaEditar(opts: { userId?: string; alias?: string }): Promise<Tienda | null> {
  let q = supabase.from('tiendas').select('*');
  q = opts.alias ? q.eq('alias', opts.alias) : q.eq('user_id', opts.userId ?? '');
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  return (data as Tienda | null) ?? null;
}

export async function productosDe(tiendaId: string): Promise<Producto[]> {
  const { data, error } = await supabase
    .from('productos')
    .select('id, nombre, descripcion, precio, categoria, fotos, opciones, destacado, disponible, orden')
    .eq('tienda_id', tiendaId)
    .order('orden')
    .order('created_at');
  if (error) throw error;
  return (data ?? []) as Producto[];
}

export type CambiosTienda = Partial<Pick<Tienda, 'nombre' | 'descripcion' | 'zona' | 'whatsapp' | 'instagram' | 'color' | 'estilo' | 'logo_path' | 'categorias' | 'entrega_retiro' | 'entrega_envio' | 'envio_zonas' | 'pagos'>>;

export async function guardarTienda(id: string, cambios: CambiosTienda): Promise<void> {
  const { error } = await supabase.from('tiendas').update(cambios).eq('id', id);
  if (error) throw new Error(mensaje(error.message));
}

export type DatosProducto = Omit<Producto, 'id'>;

export async function guardarProducto(tiendaId: string, datos: DatosProducto, id?: string): Promise<Producto> {
  const fila = { ...datos };
  const res = id
    ? await supabase.from('productos').update(fila).eq('id', id).select().single()
    : await supabase.from('productos').insert({ ...fila, tienda_id: tiendaId }).select().single();
  if (res.error) throw new Error(mensaje(res.error.message));
  return res.data as Producto;
}

export async function borrarProducto(p: Producto): Promise<void> {
  const { error } = await supabase.from('productos').delete().eq('id', p.id);
  if (error) throw new Error(mensaje(error.message));
  if (p.fotos.length) await borrarFotos(p.fotos);
}

/** Cambia el orden de varios productos (después de subir o bajar uno) */
export async function reordenar(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id, orden) => supabase.from('productos').update({ orden }).eq('id', id)));
}

// Los nombres son únicos y nunca cambian: el navegador las guarda un año (menos tráfico)
const OPCIONES = { contentType: 'image/webp', upsert: false, cacheControl: '31536000' };

/**
 * Achica la foto y la sube en la carpeta de la tienda: la grande (1200px, ~150 KB, para la ficha)
 * y una chica (400px, ~25 KB, para la grilla). El logo (tam chico) va sin versión chica.
 */
export async function subirFotoTienda(tiendaId: string, file: Blob, tam = 1200): Promise<string> {
  const conChica = tam > 500;
  const [img, chica] = await Promise.all([
    compressImage(file, tam, 0.8),
    conChica ? compressImage(file, 400, 0.75) : Promise.resolve(null),
  ]);
  if (img.size > 1024 * 1024) throw new Error('La foto es muy pesada. Probá con otra.');
  const path = `${tiendaId}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, img, { ...OPCIONES, contentType: img.type });
  if (error) throw new Error(error.message.includes('row-level') ? 'Llegaste al máximo de fotos de la tienda.' : 'No se pudo subir la foto. Probá de nuevo.');
  // Si falla la chica no pasa nada: la grilla usa la grande
  if (chica) await supabase.storage.from(BUCKET).upload(chicaPath(path), chica, { ...OPCIONES, contentType: chica.type });
  return path;
}

/** Borra las fotos y sus versiones chicas */
export async function borrarFotos(paths: string[]): Promise<void> {
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths.flatMap((p) => [p, chicaPath(p)]));
}

function mensaje(m: string): string {
  if (m.includes('limite de productos')) return 'Llegaste al máximo de 80 productos.';
  if (m.includes('whatsapp')) return 'Revisá el número de WhatsApp.';
  if (m.includes('instagram')) return 'Revisá el usuario de Instagram.';
  if (m.includes('nombre')) return 'El nombre tiene que tener entre 2 y 60 letras.';
  if (m.includes('descripcion')) return 'La descripción es muy larga.';
  if (m.includes('categorias')) return 'Podés tener hasta 12 categorías.';
  return 'No se pudo guardar. Probá de nuevo.';
}

// ---------- Pedido por WhatsApp ----------

export interface ItemPedido {
  id: string;
  nombre: string;
  opcion: string | null;
  precio: number | null;
  cantidad: number;
}

export function totalPedido(items: ItemPedido[]): number {
  return items.reduce((s, i) => s + (i.precio ?? 0) * i.cantidad, 0);
}

export interface DatosPedido {
  entrega: 'retiro' | 'envio' | null;
  /** zonas de envío de la tienda, para el texto */
  envioZonas?: string;
  nombre: string;
  nota: string;
}

export function mensajePedido(items: ItemPedido[], d?: DatosPedido): string {
  const lineas = items.map((i) => {
    const op = i.opcion ? ` (${i.opcion})` : '';
    const precio = i.precio === null ? ' — a consultar' : ` — ${formatoPrecio(i.precio * i.cantidad)}`;
    return `• ${i.cantidad} × ${i.nombre}${op}${precio}`;
  });
  const total = totalPedido(items);
  const hayConsultar = items.some((i) => i.precio === null);
  const entrega = d?.entrega === 'retiro' ? 'Retiro en el local'
    : d?.entrega === 'envio' ? 'Envío a domicilio' : '';
  return [
    '¡Hola! Quiero hacer este pedido:',
    ...lineas,
    total > 0 ? `Total: ${formatoPrecio(total)}${hayConsultar ? ' (más lo que hay que consultar)' : ''}` : '',
    entrega ? `Entrega: ${entrega}` : '',
    d?.nombre.trim() ? `Nombre: ${d.nombre.trim()}` : '',
    d?.nota.trim() ? `Nota: ${d.nota.trim()}` : '',
    'Lo vi en tu catálogo de TucuOficios.',
  ].filter(Boolean).join('\n');
}

/** Link corto de un producto: la tienda con la ficha de ese producto abierta */
export const idCortoProducto = (id: string) => id.replace(/-/g, '').slice(0, 8);
export const linkProducto = (alias: string, id: string) =>
  `https://tucuoficios.net.ar/tienda/${alias}?p=${idCortoProducto(id)}`;
export const buscarProductoPorIdCorto = <T extends { id: string }>(productos: T[], corto: string | null) =>
  !corto || !/^[0-9a-f]{8}$/i.test(corto) ? undefined : productos.find((p) => idCortoProducto(p.id) === corto.toLowerCase());

/** Comparte un link: en el celu abre el menú del teléfono; en la compu lo copia. Devuelve 'copiado' si lo copió. */
export async function compartirLink(datos: { title: string; text?: string; url: string }): Promise<'compartido' | 'copiado' | 'nada'> {
  try {
    const celu = typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (celu) { await navigator.share(datos); return 'compartido'; }
    await navigator.clipboard.writeText(datos.url);
    return 'copiado';
  } catch { return 'nada'; }
}
