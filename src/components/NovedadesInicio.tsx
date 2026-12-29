import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone, MessageSquareQuote, Sparkles } from 'lucide-react';
import { CATEGORIES_CONFIG, type Job, nombreVisible, etiquetaRubro } from '../types';
import { listarPedidos, hace, type Pedido } from '../services/pedidos';
import { ultimasRecomendaciones, type UltimaRecomendacion } from '../services/recomendaciones';
import FilaDesplazable from './FilaDesplazable';
import { iconoRubro } from '../lib/iconosRubro';
import { esTemporadaFiestas } from '../lib/fiestas';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Rubros que se piden más según la época del año en Tucumán (se muestran solo los que tienen gente publicada)
const TEMPORADA: string[][] = [
  /* ene */ ['Aires', 'Piletas', 'Apoyo Escolar', 'Jardinería', 'Guardería de Mascotas', 'Control de Plagas', 'Fletes y Mudanzas'],
  /* feb */ ['Apoyo Escolar', 'Idiomas', 'Aires', 'Piletas', 'Jardinería', 'Control de Plagas'],
  /* mar */ ['Apoyo Escolar', 'Idiomas', 'Computación', 'Música', 'Entrenamiento Personal', 'Danza'],
  /* abr */ ['Techos', 'Pintura', 'Gasista Matriculado', 'Electricidad', 'Apoyo Escolar'],
  /* may */ ['Gasista Matriculado', 'Techos', 'Electricidad', 'Pintura', 'Mecánica'],
  /* jun */ ['Gasista Matriculado', 'Electricidad', 'Techos', 'Mecánica', 'Apoyo Escolar'],
  /* jul */ ['Gasista Matriculado', 'Apoyo Escolar', 'Electricidad', 'Mecánica', 'Animación'],
  /* ago */ ['Gasista Matriculado', 'Electricidad', 'Pintura', 'Apoyo Escolar'],
  /* sep */ ['Jardinería', 'Pintura', 'Limpieza', 'Fotografía', 'Decoración de Eventos'],
  /* oct */ ['Aires', 'Piletas', 'Jardinería', 'Pintura', 'Control de Plagas', 'Fotografía'],
  /* nov */ ['Aires', 'Piletas', 'Control de Plagas', 'Fotografía', 'Catering', 'Decoración de Eventos'],
  /* dic */ ['Aires', 'Piletas', 'Repostería', 'Catering', 'Fletes y Mudanzas', 'Apoyo Escolar', 'Jardinería', 'Fotografía'],
];

// En las fiestas se suman primero estos rubros
// (preparativos, arreglo personal para las fiestas y regalos)
const FIESTAS = ['Repostería', 'Catering', 'Decoración de Eventos', 'DJ y Sonido', 'Peluquería', 'Belleza y Cosmética', 'Barbería', 'Imprenta y Gráfica', 'Ropa y Accesorios', 'Mates y Accesorios'];

/** "giselle C." → "Giselle C." */
const conMayuscula = (nombre: string) => nombre.replace(/(^|\s)(\p{Ll})/gu, (_, e, l) => e + l.toLocaleUpperCase('es'));

const label = (id: string | null) => (id ? CATEGORIES_CONFIG.find((c) => c.id === id)?.label ?? id : null);

/** Arriba del listado: rubros de temporada y el acceso a dejar un pedido. Es bajito, para no demorar a los profesionales. */
export function RubrosTemporada({ counts, onSelectCategory }: { counts: Record<string, number>; onSelectCategory: (id: string) => void }) {
  const mes = new Date().getMonth();
  const temporada = useMemo(() => [...new Set([...(esTemporadaFiestas() ? FIESTAS : []), ...TEMPORADA[mes]])].filter((id) => (counts[id] ?? 0) >= 2).slice(0, 6), [mes, counts]);

  if (temporada.length < 2) return null;
  return (
    <div className="mt-5 sm:mt-7">
        <section aria-labelledby="temporada">
          <h2 id="temporada" className="text-base sm:text-lg font-bold text-gray-900">
            {esTemporadaFiestas() ? 'Para estos días' : `Para estos días de ${MESES[mes]}`}
          </h2>
          <FilaDesplazable className="mt-2.5 py-0.5">
            {temporada.map((id) => {
              const Icono = iconoRubro(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectCategory(id)}
                  className="flex-none flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border bg-white border-gray-200 text-gray-700 hover:border-gray-400 hover:text-gray-900 active:bg-gray-50 transition-colors whitespace-nowrap"
                >
                  <Icono className="w-[18px] h-[18px] text-brand-primary" aria-hidden="true" />
                  {label(id)}
                </button>
              );
            })}
          </FilaDesplazable>
        </section>
    </div>
  );
}

interface Props {
  jobs: Job[];                       // publicaciones aprobadas
  onOpenJob: (job: Job) => void;
}

/**
 * Debajo del listado: últimos pedidos de vecinos, las últimas recomendaciones y los profesionales recién sumados.
 */
export default function NovedadesInicio({ jobs, onOpenJob }: Props) {
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [recos, setRecos] = useState<UltimaRecomendacion[]>([]);

  useEffect(() => {
    listarPedidos().then((p) => setPedidos(p.slice(0, 3))).catch(() => setPedidos([]));
    ultimasRecomendaciones().then(setRecos).catch(() => setRecos([]));
  }, []);

  // Los 8 más nuevos (uno por profesional)
  const nuevos = useMemo(() => {
    const vistos = new Set<string>();
    return [...jobs]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((j) => (vistos.has(j.whatsapp) ? false : (vistos.add(j.whatsapp), true)))
      .slice(0, 8);
  }, [jobs]);

  // La recomendación más nueva de cada profesional publicado (hasta 8)
  const tarjetasReco = useMemo(() => {
    const vistos = new Set<string>();
    const out: { r: UltimaRecomendacion; job: Job }[] = [];
    for (const r of recos) {
      const job = jobs.find((j) => j.id === r.jobId);
      if (!job || vistos.has(job.whatsapp)) continue;
      vistos.add(job.whatsapp);
      out.push({ r, job });
      if (out.length === 8) break;
    }
    return out;
  }, [recos, jobs]);

  return (
    <div className="mt-10 sm:mt-14 space-y-6 sm:space-y-10">
      {pedidos && pedidos.length === 0 && (
        <p className="text-sm text-gray-600">
          ¿No encontrás lo que buscás?{' '}
          <Link to="/pedidos" className="font-semibold text-brand-dark hover:underline inline-flex items-center gap-1">
            Dejá tu pedido y te escriben <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </p>
      )}

      {tarjetasReco.length > 0 && (
        <section aria-labelledby="reco">
          <h2 id="reco" className="inline-flex items-center gap-2 text-base sm:text-lg font-bold text-gray-900">
            <MessageSquareQuote className="w-4.5 h-4.5 text-emerald-600" aria-hidden="true" />
            Recomendado por vecinos
          </h2>
          <FilaDesplazable className="mt-2.5 pb-1">
            {tarjetasReco.map(({ r, job }) => (
              <button
                key={r.id ?? `${r.jobId}-${r.createdAt}`}
                type="button"
                onClick={() => onOpenJob(job)}
                className="flex-none w-[272px] sm:w-[300px] rounded-2xl bg-white border border-gray-200 p-4 text-left flex flex-col hover:border-gray-400 transition-colors"
              >
                <p className="text-[15px] leading-snug text-gray-900 line-clamp-4">“{r.comentario}”</p>
                <p className="mt-2 text-xs text-gray-500">{conMayuscula(r.nombre)} · {r.zona} · {hace(r.createdAt)}</p>
                <span className="mt-auto pt-3">
                  <span className="flex items-center gap-2.5 border-t border-gray-100 pt-3">
                    {job.thumbUrl || job.imageUrl ? (
                      <img src={job.thumbUrl || job.imageUrl} alt="" loading="lazy" className="flex-none w-9 h-9 rounded-full object-cover bg-gray-100" />
                    ) : (
                      <span className="flex-none w-9 h-9 rounded-full bg-gray-100" aria-hidden="true" />
                    )}
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-brand-dark truncate">{nombreVisible(job)}</span>
                      <span className="block text-xs text-gray-500 truncate">{etiquetaRubro(job.category, job)}</span>
                    </span>
                  </span>
                </span>
              </button>
            ))}
          </FilaDesplazable>
        </section>
      )}

      {/* Pedidos de vecinos (solo si hay) */}
      {pedidos && pedidos.length > 0 && (
        <section aria-labelledby="piden" className="rounded-2xl bg-white border border-gray-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="piden" className="inline-flex items-center gap-2 font-bold text-gray-900">
              <Megaphone className="w-4.5 h-4.5 text-[#F04C06]" aria-hidden="true" />
              Pedidos de vecinos
            </h2>
            <Link to="/pedidos" className="flex-none whitespace-nowrap text-sm font-semibold text-brand-dark hover:underline inline-flex items-center gap-1">
              Ver todos <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-gray-100">
            {pedidos.map((p) => (
              <li key={p.id} className="py-2.5">
                <Link to="/pedidos" className="block group">
                  <p className="text-sm text-gray-900 line-clamp-2 group-hover:underline">“{p.texto}”</p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {p.nombre} · {p.zona}{p.rubro ? ` · ${label(p.rubro)}` : ''} · {hace(p.createdAt)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {nuevos.length > 0 && (
        <section aria-labelledby="nuevos">
          <h2 id="nuevos" className="inline-flex items-center gap-2 text-base sm:text-lg font-bold text-gray-900">
            <Sparkles className="w-4.5 h-4.5 text-[#F04C06]" aria-hidden="true" />
            Nuevos en TucuOficios
          </h2>
          <FilaDesplazable className="mt-2.5 pb-1">
            {nuevos.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => onOpenJob(j)}
                className="flex-none w-32 sm:w-48 rounded-xl bg-white border border-gray-200 overflow-hidden text-left hover:border-gray-400 transition-colors"
              >
                <img src={j.thumbUrl || j.imageUrl} alt="" loading="lazy" className="w-full h-20 sm:h-28 object-cover bg-gray-100" />
                <div className="p-2 sm:p-2.5">
                  <p className="text-[13px] sm:text-sm font-semibold text-gray-900 truncate">{nombreVisible(j)}</p>
                  <p className="text-xs text-gray-500 truncate">{etiquetaRubro(j.category, j)} · {j.zone}</p>
                  <p className="mt-0.5 text-[11px] text-gray-400">{hace(j.createdAt).replace('hace', 'Hace')}</p>
                </div>
              </button>
            ))}
          </FilaDesplazable>
        </section>
      )}
    </div>
  );
}
