import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { ChevronLeft, Instagram, Minus, Plus, Share2, ShoppingBag, Trash2, X, Loader2, Store, Truck, Wallet, MapPin, Check } from 'lucide-react';
import IconoWhatsApp from './IconoWhatsApp';
import { instagramUrl } from '../lib/instagram';
import { ABONO_MENSUAL } from '../services/catalogo';
import {
  ACENTO, colorDe, estiloDe, cargarFuentesTienda, fotoTiendaUrl, fotoChicaUrl, formatoPrecio, tiendaPublica,
  mensajePedido, totalPedido, linkProducto, buscarProductoPorIdCorto, compartirLink, type ItemPedido, type Producto, type TiendaConProductos, type DatosPedido,
} from '../services/tienda';

const TINTA = '#16261D';

/**
 * Letra y grises de la tienda. Los grises del sitio tiran al azul de TucuOficios: acá se reemplazan por neutros.
 * Lo usan la página y las hojas (pedido, ficha), que se dibujan en el body y no heredan nada de ella.
 */
const TEMA = {
  fontFamily: "'Figtree', system-ui, sans-serif",
  color: '#2D3038',
  '--color-gray-900': TINTA,
  '--color-gray-800': '#2D3038',
  '--color-gray-700': '#3A3E48',
  '--color-gray-600': '#4B4F5A',
  '--color-gray-500': '#6A6F7B',
} as CSSProperties;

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

function leer<T>(clave: string, porDefecto: T): T {
  try {
    const v = localStorage.getItem(clave);
    return v === null ? porDefecto : (JSON.parse(v) as T);
  } catch { return porDefecto; }
}
function guardar(clave: string, valor: unknown) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento: dura mientras esté abierta */ }
}

export default function TiendaPage() {
  const { alias = '' } = useParams();
  const [tienda, setTienda] = useState<TiendaConProductos | null | undefined>(undefined);
  const [error, setError] = useState(false);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<Producto | null>(null);
  const [verPedido, setVerPedido] = useState(false);
  const [ejemplo, setEjemplo] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // La tienda de ejemplo arranca con el pedido vacío en cada visita, para que cada persona la pruebe desde cero
  const recuerdaPedido = alias !== 'demo';
  const [items, setItems] = useState<ItemPedido[]>(() => {
    if (!recuerdaPedido) return [];
    const v = leer<ItemPedido[]>(`tucu_pedido_${alias}`, []);
    return Array.isArray(v) ? v : [];
  });

  useEffect(() => {
    cargarFuentesTienda();
    let vivo = true;
    tiendaPublica(alias)
      // La tienda de ejemplo muestra el destacado y cuatro más: así las filas quedan completas en celu y en compu.
      // Queda afuera «pico de loro», que tiene la foto menos prolija.
      .then((t) => { if (vivo) setTienda(t?.es_demo ? { ...t, productos: t.productos.filter((p) => !p.fotos[0]?.includes('bomb_pico')).slice(0, 5) } : t); })
      .catch(() => { if (vivo) { setError(true); setTienda(null); } });
    return () => { vivo = false; };
  }, [alias]);

  useEffect(() => {
    if (tienda) document.title = `${tienda.nombre} · Catálogo`;
  }, [tienda]);

  // Link de un producto (?p=xxxxxxxx): la tienda abre con su ficha a la vista
  useEffect(() => {
    if (!tienda) return;
    const p = buscarProductoPorIdCorto(tienda.productos, new URLSearchParams(location.search).get('p'));
    if (p) setAbierto(p);
  }, [tienda]);

  // La dirección acompaña a la ficha abierta, así el link copiado del navegador también sirve
  useEffect(() => {
    if (!tienda) return;
    const url = abierto ? new URL(linkProducto(tienda.alias, abierto.id)) : null;
    const nueva = `${location.pathname}${url ? url.search : ''}`;
    if (nueva !== `${location.pathname}${location.search}`) history.replaceState(history.state, '', nueva);
  }, [abierto, tienda]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2200);
    return () => clearTimeout(t);
  }, [aviso]);

  // Si el emprendedor borró o pausó algo, se saca del pedido guardado
  useEffect(() => {
    if (!tienda) return;
    setItems((prev) => prev.filter((i) => tienda.productos.some((p) => p.id === i.id && p.disponible)));
  }, [tienda]);

  useEffect(() => { if (recuerdaPedido) guardar(`tucu_pedido_${alias}`, items); }, [items, alias, recuerdaPedido]);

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

  const demo = !!tienda.es_demo;
  const visibles = tienda.productos.filter((p) => !categoria || p.categoria === categoria);
  const destacado = !categoria ? tienda.productos.find((p) => p.destacado && p.disponible) : undefined;
  const grilla = destacado ? visibles.filter((p) => p.id !== destacado.id) : visibles;
  const cantidad = items.reduce((s, i) => s + i.cantidad, 0);
  const total = totalPedido(items);
  const enPedido = (id: string) => items.filter((i) => i.id === id).reduce((s, i) => s + i.cantidad, 0);
  const consultaGeneral = `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(`¡Hola! Vi tu catálogo en TucuOficios y quería hacerte una consulta.`)}`;

  const sumar = (p: Producto, opcion: string | null, n: number) => {
    setItems((prev) => {
      const i = prev.findIndex((x) => x.id === p.id && x.opcion === opcion);
      if (i >= 0) {
        const nueva = prev[i]!.cantidad + n;
        return nueva <= 0 ? prev.filter((_, k) => k !== i) : prev.map((x, k) => (k === i ? { ...x, cantidad: nueva } : x));
      }
      return n > 0 ? [...prev, { id: p.id, nombre: p.nombre, opcion, precio: p.precio, cantidad: n }] : prev;
    });
  };

  // "+" de la tarjeta: suma directo; si hay que elegir una opción, abre la ficha
  const agregarRapido = (p: Producto) => (p.opciones.length > 0 ? setAbierto(p) : sumar(p, null, 1));

  const compartir = async () => {
    const r = await compartirLink({ title: tienda.nombre, text: `Mirá el catálogo de ${tienda.nombre}`, url: `https://tucuoficios.net.ar/tienda/${tienda.alias}` });
    if (r === 'copiado') setAviso('Link de la tienda copiado');
  };
  const compartirProducto = async (p: Producto) => {
    const r = await compartirLink({ title: p.nombre, text: `Mirá «${p.nombre}» en ${tienda.nombre}`, url: linkProducto(tienda.alias, p.id) });
    if (r === 'copiado') setAviso('Link del producto copiado');
  };

  const chips = [
    tienda.entrega_envio && { icono: Truck, texto: tienda.envio_zonas ? `Envíos a ${tienda.envio_zonas}` : 'Envíos a domicilio' },
    tienda.entrega_retiro ? { icono: MapPin, texto: tienda.zona ? `Retiro en ${tienda.zona}` : 'Retiro en el local' } : tienda.zona && { icono: MapPin, texto: tienda.zona },
    tienda.pagos && { icono: Wallet, texto: tienda.pagos },
  ].filter(Boolean) as { icono: typeof Truck; texto: string }[];

  return (
    <div className="min-h-screen flex flex-col bg-white" style={TEMA}>
      {demo && (
        <div className="bg-[#EEF0F3] text-[#2D3038] text-[13px] sm:text-sm">
          <div className="max-w-5xl mx-auto px-5 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p><b><span className="max-sm:hidden">Tienda de ejemplo</span><span className="sm:hidden">Ejemplo</span>:</b> <span className="max-sm:hidden">probá armar un pedido, no se envía.</span><span className="sm:hidden">el pedido no se envía.</span></p>
            <Link to="/catalogo" className="font-bold underline underline-offset-2">Quiero una igual</Link>
          </div>
        </div>
      )}

      {/* Cabecera con el color de la marca */}
      <header className="text-white" style={{ background: marca.hex }}>
        <div className="max-w-5xl mx-auto px-5 pt-4 pb-5 sm:pt-10 sm:pb-9">
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            {tienda.logo_path ? (
              <img src={fotoTiendaUrl(tienda.logo_path)} alt={`Logo de ${tienda.nombre}`}
                className="w-12 h-12 rounded-full object-cover bg-white" />
            ) : (
              <span className="w-12 h-12 rounded-full grid place-items-center font-bold text-lg"
                style={{ background: ACENTO, color: TINTA, fontFamily: fuente }} aria-hidden="true">
                {iniciales(tienda.nombre)}
              </span>
            )}
            <div className="flex gap-2">
              <a href={demo ? undefined : consultaGeneral} onClick={demo ? () => setEjemplo('¡Hola! Vi tu catálogo en TucuOficios y quería hacerte una consulta.') : undefined}
                target="_blank" rel="noopener noreferrer" aria-label={`Escribirle a ${tienda.nombre} por WhatsApp`} role={demo ? 'button' : undefined}
                className="h-10 pl-3 pr-3.5 rounded-full bg-white/95 text-[#0B2B17] font-bold text-sm inline-flex items-center gap-1.5 hover:bg-white cursor-pointer">
                <IconoWhatsApp className="w-[18px] h-[18px] text-[#128C4A]" aria-hidden="true" />
                Consultar
              </a>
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
          <h1 className="text-[36px] sm:text-6xl font-extrabold leading-[0.95] tracking-[-0.02em] max-w-2xl" style={{ fontFamily: fuente, fontVariationSettings: tienda.estilo === 'moderna' ? "'wdth' 85" : undefined }}>
            {tienda.nombre}
          </h1>
          {tienda.descripcion && <p className="mt-2 sm:mt-3 text-[15px] sm:text-lg leading-snug text-white/85 max-w-xl">{tienda.descripcion}</p>}
          {chips.length > 0 && (
            <ul className="mt-3 sm:mt-5 flex flex-col sm:flex-row flex-wrap gap-1 sm:gap-2">
              {chips.map(({ icono: Icono, texto }) => (
                <li key={texto} className="inline-flex items-center gap-1.5 text-[13px] text-white/90 sm:rounded-full sm:px-3 sm:py-1.5 sm:bg-white/12">
                  <Icono className="w-3.5 h-3.5 flex-none" aria-hidden="true" />{texto}
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      {/* Categorías */}
      {cats.length > 1 && (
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

      <main className={`max-w-5xl mx-auto px-5 pt-5 ${demo ? 'pb-10' : 'pb-14'}`}>
        {tienda.productos.length === 0 && (
          <p className="py-16 text-center text-gray-500">Pronto vas a ver acá los productos de {tienda.nombre}.</p>
        )}

        {destacado && (
          <>
            <h2 className="text-[19px] font-bold" style={{ color: TINTA, fontFamily: fuente }}>Lo más pedido</h2>
            {/* Celu: foto grande con el nombre encima */}
            <div className="sm:hidden mt-3 relative rounded-[18px] overflow-hidden bg-[#E5E2DD]">
              <button onClick={() => setAbierto(destacado)} className="block w-full text-left" aria-label={`Ver ${destacado.nombre}`}>
                <FotoProducto p={destacado} chica={false} suave={marca.suave} marca={marca.hex} className="block w-full h-[262px] object-[center_62%]" />
                <EtiquetaPrecio precio={destacado.precio} className="absolute top-3.5 left-3.5 !text-[17px]" />
                <span className="absolute inset-x-0 bottom-0 pt-11 pb-3.5 pl-4 pr-36 text-white" style={{ background: 'linear-gradient(rgba(10,12,10,0), rgba(10,12,10,.62))' }}>
                  <b className="block text-[17px] leading-tight line-clamp-2">{destacado.nombre}</b>
                </span>
              </button>
              <span className="absolute right-4 bottom-3.5">
                <BotonAgregar n={enPedido(destacado.id)} marca={marca.hex}
                  onSumar={() => agregarRapido(destacado)} onRestar={() => sumar(destacado, null, -1)} conOpciones={destacado.opciones.length > 0} nombre={destacado.nombre} />
              </span>
            </div>

            {/* Compu: vidriera en dos mitades, la foto entera a la izquierda */}
            <div className="hidden sm:grid grid-cols-2 mt-3 rounded-[22px] overflow-hidden border border-[#E7E8EB]" style={{ background: marca.suave }}>
              <button onClick={() => setAbierto(destacado)} className="block bg-[#E5E2DD]" aria-label={`Ver ${destacado.nombre}`}>
                <FotoProducto p={destacado} chica={false} suave={marca.suave} marca={marca.hex} className="block w-full aspect-square" />
              </button>
              <div className="flex flex-col justify-center p-8 lg:p-12">
                <EtiquetaPrecio precio={destacado.precio} grande className="self-start" />
                <h3 className="mt-5 text-3xl lg:text-[40px] font-extrabold leading-[1.05] tracking-[-0.01em] text-[#16261D]"
                  style={{ fontFamily: fuente, fontVariationSettings: tienda.estilo === 'moderna' ? "'wdth' 90" : undefined }}>
                  {destacado.nombre}
                </h3>
                {destacado.descripcion && <p className="mt-3 text-base lg:text-[17px] leading-relaxed text-[#4B4F5A] max-w-md">{destacado.descripcion}</p>}
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <BotonAgregar n={enPedido(destacado.id)} marca={marca.hex}
                    onSumar={() => agregarRapido(destacado)} onRestar={() => sumar(destacado, null, -1)} conOpciones={destacado.opciones.length > 0} nombre={destacado.nombre} />
                  <button onClick={() => setAbierto(destacado)} className="text-sm font-semibold underline underline-offset-2" style={{ color: marca.hex }}>Ver detalle</button>
                </div>
              </div>
            </div>
            <h2 className="mt-7 text-[19px] font-bold" style={{ color: TINTA, fontFamily: fuente }}>Todo el catálogo</h2>
          </>
        )}

        <div className={`grid grid-cols-2 ${demo ? 'sm:grid-cols-4' : 'sm:grid-cols-3 lg:grid-cols-4'} gap-x-3.5 gap-y-5 ${destacado ? 'mt-3' : ''}`}>
          {grilla.map((p) => (
            <div key={p.id} className="flex flex-col gap-2">
              <button onClick={() => setAbierto(p)} className="relative block rounded-[14px] overflow-hidden bg-[#E5E2DD]" aria-label={`Ver ${p.nombre}`}>
                <FotoProducto p={p} suave={marca.suave} marca={marca.hex} className={`block w-full aspect-square ${p.disponible ? '' : 'opacity-50 grayscale'}`} />
                {p.disponible ? (
                  <EtiquetaPrecio precio={p.precio} className="absolute top-2.5 left-2" />
                ) : (
                  <span className="absolute top-2.5 left-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-gray-700">Sin stock</span>
                )}
              </button>
              <button onClick={() => setAbierto(p)} className="text-left text-sm font-semibold leading-snug text-[#2D3038] hover:underline">{p.nombre}</button>
              {/* Abajo de todo: los botones de una fila quedan parejos aunque un nombre ocupe dos líneas */}
              {p.disponible && (
                <div className="mt-auto">
                  <BotonAgregar n={enPedido(p.id)} marca={marca.hex} ancho
                    onSumar={() => agregarRapido(p)} onRestar={() => sumar(p, null, -1)} conOpciones={p.opciones.length > 0} nombre={p.nombre} />
                </div>
              )}
            </div>
          ))}
        </div>

        {demo && (
          <section className="mt-12 rounded-3xl p-6 sm:p-8 text-white" style={{ background: TINTA }}>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight" style={{ fontFamily: fuente }}>¿Querés una igual para tu negocio?</h2>
            <p className="mt-2 text-white/80 max-w-lg">Con tu marca, tus fotos y tus precios. Los pedidos te llegan ordenados a tu WhatsApp. Sin comisiones por venta.</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link to="/catalogo" className="h-12 px-6 inline-flex items-center rounded-xl bg-brand-strong text-brand-dark font-extrabold">Quiero mi catálogo</Link>
              <span className="text-sm text-white/75">1 mes gratis. Después ${ABONO_MENSUAL.toLocaleString('es-AR')} por mes, sin permanencia.</span>
            </div>
          </section>
        )}
      </main>

      <div role="contentinfo" className="mt-auto border-t border-[#E7E8EB]" style={{ background: '#FAFAFA' }}>
        <div className={`max-w-5xl mx-auto px-5 pt-6 ${cantidad > 0 ? 'pb-28' : 'pb-8'} text-sm text-gray-600 flex flex-wrap gap-x-2 gap-y-1`}>
          <span>Catálogo hecho con <Link to="/" className="font-semibold text-gray-900 hover:underline">TucuOficios</Link>.</span>
          <Link to="/catalogo" className="font-semibold underline underline-offset-2" style={{ color: marca.hex }}>Quiero el mío</Link>
        </div>
      </div>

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
            <button onClick={() => setVerPedido(true)}
              className="flex-none whitespace-nowrap h-11 rounded-[22px] bg-[#25D366] text-[#0B2B17] font-extrabold text-sm flex items-center gap-2 px-4">
              <IconoWhatsApp className="w-[18px] h-[18px]" aria-hidden="true" />
              Hacer pedido
            </button>
          </div>
        </div>
      )}

      {abierto && (
        <FichaProducto
          p={abierto}
          tienda={tienda}
          fuente={fuente}
          onCerrar={() => setAbierto(null)}
          onCompartir={() => compartirProducto(abierto)}
          onConsultar={demo ? (texto) => { setAbierto(null); setEjemplo(texto); } : undefined}
          onSumar={(opcion, n) => { sumar(abierto, opcion, n); setAbierto(null); }}
        />
      )}

      {verPedido && (
        <HojaPedido
          tienda={tienda}
          items={items}
          setItems={setItems}
          onCerrar={() => setVerPedido(false)}
          onEjemplo={(texto) => { setVerPedido(false); setEjemplo(texto); }}
        />
      )}

      {ejemplo !== null && <MensajeEjemplo texto={ejemplo} tienda={tienda} onCerrar={() => setEjemplo(null)} />}

      {aviso && createPortal(
        <div role="status" className="fixed top-4 inset-x-0 z-[60] flex justify-center pointer-events-none px-4">
          <span className="flex items-center gap-2 rounded-full bg-[#16261D] text-white text-sm font-semibold px-4 py-2.5 shadow-lg">
            <Check className="w-4 h-4" aria-hidden="true" /> {aviso}
          </span>
        </div>,
        document.body,
      )}
    </div>
  );
}

/** "+ Agregar" de cada producto; si ya está en el pedido, se vuelve "– n +" */
function BotonAgregar({ n, marca, ancho = false, conOpciones, nombre, onSumar, onRestar }: {
  n: number; marca: string; ancho?: boolean; conOpciones: boolean; nombre: string; onSumar: () => void; onRestar: () => void;
}) {
  if (n > 0 && !conOpciones) {
    return (
      <span className={`h-10 rounded-full flex items-center justify-between font-bold text-white ${ancho ? 'w-full' : 'w-[124px]'}`} style={{ background: marca }}>
        <button onClick={onRestar} aria-label={`Sacar un ${nombre}`} className="w-10 h-10 grid place-items-center"><Minus className="w-4 h-4" strokeWidth={2.6} /></button>
        <span aria-live="polite">{n}</span>
        <button onClick={onSumar} aria-label={`Sumar otro ${nombre}`} className="w-10 h-10 grid place-items-center"><Plus className="w-4 h-4" strokeWidth={2.6} /></button>
      </span>
    );
  }
  return (
    <button onClick={onSumar} aria-label={conOpciones ? `Elegir una opción de ${nombre}` : `Agregar ${nombre} al pedido`}
      className={`h-10 rounded-full inline-flex items-center justify-center gap-1.5 text-sm font-bold text-white ${ancho ? 'w-full' : 'px-4'}`}
      style={{ background: marca }}>
      {n > 0 ? <Check className="w-4 h-4" strokeWidth={2.6} /> : !conOpciones && <Plus className="w-4 h-4" strokeWidth={2.6} />}
      {n > 0 ? `${n} en el pedido` : conOpciones ? 'Elegir opción' : 'Agregar'}
    </button>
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
function Hoja({ children, onCerrar, titulo, fuente, ancho = 'sm:max-w-md' }: { children: React.ReactNode; onCerrar: () => void; titulo?: string; fuente?: string; ancho?: string }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    document.addEventListener('keydown', tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = antes; };
  }, [onCerrar]);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45" style={TEMA} onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}
        className={`w-full ${ancho} max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl`}>
        {titulo && (
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="text-[22px] font-extrabold text-gray-900" style={{ fontFamily: fuente }}>{titulo}</h2>
            <button onClick={onCerrar} aria-label="Cerrar" className="w-9 h-9 rounded-full grid place-items-center hover:bg-gray-100"><X className="w-5 h-5" /></button>
          </div>
        )}
        <div className={titulo ? 'px-5 pb-6 pt-2' : ''}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}

function HojaPedido({ tienda, items, setItems, onCerrar, onEjemplo }: {
  tienda: TiendaConProductos; items: ItemPedido[]; setItems: React.Dispatch<React.SetStateAction<ItemPedido[]>>;
  onCerrar: () => void; onEjemplo: (texto: string) => void;
}) {
  const marca = colorDe(tienda.color);
  const ambas = tienda.entrega_retiro && tienda.entrega_envio;
  const [entrega, setEntrega] = useState<DatosPedido['entrega']>(
    tienda.entrega_envio && !tienda.entrega_retiro ? 'envio' : tienda.entrega_retiro && !tienda.entrega_envio ? 'retiro' : null,
  );
  const [nombre, setNombre] = useState(() => leer<string>('tucu_mi_nombre', ''));
  const [nota, setNota] = useState('');
  const [falta, setFalta] = useState(false);
  const total = totalPedido(items);
  const texto = mensajePedido(items, { entrega, envioZonas: tienda.envio_zonas, nombre, nota });
  const link = `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(texto)}`;

  const enviar = (e: React.MouseEvent) => {
    if (ambas && !entrega) { e.preventDefault(); setFalta(true); return; }
    guardar('tucu_mi_nombre', nombre.trim());
    if (tienda.es_demo) { e.preventDefault(); onEjemplo(texto); }
  };

  return (
    <Hoja onCerrar={onCerrar} titulo="Tu pedido" fuente={estiloDe(tienda.estilo).css}>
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

      {items.length === 0 ? (
        <p className="py-6 text-center text-gray-500">Tu pedido está vacío.</p>
      ) : (
        <>
          <p className="mt-3 flex justify-between font-bold text-gray-900"><span>Total</span><span>{formatoPrecio(total)}</span></p>
          {items.some((i) => i.precio === null) && <p className="mt-1 text-xs text-gray-500">Algunos productos tienen precio a consultar.</p>}

          {ambas && (
            <fieldset className="mt-5">
              <legend className={`text-sm font-bold mb-2 ${falta && !entrega ? 'text-red-700' : 'text-gray-800'}`}>¿Cómo lo recibís?</legend>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { id: 'retiro', titulo: 'Retiro en el local', sub: tienda.zona || 'Gratis' },
                  { id: 'envio', titulo: 'Envío a domicilio', sub: tienda.envio_zonas || 'A coordinar' },
                ] as const).map((o) => (
                  <button key={o.id} onClick={() => { setEntrega(o.id); setFalta(false); }} aria-pressed={entrega === o.id}
                    className="text-left rounded-2xl px-3.5 py-3 border-[1.5px]"
                    style={entrega === o.id ? { borderColor: marca.hex, background: marca.suave, borderWidth: 2 } : { borderColor: falta ? '#F2B8B5' : '#D5D7DC' }}>
                    <b className="block text-sm text-gray-900">{o.titulo}</b>
                    <span className="block text-xs text-gray-500 leading-snug mt-0.5">{o.sub}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <label className="block mt-4 text-sm font-bold text-gray-800">Tu nombre
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} autoComplete="given-name"
              className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-[15px] font-normal focus:outline-none focus:ring-2" style={{ ['--tw-ring-color' as string]: marca.hex }} />
          </label>
          <label className="block mt-3 text-sm font-bold text-gray-800">Nota <span className="font-normal text-gray-500">(opcional)</span>
            <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={200} placeholder="Ej.: es para regalo, paso a la tarde"
              className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-[15px] font-normal focus:outline-none focus:ring-2" style={{ ['--tw-ring-color' as string]: marca.hex }} />
          </label>
          {tienda.pagos && <p className="mt-3 text-xs text-gray-500">Formas de pago: {tienda.pagos}</p>}

          <a href={link} target="_blank" rel="noopener noreferrer" onClick={enviar}
            className="mt-5 h-12 rounded-3xl bg-[#25D366] text-[#0B2B17] font-extrabold flex items-center justify-center gap-2">
            <IconoWhatsApp className="w-5 h-5" aria-hidden="true" />
            Enviar pedido por WhatsApp
          </a>
          {falta && !entrega && <p className="mt-2 text-center text-sm text-red-700">Elegí cómo lo recibís.</p>}
          <button onClick={() => setItems([])} className="mt-2 w-full py-2 text-sm text-gray-500 inline-flex items-center justify-center gap-1.5 hover:text-gray-800">
            <Trash2 className="w-4 h-4" aria-hidden="true" /> Vaciar pedido
          </button>
        </>
      )}
    </Hoja>
  );
}

/** Solo en la tienda de ejemplo: muestra cómo le llega el mensaje al emprendedor */
function MensajeEjemplo({ texto, tienda, onCerrar }: { texto: string; tienda: TiendaConProductos; onCerrar: () => void }) {
  const hora = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  return (
    <Hoja onCerrar={onCerrar}>
      <div className="flex items-center gap-3 px-4 py-3 bg-[#075E54] text-white sm:rounded-t-3xl rounded-t-3xl">
        <span className="w-9 h-9 rounded-full bg-white/20 grid place-items-center font-bold text-sm">{iniciales(tienda.nombre)}</span>
        <span className="min-w-0">
          <b className="block text-[15px] leading-tight truncate">Así le llega a {tienda.nombre}</b>
          <span className="text-xs text-white/75">Ejemplo: este pedido no se envió</span>
        </span>
        <button onClick={onCerrar} aria-label="Cerrar" className="ml-auto w-9 h-9 rounded-full grid place-items-center hover:bg-white/10"><X className="w-5 h-5" /></button>
      </div>
      <div className="px-4 py-5 bg-[#ECE5DD]">
        <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-md bg-[#D9FDD3] px-3.5 pt-2.5 pb-1.5 text-[14px] leading-relaxed text-[#111B21] whitespace-pre-line shadow-sm">
          {texto}
          <span className="block text-right text-[11px] text-[#667781] mt-1">{hora} ✓✓</span>
        </div>
      </div>
      <div className="px-5 py-5">
        <p className="font-bold text-gray-900">El pedido llega completo y ordenado, sin idas y vueltas.</p>
        <p className="mt-1 text-sm text-gray-600">¿Querés una tienda así para tu negocio? Probala 1 mes gratis.</p>
        <div className="mt-4 flex gap-2">
          <Link to="/catalogo" className="flex-1 h-12 rounded-xl bg-brand-strong text-brand-dark font-extrabold grid place-items-center">Quiero mi catálogo</Link>
          <button onClick={onCerrar} className="h-12 px-4 rounded-xl border border-gray-300 font-semibold text-gray-700">Seguir probando</button>
        </div>
      </div>
    </Hoja>
  );
}

function FichaProducto({ p, tienda, fuente, onCerrar, onSumar, onConsultar, onCompartir }: {
  p: Producto; tienda: TiendaConProductos; fuente?: string; onCerrar: () => void; onCompartir: () => void;
  onSumar: (opcion: string | null, n: number) => void; onConsultar?: (texto: string) => void;
}) {
  const marca = colorDe(tienda.color);
  const [opcion, setOpcion] = useState<string | null>(p.opciones[0] ?? null);
  const [n, setN] = useState(1);
  const [foto, setFoto] = useState(0);
  const fotos = p.fotos.map(fotoTiendaUrl);
  const textoConsulta = `¡Hola! Quería consultar por «${p.nombre}». Lo vi en tu catálogo de TucuOficios.`;
  const consulta = `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(textoConsulta)}`;

  return (
    <Hoja onCerrar={onCerrar}>
      <div className="relative">
        {fotos.length > 0 ? (
          <div
            className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] rounded-t-3xl"
            onScroll={(e) => setFoto(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          >
            {fotos.map((u, i) => (
              <img key={u} src={u} alt={i === 0 ? p.nombre : ''} className="snap-center flex-none w-full aspect-square object-cover" />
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
        <button onClick={onCompartir} aria-label="Compartir este producto" className="absolute top-4 right-4 h-[42px] pl-3.5 pr-4 rounded-full bg-white/90 flex items-center gap-1.5 text-sm font-semibold text-[#16261D]">
          <Share2 className="w-4 h-4" aria-hidden="true" /> Compartir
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
          <a href={onConsultar ? undefined : consulta} onClick={onConsultar ? () => onConsultar(textoConsulta) : undefined}
            target="_blank" rel="noopener noreferrer" role={onConsultar ? 'button' : undefined}
            className="mt-5 h-12 rounded-3xl border-[1.5px] border-[#D5D7DC] font-semibold flex items-center justify-center gap-2 cursor-pointer">
            <IconoWhatsApp className="w-5 h-5" aria-hidden="true" /> Consultar cuándo vuelve
          </a>
        )}
      </div>
    </Hoja>
  );
}
