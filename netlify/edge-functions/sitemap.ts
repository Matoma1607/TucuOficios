/**
 * sitemap.xml dinámico: la portada, las páginas legales, las páginas por rubro
 * y zona que tienen gente, y el perfil de cada profesional aprobado, para que Google los encuentre.
 */
import { slugify } from '../../src/lib/slug.ts';
import { CATEGORIES_CONFIG, ZONAS_POR_REGION } from '../../src/types.ts';
import { RUBROS_SIN_GOOGLE } from '../../src/lib/rubrosTextos.ts';

declare const Netlify: { env: { get(name: string): string | undefined } };

const SITE = 'https://tucuoficios.net.ar';

interface Row {
  id: string;
  alias: string | null;
  professional_name: string;
  title: string;
  updated_at: string;
  category: string;
  categorias_extra: string[] | null;
  zone: string;
}

const ZONAS = ZONAS_POR_REGION.flatMap((r) => r.zonas);

/** Páginas por rubro y por rubro + zona, solo donde hay alguien publicado */
function paginasRubros(rows: Row[]): string[] {
  const urls = new Set<string>();
  for (const r of rows) {
    for (const id of [r.category, ...(r.categorias_extra ?? [])]) {
      const cat = CATEGORIES_CONFIG.find((c) => c.id === id);
      if (!cat || RUBROS_SIN_GOOGLE.has(cat.id)) continue;
      const base = `${SITE}/rubros/${slugify(cat.label)}`;
      urls.add(base);
      if (ZONAS.includes(r.zone)) urls.add(`${base}/${slugify(r.zone)}`);
    }
  }
  return [...urls].sort();
}

const url = (loc: string, lastmod?: string) =>
  `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}</url>`;

export default async () => {
  const supabaseUrl = Netlify.env.get('VITE_SUPABASE_URL');
  const key = Netlify.env.get('VITE_SUPABASE_ANON_KEY');
  let rows: Row[] = [];
  if (supabaseUrl && key) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/jobs?select=id,alias,professional_name,title,updated_at,category,categorias_extra,zone&estado=eq.aprobado&order=updated_at.desc`,
        { headers: { apikey: key } }
      );
      if (res.ok) rows = await res.json();
    } catch {
      /* sin conexión a la base: sitemap solo con las páginas fijas */
    }
  }

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    url(`${SITE}/`),
    url(`${SITE}/privacidad`),
    url(`${SITE}/terminos`),
    url(`${SITE}/nosotros`),
    url(`${SITE}/pedidos`),
    url(`${SITE}/catalogo`),
    ...paginasRubros(rows).map((u) => url(u)),
    ...rows.map(r =>
      url(r.alias ? `${SITE}/${r.alias}` : `${SITE}/p/${r.id}/${slugify(`${r.professional_name} ${r.title}`)}`, r.updated_at)
    ),
    '</urlset>',
  ].join('\n');

  return new Response(body, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
};

export const config = { path: '/sitemap.xml' };
