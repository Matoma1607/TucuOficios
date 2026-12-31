import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, BadgeCheck, Instagram, MapPin, ThumbsUp, Link as LinkIcon, Check, ExternalLink } from 'lucide-react';
import type { Job } from '../types';
import { prettyTitle } from '../lib/text';
import { instagramUrl } from '../lib/instagram';
import Gallery from './Gallery';
import { useToast } from './Toast';
import IconoWhatsApp from './IconoWhatsApp';
import SaveButton from './SaveButton';
import { contar } from '../lib/contador';
import { whatsappLink, shareUrl } from './JobCard';
import BotonTienda from './BotonTienda';
import { Link } from 'react-router-dom';
import { jobPath } from '../lib/slug';
import { iconoRubro } from '../lib/iconosRubro';
import { nombreVisible, etiquetaRubro } from '../types';
import Recomendaciones from './Recomendaciones';

interface JobDetailModalProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function JobDetailModal({ job, isOpen, onClose }: JobDetailModalProps) {
  const [copied, setCopied] = React.useState(false);
  const toast = useToast();

  // Cuenta una vista del perfil cada vez que se abre una publicación
  useEffect(() => {
    if (isOpen && job?.estado === 'aprobado') contar('perfil', job.id);
  }, [isOpen, job?.id, job?.estado]);

  // Cerrar con Esc
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!job) return null;

  const handleCopyLink = async () => {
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
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-detail-title"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="relative w-full max-w-4xl bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col md:flex-row max-h-[92vh] md:h-[min(640px,92vh)]"
          >
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/90 text-gray-500 hover:text-gray-900 hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Fotos */}
            <Gallery
              urls={job.photoUrls}
              alt={`Trabajo de ${job.professionalName}: ${job.title}`}
              className="md:w-1/2 h-80 md:h-auto md:min-h-[480px] flex-none"
            />

            {/* Información */}
            <div className="md:w-1/2 flex flex-col min-h-0">
              <div className="p-6 md:p-8 overflow-y-auto flex-1">
                <JobInfo job={job} titleId="job-detail-title" />
                <Recomendaciones job={job} enVentana />
              </div>

              <div className="p-4 md:p-8 pt-4 md:pt-4 border-t border-gray-100 flex flex-wrap gap-2">
                <BotonTienda job={job} variante="grande" />
                <a
                  href={whatsappLink(job)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => contar('whatsapp', job.id)}
                  aria-label={`Contactar a ${job.professionalName} por WhatsApp`}
                  title="Escribir por WhatsApp"
                  className="flex-1 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-3 transition-colors"
                >
                  <IconoWhatsApp className="w-5 h-5" aria-hidden="true" />
                  Escribir por WhatsApp
                </a>
                {job.estado === 'aprobado' && (
                  <SaveButton jobId={job.id} name={job.professionalName} className="px-3 w-12 rounded-lg border border-gray-200 hover:bg-gray-50" />
                )}
                {job.instagram && (
                  <a
                    href={instagramUrl(job.instagram)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Instagram de ${job.professionalName}`}
                    title={`@${job.instagram}`}
                    className="px-3 hidden sm:inline-flex items-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                )}
                <Link
                  to={jobPath(job)}
                  aria-label="Abrir página del profesional"
                  title="Abrir página"
                  className="px-3 hidden sm:inline-flex items-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
                <button
                  onClick={handleCopyLink}
                  aria-label={copied ? 'Link copiado' : 'Copiar link'}
                  title={copied ? 'Copiado' : 'Copiar link'}
                  className="px-3 inline-flex items-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <LinkIcon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Datos del profesional y del servicio (se usa en el modal y en la página). */
export function JobInfo({ job, titleId }: { job: Job; titleId?: string }) {
  const CategoryIcon = iconoRubro(job.category);

  return (
    <>
      <h2 id={titleId} className="text-2xl font-extrabold text-gray-900 leading-tight text-balance break-words">{nombreVisible(job)}</h2>
      {job.negocio && <p className="mt-0.5 text-sm text-gray-600">a cargo de {job.professionalName}</p>}
      <p className="mt-2 flex items-start gap-1.5 text-gray-700">
        <CategoryIcon className="w-5 h-5 mt-0.5 flex-none" aria-hidden="true" />
        <span>{[job.category, ...(job.extraCategories ?? [])].map(r => etiquetaRubro(r, job)).join(' · ')}</span>
      </p>
      <p className="mt-1 flex items-start gap-1.5 text-gray-700">
        <MapPin className="w-5 h-5 mt-0.5 flex-none" aria-hidden="true" /> {job.zone}
      </p>

      <div className="mt-3 flex flex-wrap gap-2 text-sm empty:hidden">
        {job.recomendaciones > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-medium">
            <ThumbsUp className="w-4 h-4" aria-hidden="true" /> Recomendado por {job.recomendaciones} {job.recomendaciones === 1 ? 'vecino' : 'vecinos'}
          </span>
        )}
        {job.instagram && (
          <a
            href={instagramUrl(job.instagram)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900 transition-colors"
          >
            <Instagram className="w-4 h-4" aria-hidden="true" /> @{job.instagram}
          </a>
        )}
        {job.verificado && (
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-800"
            title="TucuOficios comprobó que el número y el trabajo son reales"
          >
            <BadgeCheck className="w-4 h-4" aria-hidden="true" /> Verificado
          </span>
        )}
        {job.estado !== 'aprobado' && (
          <span
            className={`px-3 py-1 rounded-full font-medium ${
              job.estado === 'pendiente' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {job.estado === 'pendiente' ? 'En revisión' : 'Rechazada'}
          </span>
        )}
      </div>

      <h3 className="mt-6 text-lg font-bold text-gray-900 leading-snug">{prettyTitle(job.title)}</h3>
      <p className="mt-1.5 text-gray-600 leading-relaxed whitespace-pre-wrap">
        {job.description || 'El profesional no agregó una descripción.'}
      </p>
      {job.estado === 'aprobado' && (
        <p className="mt-4 text-sm text-gray-500">Consultar es gratis: hablás directo por WhatsApp, sin intermediarios.</p>
      )}
    </>
  );
}
