/**
 * Páginas por rubro y zona (/rubros/plomeria, /rubros/plomeria/yerba-buena).
 *
 * El sitio arma la página con JavaScript, pero Google lee mejor el HTML que
 * llega del servidor. Esta función completa título, descripción y una versión
 * simple de la lista (nombre, rubro y zona con su link) antes de servirla.
 * Cuando carga la página de verdad, React la reemplaza.
 */
import { slugify } from '../../src/lib/slug.ts';
import { CATEGORIES_CONFIG, ZONAS_POR_REGION } from '../../src/types.ts';
import { PERSONAS, INTROS, INTRO_GENERAL, RUBROS_SIN_GOOGLE, metaRubro } from '../../src/lib/rubrosTextos.ts';

declare const Netlify: { env: { get(name: string): string | undefined } };
interface Context { next(): Promise<Response> }

interface Row {
  id: string;
  alias: string | null;
  professional_name: string;
  negocio: string | null;
  title: string;
  category: string;
  categorias_extra: string[] | null;
  zone: string;
}

const SITE = 'https://tucuoficios.net.ar';
const ZONAS = ZONAS_POR_REGION.flatMap((r) => r.zonas);
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const perfil = (r: Row) =>
  r.alias ? `/${r.alias}` : `/p/${r.id}/${slugify(`${r.professional_name} ${r.title}`)}`;
const ruta = (rubroLabel: string, zona?: string) =>
  `/rubros/${slugify(rubroLabel)}${zona ? `/${slugify(zona)}` : ''}`;

function setMeta(html: string, attr: 'property' | 'name', key: string, value: string): string {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  return re.test(html)
    ? html.replace(re, `$1${value}$2`)
    : html.replace('</head>', `    <meta ${attr}="${key}" content="${value}" />\n  </head>`);
}

async function sinPagina(response: Response): Promise<Response> {
  let html = await response.text();
  html = setMeta(html, 'name', 'robots', 'noindex');
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(html, { status: 404, headers });
}

export default async (request: Request, context: Context) => {
  const partes = new URL(request.url).pathname.split('/').filter(Boolean);
  if (partes[0] !== 'rubros' || partes.length < 2 || partes.length > 3) return context.next();

  const response = await context.next();
  const cat = CATEGORIES_CONFIG.find((c) => slugify(c.label) === partes[1]);
  const zona = partes[2] ? ZONAS.find((z) => slugify(z) === partes[2]) ?? null : null;
  if (!cat || (partes[2] && !zona)) return sinPagina(response);

  const supabaseUrl = Netlify.env.get('VITE_SUPABASE_URL');
  const key = Netlify.env.get('VITE_SUPABASE_ANON_KEY');
  if (!supabaseUrl || !key) return response;

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/jobs?select=id,alias,professional_name,negocio,title,category,categorias_extra,zone&estado=eq.aprobado&order=created_at.desc`,
      { headers: { apikey: key } }
    );
    if (!res.ok) return response;
    const rows = ((await res.json()) as Row[]).filter(
      (r) => r.category === cat.id || (r.categorias_extra ?? []).includes(cat.id)
    );

    const conteo = new Map<string, number>();
    for (const r of rows) if (ZONAS.includes(r.zone)) conteo.set(r.zone, (conteo.get(r.zone) ?? 0) + 1);
    const zonas = [...conteo.entries()].sort((a, b) => b[1] - a[1]);

    const lista = zona ? rows.filter((r) => r.zone === zona) : rows;
    const extra = zona ? rows.filter((r) => r.zone === 'Todo Tucumán') : [];
    if (zona && lista.length === 0) return sinPagina(response);

    const quienes = PERSONAS[cat.id] ?? cat.label;
    const titulo = `${quienes} en ${zona ?? 'Tucumán'}`;
    const intro = INTROS[cat.id] ?? INTRO_GENERAL;
    const meta = metaRubro(titulo, intro, [...lista, ...extra].map((r) => r.negocio || r.professional_name));
    const title = esc(meta.title);
    const description = esc(meta.description);
    const canonical = esc(`${SITE}${ruta(cat.label, zona ?? undefined)}`);

    const item = (r: Row) =>
      `<li><a href="${esc(perfil(r))}">${esc(r.negocio || r.professional_name)}</a> · ${esc(cat.label)} · ${esc(r.zone)}</li>`;
    const cuerpo = [
      '<main class="max-w-6xl mx-auto px-4 pt-5 pb-16">',
      `<nav aria-label="Ubicación"><a href="/">Inicio</a> › ${
        zona ? `<a href="${ruta(cat.label)}">${esc(cat.label)}</a> › ${esc(zona)}` : esc(cat.label)
      }</nav>`,
      `<h1 class="mt-4 text-3xl font-extrabold text-gray-900">${esc(titulo)}</h1>`,
      `<p class="mt-2 text-gray-600">${esc(intro)} Elegí uno y escribile directo por WhatsApp.</p>`,
      lista.length ? `<ul class="mt-4">${lista.map(item).join('')}</ul>` : '<p>Todavía no hay nadie publicado en este rubro.</p>',
      extra.length ? `<h2 class="mt-6 font-bold">También trabajan en todo Tucumán</h2><ul>${extra.map(item).join('')}</ul>` : '',
      zonas.length
        ? `<h2 class="mt-6 font-bold">${esc(quienes)} por zona</h2><ul>${zonas
            .map(([z, n]) => `<li><a href="${ruta(cat.label, z)}">${esc(quienes)} en ${esc(z)}</a> (${n})</li>`)
            .join('')}</ul>`
        : '',
      '</main>',
    ].join('');

    let html = await response.text();
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
    html = setMeta(html, 'name', 'description', description);
    html = setMeta(html, 'property', 'og:url', canonical);
    html = setMeta(html, 'property', 'og:title', title);
    html = setMeta(html, 'property', 'og:description', description);
    html = html.replace('</head>', `    <link rel="canonical" href="${canonical}" />\n  </head>`);
    // Un rubro sin nadie todavía, o uno de "varios": la página existe, pero no se la ofrecemos a Google
    if (rows.length === 0 || RUBROS_SIN_GOOGLE.has(cat.id)) html = setMeta(html, 'name', 'robots', 'noindex');
    html = html.replace('<div id="root"></div>', `<div id="root">${cuerpo}</div>`);

    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.set('cache-control', 'public, max-age=0, must-revalidate');
    return new Response(html, { status: 200, headers });
  } catch {
    return response;
  }
};

export const config = { path: '/rubros/*' };
