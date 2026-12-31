import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Link as LinkIcon, Instagram } from 'lucide-react';
import { instagramUrl } from '../lib/instagram';
import type { Job } from '../types';
import { fetchJob, fetchJobByAlias, fetchJobs } from '../services/jobs';
import { jobPath } from '../lib/slug';
import JobCard, { whatsappLink, shareUrl } from './JobCard';
import IconoWhatsApp from './IconoWhatsApp';
import SaveButton from './SaveButton';
import { deRubro, rutaRubro } from '../lib/rubrosZonas';
import { rotarDelDia } from '../lib/portada';
import BotonTienda from './BotonTienda';
import { JobInfo } from './JobDetailModal';
import Recomendaciones from './Recomendaciones';
import Gallery from './Gallery';
import { contar } from '../lib/contador';
import { useToast } from './Toast';
import { nombreVisible, etiquetaRubro, rubrosDe } from '../types';
import Logo from './Logo';

const DEFAULT_TITLE = 'TucuOficios | Profesionales de confianza en Tucumán';

export default function ProfilePage() {
  const { id = '', slug, alias } = useParams();
  const clave = alias ?? id;
  const navigate = useNavigate();
  const rubroVisto = (useLocation().state as { rubro?: string } | null)?.rubro;
  const [job, setJob] = useState<Job | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading');
  const [copied, setCopied] = useState(false);
  const [otros, setOtros] = useState<Job[]>([]);
  const toast = useToast();
  // Quien venía mirando electricistas ve más electricistas, aunque este también sea pintor
  const rubroOtros = job && rubroVisto && rubrosDe(job).includes(rubroVisto) ? rubroVisto : job?.category ?? '';

  // Otros del mismo rubro, solo para quien viene mirando el sitio. Si abrió el link que le pasó
  // el profesional, no se le muestran otros: ese link es la página de quien lo compartió.
  useEffect(() => {
    setOtros([]);
    const vieneDelSitio = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;
    if (!job || !vieneDelSitio) return;
    let cancel = false;
    fetchJobs()
      .then((js) => {
        if (!cancel) setOtros(rotarDelDia(deRubro(js, rubroOtros).filter((j) => j.id !== job.id && j.whatsapp !== job.whatsapp)).slice(0, 4));
      })
      .catch(() => undefined);
    return () => { cancel = true; };
  }, [job?.id, rubroOtros]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cuenta una vista cuando el perfil terminó de cargar
  useEffect(() => {
    if (status === 'ok' && job?.estado === 'aprobado') contar('perfil', job.id);
  }, [status, job?.id, job?.estado]);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    (alias ? fetchJobByAlias(alias) : fetchJob(id))
      .then(found => {
        if (cancelled) return;
        if (!found) return setStatus('notfound');
        setJob(found);
        setStatus('ok');
        // Lleva siempre a la URL canónica (el link corto si tiene)
        const canonical = jobPath(found);
        const actual = alias ? `/${alias}` : `/p/${id}/${slug ?? ''}`;
        if (actual !== canonical) navigate(canonical + window.location.search, { replace: true });
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => { cancelled = true; };
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (job) document.title = `${nombreVisible(job)} · ${job.title} | TucuOficios`;
    return () => { document.title = DEFAULT_TITLE; };
  }, [job]);

  const copyLink = async () => {
    if (!job) return;
    try {
      await navigator.clipboard.writeText(shareUrl(job));
      toast('Link copiado');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* sin permiso de portapapeles */
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-extrabold tracking-tight text-gray-900" translate="no">
            <Logo />
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-4 h-4" /> Ver todos
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-4 pb-32 md:py-10">
        {status === 'loading' && (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden md:flex animate-pulse" aria-busy="true">
            <div className="md:w-1/2 h-80 md:h-[480px] bg-gray-100" />
            <div className="md:w-1/2 p-8 space-y-4">
              <div className="flex gap-4 items-center">
                <div className="w-14 h-14 rounded-full bg-gray-100" />
                <div className="h-4 w-40 bg-gray-100 rounded" />
              </div>
              <div className="h-7 w-3/4 bg-gray-100 rounded" />
              <div className="h-4 w-full bg-gray-100 rounded" />
              <div className="h-4 w-5/6 bg-gray-100 rounded" />
            </div>
          </div>
        )}

        {(status === 'notfound' || status === 'error') && (
          <div className="py-20 text-center">
            <h1 className="text-2xl font-bold text-gray-900">
              {status === 'notfound' ? 'Esta publicación no está disponible' : 'No pudimos cargar la publicación'}
            </h1>
            <p className="mt-2 text-gray-500">
              {status === 'notfound'
                ? 'Puede que se haya borrado o que todavía esté en revisión.'
                : 'Revisá tu conexión y probá de nuevo.'}
            </p>
            <Link
              to="/"
              className="mt-8 inline-block px-5 py-2.5 rounded-lg bg-brand-strong hover:bg-brand-strong-hover text-white font-semibold"
            >
              Ver todos los profesionales
            </Link>
          </div>
        )}

        {status === 'ok' && job && (
          <article className="bg-white rounded-2xl border border-gray-200 overflow-hidden md:flex">
            <Gallery
              urls={job.photoUrls}
              alt={`Trabajo de ${job.professionalName}: ${job.title}`}
              className="md:w-1/2 h-72 md:h-auto md:min-h-[520px]"
            />
            <div className="md:w-1/2 flex flex-col">
              <div className="p-5 md:p-8 flex-1">
                <JobInfo job={job} titleId="profile-title" />
              </div>
              <div className="p-5 md:p-8 pt-4 md:pt-4 border-t border-gray-100 flex flex-wrap gap-2">
                <BotonTienda job={job} variante="grande" />
                <a
                  href={whatsappLink(job)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => contar('whatsapp', job.id)}
                  className="hidden md:inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-3 px-4 transition-colors"
                >
                  <IconoWhatsApp className="w-5 h-5" aria-hidden="true" />
                  Escribir por WhatsApp
                </a>
                {job.instagram && (
                  <a
                    href={instagramUrl(job.instagram)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Instagram de ${job.professionalName}`}
                    className="flex-1 md:flex-none h-12 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <Instagram className="w-4 h-4" aria-hidden="true" />
                    <span className="md:hidden lg:inline">Instagram</span>
                  </a>
                )}
                <button
                  onClick={copyLink}
                  aria-label={copied ? 'Link copiado' : 'Copiar link'}
                  className="flex-1 md:flex-none h-12 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <LinkIcon className="w-4 h-4" />}
                  <span className="md:hidden">{copied ? 'Copiado' : 'Copiar link'}</span>
                </button>
              </div>
            </div>
          </article>
        )}
        {status === 'ok' && job && <Recomendaciones job={job} />}
        {status === 'ok' && job && otros.length > 0 && (
          <section aria-labelledby="otros-rubro" className="mt-8">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="otros-rubro" className="text-lg font-extrabold text-gray-900">Otras opciones en {etiquetaRubro(rubroOtros, job)}</h2>
              <Link to={rutaRubro(rubroOtros)} className="flex-none text-sm font-semibold text-gray-700 underline underline-offset-2">Ver todos</Link>
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
              {otros.map((j) => (
                <JobCard key={j.id} job={j} rubro={rubroOtros} isAdmin={false} canManage={false} onClick={() => { navigate(jobPath(j), { state: { rubro: rubroOtros } }); window.scrollTo(0, 0); }} />
              ))}
            </div>
          </section>
        )}
        {status === 'ok' && job && (
          <p className="mt-8 text-center text-xs text-gray-500">
            ¿Es tu perfil y querés cambiar algo o que lo quitemos?{' '}
            <a
              href={`https://wa.me/5493813217398?text=${encodeURIComponent(
                `Hola TucuOficios, soy ${job.professionalName}. Quiero cambiar o quitar mi perfil: https://tucuoficios.net.ar${jobPath(job)}`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-gray-700 underline underline-offset-2 hover:text-gray-900"
            >
              Escribinos
            </a>
          </p>
        )}
      </main>

      {/* Celu: el botón de WhatsApp siempre a mano */}
      {status === 'ok' && job && (
        <div className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-gray-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2.5">
          <a
            href={whatsappLink(job)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => contar('whatsapp', job.id)}
            className="flex-1 h-13 min-h-[52px] inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-emerald-700 active:bg-emerald-800 text-white text-[16px] font-bold"
          >
            <IconoWhatsApp className="w-5 h-5" aria-hidden="true" />
            Escribir por WhatsApp
          </a>
          {job.estado === 'aprobado' && (
            <SaveButton jobId={job.id} name={nombreVisible(job)} className="w-[52px] min-h-[52px] !rounded-xl border border-gray-200" />
          )}
        </div>
      )}
    </div>
  );
}
