import { useEffect, useState } from 'react';

const CORTES: [string, number][] = [['(min-width: 1280px)', 4], ['(min-width: 768px)', 3], ['(min-width: 640px)', 2]];

/** Columnas del listado; siguen los cortes de la grilla (sm, md y xl de Tailwind). */
const medirColumnas = () => CORTES.find(([q]) => window.matchMedia(q).matches)?.[1] ?? 1;

/** De a cuántos se muestran: siempre filas completas. */
export const loteDe = (columnas: number) => (columnas === 1 ? 15 : columnas === 2 ? 16 : 24);

/**
 * Cuántas tarjetas van enteras y cuántas asoman (la fila siguiente, desvanecida).
 * Si después de lo visible queda una sola fila, se muestra todo: no vale la pena un botón para eso.
 */
export function repartir(total: number, lotes: number, columnas: number) {
  const visibles = loteDe(columnas) * lotes;
  if (total <= visibles + Math.max(columnas, 3)) return { visibles: total, asoman: 0 };
  // En el celu las tarjetas son bajitas: asoman dos, así el botón no tapa la única que se ve
  return { visibles, asoman: columnas === 1 ? 2 : columnas };
}

// Se recuerda mientras la página está abierta: al entrar a otra pantalla y volver, la lista sigue desplegada
let recordado = { clave: '', lotes: 1 };

/** `clave` identifica la búsqueda y los filtros: cuando cambia, la lista vuelve a empezar. */
export function useVerMas(total: number, clave: string, activo: boolean) {
  const [columnas, setColumnas] = useState(medirColumnas);
  const [estado, setEstado] = useState(recordado);
  useEffect(() => {
    const medir = () => setColumnas(medirColumnas());
    const mqs = CORTES.map(([q]) => window.matchMedia(q));
    mqs.forEach((m) => m.addEventListener('change', medir));
    return () => mqs.forEach((m) => m.removeEventListener('change', medir));
  }, []);
  const lotes = estado.clave === clave ? estado.lotes : 1;
  const verMas = () => { recordado = { clave, lotes: lotes + 1 }; setEstado(recordado); };
  return { ...(activo ? repartir(total, lotes, columnas) : { visibles: total, asoman: 0 }), columnas, verMas };
}
