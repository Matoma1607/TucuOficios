// De dónde viene la visita: la palabra que lleva el link de cada publicidad (?de=ig-electricidad).
// Es una etiqueta de la publicidad, no de la persona. Dura lo que dura la pestaña abierta.

const CLAVE = 'tucu_origen';

/** Deja solo minúsculas, números y guiones, hasta 40. Si no queda nada, no hay origen. */
export function limpiarOrigen(t: string | null | undefined): string | null {
  const limpio = (t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  return limpio.length >= 2 ? limpio : null;
}

/** Lee el origen de la dirección: ?de= manda; si no, sirve lo que agregan Instagram y Facebook. */
export function origenDeUrl(search: string): string | null {
  const q = new URLSearchParams(search);
  return limpiarOrigen(q.get('de')) ?? limpiarOrigen(q.get('utm_campaign')) ?? limpiarOrigen(q.get('utm_source'))
    ?? (q.has('fbclid') ? 'facebook-instagram' : null);
}

// Se lee al abrir el sitio, antes de que alguna pantalla cambie la dirección
let actual: string | null = null;
if (typeof location !== 'undefined') {
  actual = origenDeUrl(location.search);
  try {
    if (actual) sessionStorage.setItem(CLAVE, actual);
    else actual = limpiarOrigen(sessionStorage.getItem(CLAVE));
  } catch {
    /* sin almacenamiento: vale para esta carga */
  }
}

export const origen = () => actual;
