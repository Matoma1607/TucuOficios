// Después de subir una versión nueva, una pestaña que quedó abierta con la versión
// anterior puede pedir archivos que ya no existen (cada versión cambia sus nombres).
// En ese caso recargamos una sola vez para traer la versión nueva.

const CLAVE = 'tucu_recarga_version';

/** Mensajes de los navegadores cuando no encuentran el archivo de una pantalla */
export function esArchivoViejo(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Loading chunk/i.test(
    msg
  );
}

/** Recarga la página si no lo hicimos en el último minuto. Devuelve true si recarga. */
export function recargarUnaVez(): boolean {
  try {
    const ya = Number(sessionStorage.getItem(CLAVE) || 0);
    if (Date.now() - ya < 60_000) return false;
    sessionStorage.setItem(CLAVE, String(Date.now()));
    location.reload();
    return true;
  } catch {
    return false;
  }
}
