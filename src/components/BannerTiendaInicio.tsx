import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

/** Tienda de ejemplo que se puede recorrer y donde se puede armar un pedido */
export const TIENDA_DEMO = 'demo';
const CLAVE_CERRADO = 'tucu_banner_tienda_cerrado';

function leerCerrado() {
  try { return localStorage.getItem(CLAVE_CERRADO) === '1'; } catch { return false; }
}

/** Etiqueta colgante amarilla, la misma de los precios de las tiendas */
function Etiqueta({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`relative inline-block bg-[#F2B840] text-brand-dark font-extrabold rounded-[4px] -rotate-3 pl-5 pr-2.5 ${className}`}
      style={{ clipPath: 'polygon(9px 0, 100% 0, 100% 100%, 9px 100%, 0 50%)' }}
    >
      <span className="absolute left-[9px] top-1/2 -mt-[2.5px] w-[5px] h-[5px] rounded-full bg-black/25" aria-hidden="true" />
      {children}
    </span>
  );
}

/**
 * Aviso del catálogo en el inicio. Chico a propósito: la mayoría entra a buscar
 * un profesional, así que no empuja la lista. Se puede cerrar y no vuelve.
 */
export default function BannerTiendaInicio() {
  const [cerrado, setCerrado] = useState(leerCerrado);
  if (cerrado) return null;

  const cerrar = () => {
    try { localStorage.setItem(CLAVE_CERRADO, '1'); } catch { /* sin almacenamiento: se cierra igual */ }
    setCerrado(true);
  };

  return (
    <aside aria-label="Catálogo online para emprendedores" className="relative mt-6 overflow-hidden rounded-2xl border border-[#E6DCCB] bg-[#FBF7F0]">
      <button onClick={cerrar} aria-label="Cerrar aviso" className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full grid place-items-center text-gray-400 hover:text-gray-700 hover:bg-white/70">
        <X className="w-4 h-4" aria-hidden="true" />
      </button>

      {/* Celu: tarjeta chica */}
      <div className="sm:hidden flex gap-3.5 p-3.5 pr-10">
        <Link to={`/tienda/${TIENDA_DEMO}`} className="flex-none w-[68px] h-[92px] rounded-lg overflow-hidden border border-black/10 shadow-sm" aria-label="Ver una tienda de ejemplo">
          <img src="/catalogo-ejemplo/tienda-productos.webp" alt="" width={68} height={92} loading="lazy" className="w-full h-full object-cover object-top" />
        </Link>
        <div className="min-w-0">
          <p className="font-bold text-brand-dark leading-snug">¿Vendés productos?</p>
          <p className="mt-0.5 text-[13.5px] leading-snug text-gray-600">Catálogo online con pedidos por WhatsApp. 1 mes gratis.</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px] font-semibold">
            <Link to="/catalogo" className="h-8 px-3 inline-flex items-center rounded-lg bg-brand-strong active:bg-brand-strong-hover text-brand-dark font-extrabold">Quiero el mío</Link>
            <Link to={`/tienda/${TIENDA_DEMO}`} className="text-gray-600 underline underline-offset-2">Ver un ejemplo</Link>
          </p>
        </div>
      </div>

      {/* Compu: franja horizontal con la tienda real asomando */}
      <div className="hidden sm:flex items-center gap-8 pl-8 pr-14 h-[184px]">
        <div className="flex-1 min-w-0 py-6">
          <p className="text-sm font-semibold text-[#9A6B12]">Nuevo para emprendedores</p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-brand-dark">¿Vendés productos? Tené tu catálogo online</h2>
          <p className="mt-1.5 text-[15px] text-gray-600 max-w-xl">Tus productos con fotos y precios en un link propio. Tus clientes arman el pedido y te llega todo junto por WhatsApp.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link to="/catalogo" className="h-10 px-4 inline-flex items-center rounded-lg bg-brand-strong hover:bg-brand-strong-hover text-brand-dark font-extrabold text-sm">
              Quiero el mío
            </Link>
            <Link to={`/tienda/${TIENDA_DEMO}`} className="h-10 px-4 inline-flex items-center rounded-lg border border-[#D9CDB8] bg-white hover:bg-gray-50 text-brand-dark font-semibold text-sm">
              Ver una tienda de ejemplo
            </Link>
            <Etiqueta className="ml-1 text-[13px] py-1">Probalo 1 mes gratis</Etiqueta>
          </div>
        </div>
        <Link to={`/tienda/${TIENDA_DEMO}`} aria-label="Ver una tienda de ejemplo"
          className="hidden md:block flex-none self-end w-[210px] h-[164px] rounded-t-2xl overflow-hidden border border-b-0 border-black/10 shadow-[0_-6px_24px_rgba(30,42,90,0.12)] rotate-[2deg] translate-y-2 hover:-translate-y-0 transition-transform">
          <img src="/catalogo-ejemplo/tienda-real.webp" alt="" width={210} height={350} loading="lazy" className="w-full object-cover object-top" />
        </Link>
      </div>
    </aside>
  );
}
