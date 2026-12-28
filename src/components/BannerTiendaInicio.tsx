import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import IconoWhatsApp from './IconoWhatsApp';

/** Tienda de ejemplo que se puede recorrer y donde se puede armar un pedido */
export const TIENDA_DEMO = 'demo';
const CLAVE_CERRADO = 'tucu_banner_tienda_cerrado';

function leerCerrado() {
  try { return localStorage.getItem(CLAVE_CERRADO) === '1'; } catch { return false; }
}

/** Los mismos productos y precios de la tienda de ejemplo */
const PRODUCTOS = [
  { foto: 'mini-imperial', nombre: 'Mate imperial', precio: '$38.000' },
  { foto: 'mini-rancheros', nombre: 'Mate ranchero', precio: '$9.500' },
  { foto: 'mini-bombilla', nombre: 'Bombilla', precio: '$16.500' },
];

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
    <aside aria-label="Catálogo online para emprendedores" className="relative mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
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
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[13.5px] font-semibold">
            <Link to="/catalogo" className="h-10 px-3.5 inline-flex items-center rounded-lg bg-brand-strong active:bg-brand-strong-hover text-brand-dark font-extrabold">Quiero el mío</Link>
            <Link to={`/tienda/${TIENDA_DEMO}`} className="text-gray-600 underline underline-offset-2">Ver un ejemplo</Link>
          </p>
        </div>
      </div>

      {/* Compu: texto y, al lado, la tienda de ejemplo con sus productos */}
      <div className="hidden sm:flex items-center gap-10 pl-8 pr-14 py-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-extrabold tracking-tight text-brand-dark text-balance">
            ¿Vendés productos? <span className="whitespace-nowrap">Tené tu catálogo online</span>
            <span className="ml-2.5 inline-block align-middle rounded-full bg-[#FFE6DA] px-2.5 py-0.5 text-xs font-bold tracking-normal text-[#A33A05]">Nuevo</span>
          </h2>
          <p className="mt-2 text-[15px] text-gray-600 max-w-lg">Tus productos con fotos y precios en un link propio. Tus clientes arman el pedido y te llega todo junto por WhatsApp.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link to="/catalogo" className="h-11 px-5 inline-flex items-center rounded-lg bg-brand-strong hover:bg-brand-strong-hover text-brand-dark font-extrabold text-sm">
              Quiero el mío
            </Link>
            <Link to={`/tienda/${TIENDA_DEMO}`} className="h-11 px-4 inline-flex items-center rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-brand-dark font-semibold text-sm">
              Ver una tienda de ejemplo
            </Link>
          </div>
          <p className="mt-3 text-sm text-gray-600"><span className="font-bold text-brand-dark">Probalo 1 mes gratis</span>, sin permanencia.</p>
        </div>
        <Link
          to={`/tienda/${TIENDA_DEMO}`}
          aria-label="Ver una tienda de ejemplo"
          className="group hidden lg:block flex-none w-[372px] rounded-xl bg-[#2F5D46] p-3 text-white shadow-[0_10px_24px_rgba(0,36,90,0.14)]"
        >
          <span className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#E8B040] text-[#1B2A22] text-xs font-extrabold grid place-items-center" aria-hidden="true">MD</span>
            <span className="min-w-0 leading-tight">
              <span className="block font-bold text-[15px]">Mates del Valle</span>
              <span className="block text-xs text-white/75">Yerba Buena, Tucumán</span>
            </span>
          </span>
          <span className="mt-2.5 grid grid-cols-3 gap-2">
            {PRODUCTOS.map((p) => (
              <span key={p.foto} className="overflow-hidden rounded-lg bg-white text-brand-dark">
                <img src={`/catalogo-ejemplo/${p.foto}.webp`} alt="" width={240} height={240} loading="lazy" className="block w-full h-[68px] object-cover" />
                <span className="block px-2 py-1.5 leading-tight">
                  <span className="block truncate text-[11.5px] text-gray-600">{p.nombre}</span>
                  <span className="block text-[13px] font-extrabold">{p.precio}</span>
                </span>
              </span>
            ))}
          </span>
          <span className="mt-2.5 h-9 rounded-lg bg-[#25D366] text-[#0B2E1A] text-[13px] font-bold flex items-center justify-center gap-1.5 group-hover:brightness-105">
            <IconoWhatsApp className="w-4 h-4" aria-hidden="true" />
            Pedir por WhatsApp
          </span>
        </Link>
      </div>
    </aside>
  );
}
