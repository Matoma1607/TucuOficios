import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ThumbsUp, X } from 'lucide-react';
import { type Job, nombreVisible } from '../types';
import { pendienteDeRecomendar, marcarPreguntado } from '../lib/contactos';

/** "¿Contrataste a …?" — aparece una sola vez por profesional, días después de escribirle. */
export default function AvisoRecomendar({ jobs }: { jobs: Job[] }) {
  const navigate = useNavigate();
  const [cerrado, setCerrado] = useState(false);
  const job = useMemo(() => {
    const ids = new Set(jobs.filter((j) => j.estado === 'aprobado').map((j) => j.id));
    const id = pendienteDeRecomendar(ids);
    return id ? jobs.find((j) => j.id === id) ?? null : null;
  }, [jobs]);
  if (!job || cerrado) return null;

  const cerrar = () => { marcarPreguntado(job.id); setCerrado(true); };
  const recomendar = () => {
    marcarPreguntado(job.id);
    navigate(job.alias ? `/${job.alias}?recomendar=1` : `/p/${job.id}?recomendar=1`);
  };

  return (
    <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4" role="status">
      <ThumbsUp className="w-5 h-5 mt-0.5 flex-none text-emerald-700" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900">¿Contrataste a {nombreVisible(job)}?</p>
        <p className="text-sm text-gray-600">Contá cómo te fue y ayudá a otros vecinos a elegir.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={recomendar} className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold px-4 py-2">
            Recomendar
          </button>
          <button type="button" onClick={cerrar} className="rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium px-4 py-2">
            No lo contraté
          </button>
        </div>
      </div>
      <button type="button" onClick={cerrar} className="-m-1 p-1 text-gray-400 hover:text-gray-600" aria-label="Cerrar aviso">
        <X className="w-5 h-5" />
      </button>
    </div>
  );
}
