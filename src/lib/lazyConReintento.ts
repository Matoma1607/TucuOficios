import { lazy, type ComponentType } from 'react';
import { esArchivoViejo, recargarUnaVez } from './recargaVersion';

/**
 * Igual que React.lazy, pero si la pantalla no carga porque la pestaña es de una
 * versión anterior del sitio, recarga una vez en vez de mostrar el error.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyConReintento<T extends ComponentType<any>>(cargar: () => Promise<{ default: T }>) {
  return lazy(() =>
    cargar().catch((error: unknown) => {
      if (esArchivoViejo(error) && recargarUnaVez()) {
        // La página se está recargando: no mostramos nada mientras tanto
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    })
  );
}
