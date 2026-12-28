import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, ArrowDown, ArrowUp, Check, Copy, ExternalLink, ImagePlus, Loader2, Pencil, Plus, Share2, Star, Trash2, X,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../hooks/useAuth';
import { useToast } from './Toast';
import { normalizeWhatsapp, formatWhatsappForInput, soloTelefono } from '../lib/whatsapp';
import { normalizeInstagram } from '../lib/instagram';
import { ABONO_MENSUAL } from '../services/catalogo';
import {
  ACENTO, COLORES, ESTILOS, colorDe, estiloDe, cargarFuentesTienda, fotoTiendaUrl, fotoChicaUrl, formatoPrecio,
  tiendaParaEditar, productosDe, linkProducto, compartirLink, guardarTienda, guardarProducto, borrarProducto, reordenar, subirFotoTienda, borrarFotos,
  type Tienda, type Producto, type DatosProducto,
} from '../services/tienda';

const DIAS_PRUEBA = 30;
const campo = 'w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-[15px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-strong/40 focus:border-brand-strong';
const tarjeta = 'bg-white border border-gray-200 rounded-2xl p-4 sm:p-5';

export default function MiTiendaPage() {
  const { user, isAdmin, loading, signingIn, signInWithGoogle } = useAuth();
  const [params] = useSearchParams();
  const aliasAdmin = params.get('alias');
  const [tienda, setTienda] = useState<Tienda | null | undefined>(undefined);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [editando, setEditando] = useState<Producto | 'nuevo' | null>(null);

  useEffect(() => {
    cargarFuentesTienda();
    document.title = 'Mi tienda | TucuOficios';
  }, []);

  useEffect(() => {
    if (!user) return;
    const opts = isAdmin && aliasAdmin ? { alias: aliasAdmin } : { userId: user.id };
    tiendaParaEditar(opts)
      .then(async (t) => {
        setTienda(t);
        if (t) setProductos(await productosDe(t.id));
      })
      .catch(() => setTienda(null));
  }, [user, isAdmin, aliasAdmin]);

  const cabecera = (
    <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-gray-200">
      <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-4 h-4" /> Volver
        </Link>
        <span className="text-[17px] font-extrabold tracking-tight text-gray-900" translate="no"><Logo /></span>
        <span className="text-[13px] font-semibold text-gray-500">Mi tienda</span>
      </div>
    </nav>
  );

  if (loading || (user && tienda === undefined)) {
    return <div className="min-h-screen bg-brand-bg">{cabecera}<div className="grid place-items-center py-24"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div></div>;
  }

  if (!user || !tienda) {
    return (
      <div className="min-h-screen bg-brand-bg">
        {cabecera}
        <div className="max-w-md mx-auto px-5 py-16 text-center">
          <h1 className="text-2xl font-extrabold text-brand-dark">{user ? 'Todavía no tenés una tienda activa' : 'Entrá para editar tu tienda'}</h1>
          <p className="mt-3 text-gray-600">
            {user ? 'Cuando aprobemos tu solicitud del catálogo, desde acá vas a cargar tus productos y precios.' : 'Usá la misma cuenta de Google con la que pediste el catálogo.'}
          </p>
          {user ? (
            <Link to="/catalogo" className="mt-6 inline-flex h-12 items-center px-6 rounded-xl bg-brand-strong text-brand-dark font-extrabold">Ver el catálogo</Link>
          ) : (
            <button onClick={signInWithGoogle} disabled={signingIn} className="mt-6 h-12 px-6 rounded-xl bg-brand-strong text-brand-dark font-extrabold disabled:opacity-60">
              {signingIn ? 'Abriendo Google…' : 'Entrar con Google'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg text-gray-900">
      {cabecera}
      <main className="max-w-3xl mx-auto px-4 py-5 pb-24 flex flex-col gap-4">
        {isAdmin && tienda && aliasAdmin && (
          <p className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm text-amber-900">Estás editando la tienda de otra persona como administrador.</p>
        )}
        <EstadoPrueba tienda={tienda} />
        <TuLink tienda={tienda} />
        <Productos
          tienda={tienda}
          productos={productos}
          setProductos={setProductos}
          onEditar={setEditando}
        />
        <DatosYEstilo tienda={tienda} onGuardado={setTienda} />
      </main>

      {editando && (
        <EditorProducto
          tienda={tienda}
          producto={editando === 'nuevo' ? null : editando}
          ordenNuevo={productos.length}
          onCerrar={() => setEditando(null)}
          onGuardado={(p) => {
            setProductos((prev) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p]));
            setEditando(null);
          }}
          onBorrado={(id) => { setProductos((prev) => prev.filter((x) => x.id !== id)); setEditando(null); }}
        />
      )}
    </div>
  );
}

function EstadoPrueba({ tienda }: { tienda: Tienda }) {
  const desde = tienda.activa_desde ? new Date(tienda.activa_desde).getTime() : Date.now();
  const pasados = Math.floor((Date.now() - desde) / 86400000);
  const quedan = Math.max(0, DIAS_PRUEBA - pasados);
  const abono = '$' + ABONO_MENSUAL.toLocaleString('es-AR');
  return (
    <div className={`${tarjeta} flex items-center gap-4`}>
      {quedan > 0 ? (
        <>
          <span className="flex-none w-14 h-14 rounded-full grid place-items-center" style={{ background: `conic-gradient(#FF5A12 0 ${(quedan / DIAS_PRUEBA) * 100}%, #FFE3CF 0)` }}>
            <b className="w-11 h-11 rounded-full bg-white grid place-items-center text-base">{quedan}</b>
          </span>
          <div>
            <p className="font-bold">Prueba gratis: te {quedan === 1 ? 'queda 1 día' : `quedan ${quedan} días`}</p>
            <p className="text-sm text-gray-600">Después, {abono} por mes. Se paga del 1 al 10.</p>
          </div>
        </>
      ) : (
        <div>
          <p className="font-bold">Tu tienda está activa</p>
          <p className="text-sm text-gray-600">El abono es de {abono} por mes y se paga del 1 al 10.</p>
        </div>
      )}
    </div>
  );
}

function TuLink({ tienda }: { tienda: Tienda }) {
  const [copiado, setCopiado] = useState(false);
  const url = `tucuoficios.net.ar/tienda/${tienda.alias}`;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(`https://${url}`); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch { /* sin permiso */ }
  };
  return (
    <div className={tarjeta}>
      <p className="font-bold mb-2">Tu link</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex-1 min-w-[200px] text-[14px] font-semibold truncate">{url}</span>
        <button onClick={copiar} className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm font-bold inline-flex items-center gap-1.5 hover:bg-gray-50">
          {copiado ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />} {copiado ? 'Copiado' : 'Copiar'}
        </button>
        <Link to={`/tienda/${tienda.alias}`} className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm font-bold inline-flex items-center gap-1.5 hover:bg-gray-50">
          <ExternalLink className="w-4 h-4" /> Ver mi tienda
        </Link>
      </div>
    </div>
  );
}

function Productos({ tienda, productos, setProductos, onEditar }: {
  tienda: Tienda; productos: Producto[]; setProductos: React.Dispatch<React.SetStateAction<Producto[]>>; onEditar: (p: Producto | 'nuevo') => void;
}) {
  const toast = useToast();
  const sinStock = productos.filter((p) => !p.disponible).length;

  const compartir = async (p: Producto) => {
    const r = await compartirLink({ title: p.nombre, text: `Mirá «${p.nombre}» en ${tienda.nombre}`, url: linkProducto(tienda.alias, p.id) });
    if (r === 'copiado') toast('Link del producto copiado. Pegalo en WhatsApp.', 'success');
  };

  const mover = async (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= productos.length) return;
    const nueva = [...productos];
    [nueva[i], nueva[j]] = [nueva[j]!, nueva[i]!];
    setProductos(nueva);
    try { await reordenar(nueva.map((p) => p.id)); } catch { toast('No se pudo guardar el orden.', 'error'); }
  };

  const alternarStock = async (p: Producto) => {
    const disponible = !p.disponible;
    setProductos((prev) => prev.map((x) => (x.id === p.id ? { ...x, disponible } : x)));
    try { await guardarProducto(tienda.id, { ...sinId(p), disponible }, p.id); } catch {
      setProductos((prev) => prev.map((x) => (x.id === p.id ? { ...x, disponible: !disponible } : x)));
    }
  };

  return (
    <section className={tarjeta}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-lg">Tus productos</h2>
          <p className="text-sm text-gray-500">
            {productos.length === 0 ? 'Todavía no cargaste ninguno.' : `${productos.length} ${productos.length === 1 ? 'producto' : 'productos'}${sinStock ? ` · ${sinStock} sin stock` : ''}`}
          </p>
        </div>
        <button onClick={() => onEditar('nuevo')} disabled={productos.length >= 80}
          className="h-11 px-4 rounded-xl bg-brand-strong text-brand-dark font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50">
          <Plus className="w-5 h-5" strokeWidth={2.6} /> Agregar
        </button>
      </div>

      {productos.length > 0 && (
        <ul className="mt-4 divide-y divide-gray-100">
          {productos.map((p, i) => (
            <li key={p.id} className="py-3 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <button onClick={() => onEditar(p)} className="w-full flex items-center gap-3 min-w-0 text-left">
                  {p.fotos[0] ? (
                    <img src={fotoChicaUrl(p.fotos[0])} alt="" onError={(e) => { e.currentTarget.src = fotoTiendaUrl(p.fotos[0]); }} className={`flex-none w-14 h-14 rounded-xl object-cover ${p.disponible ? '' : 'opacity-50 grayscale'}`} />
                  ) : (
                    <span className="flex-none w-14 h-14 rounded-xl bg-gray-100 grid place-items-center text-gray-400"><ImagePlus className="w-5 h-5" /></span>
                  )}
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 font-semibold truncate">
                      {p.destacado && <Star className="w-4 h-4 flex-none fill-amber-400 text-amber-400" aria-label="Destacado" />}
                      <span className="truncate">{p.nombre}</span>
                    </span>
                    <span className="block text-sm text-gray-500 truncate">
                      {formatoPrecio(p.precio)}{p.categoria ? ` · ${p.categoria}` : ''}
                    </span>
                  </span>
                </button>
                <div className="mt-2 pl-[68px] flex flex-wrap gap-2">
                  <button onClick={() => alternarStock(p)}
                    className={`h-8 px-3 rounded-full text-xs font-semibold ${p.disponible ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}
                    aria-label={p.disponible ? `Marcar ${p.nombre} sin stock` : `Marcar ${p.nombre} con stock`}>
                    {p.disponible ? 'Con stock' : 'Sin stock'}
                  </button>
                  <button onClick={() => compartir(p)} aria-label={`Compartir ${p.nombre}`}
                    className="h-8 px-3 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> Compartir
                  </button>
                </div>
              </div>
              <span className="flex-none flex flex-col">
                <button onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir" className="w-8 h-6 grid place-items-center text-gray-500 disabled:opacity-25"><ArrowUp className="w-4 h-4" /></button>
                <button onClick={() => mover(i, 1)} disabled={i === productos.length - 1} aria-label="Bajar" className="w-8 h-6 grid place-items-center text-gray-500 disabled:opacity-25"><ArrowDown className="w-4 h-4" /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const sinId = (p: Producto): DatosProducto => ({
  nombre: p.nombre, descripcion: p.descripcion, precio: p.precio, categoria: p.categoria, fotos: p.fotos,
  opciones: p.opciones, destacado: p.destacado, disponible: p.disponible, orden: p.orden ?? 0,
});

function DatosYEstilo({ tienda, onGuardado }: { tienda: Tienda; onGuardado: (t: Tienda) => void }) {
  const toast = useToast();
  const [nombre, setNombre] = useState(tienda.nombre);
  const [descripcion, setDescripcion] = useState(tienda.descripcion);
  const [zona, setZona] = useState(tienda.zona);
  const [wa, setWa] = useState(formatWhatsappForInput(tienda.whatsapp));
  const [ig, setIg] = useState(tienda.instagram ?? '');
  const [color, setColor] = useState(tienda.color);
  const [estilo, setEstilo] = useState(tienda.estilo);
  const [logo, setLogo] = useState(tienda.logo_path);
  const [retiro, setRetiro] = useState(tienda.entrega_retiro);
  const [envio, setEnvio] = useState(tienda.entrega_envio);
  const [zonasEnvio, setZonasEnvio] = useState(tienda.envio_zonas);
  const [pagos, setPagos] = useState(tienda.pagos);

  const [categorias, setCategorias] = useState(tienda.categorias);
  const [nuevaCat, setNuevaCat] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [subiendoLogo, setSubiendoLogo] = useState(false);
  const [error, setError] = useState('');
  const inputLogo = useRef<HTMLInputElement>(null);

  const cambios = useMemo(() =>
    nombre !== tienda.nombre || descripcion !== tienda.descripcion || zona !== tienda.zona ||
    wa !== formatWhatsappForInput(tienda.whatsapp) || ig !== (tienda.instagram ?? '') || color !== tienda.color ||
    estilo !== tienda.estilo || logo !== tienda.logo_path || categorias.join('|') !== tienda.categorias.join('|') ||
    retiro !== tienda.entrega_retiro || envio !== tienda.entrega_envio ||
    zonasEnvio !== tienda.envio_zonas || pagos !== tienda.pagos,
  [nombre, descripcion, zona, wa, ig, color, estilo, logo, categorias, retiro, envio, zonasEnvio, pagos, tienda]);

  const marca = colorDe(color);

  const agregarCat = () => {
    const c = nuevaCat.trim().slice(0, 30);
    if (!c || categorias.some((x) => x.toLowerCase() === c.toLowerCase()) || categorias.length >= 12) return;
    setCategorias([...categorias, c]);
    setNuevaCat('');
  };

  const elegirLogo = async (f: File | undefined) => {
    if (!f) return;
    setSubiendoLogo(true);
    try { setLogo(await subirFotoTienda(tienda.id, f, 400)); } catch (e) { setError((e as Error).message); }
    setSubiendoLogo(false);
  };

  const guardar = async () => {
    setError('');
    if (!retiro && !envio) return setError('Elegí al menos una forma de entrega: retiro o envío.');
    const whatsapp = normalizeWhatsapp(wa);
    if (!whatsapp) return setError('Revisá el WhatsApp: escribilo con la característica, por ejemplo 381 412-3456.');
    const instagram = normalizeInstagram(ig);
    if (instagram === null) return setError('Revisá el usuario de Instagram.');
    if (nombre.trim().length < 2) return setError('Escribí el nombre de tu tienda.');
    setGuardando(true);
    try {
      const datos = {
        nombre: nombre.trim(), descripcion: descripcion.trim(), zona: zona.trim(), whatsapp, instagram: instagram || null, color, estilo,
        logo_path: logo, categorias,
        entrega_retiro: retiro, entrega_envio: envio, envio_zonas: zonasEnvio.trim(), pagos: pagos.trim(),
      };
      await guardarTienda(tienda.id, datos);
      if (tienda.logo_path && tienda.logo_path !== logo) borrarFotos([tienda.logo_path]);
      onGuardado({ ...tienda, ...datos });
      toast('Cambios guardados');
    } catch (e) { setError((e as Error).message); }
    setGuardando(false);
  };

  return (
    <>
      <section className={tarjeta}>
        <h2 className="font-bold text-lg">Tu estilo</h2>
        <p className="mt-3 text-sm font-semibold text-gray-700">Color</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {COLORES.map((c) => (
            <button key={c.id} onClick={() => setColor(c.id)} aria-label={c.nombre} aria-pressed={color === c.id} title={c.nombre}
              className="w-10 h-10 rounded-full" style={{ background: c.hex, boxShadow: color === c.id ? '0 0 0 3px #fff, 0 0 0 5px #00245A' : 'none' }} />
          ))}
        </div>
        <p className="mt-4 text-sm font-semibold text-gray-700">Letra de los títulos</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {ESTILOS.map((e) => (
            <button key={e.id} onClick={() => setEstilo(e.id)} aria-pressed={estilo === e.id}
              className={`h-16 rounded-xl flex flex-col items-center justify-center ${estilo === e.id ? 'border-2 border-brand-dark' : 'border-[1.5px] border-gray-200'}`}>
              <span className="text-[22px] font-bold leading-none" style={{ fontFamily: e.css }}>Aa</span>
              <small className="mt-1 text-[11px] text-gray-500">{e.nombre}</small>
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-xl px-4 py-3.5 text-white flex items-center gap-3" style={{ background: marca.hex }}>
          {logo ? <img src={fotoTiendaUrl(logo)} alt="" className="w-10 h-10 rounded-full object-cover bg-white" /> : (
            <span className="w-10 h-10 rounded-full grid place-items-center font-bold" style={{ background: ACENTO, color: '#16261D', fontFamily: estiloDe(estilo).css }}>
              {nombre.trim().slice(0, 1).toUpperCase() || 'T'}
            </span>
          )}
          <span className="min-w-0">
            <b className="block text-[22px] leading-tight truncate" style={{ fontFamily: estiloDe(estilo).css, fontVariationSettings: estilo === 'moderna' ? "'wdth' 85" : undefined, fontWeight: 800 }}>{nombre || 'Tu tienda'}</b>
            <span className="text-xs opacity-80">Así se ve tu tienda</span>
          </span>
        </div>
      </section>

      <section className={tarjeta}>
        <h2 className="font-bold text-lg">Datos de la tienda</h2>
        <div className="mt-3 flex items-center gap-3">
          {logo ? <img src={fotoTiendaUrl(logo)} alt="Logo" className="w-14 h-14 rounded-full object-cover border border-gray-200" /> : (
            <span className="w-14 h-14 rounded-full bg-gray-100 grid place-items-center text-gray-400"><ImagePlus className="w-5 h-5" /></span>
          )}
          <button onClick={() => inputLogo.current?.click()} disabled={subiendoLogo} className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm font-bold hover:bg-gray-50 disabled:opacity-60">
            {subiendoLogo ? 'Subiendo…' : logo ? 'Cambiar logo' : 'Subir logo'}
          </button>
          {logo && <button onClick={() => setLogo(null)} className="text-sm text-gray-500 hover:text-gray-800">Quitar</button>}
          <input ref={inputLogo} type="file" accept="image/*" hidden onChange={(e) => { elegirLogo(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <label className="block mt-4 text-sm font-semibold text-gray-700">Nombre
          <input className={`${campo} mt-1`} value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <label className="block mt-3 text-sm font-semibold text-gray-700">Qué vendés, en una frase
          <textarea className={`${campo} mt-1 resize-none`} rows={3} value={descripcion} maxLength={220} onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Mates curados a mano, bombillas y termos para el mate de todos los días." />
        </label>
        <label className="block mt-3 text-sm font-semibold text-gray-700">Zona o dirección
          <input className={`${campo} mt-1`} value={zona} maxLength={80} onChange={(e) => setZona(e.target.value)} placeholder="Yerba Buena, Tucumán" />
        </label>
        <div className="mt-3 grid sm:grid-cols-2 gap-3">
          <label className="block text-sm font-semibold text-gray-700">WhatsApp donde te llegan los pedidos
            <input className={`${campo} mt-1`} inputMode="tel" value={wa} onChange={(e) => setWa(soloTelefono(e.target.value))} />
          </label>
          <label className="block text-sm font-semibold text-gray-700">Instagram (opcional)
            <input className={`${campo} mt-1`} value={ig} onChange={(e) => setIg(e.target.value)} placeholder="@tutienda" />
          </label>
        </div>

        <p className="mt-5 text-sm font-semibold text-gray-700">Entrega</p>
        <p className="text-xs text-gray-500">Si ofrecés las dos, al hacer el pedido el cliente elige cuál quiere.</p>
        <div className="mt-2 flex flex-col gap-2">
          <label className="inline-flex items-center gap-2.5 text-[15px] text-gray-800">
            <input type="checkbox" checked={retiro} onChange={(e) => setRetiro(e.target.checked)} className="w-5 h-5" /> Retiro en el local o punto de encuentro
          </label>
          <label className="inline-flex items-center gap-2.5 text-[15px] text-gray-800">
            <input type="checkbox" checked={envio} onChange={(e) => setEnvio(e.target.checked)} className="w-5 h-5" /> Envío a domicilio
          </label>
          {envio && (
            <input className={campo} value={zonasEnvio} maxLength={80} onChange={(e) => setZonasEnvio(e.target.value)} placeholder="¿A dónde? Ej.: Yerba Buena y San Miguel de Tucumán" />
          )}
        </div>
        <label className="block mt-4 text-sm font-semibold text-gray-700">Formas de pago <span className="font-normal text-gray-500">(opcional)</span>
          <input className={`${campo} mt-1`} value={pagos} maxLength={80} onChange={(e) => setPagos(e.target.value)} placeholder="Efectivo, transferencia o Mercado Pago" />
        </label>

        <p className="mt-5 text-sm font-semibold text-gray-700">Categorías</p>
        <p className="text-xs text-gray-500">Aparecen como pestañas arriba de tus productos. Por ejemplo: Mates, Bombillas, Termos.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {categorias.map((c) => (
            <span key={c} className="inline-flex items-center gap-1 h-9 pl-3 pr-1.5 rounded-full bg-gray-100 text-sm font-semibold">
              {c}
              <button onClick={() => setCategorias(categorias.filter((x) => x !== c))} aria-label={`Quitar ${c}`} className="w-6 h-6 rounded-full grid place-items-center hover:bg-gray-200"><X className="w-3.5 h-3.5" /></button>
            </span>
          ))}
        </div>
        {categorias.length < 12 && (
          <div className="mt-2 flex gap-2">
            <input className={campo} value={nuevaCat} maxLength={30} onChange={(e) => setNuevaCat(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregarCat(); } }} placeholder="Nueva categoría" />
            <button onClick={agregarCat} className="flex-none h-11 px-4 rounded-xl border border-gray-300 text-sm font-bold hover:bg-gray-50">Agregar</button>
          </div>
        )}
      </section>

      {(cambios || error) && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-white border-t border-gray-200 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
            <p className={`flex-1 text-sm ${error ? 'text-red-700' : 'text-gray-600'}`}>{error || 'Tenés cambios sin guardar.'}</p>
            <button onClick={guardar} disabled={guardando || !cambios} className="h-11 px-5 rounded-xl bg-brand-dark text-white font-bold disabled:opacity-60">
              {guardando ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function EditorProducto({ tienda, producto, ordenNuevo, onCerrar, onGuardado, onBorrado }: {
  tienda: Tienda; producto: Producto | null; ordenNuevo: number;
  onCerrar: () => void; onGuardado: (p: Producto) => void; onBorrado: (id: string) => void;
}) {
  const [nombre, setNombre] = useState(producto?.nombre ?? '');
  const [precio, setPrecio] = useState(producto?.precio != null ? String(producto.precio) : '');
  const [consultar, setConsultar] = useState(producto ? producto.precio === null : false);
  const [categoria, setCategoria] = useState(producto?.categoria ?? '');
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? '');
  const [opciones, setOpciones] = useState((producto?.opciones ?? []).join(', '));
  const [destacado, setDestacado] = useState(producto?.destacado ?? false);
  const [disponible, setDisponible] = useState(producto?.disponible ?? true);
  const [fotos, setFotos] = useState<string[]>(producto?.fotos ?? []);
  const subidas = useRef<string[]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);
  const [error, setError] = useState('');
  const inputFoto = useRef<HTMLInputElement>(null);

  const cancelar = () => { borrarFotos(subidas.current); onCerrar(); };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') cancelar(); };
    document.addEventListener('keydown', tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = antes; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const agregarFotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setSubiendo(true); setError('');
    for (const f of Array.from(files).slice(0, 3 - fotos.length)) {
      try {
        const path = await subirFotoTienda(tienda.id, f);
        subidas.current.push(path);
        setFotos((prev) => [...prev, path].slice(0, 3));
      } catch (e) { setError((e as Error).message); }
    }
    setSubiendo(false);
  };

  const guardar = async () => {
    setError('');
    const n = nombre.trim();
    if (n.length < 2) return setError('Escribí el nombre del producto.');
    const valor = consultar ? null : Number(precio.replace(/\D/g, ''));
    if (!consultar && (!precio.trim() || !Number.isFinite(valor))) return setError('Poné el precio o marcá «Precio a consultar».');
    setGuardando(true);
    try {
      const datos: DatosProducto = {
        nombre: n, precio: valor, categoria: categoria || null, descripcion: descripcion.trim(),
        opciones: opciones.split(',').map((o) => o.trim()).filter(Boolean).slice(0, 8),
        destacado, disponible, fotos, orden: producto?.orden ?? ordenNuevo,
      };
      const guardado = await guardarProducto(tienda.id, datos, producto?.id);
      const quitadas = (producto?.fotos ?? []).filter((f) => !fotos.includes(f));
      if (quitadas.length) borrarFotos(quitadas);
      onGuardado(guardado);
    } catch (e) { setError((e as Error).message); setGuardando(false); }
  };

  const borrar = async () => {
    if (!producto) return;
    setGuardando(true);
    try {
      await borrarProducto({ ...producto, fotos: [...new Set([...producto.fotos, ...subidas.current])] });
      onBorrado(producto.id);
    } catch (e) { setError((e as Error).message); setGuardando(false); }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45" onClick={cancelar}>
      <div role="dialog" aria-modal="true" aria-label={producto ? 'Editar producto' : 'Nuevo producto'} onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[94vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl">
        <div className="sticky top-0 bg-white flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100">
          <h2 className="text-lg font-bold">{producto ? 'Editar producto' : 'Nuevo producto'}</h2>
          <button onClick={cancelar} aria-label="Cerrar" className="w-9 h-9 rounded-full grid place-items-center hover:bg-gray-100"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-5 py-4 flex flex-col gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-700">Fotos <span className="font-normal text-gray-500">(hasta 3, la primera es la portada)</span></p>
            <div className="mt-2 flex gap-2">
              {fotos.map((f, i) => (
                <span key={f} className="relative w-24 h-24 rounded-xl overflow-hidden bg-gray-100">
                  <img src={fotoChicaUrl(f)} alt={`Foto ${i + 1}`} onError={(e) => { e.currentTarget.src = fotoTiendaUrl(f); }} className="w-full h-full object-cover" />
                  <button onClick={() => setFotos(fotos.filter((x) => x !== f))} aria-label={`Quitar foto ${i + 1}`}
                    className="absolute top-1 right-1 w-7 h-7 rounded-full bg-black/60 text-white grid place-items-center"><X className="w-4 h-4" /></button>
                  {i > 0 && (
                    <button onClick={() => setFotos([f, ...fotos.filter((x) => x !== f)])}
                      className="absolute bottom-1 left-1 right-1 rounded-md bg-black/60 text-white text-[11px] py-0.5">Portada</button>
                  )}
                </span>
              ))}
              {fotos.length < 3 && (
                <button onClick={() => inputFoto.current?.click()} disabled={subiendo}
                  className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 text-gray-500 flex flex-col items-center justify-center gap-1 text-xs font-semibold hover:bg-gray-50">
                  {subiendo ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
                  {subiendo ? 'Subiendo…' : 'Agregar'}
                </button>
              )}
              <input ref={inputFoto} type="file" accept="image/*" multiple hidden onChange={(e) => { agregarFotos(e.target.files); e.target.value = ''; }} />
            </div>
          </div>

          <label className="block text-sm font-semibold text-gray-700">Nombre
            <input className={`${campo} mt-1`} value={nombre} maxLength={80} onChange={(e) => setNombre(e.target.value)} placeholder="Mate imperial de calabaza" />
          </label>

          <div>
            <label className="block text-sm font-semibold text-gray-700">Precio
              <div className="mt-1 relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <input className={`${campo} pl-7 disabled:bg-gray-50 disabled:text-gray-400`} inputMode="numeric" value={consultar ? '' : precio} disabled={consultar}
                  onChange={(e) => setPrecio(e.target.value.replace(/\D/g, '').slice(0, 9))} placeholder="18900" />
              </div>
            </label>
            <label className="mt-2 inline-flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={consultar} onChange={(e) => setConsultar(e.target.checked)} className="w-4 h-4" /> Precio a consultar
            </label>
          </div>

          {tienda.categorias.length > 0 && (
            <label className="block text-sm font-semibold text-gray-700">Categoría
              <select className={`${campo} mt-1`} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="">Sin categoría</option>
                {tienda.categorias.map((c) => <option key={c} value={c}>{c}</option>)}
                {categoria && !tienda.categorias.includes(categoria) && <option value={categoria}>{categoria}</option>}
              </select>
            </label>
          )}

          <label className="block text-sm font-semibold text-gray-700">Descripción <span className="font-normal text-gray-500">(opcional)</span>
            <textarea className={`${campo} mt-1 resize-none`} rows={3} value={descripcion} maxLength={600} onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Material, medidas, cómo se entrega…" />
          </label>

          <label className="block text-sm font-semibold text-gray-700">Opciones para elegir <span className="font-normal text-gray-500">(opcional)</span>
            <input className={`${campo} mt-1`} value={opciones} onChange={(e) => setOpciones(e.target.value)} placeholder="Talle S, Talle M, Talle L" />
            <span className="block mt-1 text-xs font-normal text-gray-500">Separalas con comas. Por ejemplo colores, talles o sabores.</span>
          </label>

          <div className="flex flex-col gap-2.5">
            <label className="flex items-center justify-between gap-3 text-[15px]">
              <span><b className="font-semibold">Destacado</b><span className="block text-xs text-gray-500">Aparece grande arriba, en «Lo más pedido».</span></span>
              <input type="checkbox" checked={destacado} onChange={(e) => setDestacado(e.target.checked)} className="w-5 h-5" />
            </label>
            <label className="flex items-center justify-between gap-3 text-[15px]">
              <span><b className="font-semibold">Con stock</b><span className="block text-xs text-gray-500">Si lo desmarcás, se ve como «Sin stock» y no se puede pedir.</span></span>
              <input type="checkbox" checked={disponible} onChange={(e) => setDisponible(e.target.checked)} className="w-5 h-5" />
            </label>
          </div>

          {error && <p className="text-sm text-red-700">{error}</p>}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-3 flex items-center gap-2">
          {producto && (confirmarBorrar ? (
            <button onClick={borrar} disabled={guardando} className="h-11 px-3.5 rounded-xl bg-red-600 text-white text-sm font-bold">Sí, borrar</button>
          ) : (
            <button onClick={() => setConfirmarBorrar(true)} aria-label="Borrar producto" className="h-11 w-11 rounded-xl border border-gray-300 grid place-items-center text-gray-600 hover:text-red-700"><Trash2 className="w-5 h-5" /></button>
          ))}
          <button onClick={cancelar} className="ml-auto h-11 px-4 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100">Cancelar</button>
          <button onClick={guardar} disabled={guardando || subiendo} className="h-11 px-5 rounded-xl bg-brand-dark text-white font-bold disabled:opacity-60 inline-flex items-center gap-2">
            {guardando ? <Loader2 className="w-4 h-4 animate-spin" /> : producto ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {producto ? 'Guardar' : 'Agregar producto'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
