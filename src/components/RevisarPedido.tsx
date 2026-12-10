import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Loader2 } from 'lucide-react';
import Logo from './Logo';
import { verPedidoModerar, moderarPedido, type PedidoModerar } from '../services/pedidos';

/** Página a la que lleva el link de Telegram para aprobar o rechazar un pedido. */
export default function RevisarPedido() {
  const q = new URLSearchParams(location.search);
  const id = q.get('id') || '';
  const token = q.get('t') || '';
  const [reco, setReco] = useState<PedidoModerar | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Revisar pedido | TucuOficios';
    verPedidoModerar(id, token).then(setReco).catch(() => setReco(null));
  }, [id, token]);

  const decidir = async (aprobar: boolean) => {
    setBusy(true); setError('');
    try {
      const estado = await moderarPedido(id, token, aprobar);
      setReco((r) => (r ? { ...r, estado: estado as PedidoModerar['estado'] } : r));
    } catch {
      setError('No se pudo guardar. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-xl mx-auto px-4 h-16 flex items-center">
          <Link to="/" className="text-xl"><Logo /></Link>
        </div>
      </header>
      <main className="max-w-xl mx-auto px-4 py-8">
        {reco === undefined && <div className="h-40 rounded-2xl bg-white animate-pulse" aria-busy="true" />}
        {reco === null && (
          <p className="bg-white rounded-2xl border border-gray-200 p-6 text-gray-700">Este link no es válido.</p>
        )}
        {reco && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <p className="text-sm text-gray-500">Pedido de vecino</p>
            <p className="text-gray-800 leading-relaxed bg-gray-50 rounded-lg p-4">{reco.texto}</p>
            <p className="text-sm text-gray-700">
              <span className="font-semibold text-gray-900">{reco.nombre}</span> · {reco.zona}
              {reco.rubro && <> · {reco.rubro}</>}
            </p>
            <p className="text-sm text-gray-700">
              WhatsApp:{' '}
              <a href={`https://wa.me/${reco.whatsapp}`} target="_blank" rel="noopener noreferrer" className="underline">+{reco.whatsapp}</a>
            </p>
            <p className="text-sm text-gray-600">
              Estado:{' '}
              <strong className={reco.estado === 'aprobado' ? 'text-emerald-700' : reco.estado === 'rechazado' ? 'text-red-700' : 'text-amber-700'}>
                {reco.estado === 'aprobado' ? 'Publicado' : reco.estado === 'rechazado' ? 'Rechazado' : 'Pendiente'}
              </strong>
              {reco.estado === 'aprobado' && <> · {reco.contactos} {reco.contactos === 1 ? 'profesional lo contactó' : 'profesionales lo contactaron'}</>}
            </p>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy || reco.estado === 'aprobado'}
                onClick={() => decidir(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold py-3"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Aprobar
              </button>
              <button
                type="button"
                disabled={busy || reco.estado === 'rechazado'}
                onClick={() => decidir(false)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 font-semibold py-3"
              >
                <X className="w-4 h-4" /> {reco.estado === 'aprobado' ? 'Bajar' : 'Rechazar'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
