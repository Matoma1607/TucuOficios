import React, { useState, Suspense } from 'react';
import { lazyConReintento } from '../lib/lazyConReintento';
import { motion, AnimatePresence } from 'motion/react';
import { BadgeCheck, Instagram, MapPin, Trash2, Pencil, Share2, Check, Megaphone, AlertCircle, MessageCircle, X, Loader2, QrCode, Image as ImageIcon, Handshake, ThumbsUp, Eye, BarChart3 } from 'lucide-react';
import { mensajeResumen, type Numeros } from '../lib/misNumeros';
import { Job, CATEGORIES_CONFIG, sectionOf, rubrosDe } from '../types';
import { instagramUrl } from '../lib/instagram';
import { channelText } from '../lib/channel';
import { deleteJob, setJobStatus } from '../services/jobs';
import Avatar from './Avatar';
import { useToast } from './Toast';
import { jobPath } from '../lib/slug';
import IconoWhatsApp from './IconoWhatsApp';
import BotonTienda from './BotonTienda';
import SaveButton from './SaveButton';
import { contar } from '../lib/contador';
import { iconoRubro } from '../lib/iconosRubro';
import { nombreVisible, etiquetaRubro } from '../types';

const QrModal = lazyConReintento(() => import('./QrModal'));
const EntregarModal = lazyConReintento(() => import('./EntregarModal'));

interface JobCardProps {
  job: Job;
  isAdmin: boolean;      // muestra herramientas de admin (copiar para canal)
  canManage: boolean;    // dueño o admin: editar / borrar
  /** la publicación es de la cuenta que mira (el admin puede entregar las que creó él) */
  esMia?: boolean;
  onEdit?: (job: Job) => void;
  onDeleted?: (id: string) => void;
  onStatusChanged?: (id: string, estado: Job['estado']) => void;
  onClick?: () => void;
  /** Rubro a mostrar (cuando se filtra por uno de sus rubros extra) */
  rubro?: string;
  /** Números de la publicación (solo en "Mis publicaciones") */
  numeros?: Numeros;
  /** Números de los últimos 30 días para el resumen que manda el admin */
  resumen?: Pick<Numeros, 'vistas' | 'contactos'>;
  /** Fila siguiente del listado: se ve desvanecida y no se puede tocar hasta "Ver más" */
  asomada?: 'primera' | 'segunda';
}

// En el celu asoman dos tarjetas y el desvanecido sigue de una a la otra; en pantallas grandes, una fila entera
const DESVANECIDA = {
  primera: '[mask-image:linear-gradient(to_bottom,rgb(0_0_0/0.85),rgb(0_0_0/0.35))] sm:[mask-image:linear-gradient(to_bottom,rgb(0_0_0/0.8),transparent_60%)]',
  segunda: '[mask-image:linear-gradient(to_bottom,rgb(0_0_0/0.3),transparent_80%)] sm:[mask-image:linear-gradient(to_bottom,rgb(0_0_0/0.8),transparent_60%)]',
};

/** Nombres todo juntos ("Electricidad.tejeda"): si no entran, se cortan después del punto y no en cualquier letra */
const conCortes = (nombre: string) =>
  nombre.replace(/([a-záéíóúñ0-9][._@/-])(?=[a-záéíóúñ0-9])/gi, '$1\n').split('\n').flatMap((parte, i) => (i ? [<wbr key={i} />, parte] : [parte]));

export function whatsappLink(job: Job) {
  return `https://wa.me/${job.whatsapp}?text=${encodeURIComponent(
    `Hola ${job.professionalName}, vi tu publicación "${job.title}" en TucuOficios y me gustaría consultarte.`
  )}`;
}

export function shareUrl(job: Job) {
  return `${window.location.origin}${jobPath(job)}`;
}

function pedirRecomendacionLink(job: Job) {
  const link = `https://tucuoficios.net.ar/${job.alias ? job.alias : `p/${job.id}`}?recomendar=1`;
  const texto = `¡Hola! Gracias por elegirme 🙌 Si te gustó el trabajo, ¿me dejás una recomendación en TucuOficios? Me ayuda un montón: ${link}`;
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

// Mensaje neutro para avisar un rechazo; la regla está publicada en Términos
function mensajeRechazo(job: Job): string {
  const nombre = (job.professionalName || '').split(' ')[0];
  return `Hola${nombre ? ' ' + nombre : ''}, ¿cómo estás? Te escribo de TucuOficios por tu publicación "${job.title}". No la pudimos aprobar porque este tipo de servicio no está dentro de lo que publicamos en el sitio (lo explicamos en https://tucuoficios.net.ar/terminos#que-no-se-puede-publicar). Si ofrecés otro servicio, podés publicarlo sin problema. ¡Gracias!`;
}

export default function JobCard({ job, isAdmin, canManage, esMia, onEdit, onDeleted, onStatusChanged, onClick, rubro, numeros, resumen, asomada }: JobCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [copiedChannel, setCopiedChannel] = useState(false);
  const [compartir, setCompartir] = useState<null | 'qr' | 'historia'>(null);
  const [entregar, setEntregar] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [cardFailed, setCardFailed] = useState(false);
  const toast = useToast();
  const [statusBusy, setStatusBusy] = useState<Job['estado'] | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const changeStatus = async (e: React.MouseEvent, estado: Job['estado']) => {
    e.stopPropagation();
    setStatusBusy(estado);
    setStatusError(null);
    try {
      await setJobStatus(job.id, estado);
      onStatusChanged?.(job.id, estado);
      toast(estado === 'aprobado' ? 'Publicación aprobada' : 'Publicación rechazada');
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'No se pudo actualizar.');
    } finally {
      setStatusBusy(null);
    }
  };

  // Si se filtró por uno de sus rubros extra, se muestra ese; si no, el principal
  const rubroVisible = rubro && rubrosDe(job).includes(rubro) ? rubro : job.category;
  const categoryInfo = CATEGORIES_CONFIG.find(c => c.id === rubroVisible);
  const CategoryIcon = iconoRubro(rubroVisible);
  // En el listado se muestra el oficio (siempre prolijo); el título libre va en el perfil.
  const categoryLabel = etiquetaRubro(rubroVisible, job);
  const otrosRubros = rubrosDe(job).length - 1;
  const masRubros = otrosRubros > 0 ? ` · +${otrosRubros} ${otrosRubros === 1 ? 'rubro' : 'rubros'}` : '';
  const section = sectionOf(rubroVisible);
  const hasImage = !!job.imageUrl && !imgError;
  const statusBadge = job.estado !== 'aprobado' ? (
    <span
      className={`ml-1 flex-none text-[11px] font-medium px-2 py-0.5 rounded-full ${
        job.estado === 'pendiente' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
      }`}
    >
      {job.estado === 'pendiente' ? 'En revisión' : 'Rechazada'}
    </span>
  ) : null;

  const stop = (e: React.MouseEvent) => e.stopPropagation();

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = shareUrl(job);
    if (navigator.share) {
      try {
        await navigator.share({ title: `${job.title} · TucuOficios`, url });
      } catch {
        /* el usuario canceló */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copiado');
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch {
      /* sin permiso de portapapeles */
    }
  };

  const handleCopyForChannel = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = channelText(job, shareUrl(job));
    try {
      await navigator.clipboard.writeText(text);
      toast('Texto para el canal copiado');
      setCopiedChannel(true);
      setTimeout(() => setCopiedChannel(false), 2500);
    } catch {
      /* sin permiso de portapapeles */
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteJob(job);
      setShowConfirm(false);
      onDeleted?.(job.id);
      toast('Publicación borrada');
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'No se pudo borrar.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      onClick={onClick}
      inert={!!asomada}
      tabIndex={0}
      aria-label={`Ver la publicación de ${nombreVisible(job)}`}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick?.();
        }
      }}
      className={`${asomada ? DESVANECIDA[asomada] : ''} group relative flex flex-col bg-white/60 rounded-xl border border-white/75 shadow-[0_6px_24px_rgb(16_24_40/0.08)] p-3 sm:p-0 sm:overflow-hidden cursor-pointer transition-[background-color,box-shadow,border-color] duration-200 hover:bg-white/75 sm:hover:bg-white sm:hover:border-gray-300 sm:hover:shadow-[0_10px_30px_rgb(16_24_40/0.14)]`}
    >
      {/* Confirmación de borrado */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={stop}
            className="absolute inset-0 z-20 bg-white/95 rounded-2xl flex flex-col items-center justify-center p-6 text-center"
          >
            <AlertCircle className="w-9 h-9 text-red-500 mb-3" />
            <h4 className="text-base font-semibold text-gray-900 mb-1">¿Borrar esta publicación?</h4>
            <p className="text-sm text-gray-500 mb-4">No se puede deshacer.</p>
            {deleteError && <p className="text-xs font-medium text-red-600 mb-3">{deleteError}</p>}
            <div className="flex gap-2 w-full">
              <button
                onClick={(e) => { e.stopPropagation(); setShowConfirm(false); }}
                className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting ? 'Borrando…' : 'Borrar'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Celular: fila compacta (varios profesionales por pantalla) */}
      <div className="flex items-center gap-3 sm:hidden">
        <div
          className="relative w-16 h-16 flex-none rounded-lg overflow-hidden flex items-center justify-center bg-gray-100"
          style={hasImage ? undefined : { backgroundColor: section.tint }}
        >
          {hasImage ? (
            <img
              src={thumbFailed ? job.imageUrl : job.thumbUrl || job.imageUrl}
              alt=""
              loading="lazy"
              width={64}
              height={64}
              onError={() => (thumbFailed ? setImgError(true) : setThumbFailed(true))}
              className="w-full h-full object-cover"
            />
          ) : (
            <CategoryIcon className="w-6 h-6" style={{ color: section.ink }} aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-start gap-1 font-semibold leading-snug text-gray-900 min-w-0">
            <span className="line-clamp-2 break-words">{conCortes(nombreVisible(job))}</span>
            {job.verificado && <BadgeCheck className="w-4 h-4 mt-0.5 flex-none text-sky-600" aria-label="Verificado" />}
          </p>
          <p className="text-sm text-gray-600 truncate">{categoryLabel}{masRubros && <span className="text-gray-500">{masRubros}</span>}</p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500 min-w-0">
            <MapPin className="w-3.5 h-3.5 flex-none" aria-hidden="true" />
            <span className="truncate">{job.zone}</span>
            {statusBadge}
          </p>
          {job.recomendaciones > 0 && (
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-emerald-800">
              <ThumbsUp className="w-3.5 h-3.5 flex-none" aria-hidden="true" />
              Recomendado por {job.recomendaciones}
            </p>
          )}
          <BotonTienda job={job} variante="fila" />
        </div>
        {job.estado === 'aprobado' && (
          <SaveButton jobId={job.id} name={job.professionalName} className="flex-none -mx-1 w-9 h-9 active:bg-gray-100" />
        )}
        <a
          href={whatsappLink(job)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => { stop(e); contar('whatsapp', job.id); }}
          aria-label={`Contactar a ${job.professionalName} por WhatsApp`}
          data-tour="contacto"
          title="Escribir por WhatsApp"
          className="flex-none w-12 h-12 inline-flex items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 active:bg-emerald-100"
        >
          <IconoWhatsApp className="w-6 h-6" aria-hidden="true" />
        </a>
      </div>

      {/* Compu y tablet: tarjeta con la foto arriba */}
      <div className="hidden sm:flex flex-col flex-1">
        {/* Foto cuadrada y completa, sin recortar (muchas son flyers verticales u horizontales).
            Sin foto, el recuadro toma el tono del rubro. */}
        <div
          className="relative aspect-square overflow-hidden flex items-center justify-center border-b border-white/60 bg-white/35"
          style={hasImage ? undefined : { backgroundColor: section.tint }}
        >
          {statusBadge && <span className="absolute top-3 left-3 z-10">{statusBadge}</span>}
          {job.estado === 'aprobado' && (
            <SaveButton jobId={job.id} name={job.professionalName} className="absolute top-2.5 right-2.5 z-10 w-9 h-9 bg-white/85 hover:bg-white shadow-sm" />
          )}
          {hasImage ? (
            <>
              {/* Misma foto, agrandada y difuminada, para rellenar los costados sin recortar la original */}
              <img
                src={job.thumbUrl || job.cardUrl || job.imageUrl}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-50 saturate-150"
              />
              <img
                src={cardFailed ? job.imageUrl : job.cardUrl || job.imageUrl}
                alt={`Trabajo de ${job.professionalName}: ${categoryLabel}`}
                loading="lazy"
                onError={() => (cardFailed || !job.cardUrl ? setImgError(true) : setCardFailed(true))}
                className="relative w-full h-full object-contain"
              />
            </>
          ) : (
            <CategoryIcon className="w-10 h-10" style={{ color: section.ink }} aria-label="Sin foto" />
          )}
          {job.photoUrls.length > 1 && (
            <span className="absolute bottom-2.5 right-2.5 text-[11px] font-medium px-2 py-0.5 rounded-full bg-brand-dark/75 text-white">
              +{job.photoUrls.length - 1} {job.photoUrls.length === 2 ? 'foto' : 'fotos'}
            </span>
          )}
        </div>

        <div className="flex flex-col flex-1 p-4">
          <p className="flex items-start gap-1 font-semibold text-gray-900 leading-snug">
            <span className="line-clamp-2 break-words">{conCortes(nombreVisible(job))}</span>
            {job.verificado && <BadgeCheck className="w-4 h-4 mt-0.5 flex-none text-sky-600" aria-label="Verificado" />}
          </p>
          {job.title && ![nombreVisible(job), categoryLabel].some((t) => t.trim().toLowerCase() === job.title.trim().toLowerCase()) && (
            <p className="mt-1 text-sm text-gray-700 truncate" title={job.title}>{job.title}</p>
          )}
          <h3 className="mt-1 text-sm text-gray-500">{categoryLabel}{masRubros && <span>{masRubros}</span>}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500 min-w-0">
            <MapPin className="w-3.5 h-3.5 flex-none" aria-hidden="true" />
            <span className="truncate">{job.zone}</span>
          </p>
          {job.recomendaciones > 0 && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
              <ThumbsUp className="w-3.5 h-3.5 flex-none" aria-hidden="true" />
              Recomendado por {job.recomendaciones} {job.recomendaciones === 1 ? 'vecino' : 'vecinos'}
            </p>
          )}
          <span><BotonTienda job={job} variante="fila" /></span>

          <div className="mt-auto pt-4 flex items-center gap-2">
            <a
              href={whatsappLink(job)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => { stop(e); contar('whatsapp', job.id); }}
              data-tour="contacto"
              aria-label={`Escribirle a ${job.professionalName} por WhatsApp`}
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-[#fff] text-sm font-semibold h-10 transition-colors"
            >
              <IconoWhatsApp className="w-[18px] h-[18px] flex-none" aria-hidden="true" />
              WhatsApp
            </a>
            {job.instagram && (
              <a
                href={instagramUrl(job.instagram)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={stop}
                aria-label={`Instagram de ${job.professionalName}`}
                title={`@${job.instagram}`}
                className="w-10 h-10 flex-none inline-flex items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            )}
            <button
              onClick={handleShare}
              aria-label="Compartir"
              className="w-10 h-10 flex-none inline-flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-800 transition-colors"
            >
              {shared ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Moderación rápida (admin) */}
      {isAdmin && job.estado !== 'aprobado' && (
        <div className="mt-3 sm:mt-0 sm:px-4 sm:pb-4 grid grid-cols-2 gap-2">
          <button
            onClick={(e) => changeStatus(e, 'aprobado')}
            disabled={!!statusBusy}
            className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-brand-dark hover:bg-black text-white text-sm font-medium disabled:opacity-60"
          >
            {statusBusy === 'aprobado' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Aprobar
          </button>
          {job.estado !== 'rechazado' ? (
            <button
              onClick={(e) => changeStatus(e, 'rechazado')}
              disabled={!!statusBusy}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-sm font-medium disabled:opacity-60"
            >
              {statusBusy === 'rechazado' ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
              Rechazar
            </button>
          ) : (
            <a
              href={`https://wa.me/${job.whatsapp}?text=${encodeURIComponent(mensajeRechazo(job))}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-sm font-medium"
            >
              <MessageCircle className="w-4 h-4" />
              Avisar rechazo
            </a>
          )}
          {statusError && <p className="col-span-2 text-xs text-red-600">{statusError}</p>}
        </div>
      )}

      {/* Números de la publicación, para su dueño */}
      {numeros && job.estado === 'aprobado' && (
        <div className="mt-3 sm:mt-0 sm:mx-3 sm:mb-3 rounded-lg bg-gray-50 border border-gray-100 px-3 py-2.5">
          <p className="text-xs font-medium text-gray-500">Últimos 30 días</p>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <p className="flex items-center gap-2 min-w-0">
              <Eye className="w-4 h-4 flex-none text-gray-500" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-lg font-bold leading-none text-gray-900 tabular-nums">{numeros.vistas}</span>
                <span className="block text-xs text-gray-600 leading-tight mt-0.5">{numeros.vistas === 1 ? 'vio tu perfil' : 'vieron tu perfil'}</span>
              </span>
            </p>
            <p className="flex items-center gap-2 min-w-0">
              <MessageCircle className="w-4 h-4 flex-none text-emerald-700" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-lg font-bold leading-none text-gray-900 tabular-nums">{numeros.contactos}</span>
                <span className="block text-xs text-gray-600 leading-tight mt-0.5">{numeros.contactos === 1 ? 'tocó tu WhatsApp' : 'tocaron tu WhatsApp'}</span>
              </span>
            </p>
          </div>
          {numeros.vistas_total > numeros.vistas && (
            <p className="mt-2 text-xs text-gray-500">
              Desde que publicaste: {numeros.vistas_total} visitas y {numeros.contactos_total} toques a WhatsApp.
            </p>
          )}
        </div>
      )}

      {/* Herramientas del dueño / admin */}
      {canManage && (
        <div className="mt-3 sm:mt-0 pt-3 sm:px-3 sm:pb-3 border-t border-gray-100 flex flex-wrap items-center gap-1 text-xs">
          <button
            onClick={(e) => { e.stopPropagation(); onEdit?.(job); }}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-gray-600 hover:bg-gray-100"
          >
            <Pencil className="w-3.5 h-3.5" /> Editar
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setShowConfirm(true); }}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-gray-600 hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="w-3.5 h-3.5" /> Borrar
          </button>
          {job.alias && job.estado === 'aprobado' && (
            <button
              onClick={(e) => { e.stopPropagation(); setCompartir('qr'); }}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-gray-600 hover:bg-gray-100"
            >
              <QrCode className="w-3.5 h-3.5" /> Mi QR
            </button>
          )}
          {job.alias && job.estado === 'aprobado' && (
            <button
              onClick={(e) => { e.stopPropagation(); setCompartir('historia'); }}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-gray-600 hover:bg-gray-100"
            >
              <ImageIcon className="w-3.5 h-3.5" /> Historia
            </button>
          )}
          {job.estado === 'aprobado' && (
            <a
              href={pedirRecomendacionLink(job)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-emerald-800 hover:bg-emerald-50 font-medium"
            >
              <ThumbsUp className="w-3.5 h-3.5" /> Pedir recomendación
            </a>
          )}
          {isAdmin && esMia && job.estado === 'aprobado' && (
            <button
              onClick={(e) => { e.stopPropagation(); setEntregar(true); }}
              title="Mandarle el link para que la publicación quede a su nombre"
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-gray-600 hover:bg-gray-100"
            >
              <Handshake className="w-3.5 h-3.5" /> Entregar
            </button>
          )}
          {isAdmin && resumen && job.estado === 'aprobado' && (
            resumen.vistas > 0 ? (
              <a
                href={`https://wa.me/${job.whatsapp}?text=${encodeURIComponent(mensajeResumen(job, resumen))}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={`Mandarle su resumen: ${resumen.vistas} vieron el perfil y ${resumen.contactos} abrieron WhatsApp (30 días)`}
                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-gray-600 hover:bg-gray-100"
              >
                <BarChart3 className="w-3.5 h-3.5" /> Resumen <span className="text-gray-400 tabular-nums">{resumen.vistas}</span>
              </a>
            ) : (
              <span title="Sin visitas en los últimos 30 días" className="inline-flex items-center gap-1.5 px-2 py-1.5 text-gray-400">
                <BarChart3 className="w-3.5 h-3.5" /> Sin visitas
              </span>
            )
          )}
          {isAdmin && (
            <button
              onClick={handleCopyForChannel}
              title="Copiar texto para el canal de WhatsApp"
              className="ml-auto inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-gray-600 hover:bg-gray-100"
            >
              {copiedChannel ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Megaphone className="w-3.5 h-3.5" />}
              {copiedChannel ? 'Copiado' : 'Canal'}
            </button>
          )}
        </div>
      )}
      {entregar && (
        <Suspense fallback={null}>
          <EntregarModal job={job} onClose={() => setEntregar(false)} />
        </Suspense>
      )}
      {compartir && job.alias && (
        <Suspense fallback={null}>
          <QrModal job={{ ...job, alias: job.alias }} tipo={compartir} onClose={() => setCompartir(null)} />
        </Suspense>
      )}
    </motion.article>
  );
}
