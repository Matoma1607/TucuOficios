import { useEffect, useState, type FormEvent } from 'react';
import { ThumbsUp, Flag, X, Loader2, CheckCircle2, CornerDownRight } from 'lucide-react';
import type { Job } from '../types';
import { nombreVisible } from '../types';
import { ZONAS_LISTA } from '../lib/rubrosZonas';
import { useAuth } from '../hooks/useAuth';
import { fetchRecomendaciones, recomendar, responder, nombreCorto, type Recomendacion } from '../services/recomendaciones';

const WA_OFICIAL = '5493813217398';
const QUIERE_RECOMENDAR = 'tucu_recomendar';
const MAX = 280;

function hace(fecha: string): string {
  const dias = Math.floor((Date.now() - new Date(fecha).getTime()) / 86400000);
  if (dias < 1) return 'hoy';
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} días`;
  if (dias < 30) return `hace ${Math.floor(dias / 7)} ${Math.floor(dias / 7) === 1 ? 'semana' : 'semanas'}`;
  if (dias < 365) return `hace ${Math.floor(dias / 30)} ${Math.floor(dias / 30) === 1 ? 'mes' : 'meses'}`;
  return 'hace más de un año';
}

export default function Recomendaciones({ job, enVentana = false }: { job: Job; enVentana?: boolean }) {
  const { user, signInWithGoogle } = useAuth();
  const [lista, setLista] = useState<Recomendacion[] | null>(null);
  const [abierto, setAbierto] = useState(false);
  const esDuenio = !!user && user.id === job.ownerId;

  useEffect(() => {
    let cancel = false;
    fetchRecomendaciones(job.id).then((r) => !cancel && setLista(r)).catch(() => !cancel && setLista([]));
    return () => { cancel = true; };
  }, [job.id]);

  // Si fue a Google a iniciar sesión para recomendar, al volver se abre la ventana sola
  useEffect(() => {
    if (user && !esDuenio && sessionStorage.getItem(QUIERE_RECOMENDAR) === job.id) {
      sessionStorage.removeItem(QUIERE_RECOMENDAR);
      setAbierto(true);
    }
  }, [user, esDuenio, job.id]);

  // Viene del link "Pedir recomendación" o del aviso "¿Contrataste a…?"
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get('recomendar') !== '1' || esDuenio) return;
    history.replaceState(null, '', location.pathname);
    if (user) setAbierto(true);
    else {
      sessionStorage.setItem(QUIERE_RECOMENDAR, job.id);
      setTimeout(() => document.getElementById('reco-titulo')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 600);
    }
  }, [user, esDuenio, job.id]);

  const empezar = () => {
    if (user) return setAbierto(true);
    // Desde la ventana del listado: pasa al perfil, así al volver de Google se abre ahí
    if (enVentana) {
      location.assign(`${job.alias ? `/${job.alias}` : `/p/${job.id}`}?recomendar=1`);
      return;
    }
    sessionStorage.setItem(QUIERE_RECOMENDAR, job.id);
    signInWithGoogle();
  };

  const reportar = (r: Recomendacion) =>
    `https://wa.me/${WA_OFICIAL}?text=${encodeURIComponent(
      `Hola TucuOficios, quiero reportar una recomendación de ${r.nombre} en la publicación de ${nombreVisible(job)} (${location.origin}/p/${job.id}).`
    )}`;

  const total = lista?.length ?? job.recomendaciones;

  // Sin recomendaciones: solo una línea chica (un bloque vacío en cada perfil desanima)
  if (total === 0 && !(lista === null && job.recomendaciones > 0)) {
    if (lista === null) return null;
    return (
      <div className={enVentana ? 'mt-6' : 'mt-6 bg-white rounded-2xl border border-gray-200 px-6 py-4 md:px-8'}>
        {esDuenio ? (
          <p className="text-sm text-gray-500">
            Todavía no tenés recomendaciones. Pedile una a tu último cliente desde «Pedir recomendación» en Mis publicaciones.
          </p>
        ) : (
          <button type="button" onClick={empezar} className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline">
            <ThumbsUp className="w-4 h-4" aria-hidden="true" />
            ¿Lo contrataste? Recomendalo
          </button>
        )}
        {abierto && user && (
          <RecomendarModal job={job} nombre={nombreCorto(user.user_metadata?.full_name || user.user_metadata?.name)} onClose={() => setAbierto(false)} />
        )}
        <span id="reco-titulo" className="sr-only">Recomendaciones</span>
      </div>
    );
  }

  return (
    <section className={enVentana ? 'mt-8 pt-6 border-t border-gray-100' : 'mt-6 bg-white rounded-2xl border border-gray-200 p-6 md:p-8'} aria-labelledby="reco-titulo">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="reco-titulo" className="text-lg font-bold text-gray-900">Recomendaciones</h2>
          <p className="text-sm text-gray-500">
            {total > 0
              ? `${total} ${total === 1 ? 'vecino recomienda esta publicación' : 'vecinos recomiendan esta publicación'}`
              : 'Todavía no tiene recomendaciones.'}
          </p>
        </div>
        {!esDuenio && (
          <button
            type="button"
            onClick={empezar}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-700 text-emerald-800 hover:bg-emerald-50 font-semibold px-4 py-2.5 text-sm"
          >
            <ThumbsUp className="w-4 h-4" aria-hidden="true" />
            Recomendar
          </button>
        )}
      </div>

      {lista === null && <div className="mt-6 h-20 rounded-xl bg-gray-50 animate-pulse" aria-busy="true" />}

      {lista && lista.length > 0 && (
        <ul className="mt-6 divide-y divide-gray-100">
          {lista.map((r) => (
            <li key={r.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm">
                  <span className="font-semibold text-gray-900">{r.nombre}</span>
                  <span className="text-gray-500"> · {r.zona} · {hace(r.createdAt)}</span>
                </p>
                <a
                  href={reportar(r)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-none text-gray-400 hover:text-gray-600"
                  aria-label={`Reportar la recomendación de ${r.nombre}`}
                  title="Reportar"
                >
                  <Flag className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
              <p className="mt-1.5 text-gray-700 leading-relaxed">{r.comentario}</p>
              {!r.respuesta && esDuenio && (
                <Responder
                  id={r.id}
                  onListo={(texto) => setLista((l) => l && l.map((x) => (x.id === r.id ? { ...x, respuesta: texto } : x)))}
                />
              )}
              {r.respuesta && (
                <p className="mt-3 flex gap-2 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2.5">
                  <CornerDownRight className="w-4 h-4 mt-0.5 flex-none text-gray-400" aria-hidden="true" />
                  <span>
                    <span className="font-semibold text-gray-900">{job.professionalName.split(' ')[0]}:</span> {r.respuesta}
                  </span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {abierto && user && (
        <RecomendarModal
          job={job}
          nombre={nombreCorto(user.user_metadata?.full_name || user.user_metadata?.name)}
          onClose={() => setAbierto(false)}
        />
      )}
    </section>
  );
}

function Responder({ id, onListo }: { id: string; onListo: (texto: string) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!abierto)
    return (
      <button type="button" onClick={() => setAbierto(true)} className="mt-2 text-sm font-medium text-emerald-800 hover:underline">
        Responder
      </button>
    );
  const enviar = async () => {
    setBusy(true); setError('');
    try { await responder(id, texto); onListo(texto.trim()); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return (
    <div className="mt-3 space-y-2">
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value.slice(0, MAX))}
        rows={2}
        placeholder="Ej.: ¡Gracias! Cualquier cosa me escribís."
        aria-label="Tu respuesta"
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
      {error && <p className="text-xs text-red-700" role="alert">{error}</p>}
      <div className="flex gap-2">
        <button type="button" disabled={busy || texto.trim().length < 2} onClick={enviar}
          className="rounded-lg bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-500 text-white text-sm font-semibold px-4 py-2">
          Publicar respuesta
        </button>
        <button type="button" onClick={() => setAbierto(false)} className="text-sm text-gray-600 px-2">Cancelar</button>
      </div>
      <p className="text-xs text-gray-500">Se publica al toque y se puede responder una sola vez.</p>
    </div>
  );
}

function RecomendarModal({ job, nombre, onClose }: { job: Job; nombre: string; onClose: () => void }) {
  const [contrato, setContrato] = useState(false);
  const [zona, setZona] = useState('');
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState<'form' | 'enviando' | 'listo'>('form');
  const [error, setError] = useState('');
  const valido = contrato && zona && texto.trim().length >= 10;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!valido) return;
    setEstado('enviando');
    setError('');
    try {
      await recomendar(job.id, texto, zona);
      setEstado('listo');
    } catch (err) {
      setError((err as Error).message);
      setEstado('form');
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reco-modal-titulo"
        className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-6 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="reco-modal-titulo" className="text-lg font-bold text-gray-900">
            {estado === 'listo' ? '¡Gracias!' : `Recomendar a ${nombreVisible(job)}`}
          </h2>
          <button type="button" onClick={onClose} className="-m-2 p-2 text-gray-400 hover:text-gray-600" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        {estado === 'listo' ? (
          <div className="mt-4 space-y-4">
            <p className="flex gap-2 text-gray-700">
              <CheckCircle2 className="w-5 h-5 mt-0.5 flex-none text-emerald-600" aria-hidden="true" />
              Recibimos tu recomendación. La revisamos y en poco tiempo aparece en la publicación.
            </p>
            <button type="button" onClick={onClose} className="w-full rounded-lg bg-brand-dark text-white font-semibold py-3">
              Listo
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="mt-5 space-y-5">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={contrato}
                onChange={(e) => setContrato(e.target.checked)}
                className="mt-1 w-5 h-5 accent-emerald-700"
              />
              <span className="text-gray-800">Lo contraté y quiero recomendarlo</span>
            </label>

            <div>
              <label htmlFor="reco-texto" className="block text-sm font-medium text-gray-700">¿Cómo te fue?</label>
              <textarea
                id="reco-texto"
                value={texto}
                onChange={(e) => setTexto(e.target.value.slice(0, MAX))}
                rows={4}
                placeholder="Ej.: Vino el mismo día, me arregló la pérdida y dejó todo limpio."
                className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <p className="mt-1 text-right text-xs text-gray-400">{texto.length}/{MAX}</p>
            </div>

            <div>
              <label htmlFor="reco-zona" className="block text-sm font-medium text-gray-700">¿En qué zona fue el trabajo?</label>
              <select
                id="reco-zona"
                value={zona}
                onChange={(e) => setZona(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">Elegí una zona</option>
                {ZONAS_LISTA.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </select>
            </div>

            <p className="text-xs text-gray-500 leading-relaxed">
              Se va a publicar como <strong className="text-gray-700">{nombre}</strong>, con la zona y la fecha. La revisamos antes de
              publicarla. Si después querés borrarla, escribinos.
            </p>

            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}

            <button
              type="submit"
              disabled={!valido || estado === 'enviando'}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-gray-200 disabled:text-gray-500 text-white font-semibold py-3"
            >
              {estado === 'enviando' && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              Enviar recomendación
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
