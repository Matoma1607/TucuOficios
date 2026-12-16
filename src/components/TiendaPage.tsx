import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { ChevronLeft, Instagram, Minus, Plus, Share2, ShoppingBag, Trash2, X, Loader2, Store } from 'lucide-react';
import IconoWhatsApp from './IconoWhatsApp';
import { instagramUrl } from '../lib/instagram';
import {
  ACENTO, colorDe, estiloDe, cargarFuentesTienda, fotoTiendaUrl, fotoChicaUrl, formatoPrecio, tiendaPublica,
  mensajePedido, totalPedido, type ItemPedido, type Producto, type TiendaConProductos,
} from '../services/tienda';

const TINTA = '#16261D';

/** Etiqueta de precio colgante, como en la maqueta */
export function EtiquetaPrecio({ precio, grande = false, className = '' }: { precio: number | null; grande?: boolean; className?: string }) {
  return (
    <span
      className={`inline-block font-extrabold rounded-[4px] -rotate-[4deg] ${grande ? 'text-[19px] pl-6 pr-3.5 py-2' : 'text-sm pl-5 pr-2.5 py-1.5'} ${className}`}
      style={{ background: ACENTO, color: TINTA, clipPath: 'polygon(9px 0, 100% 0, 100% 100%, 9px 100%, 0 50%)' }}
    >
      {formatoPrecio(precio)}
    </span>
  );
}

function iniciales(nombre: string) {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('');
}

/** Foto del producto, o un cuadro con sus iniciales si no tiene */
function FotoProducto({ p, suave, marca, className, chica = true }: { p: Producto; suave: string; marca: string; className: string; chica?: boolean }) {
  const [fallo, setFallo] = useState(false);
  const url = chica && !fallo ? fotoChicaUrl(p.fotos[0]) : fotoTiendaUrl(p.fotos[0]);
  return url ? (
    <img src={url} alt={p.nombre} loading="lazy" onError={() => setFallo(true)} className={`${className} object-cover`} />
  ) : (
    <span className={`${className} grid place-items-center text-2xl font-bold`} style={{ background: suave, color: marca }} aria-hidden="true">
      {iniciales(p.nombre)}
    </span>
  );
}

function leerCarrito(alias: string): ItemPedido[] {
  try {
    const v = JSON.parse(localStorage.getItem(`tucu_pedido_${alias}`) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

export default function TiendaPage() {
  const { alias = '' } = useParams();
  const [tienda, setTienda] = useState<TiendaConProductos | null | undefined>(undefined);
  const [error, setError] = useState(false);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<Producto | null>(null);
  const [verPedido, setVerPedido] = useState(false);
  const [items, setItems] = useState<ItemPedido[]>(() => leerCarrito(alias));

  useEffect(() => {
    cargarFuentesTienda();
    let vivo = true;
    tiendaPublica(alias)
      .then((t) => { if (vivo) setTienda(t); })
      .catch(() => { if (vivo) { setError(true); setTienda(null); } });
    return () => { vivo = false; };
  }, [alias]);

  useEffect(() => {
    if (tienda) document.title = `${tienda.nombre} · Catálogo`;
  }, [tienda]);

  // Si el emprendedor borró o cambió algo, se saca del pedido guardado
  useEffect(() => {
    if (!tienda) return;
    setItems((prev) => prev.filter((i) => tienda.productos.some((p) => p.id === i.id && p.disponible)));
  }, [tienda]);

  useEffect(() => {
    try { localStorage.setItem(`tucu_pedido_${alias}`, JSON.stringify(items)); } catch { /* sin almacenamiento: el pedido dura mientras esté abierta */ }
  }, [items, alias]);

  const marca = tienda ? colorDe(tienda.color) : colorDe('verde');
  const fuente = tienda ? estiloDe(tienda.estilo).css : undefined;

  const cats = useMemo(() => {
    if (!tienda) return [];
    const usadas = new Set(tienda.productos.map((p) => p.categoria).filter(Boolean) as string[]);
    const orden = tienda.categorias.filter((c) => usadas.has(c));
    return [...orden, ...[...usadas].filter((c) => !orden.includes(c))];
  }, [tienda]);

  if (tienda === undefined) {
    return (
      <div className="min-h-[70vh] grid place-items-center text-gray-500">
        <Loader2 className="w-6 h-6 animate-spin" aria-label="Cargando tienda" />
      </div>
    );
  }

  if (!tienda) {
    return (
      <div className="min-h-[70vh] grid place-items-center px-6 text-center">
        <div className="max-w-sm">
          <Store className="w-10 h-10 mx-auto text-gray-400" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-gray-900">{error ? 'No pudimos abrir la tienda' : 'Esta tienda no está disponible'}</h1>
          <p className="mt-2 text-gray-600">{error ? 'Revisá tu conexión y volvé a intentar.' : 'Puede que el link esté mal escrito o que la tienda esté pausada.'}</p>
          <Link to="/" className="mt-6 inline-block font-semibold text-brand-dark underline underline-offset-2">Ir a TucuOficios</Link>
        </div>
      </div>
    );
  }

  const visibles = tienda.productos.filter((p) => !categoria || p.categoria === categoria);
  const destacado = !categoria ? tienda.productos.find((p) => p.destacado && p.disponible) : undefined;
  const grilla = destacado ? visibles.filter((p) => p.id !== destacado.id) : visibles;
  const cantidad = items.reduce((s, i) => s + i.cantidad, 0);
  const total = totalPedido(items);
  const linkPedido = `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(mensajePedido(items))}`;

  const sumar = (p: Producto, opcion: string | null, n: number) => {
    setItems((prev) => {
      const i = prev.findIndex((x) => x.id === p.id && x.opcion === opcion);
      if (i >= 0) return prev.map((x, k) => (k === i ? { ...x, cantidad: x.cantidad + n } : x));
      return [...prev, { id: p.id, nombre: p.nombre, opcion, precio: p.precio, cantidad: n }];
    });
  };

  const compartir = async () => {
    const url = `${location.origin}/tienda/${tienda.alias}`;
    try {
      if (navigator.share) await navigator.share({ title: tienda.nombre, url });
      else await navigator.clipboard.writeText(url);
    } catch { /* lo canceló */ }
  };

  return (
    <div className="min-h-screen bg-white text-[#2D3038]" style={{ fontFamily: "'Figtree', system-ui, sans-serif" }}>
      {/* Cabecera con el color de la marca */}
      <header style={{ background: marca.hex }} className="text-white">
        <div className="max-w-5xl mx-auto px-5 pt-6 pb-6 sm:pt-10 sm:pb-9">
          <div className="flex items-center justify-between mb-5 sm:mb-7">
            {tienda.logo_path ? (
              <img src={fotoTiendaUrl(tienda.logo_path)} alt={`Logo de ${tienda.nombre}`} className="w-12 h-12 rounded-full object-cover bg-white" />
            ) : (
              <span className="w-12 h-12 rounded-full grid place-items-center font-bold text-lg" style={{ background: ACENTO, color: TINTA, fontFamily: fuente }} aria-hidden="true">
                {iniciales(tienda.nombre)}
              </span>
            )}
            <div className="flex gap-2">
              {tienda.instagram && (
                <a href={instagramUrl(tienda.instagram)} target="_blank" rel="noopener noreferrer" aria-label={`Instagram de ${tienda.nombre}`}
                  className="w-10 h-10 rounded-full border-[1.5px] border-white/35 grid place-items-center hover:bg-white/10">
                  <Instagram className="w-[18px] h-[18px]" aria-hidden="true" />
                </a>
              )}
              <button onClick={compartir} aria-label="Compartir tienda" className="w-10 h-10 rounded-full border-[1.5px] border-white/35 grid place-items-center hover:bg-white/10">
                <Share2 className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
          </div>
          <h1 className="text-[40px] sm:text-6xl font-extrabold leading-[0.95] tracking-[-0.02em] max-w-2xl" style={{ fontFamily: fuente, fontVariationSettings: tienda.estilo === 'moderna' ? "'wdth' 85" : undefined }}>
            {tienda.nombre}
          </h1>
          {tienda.descripcion && <p className="mt-3 text-[15px] sm:text-lg leading-snug text-white/85 max-w-xl">{tienda.descripcion}</p>}
          {tienda.zona && <p className="mt-3 text-[13px] sm:text-sm text-white/70">{tienda.zona}</p>}
        </div>
      </header>

      {/* Categorías */}
      {cats.length > 0 && (
        <nav aria-label="Categorías" className="sticky top-0 z-20 bg-white border-b border-[#E7E8EB]">
          <div className="max-w-5xl mx-auto px-5 flex gap-6 overflow-x-auto text-[14.5px] font-semibold text-[#6A6F7B] [scrollbar-width:none]">
            {[null, ...cats].map((c) => (
              <button
                key={c ?? 'todo'}
                onClick={() => setCategoria(c)}
                aria-pressed={categoria === c}
                className="py-3.5 whitespace-nowrap"
                style={categoria === c ? { color: TINTA, boxShadow: `inset 0 -3px 0 ${marca.hex}` } : undefined}
              >
                {c ?? 'Todo'}
              </button>
            ))}
          </div>
        </nav>
      )}

      <main className="max-w-5xl mx-auto px-5 pt-5 pb-32">
        {tienda.productos.length === 0 && (
          <p className="py-16 text-center text-gray-500">Pronto vas a ver acá los productos de {tienda.nombre}.</p>
        )}

        {destacado && (
          <>
            <h2 className="text-[19px] font-bold" style={{ color: TINTA, fontFamily: fuente }}>Lo más pedido</h2>
            <button onClick={() => setAbierto(destacado)} className="mt-3 relative block w-full text-left rounded-[18px] overflow-hidden bg-[#E5E2DD] sm:max-w-2xl">
              <FotoProducto p={destacado} chica={false} suave={marca.suave} marca={marca.hex} className="block w-full h-[262px] sm:h-[320px]" />
              <EtiquetaPrecio precio={destacado.precio} className="absolute top-3.5 left-3.5 !text-[17px]" />
              <span className="absolute inset-x-0 bottom-0 pt-11 pb-3.5 px-4 flex items-end justify-between text-white" style={{ background: 'linear-gradient(rgba(10,12,10,0), rgba(10,12,10,.62))' }}>
                <span className="min-w-0">
                  <b className="block text-[17px] truncate">{destacado.nombre}</b>
                  {destacado.descripcion && <span className="block text-[13px] opacity-85 truncate">{destacado.descripcion}</span>}
                </span>
                <span className="flex-none w-10 h-10 rounded-full grid place-items-center" style={{ background: ACENTO, color: TINTA }} aria-hidden="true">
                  <Plus className="w-[18px] h-[18px]" strokeWidth={2.6} />
                </span>
              </span>
            </button>
            <h2 className="mt-7 text-[19px] font-bold" style={{ color: TINTA, fontFamily: fuente }}>Todo el catálogo</h2>
          </>
        )}

        <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-[18px] ${destacado ? 'mt-3' : ''}`}>
          {grilla.map((p) => (
            <button key={p.id} onClick={() => setAbierto(p)} className="text-left flex flex-col gap-2.5 group">
              <span className="relative block rounded-[14px] overflow-hidden bg-[#E5E2DD]">
                <FotoProducto p={p} suave={marca.suave} marca={marca.hex} className={`block w-full aspect-square ${p.disponible ? '' : 'opacity-50 grayscale'}`} />
                {p.disponible ? (
                  <EtiquetaPrecio precio={p.precio} className="absolute bottom-2.5 left-2" />
                ) : (
                  <span className="absolute bottom-2.5 left-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-gray-700">Sin stock</span>
                )}
              </span>
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold leading-snug text-[#2D3038] group-hover:underline">{p.nombre}</span>
                {p.disponible && (
                  <span className="flex-none w-[34px] h-[34px] rounded-full grid place-items-center" style={{ background: marca.suave, color: marca.hex }} aria-hidden="true">
                    <Plus className="w-4 h-4" strokeWidth={2.6} />
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      </main>

      <footer className="border-t border-[#E7E8EB] bg-[#FAFAFA]">
        <div className="max-w-5xl mx-auto px-5 py-6 pb-28 text-sm text-gray-600 flex flex-wrap gap-x-2 gap-y-1">
          <span>Catálogo hecho con <Link to="/" className="font-semibold text-gray-900 hover:underline">TucuOficios</Link>.</span>
          <Link to="/catalogo" className="font-semibold underline underline-offset-2" style={{ color: marca.hex }}>Quiero el mío</Link>
        </div>
      </footer>

      {/* Barra del pedido */}
      {cantidad > 0 && (
        <div className="fixed inset-x-3 bottom-3.5 z-30 sm:left-1/2 sm:-translate-x-1/2 sm:w-[460px]">
          <div className="h-[60px] rounded-[30px] flex items-center justify-between pl-2 pr-2 text-white shadow-lg" style={{ background: TINTA }}>
            <button onClick={() => setVerPedido(true)} className="min-w-0 flex-1 flex items-center gap-2.5 pl-3 pr-2 h-full text-left" aria-label="Ver tu pedido">
              <ShoppingBag className="flex-none w-5 h-5 opacity-80" aria-hidden="true" />
              <span className="min-w-0 leading-tight text-[13px] whitespace-nowrap">
                Tu pedido · {cantidad} {cantidad === 1 ? 'producto' : 'productos'}
                {total > 0 && <b className="block text-base">{formatoPrecio(total)}</b>}
              </span>
            </button>
            <a href={linkPedido} target="_blank" rel="noopener noreferrer"
              className="flex-none whitespace-nowrap h-11 rounded-[22px] bg-[#25D366] text-[#0B2B17] font-extrabold text-sm flex items-center gap-2 px-4">
              <IconoWhatsApp className="w-[18px] h-[18px]" aria-hidden="true" />
              Enviar pedido
            </a>
          </div>
        </div>
      )}

      {abierto && (
        <FichaProducto
          p={abierto}
          tienda={tienda}
          fuente={fuente}
          onCerrar={() => setAbierto(null)}
          onSumar={(opcion, n) => { sumar(abierto, opcion, n); setAbierto(null); }}
        />
      )}

      {verPedido && (
        <Hoja onCerrar={() => setVerPedido(false)} titulo="Tu pedido">
          <ul className="divide-y divide-gray-100">
            {items.map((i, k) => (
              <li key={`${i.id}-${i.opcion}`} className="py-3 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-gray-900 truncate">{i.nombre}</p>
                  <p className="text-sm text-gray-500">{i.opcion ? `${i.opcion} · ` : ''}{formatoPrecio(i.precio)}</p>
                </div>
                <Cantidad
                  valor={i.cantidad}
                  onCambiar={(n) => setItems((prev) => (n <= 0 ? prev.filter((_, j) => j !== k) : prev.map((x, j) => (j === k ? { ...x, cantidad: n } : x))))}
                />
              </li>
            ))}
          </ul>
          {items.length > 0 ? (
            <>
              <p className="mt-3 flex justify-between font-bold text-gray-900"><span>Total</span><span>{formatoPrecio(total)}</span></p>
              {items.some((i) => i.precio === null) && <p className="mt-1 text-xs text-gray-500">Algunos productos tienen precio a consultar.</p>}
              <a href={linkPedido} target="_blank" rel="noopener noreferrer"
                className="mt-4 h-12 rounded-3xl bg-[#25D366] text-[#0B2B17] font-extrabold flex items-center justify-center gap-2">
                <IconoWhatsApp className="w-5 h-5" aria-hidden="true" />
                Enviar pedido por WhatsApp
              </a>
              <button onClick={() => setItems([])} className="mt-2 w-full py-2 text-sm text-gray-500 inline-flex items-center justify-center gap-1.5 hover:text-gray-800">
                <Trash2 className="w-4 h-4" aria-hidden="true" /> Vaciar pedido
              </button>
            </>
          ) : (
            <p className="py-6 text-center text-gray-500">Tu pedido está vacío.</p>
          )}
        </Hoja>
      )}
    </div>
  );
}

function Cantidad({ valor, onCambiar }: { valor: number; onCambiar: (n: number) => void }) {
  return (
    <div className="flex items-center border-[1.5px] border-[#D5D7DC] rounded-3xl h-11">
      <button onClick={() => onCambiar(valor - 1)} aria-label="Uno menos" className="w-10 h-full grid place-items-center text-[#16261D]"><Minus className="w-4 h-4" /></button>
      <b className="w-7 text-center" aria-live="polite">{valor}</b>
      <button onClick={() => onCambiar(valor + 1)} aria-label="Uno más" className="w-10 h-full grid place-items-center text-[#16261D]"><Plus className="w-4 h-4" /></button>
    </div>
  );
}

/** Hoja que sube desde abajo en el celu y queda centrada en compu */
function Hoja({ children, onCerrar, titulo }: { children: React.ReactNode; onCerrar: () => void; titulo?: string }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    document.addEventListener('keydown', tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = antes; };
  }, [onCerrar]);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45" onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl">
        {titulo && (
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="text-lg font-bold text-gray-900">{titulo}</h2>
            <button onClick={onCerrar} aria-label="Cerrar" className="w-9 h-9 rounded-full grid place-items-center hover:bg-gray-100"><X className="w-5 h-5" /></button>
          </div>
        )}
        <div className={titulo ? 'px-5 pb-6 pt-2' : ''}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}

function FichaProducto({ p, tienda, fuente, onCerrar, onSumar }: {
  p: Producto; tienda: TiendaConProductos; fuente?: string; onCerrar: () => void; onSumar: (opcion: string | null, n: number) => void;
}) {
  const marca = colorDe(tienda.color);
  const [opcion, setOpcion] = useState<string | null>(p.opciones[0] ?? null);
  const [n, setN] = useState(1);
  const [foto, setFoto] = useState(0);
  const fotos = p.fotos.map(fotoTiendaUrl);
  const consulta = `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(`¡Hola! Quería consultar por «${p.nombre}». Lo vi en tu catálogo de TucuOficios.`)}`;

  return (
    <Hoja onCerrar={onCerrar}>
      <div className="relative">
        {fotos.length > 0 ? (
          <div
            className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none]"
            onScroll={(e) => setFoto(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          >
            {fotos.map((u, i) => (
              <img key={u} src={u} alt={i === 0 ? p.nombre : ''} className="snap-center flex-none w-full aspect-square object-cover sm:rounded-t-3xl" />
            ))}
          </div>
        ) : (
          <span className="block w-full aspect-[4/3] grid place-items-center text-4xl font-bold rounded-t-3xl" style={{ background: marca.suave, color: marca.hex }} aria-hidden="true">
            {iniciales(p.nombre)}
          </span>
        )}
        <button onClick={onCerrar} aria-label="Volver a la tienda" className="absolute top-4 left-4 w-[42px] h-[42px] rounded-full bg-white/90 grid place-items-center text-[#16261D]">
          <ChevronLeft className="w-5 h-5" />
        </button>
        {fotos.length > 1 && (
          <div className="absolute bottom-3.5 inset-x-0 flex justify-center gap-1.5" aria-hidden="true">
            {fotos.map((u, i) => (
              <span key={u} className={`h-[7px] rounded ${i === foto ? 'w-5 bg-white' : 'w-[7px] bg-white/60'}`} />
            ))}
          </div>
        )}
      </div>

      <div className="px-5 pt-5 pb-6">
        {p.disponible ? <EtiquetaPrecio precio={p.precio} grande className="mb-3" /> : (
          <span className="inline-block mb-3 rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700">Sin stock por ahora</span>
        )}
        <h2 className="text-[28px] font-extrabold leading-[1.05] text-[#16261D]" style={{ fontFamily: fuente }}>{p.nombre}</h2>
        {p.descripcion && <p className="mt-2.5 text-[15px] leading-relaxed text-[#4B4F5A] whitespace-pre-line">{p.descripcion}</p>}

        {p.opciones.length > 0 && p.disponible && (
          <fieldset className="mt-4">
            <legend className="text-[13px] font-bold text-[#2D3038] mb-2">Elegí una opción</legend>
            <div className="flex flex-wrap gap-2">
              {p.opciones.map((o) => (
                <button key={o} onClick={() => setOpcion(o)} aria-pressed={opcion === o}
                  className="h-10 px-4 rounded-xl text-sm font-semibold border-[1.5px]"
                  style={opcion === o ? { borderColor: marca.hex, color: marca.hex, background: marca.suave, borderWidth: 2 } : { borderColor: '#D5D7DC', color: '#3A3E48' }}>
                  {o}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {p.disponible ? (
          <div className="mt-5 flex gap-2.5">
            <Cantidad valor={n} onCambiar={(v) => setN(Math.max(1, v))} />
            <button onClick={() => onSumar(opcion, n)} className="flex-1 h-12 rounded-3xl text-white font-bold" style={{ background: marca.hex }}>
              Sumar al pedido
            </button>
          </div>
        ) : (
          <a href={consulta} target="_blank" rel="noopener noreferrer" className="mt-5 h-12 rounded-3xl border-[1.5px] border-[#D5D7DC] font-semibold flex items-center justify-center gap-2">
            <IconoWhatsApp className="w-5 h-5" aria-hidden="true" /> Consultar cuándo vuelve
          </a>
        )}
      </div>
    </Hoja>
  );
}
