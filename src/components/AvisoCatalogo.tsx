import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Store, X } from 'lucide-react';
import { CATEGORIES_CONFIG } from '../types';

/** Rubros de venta: a quien está en alguno de estos le ofrecemos el catálogo */
const SECCIONES_VENTA = ['Emprendimientos', 'Gastronomía'];
const RUBROS_VENTA = ['Ferretería y Materiales', 'Imprenta y Gráfica', 'Arte y Manualidades', 'Decoración de Eventos'];

export function vendeProductos(rubros: string[]): boolean {
  return rubros.some((r) => {
    if (RUBROS_VENTA.includes(r)) return true;
    const seccion = CATEGORIES_CONFIG.find((c) => c.id === r)?.section;
    return !!seccion && SECCIONES_VENTA.includes(seccion);
  });
}

const CLAVE_CERRADO = 'tucu_aviso_catalogo_cerrado';

function leerCerrado(): boolean {
  try { return localStorage.getItem(CLAVE_CERRADO) === '1'; } catch { return false; }
}

interface Props {
  /** "publicado": tarjeta al terminar de publicar. "mias": recuadro en Mis publicaciones, se puede cerrar. */
  variante: 'publicado' | 'mias';
  /** Al tocar el link (por ejemplo, para cerrar el formulario) */
  onIr?: () => void;
  className?: string;
}

/** Aviso del catálogo online para quien vende productos */
export default function AvisoCatalogo({ variante, onIr, className = '' }: Props) {
  const [cerrado, setCerrado] = useState(() => variante === 'mias' && leerCerrado());
  if (cerrado) return null;

  const cerrar = () => {
    try { localStorage.setItem(CLAVE_CERRADO, '1'); } catch { /* sin almacenamiento: se cierra igual */ }
    setCerrado(true);
  };

  return (
    <div className={`relative rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left ${className}`}>
      <div className="flex gap-3">
        <span className="flex-none w-10 h-10 rounded-full bg-white text-emerald-700 grid place-items-center">
          <Store className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className={`min-w-0 ${variante === 'mias' ? 'pr-6' : ''}`}>
          <p className="font-semibold text-gray-900">¿Vendés productos?</p>
          <p className="mt-0.5 text-sm text-gray-600 leading-relaxed">
            Tené tu catálogo online, con tu marca y tus fotos. Tus clientes eligen y te piden por WhatsApp. Probalo 1 mes gratis.
          </p>
          <Link
            to="/catalogo"
            onClick={onIr}
            className="mt-2 inline-block text-sm font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900"
          >
            Ver cómo es
          </Link>
        </div>
      </div>
      {variante === 'mias' && (
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar aviso del catálogo"
          className="absolute top-2 right-2 w-8 h-8 rounded-full text-gray-400 hover:text-gray-700 hover:bg-white/70 grid place-items-center"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
