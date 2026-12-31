/**
 * Vista previa al compartir un perfil: el link corto (/<alias>) o el viejo (/p/<id>/...).
 *
 * WhatsApp, Facebook, etc. no ejecutan JavaScript: leen las etiquetas <meta>
 * del HTML. Esta función corre en Netlify antes de servir la página y cambia
 * título, descripción e imagen por los del profesional.
 */

import { slugify } from '../../src/lib/slug.ts';

/** Nombre que ve la gente para los rubros cuyo id interno es distinto (igual que en src/types.ts) */
const RUBRO_LABEL: Record<string, string> = {
  'Gasista Matriculado': 'Gasista',
  'Aires': 'Aire acondicionado',
  'Electrodomésticos': 'Reparación de electrodomésticos',
  'Control de Plagas': 'Control de plagas',
  'Fletes y Mudanzas': 'Fletes y mudanzas',
  'Techos': 'Techos e impermeabilización',
  'Durlock': 'Durlock y yesería',
  'Ferretería y Materiales': 'Ferretería y materiales',
  'Soporte Técnico': 'Soporte técnico',
  'Servicio de Celulares': 'Reparación de celulares',
  'Cámaras y Alarmas': 'Cámaras y alarmas',
  'Desarrollo Web': 'Desarrollo web',
  'Diseño y Marketing': 'Diseño y marketing',
  'Chapa y Pintura': 'Chapa y pintura',
  'Clases de Manejo': 'Clases de manejo',
  'Electricidad del Automotor': 'Electricidad del automotor',
  'Lavadero de Autos': 'Lavadero de autos',
  'Cuidado de Personas': 'Cuidado de personas',
  'Apoyo Escolar': 'Apoyo escolar',
  'Música': 'Clases de música',
  'Entrenamiento Personal': 'Entrenamiento',
  'Comidas': 'Comidas y viandas',
  'Fotografía': 'Fotografía y video',
  'DJ y Sonido': 'DJ y sonido',
  'Animación': 'Animación infantil',
  'Decoración de Eventos': 'Decoración de eventos',
  'Alquiler para Eventos': 'Alquiler de vajilla y mobiliario',
  'Peluquería Canina': 'Peluquería canina',
  'Veterinaria / Paseadores': 'Veterinaria',
  'Paseo de Perros': 'Paseo de perros',
  'Guardería de Mascotas': 'Guardería de mascotas',
  'Gestoría': 'Gestoría y trámites',
  'Ropa y Accesorios': 'Ropa y accesorios',
  'Cocina y Hogar': 'Cocina y hogar',
  'Celulares y Electrónica': 'Celulares y electrónica',
  'Belleza y Cosmética': 'Belleza y cosmética',
  'Mates y Accesorios': 'Mates y accesorios',
  'Suplementos': 'Suplementos deportivos',
  'Otros Productos': 'Otros productos',
  'Costura': 'Costura y arreglos',
  'Reparación de Calzado': 'Reparación de calzado',
  'Otros': 'Otros servicios',
};
const rubro = (id: string) => RUBRO_LABEL[id] ?? id;


declare const Netlify: { env: { get(name: string): string | undefined } };

interface Context {
  next(): Promise<Response>;
}

interface JobRow {
  id: string;
  alias: string | null;
  title: string;
  category: string;
  rubro_otro?: string | null;
  zone: string;
  professional_name: string;
  negocio?: string | null;
  description: string;
  image_path: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALIAS = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
// Páginas propias del sitio (no son perfiles)
const SITE = 'https://tucuoficios.net.ar';
const VISTA_CATALOGO = `${SITE}/catalogo-ejemplo/vista-previa-2.jpg`;
const PAGINAS = new Set(['privacidad', 'terminos', 'estadisticas', 'nosotros', 'revisar-recomendacion', 'pedidos', 'revisar-pedido', 'catalogo', 'mi-tienda', 'arrepentimiento', 'baja-catalogo']);
const SIN_GOOGLE = new Set(['estadisticas', 'revisar-recomendacion', 'revisar-pedido', 'mi-tienda', 'arrepentimiento', 'baja-catalogo']);
// Título y descripción propios de cada página fija (lo que muestran Google y los links compartidos)
const META_PAGINAS: Record<string, { title: string; description: string }> = {
  catalogo: {
    title: 'Tu catálogo online con tu marca | TucuOficios',
    description: 'Mostrá tus productos con fotos y precios y recibí los pedidos por WhatsApp. Un mes gratis, después $15.000 por mes.',
  },
  pedidos: {
    title: 'Pedidos de vecinos en Tucumán | TucuOficios',
    description: 'Vecinos de Tucumán cuentan qué necesitan y en qué zona, y los profesionales les escriben por WhatsApp. Dejá tu pedido gratis.',
  },
  nosotros: {
    title: 'Quiénes somos | TucuOficios',
    description: 'TucuOficios es un directorio gratuito de oficios y servicios de Tucumán, hecho en Tucumán.',
  },
  terminos: {
    title: 'Términos de uso | TucuOficios',
    description: 'Las reglas para publicar y usar TucuOficios.',
  },
  arrepentimiento: {
    title: 'Botón de arrepentimiento | TucuOficios',
    description: 'Arrepentite de la contratación del catálogo dentro de los 10 días, sin costo y sin cuenta.',
  },
  'baja-catalogo': {
    title: 'Botón de baja del catálogo | TucuOficios',
    description: 'Pedí la baja de tu catálogo online sin cuenta ni trámites.',
  },
  privacidad: {
    title: 'Política de privacidad | TucuOficios',
    description: 'Qué datos guarda TucuOficios, para qué y cómo pedir que se borren.',
  },
};

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function imageFor(path: string | null, supabaseUrl: string): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) {
    // Cloudinary: recorte 1200x630 en JPG, el formato que mejor aceptan todas las redes
    return path.includes('res.cloudinary.com') && path.includes('/upload/')
      ? path.replace('/upload/', '/upload/c_pad,b_auto,w_1200,h_630,f_jpg,q_auto/')
      : path;
  }
  return `${supabaseUrl}/storage/v1/object/public/job-images/${path}`;
}

/** WhatsApp no muestra fotos de más de 600 KB: se usa la versión mediana (640px), si está. */
async function imagenLiviana(image: string | null): Promise<string | null> {
  if (!image || !image.includes('/job-images/') || !image.endsWith('.webp')) return image;
  const mediana = image.replace(/\.webp$/, '_card.webp');
  const ok = await fetch(mediana, { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
  return ok ? mediana : image;
}

/** Las medidas del HTML son las de la imagen general: con otra foto hay que sacarlas. */
const sinMedidas = (html: string) => html.replace(/\s*<meta property="og:image:(?:width|height)" content="[^"]*" \/>/g, '');

function setMeta(html: string, attr: 'property' | 'name', key: string, value: string): string {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  return re.test(html)
    ? html.replace(re, `$1${value}$2`)
    : html.replace('</head>', `    <meta ${attr}="${key}" content="${value}" />\n  </head>`);
}

export default async (request: Request, context: Context) => {
  const url = new URL(request.url);
  const partes = url.pathname.split('/').filter(Boolean);

  // Inicio y páginas fijas: solo les sumamos su dirección oficial para Google
  if (partes.length === 0 || (partes.length === 1 && PAGINAS.has(partes[0]))) {
    const response = await context.next();
    if (!(response.headers.get('content-type') ?? '').includes('text/html')) return response;
    // Estadísticas es el panel del admin: no se ofrece a Google
    const etiqueta =
      SIN_GOOGLE.has(partes[0])
        ? '<meta name="robots" content="noindex" />'
        : `<link rel="canonical" href="${SITE}${url.pathname === '/' ? '/' : `/${partes[0]}`}" />`;
    let html = (await response.text()).replace('</head>', `    ${etiqueta}\n  </head>`);
    const meta = META_PAGINAS[partes[0] ?? ''];
    if (meta) {
      const t = escapeHtml(meta.title);
      const d = escapeHtml(meta.description);
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`);
      html = setMeta(html, 'name', 'description', d);
      html = setMeta(html, 'property', 'og:title', t);
      html = setMeta(html, 'property', 'og:description', d);
      html = setMeta(html, 'property', 'og:url', `${SITE}/${partes[0]}`);
      if (partes[0] === 'catalogo') html = setMeta(html, 'property', 'og:image', VISTA_CATALOGO);
    }
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    return new Response(html, { status: response.status, headers });
  }

  // /tienda/<alias>: vista previa con el nombre de la tienda y la foto de su producto principal (o su logo).
  // /tienda/<alias>?p=<8 letras del id>: vista previa de ese producto (foto, nombre y precio)
  if (partes[0] === 'tienda' && partes.length === 2 && ALIAS.test(partes[1])) {
    const response = await context.next();
    const supabaseUrl = Netlify.env.get('VITE_SUPABASE_URL');
    const key = Netlify.env.get('VITE_SUPABASE_ANON_KEY');
    if (!supabaseUrl || !key || !(response.headers.get('content-type') ?? '').includes('text/html')) return response;
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/rpc/tienda_publica`, {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_alias: partes[1] }),
      });
      if (!res.ok) return response;
      const t = (await res.json()) as null | {
        alias: string; nombre: string; descripcion: string; zona: string; logo_path: string | null;
        productos: { id: string; nombre: string; descripcion: string | null; precio: number | null; fotos: string[]; destacado: boolean; disponible: boolean }[];
      };
      if (!t) return response;
      const urlFoto = (f: string | null | undefined) =>
        !f ? '' : f.startsWith('/') ? `${SITE}${f}` : `${supabaseUrl}/storage/v1/object/public/tiendas/${f}`;
      const corto = (url.searchParams.get('p') ?? '').toLowerCase();
      const producto = /^[0-9a-f]{8}$/.test(corto) ? t.productos.find((p) => p.id.replace(/-/g, '').slice(0, 8) === corto) : undefined;
      let title: string, description: string, pageUrl: string, image: string;
      if (producto) {
        const precio = producto.precio === null ? 'Precio a consultar' : `$${producto.precio.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;
        title = escapeHtml(`${producto.nombre} · ${precio}`);
        description = escapeHtml(producto.descripcion?.trim()
          ? `${t.nombre}: ${producto.descripcion.trim().replace(/\s+/g, ' ').slice(0, 150)}`
          : `De ${t.nombre}. Pedilo por WhatsApp desde su catálogo.`);
        pageUrl = escapeHtml(`${SITE}/tienda/${t.alias}?p=${corto}`);
        image = urlFoto(producto.fotos[0]) || urlFoto(t.logo_path);
      } else {
        const principal = t.productos.find((p) => p.destacado && p.disponible && p.fotos.length) ?? t.productos.find((p) => p.fotos.length);
        pageUrl = escapeHtml(`${SITE}/tienda/${t.alias}`);
        if (t.alias === 'demo') {
          // La demo se manda como ejemplo a los emprendedores: la vista previa muestra el catálogo entero
          title = escapeHtml('Así se ve un catálogo en TucuOficios');
          description = escapeHtml('Ejemplo real: productos con precio, carrito y pedido directo por WhatsApp. Entrá y probalo.');
          image = VISTA_CATALOGO;
        } else {
          title = escapeHtml(`${t.nombre} · Catálogo online`);
          description = escapeHtml(t.descripcion || `Mirá los productos de ${t.nombre} y hacé tu pedido por WhatsApp.`);
          image = urlFoto(principal?.fotos[0]) || urlFoto(t.logo_path);
        }
      }
      let html = await response.text();
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
      html = setMeta(html, 'name', 'description', description);
      html = setMeta(html, 'property', 'og:type', 'website');
      html = setMeta(html, 'property', 'og:url', pageUrl);
      html = html.replace('</head>', `    <link rel="canonical" href="${pageUrl}" />\n  </head>`);
      html = setMeta(html, 'property', 'og:title', title);
      html = setMeta(html, 'property', 'og:description', description);
      if (image) html = setMeta(sinMedidas(html), 'property', 'og:image', escapeHtml(image));
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      headers.set('cache-control', 'public, max-age=0, must-revalidate');
      return new Response(html, { status: response.status, headers });
    } catch {
      return response;
    }
  }

  // /p/<id>/... (link viejo) o /<alias> (link corto); cualquier otra cosa pasa de largo
  let filtro = '';
  if (partes[0] === 'p' && UUID.test(partes[1] ?? '')) {
    filtro = `id=eq.${partes[1]}`;
  } else if (partes.length === 1 && ALIAS.test(partes[0]) && !PAGINAS.has(partes[0])) {
    filtro = `alias=eq.${partes[0]}`;
  } else if (partes.length > 1 && !['p', 'tienda', 'rubros', 'entregar'].includes(partes[0])) {
    // Dirección que no existe (/algo/otra-cosa): 404 real y sin Google
    const response = await context.next();
    if (!(response.headers.get('content-type') ?? '').includes('text/html')) return response;
    const html = setMeta(await response.text(), 'name', 'robots', 'noindex');
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    return new Response(html, { status: 404, headers });
  } else {
    return context.next();
  }

  const response = await context.next();
  const supabaseUrl = Netlify.env.get('VITE_SUPABASE_URL');
  const key = Netlify.env.get('VITE_SUPABASE_ANON_KEY');
  if (!supabaseUrl || !key) return response;

  try {
    const api = `${supabaseUrl}/rest/v1/jobs?select=id,alias,title,category,rubro_otro,zone,professional_name,negocio,description,image_path&${filtro}&estado=eq.aprobado`;
    const res = await fetch(api, { headers: { apikey: key } });
    if (!res.ok) return response;
    const [job] = (await res.json()) as JobRow[];
    if (!job) {
      // Aviso borrado, rechazado o id inexistente: 404 real y "noindex" para que Google lo saque.
      let html = await response.text();
      html = setMeta(html, 'name', 'robots', 'noindex');
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      return new Response(html, { status: 404, headers });
    }

    const title = escapeHtml(`${job.negocio || job.professional_name} · ${job.rubro_otro && (job.category === 'Otros' || job.category === 'Otros Productos') ? job.rubro_otro : rubro(job.category)} en ${job.zone} | TucuOficios`);
    const description = escapeHtml(
      job.description.length > 150 ? `${job.description.slice(0, 147)}…` : job.description
    );
    const image = await imagenLiviana(imageFor(job.image_path, supabaseUrl));
    // Dirección "oficial" del perfil (la misma que el sitemap): el link corto si tiene.
    const pageUrl = escapeHtml(
      job.alias
        ? `https://tucuoficios.net.ar/${job.alias}`
        : `https://tucuoficios.net.ar/p/${job.id}/${slugify(`${job.professional_name} ${job.title}`)}`
    );

    let html = await response.text();
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
    html = setMeta(html, 'name', 'description', description);
    html = setMeta(html, 'property', 'og:type', 'profile');
    html = setMeta(html, 'property', 'og:url', pageUrl);
    html = html.replace('</head>', `    <link rel="canonical" href="${pageUrl}" />\n  </head>`);
    html = setMeta(html, 'property', 'og:title', title);
    html = setMeta(html, 'property', 'og:description', description);
    if (image) html = setMeta(sinMedidas(html), 'property', 'og:image', escapeHtml(image));

    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.set('cache-control', 'public, max-age=0, must-revalidate');
    return new Response(html, { status: response.status, headers });
  } catch {
    return response;
  }
};

export const config = {
  path: ['/p/*', '/tienda/*', '/*'],
  // Archivos (js, css, imágenes, sitemap...) nunca son perfiles
  excludedPath: ['/assets/*', '/*.*'],
};
