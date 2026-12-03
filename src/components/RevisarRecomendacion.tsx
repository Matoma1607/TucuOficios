import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Loader2 } from 'lucide-react';
import Logo from './Logo';
import { verParaModerar, moderar, type ParaModerar } from '../services/recomendaciones';

/** Página a la que lleva el link de Telegram para aprobar o rechazar una recomendación. */
export default function RevisarRecomendacion() {
  const q = new URLSearchParams(location.search);
  const id = q.get('id') || '';
  const token = q.get('t') || '';
  const [reco, setReco] = useState<ParaModerar | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Revisar recomendación | TucuOficios';
    verParaModerar(id, token).then(setReco).catch(() => setReco(null));
  }, [id, token]);

  const decidir = async (aprobar: boolean) => {
    setBusy(true); setError('');
    try {
      const estado = await moderar(id, token, aprobar);
      setReco((r) => (r ? { ...r, estado: estado as ParaModerar['estado'] } : r));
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
            <p className="text-sm text-gray-500">Recomendación para</p>
            <h1 className="text-xl font-bold text-gray-900 -mt-3">
              <Link to={`/p/${reco.job_id}`} className="underline underline-offset-4">{reco.profesional}</Link>
            </h1>
            <p className="text-sm">
              <span className="font-semibold text-gray-900">{reco.nombre_mostrado}</span>
              <span className="text-gray-500"> · {reco.zona}</span>
            </p>
            <p className="text-gray-800 leading-relaxed bg-gray-50 rounded-lg p-4">{reco.comentario}</p>
            <p className="text-sm text-gray-600">
              Estado:{' '}
              <strong className={reco.estado === 'aprobada' ? 'text-emerald-700' : reco.estado === 'rechazada' ? 'text-red-700' : 'text-amber-700'}>
                {reco.estado === 'aprobada' ? 'Aprobada' : reco.estado === 'rechazada' ? 'Rechazada' : 'Pendiente'}
              </strong>
            </p>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy || reco.estado === 'aprobada'}
                onClick={() => decidir(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold py-3"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Aprobar
              </button>
              <button
                type="button"
                disabled={busy || reco.estado === 'rechazada'}
                onClick={() => decidir(false)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 font-semibold py-3"
              >
                <X className="w-4 h-4" /> Rechazar
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
