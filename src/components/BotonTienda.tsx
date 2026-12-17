import { Link } from 'react-router-dom';
import { Store } from 'lucide-react';
import type { Job } from '../types';

export const tiendaPath = (alias: string) => `/tienda/${alias}`;

interface Props {
  job: Job;
  /** fila: etiqueta en la tarjeta del listado. grande: perfil y ventana de detalle. */
  variante: 'fila' | 'grande';
}

/** Link al catálogo online del emprendedor. No muestra nada si no tiene uno activo. */
export default function BotonTienda({ job, variante }: Props) {
  if (!job.tienda) return null;
  const to = tiendaPath(job.tienda);
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const etiqueta = `Ver el catálogo de ${job.negocio || job.professionalName}`;

  if (variante === 'fila') {
    return (
      <Link
        to={to}
        onClick={stop}
        aria-label={etiqueta}
        className="mt-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-brand-dark/25 bg-white px-2 py-0.5 text-xs font-semibold text-brand-dark active:bg-gray-100"
      >
        <Store className="w-3.5 h-3.5 flex-none" aria-hidden="true" />
        Catálogo y precios
      </Link>
    );
  }

  return (
    <Link
      to={to}
      aria-label={etiqueta}
      className="order-last basis-full inline-flex items-center justify-center gap-2 rounded-lg border border-brand-dark/25 bg-white hover:bg-gray-50 hover:border-brand-dark/50 text-brand-dark font-semibold py-3 transition-colors"
    >
      <Store className="w-5 h-5" aria-hidden="true" />
      Ver catálogo y precios
    </Link>
  );
}
