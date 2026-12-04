import { lazy, type ComponentType } from 'react';
import { esArchivoViejo, recargarUnaVez } from './recargaVersion';

/**
 * Igual que React.lazy, pero si la pantalla no carga porque la pestaña es de una
 * versión anterior del sitio, recarga una vez en vez de mostrar el error.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyConReintento<T extends ComponentType<any>>(cargar: () => Promise<{ default: T }>) {
  // La página se está recargando: no mostramos nada mientras tanto
  const esperar = () => new Promise<{ default: T }>(() => {});
  return lazy(() =>
    cargar().then(
      (modulo) =>
        // Si el archivo era de una versión anterior, Vite ya pidió la recarga
        // (ver "vite:preloadError" en errores.ts) y devuelve el módulo vacío.
        modulo && 'default' in modulo ? modulo : esperar(),
      (error: unknown) => {
        if (esArchivoViejo(error) && recargarUnaVez()) return esperar();
        throw error;
      }
    )
  );
}
