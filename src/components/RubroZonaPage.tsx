import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, MapPin, Plus } from 'lucide-react';
import { nombreVisible, type Job } from '../types';
import { metaRubro } from '../lib/rubrosTextos';
import { fetchJobs } from '../services/jobs';
import { jobPath } from '../lib/slug';
import PedidoWhatsApp from './PedidoWhatsApp';
import AvisoCorte from './AvisoCorte';
import JobCard from './JobCard';
import JobCardSkeleton from './JobCardSkeleton';
import NotFound from './NotFound';
import {
  deRubro, enZona, introRubro, rubroDeSlug, rubrosParecidos, rutaRubro,
  tituloRubro, zonaDeSlug, zonasConGente,
} from '../lib/rubrosZonas';
import Logo from './Logo';

const DEFAULT_TITLE = 'TucuOficios | Profesionales de confianza en Tucumán';

function setMeta(name: string, content: string) {
  let m = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!m) {
    m = document.createElement('meta');
    m.name = name;
    document.head.appendChild(m);
  }
  m.content = content;
}

/** Página para Google: "Plomeros en Yerba Buena" o "Plomeros en Tucumán" */
export default function RubroZonaPage() {
  const { rubro = '', zona = '' } = useParams();
  const navigate = useNavigate();
  const cat = rubroDeSlug(rubro);
  const zonaNombre = zona ? zonaDeSlug(zona) : null;
  const [jobs, setJobs] = useState<Job[] | null>(null);

  useEffect(() => {
    let cancel = false;
    fetchJobs().then((j) => !cancel && setJobs(j)).catch(() => !cancel && setJobs([]));
    return () => { cancel = true; };
  }, []);

  const datos = useMemo(() => {
    if (!cat || !jobs) return null;
    const delRubro = deRubro(jobs, cat.id);
    const zonas = zonasConGente(delRubro);
    if (!zonaNombre) return { lista: delRubro, extra: [] as Job[], zonas, delRubro };
    const { propios, todos } = enZona(delRubro, zonaNombre);
    return { lista: propios, extra: todos, zonas, delRubro };
  }, [cat, jobs, zonaNombre]);

  const titulo = cat ? `${tituloRubro(cat.id)} en ${zonaNombre ?? 'Tucumán'}` : '';

  // Mismo título y descripción que arma el servidor para Google (netlify/edge-functions/rubros.ts)
  useEffect(() => {
    if (!cat) return;
    const nombres = datos ? [...datos.lista, ...datos.extra].map(nombreVisible) : [];
    const meta = metaRubro(titulo, introRubro(cat.id), nombres);
    document.title = meta.title;
    setMeta('description', meta.description);
    return () => { document.title = DEFAULT_TITLE; };
  }, [cat, titulo, datos]);

  // Rubro o zona que no existen, o zona sin nadie publicado: no hay página
  if (!cat || (zona && !zonaNombre)) return <NotFound />;
  if (datos && zonaNombre && datos.lista.length === 0) return <NotFound />;

  const parecidos = jobs ? rubrosParecidos(jobs, cat.id) : [];
  const abrir = (j: Job) => navigate(jobPath(j), { state: { rubro: cat.id } });

  return (
    <div className="min-h-screen bg-brand-bg">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="text-xl font-extrabold tracking-tight text-gray-900" translate="no">
            <Logo />
          </Link>
          <Link to="/" className="text-sm font-semibold text-gray-600 hover:text-gray-900">Ver todo</Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-5 pb-28 sm:pb-16">
        <nav aria-label="Ubicación" className="flex flex-wrap items-center gap-1 text-sm text-gray-500">
          <Link to="/" className="hover:text-gray-900">Inicio</Link>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
          {zonaNombre ? (
            <>
              <Link to={rutaRubro(cat.id)} className="hover:text-gray-900">{cat.label}</Link>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              <span className="text-gray-900 font-medium">{zonaNombre}</span>
            </>
          ) : (
            <span className="text-gray-900 font-medium">{cat.label}</span>
          )}
        </nav>

        <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 text-balance">{titulo}</h1>
        <p className="mt-2 text-base sm:text-lg text-gray-600 max-w-2xl text-pretty">
          {introRubro(cat.id)} Elegí uno y escribile directo por WhatsApp.
        </p>
        {datos && (
          <p className="mt-3 text-sm font-semibold text-gray-700">
            {datos.lista.length === 1 ? '1 publicado' : `${datos.lista.length} publicados`}
            {zonaNombre ? ` en ${zonaNombre}` : ' en Tucumán'}
          </p>
        )}

        {/* Zonas */}
        {datos && datos.zonas.length > 0 && (
          <section aria-label="Buscar por zona" className="mt-4 flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:flex-wrap sm:overflow-visible">
            {!zonaNombre ? null : (
              <Link to={rutaRubro(cat.id)} className="shrink-0 px-3 py-1.5 rounded-full border border-gray-300 bg-white text-sm font-semibold text-gray-700 hover:border-gray-500">
                Todo Tucumán
              </Link>
            )}
            {datos.zonas.map(([z, n]) => (
              <Link
                key={z}
                to={rutaRubro(cat.id, z)}
                aria-current={z === zonaNombre ? 'page' : undefined}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-semibold ${
                  z === zonaNombre ? 'bg-brand-dark border-brand-dark text-white' : 'bg-white border-gray-300 text-gray-700 hover:border-gray-500'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />{z} <span className="opacity-70">{n}</span>
              </Link>
            ))}
          </section>
        )}

        <AvisoCorte rubro={cat.id} />

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-6">
          {!datos
            ? Array.from({ length: 4 }).map((_, i) => <JobCardSkeleton key={i} />)
            : datos.lista.map((j) => (
                <JobCard key={j.id} job={j} rubro={cat.id} isAdmin={false} canManage={false} onClick={() => abrir(j)} />
              ))}
        </div>

        {datos && !zonaNombre && datos.lista.length === 0 && (
          <>
            <p className="mt-6 text-gray-600">Todavía no hay nadie publicado en este rubro.</p>
            <PedidoWhatsApp que={cat.label.toLowerCase()} rubro={cat.id} zona={zonaNombre} />
          </>
        )}

        {datos && datos.extra.length > 0 && (
          <section className="mt-8">
            <h2 className="text-lg font-extrabold text-gray-900">También trabajan en todo Tucumán</h2>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-6">
              {datos.extra.map((j) => (
                <JobCard key={j.id} job={j} rubro={cat.id} isAdmin={false} canManage={false} onClick={() => abrir(j)} />
              ))}
            </div>
          </section>
        )}

        {parecidos.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-extrabold text-gray-900">Otros rubros que te pueden servir</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {parecidos.map((p) => (
                <Link key={p.id} to={rutaRubro(p.id)} className="px-3 py-1.5 rounded-full bg-white border border-gray-300 text-sm font-semibold text-gray-700 hover:border-gray-500">
                  {tituloRubro(p.id)}
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10 rounded-2xl bg-white border border-gray-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">¿Trabajás en {cat.label.toLowerCase()}?</h2>
            <p className="mt-1 text-gray-600">Publicate gratis y que te encuentren los vecinos de tu zona.</p>
          </div>
          <Link to="/?publicar=1" className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-xl bg-brand-strong hover:bg-brand-strong-hover text-white font-semibold">
            <Plus className="w-5 h-5" aria-hidden="true" />Publicar gratis
          </Link>
        </section>
      </main>
    </div>
  );
}
