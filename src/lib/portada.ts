import { CATEGORIES_CONFIG, type Job } from '../types';

/** Mezcla estable por día: misma fecha, mismo orden para todos; cambia a medianoche. */
export function rotarDelDia<T extends { id: string }>(lista: T[], hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Tucuman' })): T[] {
  const hash = (t: string) => {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  return [...lista].sort((a, b) => hash(hoy + a.id) - hash(hoy + b.id));
}

// Lo que más se busca en un sitio de oficios
const SECCIONES_OFICIO = new Set(['Hogar', 'Construcción', 'Vehículos']);
const esOficio = (id: string) => SECCIONES_OFICIO.has(CATEGORIES_CONFIG.find((c) => c.id === id)?.section ?? '');
const confianza = (j: Job) => (j.verificado ? 2 : 0) + (j.recomendaciones > 0 ? 2 : 0) + (j.photoUrls.length > 1 ? 1 : 0);

/**
 * Orden del inicio. Los primeros lugares son para oficios (plomero, electricista, mecánico…), uno por rubro y con foto;
 * dentro de cada rubro va el que da más confianza (verificado, recomendado, con más fotos). Los rubros se turnan cada día.
 * El resto sigue mezclado, también distinto cada día.
 */
export function ordenPortada(jobs: Job[], lugares = 8, hoy?: string): Job[] {
  const mezcla = rotarDelDia(jobs, hoy);
  const porRubro = new Map<string, Job>();
  for (const j of mezcla) {
    if (!esOficio(j.category) || !j.imageUrl || j.description.trim().length < 20) continue;
    const actual = porRubro.get(j.category);
    if (!actual || confianza(j) > confianza(actual)) porRubro.set(j.category, j);
  }
  const personas = new Set<string>();
  const primeros = rotarDelDia([...porRubro.values()], hoy)
    .filter((j) => (personas.has(j.whatsapp) ? false : (personas.add(j.whatsapp), true)))
    .slice(0, lugares);
  const ids = new Set(primeros.map((j) => j.id));
  return [...primeros, ...mezcla.filter((j) => !ids.has(j.id))];
}
