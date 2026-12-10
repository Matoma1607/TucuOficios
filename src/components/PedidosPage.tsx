import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin, MessageCircle, Megaphone, Loader2, Wrench } from 'lucide-react';
import Logo from './Logo';
import PedidoModal from './PedidoModal';
import { useAuth } from '../hooks/useAuth';
import { CATEGORIES_CONFIG } from '../types';
import { listarPedidos, contactoPedido, hace, type Pedido } from '../services/pedidos';

const etiquetaRubro = (id: string | null) => (id ? CATEGORIES_CONFIG.find((c) => c.id === id)?.label ?? id : null);

function Tarjeta({ p, logueado, onEntrar }: { p: Pedido; logueado: boolean; onEntrar: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const rubro = etiquetaRubro(p.rubro);

  const escribir = async () => {
    if (!logueado) return onEntrar();
    // La ventana se abre en el mismo toque (si no, el navegador la bloquea) y después se le pone el link
    const ventana = window.open('', '_blank');
    setBusy(true); setError('');
    try {
      const wa = await contactoPedido(p.id);
      const msg = `Hola ${p.nombre}, vi tu pedido en TucuOficios: "${p.texto}". Te puedo ayudar.`;
      const url = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
      if (ventana) ventana.location.href = url; else window.location.href = url;
    } catch (e) {
      ventana?.close();
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
      <p className="text-gray-900 leading-relaxed">{p.texto}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-gray-600">
        {rubro && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 text-orange-800 px-2.5 py-0.5 font-medium">
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" /> {rubro}
          </span>
        )}
        <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {p.zona}</span>
        <span className="text-gray-500">{p.nombre} · {hace(p.createdAt)}</span>
      </div>
      <button
        type="button"
        onClick={escribir}
        disabled={busy}
        className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" aria-hidden="true" />}
        {logueado ? 'Escribirle por WhatsApp' : 'Entrá para escribirle'}
      </button>
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
    </li>
  );
}

/** Pedidos de vecinos: lo que necesitan, para que los profesionales les escriban. */
export default function PedidosPage() {
  const { user, signInWithGoogle } = useAuth();
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [error, setError] = useState(false);
  const [form, setForm] = useState(false);

  useEffect(() => {
    document.title = 'Pedidos de vecinos | TucuOficios';
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      'Vecinos de Tucumán que buscan a alguien de oficio. Si sos profesional, escribiles directo por WhatsApp. Si necesitás algo, dejá tu pedido gratis.'
    );
    listarPedidos().then(setPedidos).catch(() => setError(true));
  }, []);

  return (
    <div className="min-h-screen bg-brand-bg text-gray-900">
      <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="group flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Volver
          </Link>
          <span className="text-lg font-extrabold tracking-tight text-gray-900" translate="no"><Logo /></span>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-16">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight">Pedidos de vecinos</h1>
          <p className="text-gray-600 leading-relaxed max-w-xl">
            Gente de Tucumán que necesita a alguien de oficio. Si sos profesional y podés ayudar, escribile directo por WhatsApp.
          </p>
          <button
            type="button"
            onClick={() => setForm(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-dark text-white font-semibold px-4 py-2.5 hover:opacity-95"
          >
            <Megaphone className="w-4 h-4" aria-hidden="true" /> ¿Necesitás algo? Dejá tu pedido
          </button>
        </header>

        {!user && pedidos && pedidos.length > 0 && (
          <p className="mt-6 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg px-4 py-3">
            Para cuidar a los vecinos, el WhatsApp de cada pedido solo se ve con una cuenta.{' '}
            <button type="button" onClick={signInWithGoogle} className="font-semibold text-gray-900 underline">Entrá con Google</button>.
          </p>
        )}

        <section className="mt-6" aria-live="polite">
          {pedidos === null && !error && (
            <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-32 rounded-xl bg-white animate-pulse" />)}</div>
          )}
          {error && <p className="text-gray-600">No pudimos cargar los pedidos. Probá de nuevo en un rato.</p>}
          {pedidos && pedidos.length === 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
              <p className="font-semibold text-gray-900">Todavía no hay pedidos</p>
              <p className="mt-1 text-gray-600">Si necesitás a alguien de oficio, dejá el primero y los profesionales te escriben.</p>
            </div>
          )}
          {pedidos && pedidos.length > 0 && (
            <ul className="space-y-3">
              {pedidos.map((p) => <Tarjeta key={p.id} p={p} logueado={!!user} onEntrar={signInWithGoogle} />)}
            </ul>
          )}
        </section>

        <p className="mt-8 text-xs text-gray-500 leading-relaxed">
          Cada pedido se revisa antes de publicarse y se ve durante 7 días. TucuOficios no interviene en los acuerdos ni en los pagos.
        </p>
      </main>

      {form && <PedidoModal onClose={() => { setForm(false); }} />}
    </div>
  );
}
