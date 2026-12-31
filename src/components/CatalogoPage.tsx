import { soloTelefono } from '../lib/whatsapp';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, CheckCircle2, ChevronDown, FileText, Loader2, LogIn, MessageCircle } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../hooks/useAuth';
import { normalizarAlias, limpiarMientrasEscribe } from '../lib/alias';
import {
  ABONO_MENSUAL,
  aliasTiendaDisponible,
  enviarSolicitud,
  miSolicitud,
  type EstadoAliasTienda,
  type Solicitud,
} from '../services/catalogo';

const precio = `$${ABONO_MENSUAL.toLocaleString('es-AR')}`;
const porDia = `$${Math.round(ABONO_MENSUAL / 30).toLocaleString('es-AR')}`;

/** Camino principal: pedirlo por WhatsApp. El formulario (con Google y condiciones) se completa al dar el alta. */
const pedirPorWhatsApp = `https://wa.me/5493813217398?text=${encodeURIComponent('¡Hola! Quiero mi catálogo en TucuOficios. Vendo: ')}`;

const PREGUNTAS: [string, string][] = [
  ['¿Necesito saber de computación?', 'No. Lo armamos nosotros con tus fotos y precios. Después lo manejás desde el celular, y si te trabás nos escribís.'],
  ['¿Cuántos productos puedo cargar?', 'Hasta 80, cada uno con sus fotos, precio y descripción.'],
  ['¿Cómo se paga?', `Por transferencia, del 1 al 10 de cada mes. Son ${precio} por mes (unos ${porDia} por día) y el primer mes es gratis.`],
  ['¿Qué pasa si dejo de pagar?', 'El catálogo se pausa y el link deja de mostrar tus productos. Si volvés a pagar dentro de los 60 días, sigue con todo como estaba.'],
];

const PANTALLAS = [
  { src: '/catalogo-ejemplo/tienda-2.webp', texto: 'Tu tienda, con tu nombre y tus colores' },
  { src: '/catalogo-ejemplo/tienda-estilo-2.webp', texto: 'Elegís el color y la letra' },
  { src: '/catalogo-ejemplo/producto-2.webp', texto: 'Cada producto con fotos y opciones' },
  { src: '/catalogo-ejemplo/panel-3.webp', texto: 'Tu panel para cargar y cambiar precios' },
];

/** Las mismas condiciones del PDF (public/catalogo-ejemplo/condiciones.pdf). Si cambian, subir CONDICIONES_VERSION. */
const CONDICIONES: { titulo: string; items: string[] }[] = [
  {
    titulo: 'Qué incluye el servicio',
    items: [
      'Un catálogo web propio con el nombre, logo y colores del emprendimiento, en tucuoficios.net.ar/tienda/tu-link.',
      'Productos con fotos, descripción y precio. El comprador arma su pedido y te lo manda por WhatsApp.',
      'Un panel para cargar, editar u ocultar productos y cambiar precios, entrando con tu cuenta de Google.',
      'Un código QR del link para imprimir o compartir.',
      'El armado inicial del catálogo, sin costo, con las fotos y datos que nos pases.',
      'Al pie de la tienda figura la leyenda “Hecho con TucuOficios”.',
      'Si querés, tu emprendimiento puede mostrarse también en el directorio de TucuOficios.',
    ],
  },
  {
    titulo: 'Qué no incluye',
    items: [
      'Cobros online ni gestión de envíos: las ventas las acordás vos con tus compradores.',
      'TucuOficios no interviene en las ventas, no cobra comisión y no responde por los productos, precios ni entregas.',
      'No se garantiza una cantidad de ventas, de visitas ni un lugar determinado en Google.',
    ],
  },
  {
    titulo: 'Mes de prueba',
    items: [
      'El primer mes desde el alta es gratis y sin obligación de seguir. Antes de que termine te avisamos por WhatsApp.',
      'Si no pagás el primer abono, el catálogo se pausa al terminar la prueba.',
    ],
  },
  {
    titulo: 'Abono mensual',
    items: [
      `El abono es de ${precio} por mes, pagado por adelantado, por transferencia.`,
      'El primer abono se paga al terminar el mes de prueba y cubre el resto de ese mes. Desde el mes siguiente se paga del 1 al 10 de cada mes.',
      'Cada pago recibido se confirma por WhatsApp.',
    ],
  },
  {
    titulo: 'Falta de pago',
    items: [
      'Si el abono no se paga hasta el día 10, desde el día 11 el catálogo queda pausado: el link muestra “Catálogo pausado” y el panel queda solo para consulta.',
      'Al pagar, el catálogo se reactiva en el día, con todos sus productos y fotos.',
      'Si sigue pausado 60 días, se da de baja y se borran sus productos y fotos. Te avisamos por WhatsApp al menos 7 días antes.',
    ],
  },
  {
    titulo: 'Cambios de precio',
    items: ['El abono puede actualizarse. Cualquier cambio se avisa por WhatsApp con al menos 30 días de anticipación, y podés darte de baja antes de que rija.'],
  },
  {
    titulo: 'Baja del servicio',
    items: ['No hay permanencia mínima. Te podés dar de baja cuando quieras, avisando por WhatsApp. El mes ya pagado no se devuelve, pero el catálogo sigue visible hasta que termine.'],
  },
  {
    titulo: 'Contenido del catálogo',
    items: [
      'Sos responsable de los productos, precios, textos y fotos que publicás, y de tener derecho a usarlos.',
      'No se permite publicar productos o servicios ilegales, falsificados o que no cumplan las normas vigentes.',
      'TucuOficios puede ocultar contenido que no cumpla estas condiciones, avisándote.',
    ],
  },
  {
    titulo: 'Datos personales y funcionamiento',
    items: [
      'Tus datos se tratan según la Política de Privacidad de TucuOficios.',
      'El servicio funciona por internet y puede tener cortes breves por mantenimiento o fallas de terceros. Si un corte dura más de 3 días seguidos por causa nuestra, esos días se descuentan del abono siguiente.',
    ],
  },
];

const campo =
  'w-full h-12 rounded-xl border border-gray-300 bg-white px-3.5 text-[16px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-dark/25 focus:border-brand-dark';

function Campo({ id, label, ayuda, children }: { id: string; label: string; ayuda?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-900">{label}</label>
      {children}
      {ayuda && <p className="text-[13px] text-gray-500 leading-snug">{ayuda}</p>}
    </div>
  );
}

const TEXTO_ALIAS: Record<EstadoAliasTienda, string> = {
  libre: 'Está libre.',
  usado: 'Ese link ya lo pidió otra tienda. Probá con otro.',
  reservado: 'Ese link está reservado. Probá con otro.',
  corto: 'Usá entre 3 y 40 letras o números.',
};

const TEXTO_ESTADO: Record<Solicitud['estado'], string> = {
  pendiente: 'La recibimos. Te vamos a escribir por WhatsApp para armar tu catálogo.',
  contactado: 'Ya estamos en contacto por WhatsApp para armar tu catálogo.',
  activo: 'Tu catálogo está activo. Desde «Mi tienda» cargás tus productos, precios y fotos.',
  pausado: 'Tu catálogo está pausado. Escribinos por WhatsApp para volver a activarlo.',
  rechazado: 'Esta solicitud no siguió adelante. Si querés, podés enviar una nueva.',
};

function Formulario({ onListo }: { onListo: (s: Solicitud | null) => void }) {
  const [nombre, setNombre] = useState('');
  const [documento, setDocumento] = useState('');
  const [emp, setEmp] = useState('');
  const [vende, setVende] = useState('');
  const [wa, setWa] = useState('');
  const [ig, setIg] = useState('');
  const [alias, setAlias] = useState('');
  const [aliasTocado, setAliasTocado] = useState(false);
  const [estadoAlias, setEstadoAlias] = useState<EstadoAliasTienda | 'revisando' | null>(null);
  const [directorio, setDirectorio] = useState(true);
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  // El link se arma solo con el nombre del emprendimiento hasta que lo edite a mano
  useEffect(() => {
    if (!aliasTocado) setAlias(normalizarAlias(emp));
  }, [emp, aliasTocado]);

  useEffect(() => {
    const a = normalizarAlias(alias);
    if (!a) return setEstadoAlias(null);
    setEstadoAlias('revisando');
    const t = setTimeout(() => {
      aliasTiendaDisponible(a).then(setEstadoAlias, () => setEstadoAlias(null));
    }, 450);
    return () => clearTimeout(t);
  }, [alias]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (nombre.trim().length < 3) return setError('Escribí tu nombre y apellido.');
    if (documento.replace(/\D/g, '').length < 7) return setError('Escribí tu DNI o CUIT, solo números.');
    if (emp.trim().length < 2) return setError('Escribí el nombre de tu emprendimiento.');
    if (vende.trim().length < 3) return setError('Contá en pocas palabras qué vendés.');
    if (wa.replace(/\D/g, '').length < 10) return setError('Escribí tu WhatsApp con código de área, por ejemplo 381 4123456.');
    if (estadoAlias !== 'libre') return setError('Elegí un link libre para tu tienda.');
    if (!acepto) return setError('Para seguir, aceptá las condiciones.');
    setEnviando(true);
    try {
      await enviarSolicitud({
        nombre, documento, emprendimiento: emp, queVende: vende, whatsapp: wa,
        instagram: ig, alias: normalizarAlias(alias), enDirectorio: directorio,
      });
      onListo(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <Campo id="c-nombre" label="Nombre y apellido">
          <input id="c-nombre" className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" maxLength={80} />
        </Campo>
        <Campo id="c-doc" label="DNI o CUIT" ayuda="Solo números. Lo usamos para el alta y no se publica.">
          <input id="c-doc" className={campo} value={documento} onChange={(e) => setDocumento(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={11} />
        </Campo>
        <Campo id="c-emp" label="Nombre del emprendimiento">
          <input id="c-emp" className={campo} value={emp} onChange={(e) => setEmp(e.target.value)} placeholder="Por ejemplo, Mates del Valle" maxLength={60} />
        </Campo>
        <Campo id="c-wa" label="WhatsApp" ayuda="Ahí te escribimos y ahí te llegan los pedidos.">
          <input id="c-wa" className={campo} value={wa} onChange={(e) => setWa(soloTelefono(e.target.value))} inputMode="tel" autoComplete="tel" placeholder="381 4123456" maxLength={20} />
        </Campo>
      </div>

      <Campo id="c-vende" label="¿Qué vendés?">
        <input id="c-vende" className={campo} value={vende} onChange={(e) => setVende(e.target.value)} placeholder="Por ejemplo, mates, bombillas y termos" maxLength={200} />
      </Campo>

      <Campo id="c-alias" label="El link de tu tienda" ayuda={
        estadoAlias && estadoAlias !== 'revisando'
          ? <span className={estadoAlias === 'libre' ? 'text-emerald-700 font-semibold' : 'text-red-700'}>{TEXTO_ALIAS[estadoAlias]}</span>
          : 'Es lo que vas a compartir en Instagram y WhatsApp.'
      }>
        <div className="flex items-stretch rounded-xl border border-gray-300 bg-white focus-within:ring-2 focus-within:ring-brand-dark/25 focus-within:border-brand-dark overflow-hidden">
          <span className="hidden sm:flex items-center pl-3.5 text-[15px] text-gray-500 select-none">tucuoficios.net.ar/tienda/</span>
          <span className="sm:hidden flex items-center pl-3.5 text-[15px] text-gray-500 select-none">…/tienda/</span>
          <input
            id="c-alias"
            className="flex-1 min-w-0 h-12 px-1 text-[16px] text-gray-900 bg-transparent focus:outline-none"
            value={alias}
            onChange={(e) => { setAliasTocado(true); setAlias(limpiarMientrasEscribe(e.target.value)); }}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={40}
          />
          <span className="flex items-center pr-3.5 w-9 justify-end" aria-hidden="true">
            {estadoAlias === 'revisando' && <Loader2 className="w-4 h-4 animate-spin text-gray-400" />}
            {estadoAlias === 'libre' && <Check className="w-5 h-5 text-emerald-600" />}
          </span>
        </div>
      </Campo>

      <Campo id="c-ig" label="Instagram (opcional)">
        <div className="flex items-stretch rounded-xl border border-gray-300 bg-white focus-within:ring-2 focus-within:ring-brand-dark/25 focus-within:border-brand-dark overflow-hidden">
          <span className="flex items-center pl-3.5 text-[16px] text-gray-500 select-none">@</span>
          <input id="c-ig" className="flex-1 min-w-0 h-12 px-1 text-[16px] text-gray-900 bg-transparent focus:outline-none" value={ig}
            onChange={(e) => setIg(e.target.value.replace(/^@/, '').replace(/\s/g, '').toLowerCase())} autoCapitalize="none" maxLength={30} />
        </div>
      </Campo>

      <label className="flex gap-3 items-start cursor-pointer">
        <input type="checkbox" checked={directorio} onChange={(e) => setDirectorio(e.target.checked)} className="mt-0.5 w-5 h-5 accent-brand-dark" />
        <span className="text-[15px] text-gray-800 leading-snug">Mostrar también mi emprendimiento en el directorio de TucuOficios</span>
      </label>

      <label className="flex gap-3 items-start cursor-pointer rounded-xl bg-orange-50 border border-orange-200 p-4">
        <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} className="mt-0.5 w-5 h-5 accent-brand-dark" />
        <span className="text-[15px] text-gray-900 leading-snug">
          Leí y acepto las <a href="#condiciones" className="font-semibold underline">condiciones del servicio</a>: un mes gratis y después {precio} por mes, que se pagan del 1 al 10.
        </span>
      </label>

      {error && <p role="alert" className="rounded-xl bg-red-50 text-red-800 px-4 py-3 text-sm">{error}</p>}

      <button type="submit" disabled={enviando}
        className="w-full sm:w-auto h-13 min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-strong hover:bg-brand-strong-hover disabled:opacity-60 text-brand-dark font-extrabold text-[16px] px-7">
        {enviando && <Loader2 className="w-5 h-5 animate-spin" />}
        Quiero mi catálogo
      </button>
    </form>
  );
}

/** Página de alta del catálogo web: qué es, cuánto sale, condiciones y formulario. */
export default function CatalogoPage() {
  const { user, loading, signingIn, signInWithGoogle } = useAuth();
  const [solicitud, setSolicitud] = useState<Solicitud | null | undefined>(undefined);
  const [recienEnviada, setRecienEnviada] = useState(false);

  useEffect(() => {
    document.title = 'Tu catálogo online con tu marca | TucuOficios';
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      `Mostrá tus productos con fotos y precios y recibí los pedidos por WhatsApp. Un mes gratis, después ${precio} por mes.`
    );
    // Si se llega con #condiciones (desde los Términos), ir directo a esa sección
    if (window.location.hash) setTimeout(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView(), 300);
  }, []);

  useEffect(() => {
    if (!user) return setSolicitud(undefined);
    miSolicitud(user.id).then(setSolicitud, () => setSolicitud(null));
  }, [user, recienEnviada]);

  const enCurso = solicitud && solicitud.estado !== 'rechazado';

  return (
    <div className="min-h-screen bg-brand-bg text-gray-900">
      <nav className="fixed top-0 w-full bg-white/85 backdrop-blur-md z-50 border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="group flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Volver
          </Link>
          <span className="text-lg font-extrabold tracking-tight text-gray-900" translate="no"><Logo /></span>
        </div>
      </nav>

      <main className="pt-16">
        {/* Qué es */}
        <section className="bg-white border-b border-gray-200 overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 sm:pt-12 md:pt-6 grid md:grid-cols-[1fr_460px] md:gap-8 md:items-center">
            <div className="md:py-8">
              <h1 className="text-[34px] sm:text-5xl md:max-lg:text-4xl font-extrabold leading-[1.05] tracking-tight text-brand-dark max-w-xl">
                Tu catálogo online, con tu marca
              </h1>
              <p className="mt-4 text-[17px] sm:text-lg text-gray-600 leading-relaxed max-w-lg">
                Mostrá tus productos con fotos y precios en un link propio. Tus clientes arman el pedido y te llega todo junto por WhatsApp.
              </p>
              <div className="mt-7 flex flex-col sm:flex-row md:max-lg:flex-col md:max-lg:max-w-[300px] gap-3">
                <a href={pedirPorWhatsApp} target="_blank" rel="noopener noreferrer"
                  className="h-13 min-h-[52px] px-6 md:max-lg:px-3 whitespace-nowrap inline-flex items-center justify-center gap-2.5 rounded-xl bg-brand-strong hover:bg-brand-strong-hover text-brand-dark font-extrabold text-[16px]">
                  <MessageCircle className="w-5 h-5" aria-hidden="true" /> Pedilo por WhatsApp
                </a>
                <Link to="/tienda/demo"
                  className="h-13 min-h-[52px] px-6 md:max-lg:px-3 whitespace-nowrap inline-flex items-center justify-center rounded-xl border-2 border-brand-dark/20 hover:border-brand-dark/45 text-brand-dark font-bold text-[16px]">
                  Ver tienda de ejemplo
                </Link>
              </div>
              <p className="mt-4 text-[15px] text-gray-600 leading-relaxed">
                <b className="text-gray-900">1 mes gratis, después {precio} por mes.</b><br />
                Sin comisiones por venta ni permanencia.
              </p>
            </div>
            {/* La tienda y el pedido que le llega al emprendedor */}
            <div className="relative mt-8 mb-10 md:my-6 mx-auto md:mx-0 w-[300px] sm:w-[360px] md:w-[440px] h-[420px] sm:h-[470px] md:h-[480px]" aria-hidden="true">
              <img src="/catalogo-ejemplo/tienda-vidriera-2.webp" alt="" width={480} height={876}
                className="absolute right-0 top-0 w-[210px] sm:w-[240px] md:w-[262px] h-auto rounded-[22px] md:rounded-[26px] border border-black/5 rotate-2 shadow-[0_18px_34px_rgba(20,24,40,0.16)]" />
              <div className="absolute left-0 bottom-2 w-[230px] sm:w-[250px] md:w-[270px] rounded-2xl overflow-hidden shadow-[0_16px_32px_rgba(20,24,40,0.18)] -rotate-2 bg-[#ECE5DD]">
                <div className="flex items-center gap-2 px-3 py-2 bg-[#075E54] text-white">
                  <span className="w-7 h-7 rounded-full bg-white/20 grid place-items-center text-[11px] font-bold">MD</span>
                  <span className="text-[12.5px] font-semibold leading-tight">Te llega a tu WhatsApp</span>
                </div>
                <div className="p-2.5">
                  <div className="ml-auto max-w-[94%] rounded-xl rounded-tr-sm bg-[#D9FDD3] px-2.5 pt-2 pb-1 text-[11.5px] leading-snug text-[#111B21] shadow-sm">
                    ¡Hola! Quiero hacer este pedido:<br />
                    • 1 × Mate de madera con virola cincelada — $24.500<br />
                    • 2 × Bombilla clásica de acero — $9.000<br />
                    <b>Total: $33.500</b><br />
                    Entrega: Envío a domicilio<br />
                    Nombre: Laura
                    <span className="block text-right text-[10px] text-[#667781] mt-0.5">19:42 ✓✓</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cómo se ve */}
        <section aria-labelledby="como-se-ve" className="max-w-5xl mx-auto px-4 sm:px-6 pt-10">
          <h2 id="como-se-ve" className="text-2xl font-extrabold tracking-tight">Así se ve</h2>
          <p className="mt-1.5 text-gray-600">
            Un ejemplo con una tienda inventada. La tuya lleva tus fotos, tu nombre y tus colores.
          </p>
          <div className="mt-5 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-4 pb-3 sm:grid sm:grid-cols-4 sm:overflow-visible">
            {PANTALLAS.map((p) => (
              <figure key={p.src} className="snap-start shrink-0 w-[62%] sm:w-auto">
                <img src={p.src} alt={p.texto} width={480} height={1040} loading="lazy" className="w-full h-auto rounded-[22px]" />
                <figcaption className="mt-2.5 text-[14px] font-semibold text-gray-800 leading-snug">{p.texto}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Cómo funciona */}
        <section aria-labelledby="como-funciona" className="max-w-5xl mx-auto px-4 sm:px-6 pt-10">
          <h2 id="como-funciona" className="text-2xl font-extrabold tracking-tight">Cómo sigue</h2>
          <ol className="mt-5 grid sm:grid-cols-4 gap-3">
            {[
              ['Nos escribís', 'Por WhatsApp, y nos contás qué vendés.'],
              ['Nos pasás lo tuyo', 'Fotos, precios y colores, por el mismo chat.'],
              ['Armamos tu catálogo', 'Sin costo. Desde ahí lo manejás vos desde el celular.'],
              ['Primer mes gratis', `Después son ${precio} por mes. Pagás del 1 al 10 de cada mes, sin permanencia.`],
            ].map(([t, d], i) => (
              <li key={t} className="bg-white rounded-2xl border border-gray-200 p-4 flex sm:flex-col gap-3">
                <span className="w-8 h-8 shrink-0 rounded-full bg-brand-dark text-white grid place-items-center font-bold text-sm">{i + 1}</span>
                <span>
                  <b className="block text-[15px] text-gray-900">{t}</b>
                  <span className="text-[14px] text-gray-600 leading-snug">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Preguntas */}
        <section aria-labelledby="preguntas" className="max-w-5xl mx-auto px-4 sm:px-6 pt-10">
          <h2 id="preguntas" className="text-2xl font-extrabold tracking-tight">Preguntas</h2>
          <dl className="mt-4 bg-white rounded-2xl border border-gray-200 px-5 sm:px-7 sm:grid sm:grid-cols-2 sm:gap-x-12">
            {PREGUNTAS.map(([p, resp], i) => (
              <div key={p} className={`py-5 border-gray-200 ${i ? 'border-t' : ''} ${i === 1 ? 'sm:border-t-0' : ''}`}>
                <dt className="font-bold text-gray-900">{p}</dt>
                <dd className="mt-1 text-[15px] text-gray-600 leading-relaxed">{resp}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Condiciones */}
        <section id="condiciones" aria-labelledby="cond-titulo" className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 scroll-mt-20">
          <h2 id="cond-titulo" className="text-2xl font-extrabold tracking-tight">Condiciones</h2>
          <div className="mt-4 bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <dl className="grid grid-cols-2 sm:grid-cols-4 divide-gray-200 border-b border-gray-200">
              {[
                ['Mes de prueba', 'Gratis'],
                ['Abono', `${precio} por mes`],
                ['Cuándo se paga', 'Del 1 al 10 de cada mes'],
                ['Sin pago', 'El catálogo se pausa'],
              ].map(([k, v], i) => (
                <div key={k} className={`p-4 ${i % 2 ? 'border-l' : ''} ${i > 1 ? 'border-t sm:border-t-0' : ''} ${i === 2 ? 'sm:border-l' : ''} border-gray-200`}>
                  <dt className="text-[13px] text-gray-500">{k}</dt>
                  <dd className="mt-0.5 font-bold text-gray-900">{v}</dd>
                </div>
              ))}
            </dl>
            <details className="group">
              <summary className="list-none cursor-pointer flex items-center justify-between gap-3 px-4 py-4 font-semibold text-gray-900 hover:bg-gray-50">
                Ver condiciones completas
                <ChevronDown className="w-5 h-5 text-gray-500 group-open:rotate-180 transition-transform" aria-hidden="true" />
              </summary>
              <div className="px-4 pb-5 space-y-5">
                {CONDICIONES.map((c, i) => (
                  <div key={c.titulo}>
                    <h3 className="font-bold text-gray-900">{i + 1}. {c.titulo}</h3>
                    <ul className="mt-1.5 space-y-1.5 text-[15px] text-gray-700 leading-relaxed list-disc pl-5">
                      {c.items.map((t) => <li key={t}>{t}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </details>
            <a href="/catalogo-ejemplo/condiciones.pdf" target="_blank" rel="noopener"
              className="flex items-center gap-2 px-4 py-3.5 border-t border-gray-200 text-[15px] font-semibold text-brand-dark hover:bg-gray-50">
              <FileText className="w-4 h-4" aria-hidden="true" /> Descargar las condiciones en PDF
            </a>
          </div>
        </section>

        {/* Formulario */}
        <section aria-labelledby="form-titulo" className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-16 scroll-mt-20">
          <h2 id="form-titulo" className="text-2xl font-extrabold tracking-tight">Pedí tu catálogo</h2>
          <div className="mt-4 bg-white rounded-2xl border border-gray-200 p-5 sm:p-7">
            {loading ? (
              <div className="h-24 grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
            ) : !user ? (
              <div className="space-y-4">
                <p className="text-gray-700 leading-relaxed max-w-lg">
                  Escribinos y contanos qué vendés. Si tenés una duda, también es por acá.
                </p>
                <a href={pedirPorWhatsApp} target="_blank" rel="noopener noreferrer"
                  className="min-h-[52px] px-6 w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl bg-brand-strong hover:bg-brand-strong-hover text-brand-dark font-extrabold text-[16px]">
                  <MessageCircle className="w-5 h-5" aria-hidden="true" /> Pedilo por WhatsApp
                </a>
                <div className="pt-5 border-t border-gray-200">
                  <p className="text-[15px] text-gray-600 leading-relaxed max-w-lg">
                    ¿Ya hablaste con nosotros? Entrá con Google para completar tus datos. Con esa cuenta después vas a manejar tu catálogo.
                  </p>
                  <button type="button" onClick={signInWithGoogle} disabled={signingIn}
                    className="mt-3 h-11 px-5 inline-flex items-center gap-2 rounded-xl border border-gray-300 hover:bg-gray-50 disabled:opacity-60 text-brand-dark font-bold text-[15px]">
                    {signingIn ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" aria-hidden="true" />}
                    Entrar con Google
                  </button>
                </div>
              </div>
            ) : solicitud === undefined ? (
              <div className="h-24 grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
            ) : enCurso ? (
              <div className="flex gap-4 items-start" role="status">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-lg font-bold text-gray-900">
                    {recienEnviada ? '¡Listo! Recibimos tu solicitud' : `Tu solicitud para ${solicitud.emprendimiento}`}
                  </p>
                  <p className="mt-1 text-gray-700 leading-relaxed">{TEXTO_ESTADO[solicitud.estado]}</p>
                  <p className="mt-2 text-[14px] text-gray-500">Link pedido: tucuoficios.net.ar/tienda/{solicitud.alias}</p>
                  {solicitud.estado === 'activo' && (
                    <Link to="/mi-tienda" className="mt-4 inline-flex h-11 items-center px-5 rounded-xl bg-brand-strong hover:bg-brand-strong-hover text-brand-dark font-extrabold">
                      Ir a mi tienda
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <>
                {solicitud?.estado === 'rechazado' && (
                  <p className="mb-5 text-[14px] text-gray-600">{TEXTO_ESTADO.rechazado}</p>
                )}
                <p className="mb-5 text-[14px] text-gray-500">Entraste como {user.email}.</p>
                <Formulario onListo={() => { setRecienEnviada(true); setSolicitud(undefined); }} />
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
