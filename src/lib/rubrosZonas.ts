import { CATEGORIES_CONFIG, ZONAS_POR_REGION, rubrosDe, sectionOf, type Job } from '../types';
import { slugify } from './slug';
import { PERSONAS, INTROS, INTRO_GENERAL } from './rubrosTextos';

/** Páginas para Google: /rubros/<rubro> y /rubros/<rubro>/<zona> */

export const ZONAS_LISTA: string[] = ZONAS_POR_REGION.flatMap((r) => r.zonas);

export const rubroSlug = (id: string) => slugify(CATEGORIES_CONFIG.find((c) => c.id === id)?.label ?? id);
export const zonaSlug = (z: string) => slugify(z);

export function rubroDeSlug(slug: string) {
  return CATEGORIES_CONFIG.find((c) => slugify(c.label) === slug) ?? null;
}
export function zonaDeSlug(slug: string) {
  return ZONAS_LISTA.find((z) => slugify(z) === slug) ?? null;
}

export const rutaRubro = (id: string, zona?: string | null) =>
  zona ? `/rubros/${rubroSlug(id)}/${zonaSlug(zona)}` : `/rubros/${rubroSlug(id)}`;

export { PERSONAS, INTROS, INTRO_GENERAL } from './rubrosTextos';

export function tituloRubro(id: string): string {
  const cat = CATEGORIES_CONFIG.find((c) => c.id === id);
  return PERSONAS[id] ?? cat?.label ?? id;
}

export function introRubro(id: string): string {
  return INTROS[id] ?? INTRO_GENERAL;
}

export function deRubro(jobs: Job[], id: string) {
  return jobs.filter((j) => j.estado === 'aprobado' && rubrosDe(j).includes(id));
}

/** Los de una zona, más los que trabajan en "Todo Tucumán" */
export function enZona(jobs: Job[], zona: string) {
  const propios = jobs.filter((j) => j.zone === zona);
  const todos = jobs.filter((j) => j.zone === 'Todo Tucumán');
  return { propios, todos };
}

/** Zonas con al menos una publicación propia (las únicas que tienen página) */
export function zonasConGente(jobs: Job[]) {
  const n = new Map<string, number>();
  for (const j of jobs) if (ZONAS_LISTA.includes(j.zone)) n.set(j.zone, (n.get(j.zone) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]);
}

/** Rubros parecidos (misma sección) que tienen gente */
export function rubrosParecidos(jobs: Job[], id: string, max = 6) {
  const seccion = sectionOf(id).id;
  return CATEGORIES_CONFIG.filter((c) => c.id !== id && c.section === seccion)
    .map((c) => ({ id: c.id, n: deRubro(jobs, c.id).length }))
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, max);
}
