import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone, MessageSquareQuote, Sparkles } from 'lucide-react';
import { CATEGORIES_CONFIG, type Job, nombreVisible, etiquetaRubro } from '../types';
import { listarPedidos, hace, type Pedido } from '../services/pedidos';
import { ultimaRecomendacion, type UltimaRecomendacion } from '../services/recomendaciones';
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

const label = (id: string | null) => (id ? CATEGORIES_CONFIG.find((c) => c.id === id)?.label ?? id : null);

interface Props {
  jobs: Job[];                       // publicaciones aprobadas
  counts: Record<string, number>;    // gente por rubro
  onSelectCategory: (id: string) => void;
  onOpenJob: (job: Job) => void;
}

/**
 * Bloque del inicio que cambia solo: rubros de temporada, últimos pedidos de vecinos,
 * la última recomendación y los profesionales recién sumados.
 */
export default function NovedadesInicio({ jobs, counts, onSelectCategory, onOpenJob }: Props) {
  const [pedidos, setPedidos] = useState<Pedido[] | null>(null);
  const [reco, setReco] = useState<UltimaRecomendacion | null>(null);

  useEffect(() => {
    listarPedidos().then((p) => setPedidos(p.slice(0, 3))).catch(() => setPedidos([]));
    ultimaRecomendacion().then(setReco).catch(() => setReco(null));
  }, []);

  const mes = new Date().getMonth();
  const temporada = useMemo(() => [...new Set([...(esTemporadaFiestas() ? FIESTAS : []), ...TEMPORADA[mes]])].filter((id) => (counts[id] ?? 0) >= 2).slice(0, 6), [mes, counts]);

  // Los 8 más nuevos (uno por profesional)
  const nuevos = useMemo(() => {
    const vistos = new Set<string>();
    return [...jobs]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((j) => (vistos.has(j.whatsapp) ? false : (vistos.add(j.whatsapp), true)))
      .slice(0, 8);
  }, [jobs]);

  const jobReco = reco ? jobs.find((j) => j.id === reco.jobId) : undefined;

  return (
    <div className="mt-6 sm:mt-10 space-y-5 sm:space-y-8">
      {temporada.length >= 2 && (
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
                  className="flex-none flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border bg-white border-gray-200 text-gray-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 active:bg-orange-50 transition-colors whitespace-nowrap"
                >
                  <Icono className="w-[18px] h-[18px] text-brand-primary" aria-hidden="true" />
                  {label(id)}
                </button>
              );
            })}
          </FilaDesplazable>
        </section>
      )}

      {pedidos && pedidos.length === 0 && (
        <p className="text-sm text-gray-600">
          ¿No encontrás lo que buscás?{' '}
          <Link to="/pedidos" className="font-semibold text-brand-dark hover:underline inline-flex items-center gap-1">
            Dejá tu pedido y te escriben <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </p>
      )}

      {((pedidos && pedidos.length > 0) || (reco && jobReco)) && (
      <div className={`grid gap-3 sm:gap-4 ${pedidos && pedidos.length > 0 && reco && jobReco ? 'md:grid-cols-2' : ''}`}>
        {/* Pedidos de vecinos (solo si hay) */}
        {pedidos && pedidos.length > 0 && (
        <section aria-labelledby="piden" className="rounded-2xl bg-white border border-gray-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="piden" className="inline-flex items-center gap-2 font-bold text-gray-900">
              <Megaphone className="w-4.5 h-4.5 text-[#E8650A]" aria-hidden="true" />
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

        {/* Última recomendación (solo si hay alguna) */}
        {reco && jobReco && (
          <section aria-labelledby="reco" className="rounded-2xl bg-white border border-gray-200 p-4 sm:p-5">
            <h2 id="reco" className="inline-flex items-center gap-2 font-bold text-gray-900">
              <MessageSquareQuote className="w-4.5 h-4.5 text-emerald-600" aria-hidden="true" />
              Recomendado por vecinos
            </h2>
            <button type="button" onClick={() => onOpenJob(jobReco)} className="mt-3 block w-full text-left group">
              <p className="text-gray-900 line-clamp-3 group-hover:underline">“{reco.comentario}”</p>
              <p className="mt-1.5 text-xs text-gray-500">
                {reco.nombre} · {reco.zona} · {hace(reco.createdAt)}
              </p>
              <p className="mt-3 text-sm font-semibold text-brand-dark inline-flex items-center gap-1">
                Ver a {nombreVisible(jobReco)} <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </p>
            </button>
          </section>
        )}
      </div>
      )}

      {nuevos.length > 0 && (
        <section aria-labelledby="nuevos">
          <h2 id="nuevos" className="inline-flex items-center gap-2 text-base sm:text-lg font-bold text-gray-900">
            <Sparkles className="w-4.5 h-4.5 text-[#E8650A]" aria-hidden="true" />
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
