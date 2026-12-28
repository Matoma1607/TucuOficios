import { useState, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronDown, ChevronLeft, Loader2, PartyPopper, LogIn, MapPin, Instagram, Plus } from 'lucide-react';
import { validarPublicacion } from '../lib/validarPublicacion';
import type { User } from '@supabase/supabase-js';
import { CATEGORIES_CONFIG, Category, pideRubroOtro, RUBROS_OTROS } from '../types';
import OpcionesZona from './OpcionesZona';
import { createJob, uploadJobImage, removeImages, normalizeWhatsapp } from '../services/jobs';
import { soloTelefono } from '../lib/whatsapp';
import { normalizeInstagram } from '../lib/instagram';
import AliasField from './AliasField';
import { INSTAGRAM_OFICIAL_URL } from '../lib/alias';
import PorQueGratis from './PorQueGratis';
import AvisoCatalogo, { vendeProductos } from './AvisoCatalogo';
import RubrosExtra from './RubrosExtra';
import CampoRubroOtro, { errorRubroOtro } from './CampoRubroOtro';
import PhotoPicker, { PhotoItem } from './PhotoPicker';
import { iconoRubro } from '../lib/iconosRubro';
import { Link } from 'react-router-dom';

interface PostJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  onCreated: () => void;
}

const DRAFT_KEY = 'tucu_form_draft';

const emptyForm = () => ({
  title: '',
  category: '',
  zone: '',
  professionalName: '',
  negocio: '',
  whatsapp: '',
  instagram: '',
  description: '',
  alias: '',
  aliasManual: false,
  extraCategories: [] as string[],
  rubroOtro: '',
});

const loadDraft = () => {
  try {
    const saved = localStorage.getItem(DRAFT_KEY);
    return saved ? { ...emptyForm(), ...JSON.parse(saved) } : emptyForm();
  } catch {
    return emptyForm();
  }
};

type Formulario = ReturnType<typeof emptyForm>;

const PASOS = 3;
/** En qué paso está cada dato, para volver ahí si hay algo que corregir */
const PASO_DE: Record<string, number> = {
  title: 1, category: 1, zone: 1, rubroOtro: 1,
  professionalName: 2, negocio: 2, whatsapp: 2, instagram: 2, alias: 2,
  image: 3, description: 3,
};
/** Orden en pantalla, para llevar al primer dato a corregir */
const CAMPOS: [string, string][] = [
  ['title', 'post-titulo'], ['category', 'post-categoria'], ['rubroOtro', 'post-rubro-otro'], ['zone', 'post-zona'],
  ['professionalName', 'post-nombre'], ['whatsapp', 'post-whatsapp'], ['instagram', 'post-instagram'],
  ['negocio', 'post-negocio'], ['alias', 'post-alias'],
  ['image', 'post-fotos'], ['description', 'post-descripcion'],
];

const claseCampo = (error?: string) =>
  `w-full bg-white border-[1.5px] rounded-xl px-4 text-[17px] text-gray-900 placeholder:text-gray-400 outline-none transition-colors ${
    error ? 'border-red-400 focus:border-red-600' : 'border-gray-300 focus:border-brand-dark'
  }`;

/** Etiqueta arriba, campo, error justo debajo y ayuda */
function Campo({ id, etiqueta, error, ayuda, children }: { id: string; etiqueta: string; error?: string; ayuda?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block mb-2 text-[15px] font-bold text-brand-dark">{etiqueta}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 text-[13px] font-semibold text-red-700">{error}</p>}
      {ayuda && !error && <p id={`${id}-ayuda`} className="mt-1.5 text-[13px] leading-snug text-gray-500">{ayuda}</p>}
    </div>
  );
}

/** "+ Agregar…": lo opcional queda guardado hasta que lo piden */
function Opcional({ titulo, detalle, abierto, onAbrir, children }: { titulo: string; detalle: string; abierto: boolean; onAbrir: () => void; children: ReactNode }) {
  return (
    <>
      {!abierto && (
        <button type="button" onClick={onAbrir} className="flex items-center gap-2.5 py-1 text-left">
          <Plus className="w-5 h-5 flex-none text-brand-dark" strokeWidth={2.4} aria-hidden="true" />
          <span>
            <span className="block text-[15px] font-bold text-brand-dark">{titulo}</span>
            <span className="block text-[13px] text-gray-500">{detalle}</span>
          </span>
        </button>
      )}
      {/* Queda montado aunque no se vea: el link propio se arma solo con el nombre */}
      <div hidden={!abierto} className="space-y-5">{children}</div>
    </>
  );
}

/** Con el teclado del celu abierto, la ventana ocupa solo lo que queda a la vista */
function useAreaVisible(activo: boolean): CSSProperties | undefined {
  const [area, setArea] = useState<CSSProperties>();
  useEffect(() => {
    const vv = window.visualViewport;
    if (!activo || !vv) return;
    const medir = () => {
      const teclado = vv.scale === 1 && window.innerHeight - vv.height > 120;
      setArea(teclado ? { top: vv.offsetTop, height: vv.height, bottom: 'auto' } : undefined);
    };
    medir();
    vv.addEventListener('resize', medir);
    vv.addEventListener('scroll', medir);
    return () => {
      vv.removeEventListener('resize', medir);
      vv.removeEventListener('scroll', medir);
      setArea(undefined);
    };
  }, [activo]);
  return area;
}

const PostJobModal = ({ isOpen, onClose, user, onSignIn, onCreated }: PostJobModalProps) => {
  // El borrador se guarda en el navegador, así no se pierde al ir a loguearse con Google
  const [formData, setFormData] = useState<Formulario>(loadDraft);

  const sections = Array.from(new Set(CATEGORIES_CONFIG.map(c => c.section)));

  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [acepta, setAcepta] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const [aliasOk, setAliasOk] = useState(true);
  const [paso, setPaso] = useState(1);
  const [masRubros, setMasRubros] = useState(false);
  const [masDatos, setMasDatos] = useState(false);
  const cuerpo = useRef<HTMLDivElement>(null);
  const tituloPaso = useRef<HTMLHeadingElement>(null);
  const area = useAreaVisible(isOpen);

  /** Cambia un dato y borra su error: el rojo no queda después de corregir */
  const cambiar = (campo: keyof Formulario, valor: string) => {
    setFormData((prev: Formulario) => ({ ...prev, [campo]: valor }));
    limpiarError(campo);
  };
  const limpiarError = (campo: string) =>
    setErrors((prev) => (prev[campo] || prev.submit ? { ...prev, [campo]: '', submit: '' } : prev));

  const irAPaso = (n: number) => {
    setPaso(n);
    setTimeout(() => {
      if (cuerpo.current) cuerpo.current.scrollTop = 0;
      tituloPaso.current?.focus({ preventScroll: true });
    }, 0);
  };

  // Al cerrar se liberan las vistas previas de las fotos: si vuelve a abrir, se arman de nuevo
  useEffect(() => {
    if (isOpen) setPhotos((ps) => ps.map((p) => (p.file ? { ...p, url: URL.createObjectURL(p.file) } : p)));
  }, [isOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(formData));
    } catch {
      /* almacenamiento no disponible: no pasa nada */
    }
  }, [formData]);

  // Completa el nombre con el de la cuenta de Google si todavía está vacío
  useEffect(() => {
    const googleName = user?.user_metadata?.full_name as string | undefined;
    if (googleName && !formData.professionalName) {
      setFormData((prev: ReturnType<typeof emptyForm>) => ({ ...prev, professionalName: googleName }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const buscarErrores = () => {
    const { nombre, ...resto } = validarPublicacion({
      title: formData.title,
      category: formData.category,
      zone: formData.zone,
      nombre: formData.professionalName,
      negocio: formData.negocio,
      whatsapp: formData.whatsapp,
      instagram: formData.instagram,
      description: formData.description,
      fotos: photos.length,
    });
    const out: Record<string, string> = { ...resto } as Record<string, string>;
    if (nombre) out.professionalName = nombre;
    if (!formData.title.trim()) out.title = 'Escribí qué servicio ofrecés';
    if (!formData.description.trim()) out.description = 'Contá algo sobre tu trabajo';
    if (out.category) out.category = 'Elegí una categoría';
    if (out.zone) out.zone = 'Elegí tu zona';
    if (out.whatsapp) out.whatsapp = 'Revisá el número. Tiene que ser como 381 412-3456';
    if (!aliasOk) out.alias = 'Elegí otro link';
    if (pideRubroOtro(formData.category, formData.extraCategories)) {
      const e = errorRubroOtro(formData.rubroOtro ?? '');
      if (e) out.rubroOtro = e;
    }
    return out;
  };

  /** Revisa hasta ese paso. Si falta algo, vuelve al paso que corresponde y lleva al dato. */
  const validate = (hasta: number) => {
    const todos = buscarErrores();
    const nuevos = Object.fromEntries(Object.entries(todos).filter(([k]) => (PASO_DE[k] ?? PASOS) <= hasta));
    setErrors(nuevos);
    const primero = CAMPOS.find(([k]) => nuevos[k]);
    if (!primero) return true;
    if (['instagram', 'negocio', 'alias'].some((k) => nuevos[k])) setMasDatos(true);
    setPaso(PASO_DE[primero[0]]);
    setTimeout(() => {
      const el = document.getElementById(primero[1]);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) el.focus({ preventScroll: true });
    }, 0);
    return false;
  };

  const handleSignIn = () => {
    // Al volver de Google, App reabre este formulario
    sessionStorage.setItem('tucu_open_post', '1');
    onSignIn();
  };

  const resetAndClose = () => {
    onClose();
    setSuccess(false);
    setFormData(emptyForm());
    setPhotos([]);
    setErrors({});
    setAcepta(false);
    setPaso(1);
    setMasRubros(false);
    setMasDatos(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isSubmitting || !validate(paso)) return;
    if (paso < PASOS) {
      irAPaso(paso + 1);
      return;
    }
    if (!acepta) {
      setErrors({ submit: 'Para publicar tenés que aceptar los Términos de uso y la Política de privacidad.' });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    let step = 'foto';
    const uploaded: string[] = [];
    try {
      for (const photo of photos) {
        if (!photo.file) continue;
        uploaded.push(await uploadJobImage(user.id, photo.file));
      }

      step = 'datos';
      await createJob(
        {
          title: formData.title,
          category: formData.category,
          extraCategories: formData.extraCategories,
          rubroOtro: pideRubroOtro(formData.category, formData.extraCategories) ? formData.rubroOtro : null,
          zone: formData.zone,
          professionalName: formData.professionalName,
          negocio: formData.negocio,
          description: formData.description,
          alias: formData.alias,
          whatsapp: normalizeWhatsapp(formData.whatsapp)!,
          instagram: normalizeInstagram(formData.instagram ?? '') || null,
        },
        uploaded
      );

      localStorage.removeItem(DRAFT_KEY);
      setSuccess(true);
      onCreated();
    } catch (err) {
      // Si falló al subir fotos, borramos las que sí se subieron
      if (step === 'foto') await removeImages(uploaded);
      const msg = err instanceof Error ? err.message : '';
      setErrors({
        submit: msg || (step === 'foto'
          ? 'No pudimos procesar la foto. Probá con otra.'
          : 'Hubo un problema al enviar los datos. Reintentá.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const enPasos = Boolean(user) && !success;
  const cat = CATEGORIES_CONFIG.find((c) => c.id === formData.category);
  const CatIcon = iconoRubro(cat?.id ?? '');
  const rubrosAbiertos = masRubros || (formData.extraCategories ?? []).length > 0;
  const datosAbiertos = masDatos || Boolean(formData.instagram || formData.negocio);

  return (
    <AnimatePresence>
      <div style={area} className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={success ? resetAndClose : onClose}
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        />
        
        <motion.div 
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          role="dialog"
          aria-modal="true"
          aria-label="Publicar oficio"
          className={`relative w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl flex flex-col ${
            enPasos ? 'h-full max-sm:rounded-none sm:h-[min(760px,92vh)]' : 'max-h-[94%]'
          }`}
        >
          {/* Encabezado */}
          <div className="flex-none px-5 pt-3 pb-2 flex items-center justify-between">
            <p className="text-base font-bold text-brand-dark">{enPasos ? `Paso ${paso} de ${PASOS}` : 'Publicar oficio'}</p>
            <button onClick={success ? resetAndClose : onClose} aria-label="Cerrar" className="-mr-2 p-2 hover:bg-gray-100 rounded-full transition-colors">
              <X className="w-6 h-6 text-gray-500" />
            </button>
          </div>
          {enPasos && (
            <div className="flex-none px-5 flex gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span key={n} className={`flex-1 h-[5px] rounded-full transition-colors duration-300 ${n <= paso ? 'bg-brand-strong' : 'bg-gray-200'}`} />
              ))}
            </div>
          )}

          <div className={enPasos ? 'flex-1 min-h-0 flex flex-col' : 'p-6 overflow-y-auto no-scrollbar'}>
            {!user ? (
              <div className="py-10 px-2 text-center">
                <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <LogIn className="w-9 h-9 text-brand-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Entrá para publicar</h3>
                <p className="text-gray-500 font-medium text-sm mb-8 leading-relaxed">
                  Usamos tu cuenta de Google para que solo vos puedas editar o borrar tus publicaciones. Publicar es gratis.
                  Tu email <strong>no</strong> se muestra en la página.
                </p>
                <button
                  onClick={handleSignIn}
                  className="w-full bg-white border border-gray-300 hover:bg-gray-50 text-gray-900 py-3 rounded-lg font-medium flex items-center justify-center gap-3 transition-colors"
                >
                  <svg className="w-5 h-5" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
                    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
                    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
                    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
                  </svg>
                  <span>Continuar con Google</span>
                </button>
                <PorQueGratis className="mt-8 pt-6 border-t border-gray-100 flex flex-col items-center [&_ul]:justify-center" />
              </div>
            ) : success ? (
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="py-8 px-2 text-center"
              >
                <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <PartyPopper className="w-10 h-10 text-brand-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">¡Publicación recibida!</h3>
                <p className="text-gray-500 font-medium text-sm mb-8 leading-relaxed">
                  La vamos a revisar y en cuanto se apruebe aparece en TucuOficios.
                  Mientras tanto la vas a ver en la página marcada como <strong>"En revisión"</strong>.
                </p>
                {vendeProductos([formData.category, ...(formData.extraCategories ?? [])]) && (
                  <AvisoCatalogo variante="publicado" onIr={resetAndClose} className="-mt-4 mb-6" />
                )}
                <a
                  href={INSTAGRAM_OFICIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-3 w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg border border-[#C9D0E6] bg-[#E3E7F3] text-brand-dark font-semibold hover:bg-[#D6DCEE] transition-colors"
                >
                  <Instagram className="w-4 h-4" aria-hidden="true" />
                  Seguinos en Instagram
                </a>
                <button
                  onClick={resetAndClose}
                  className="w-full bg-brand-strong hover:bg-brand-strong-hover text-white py-3 rounded-lg font-semibold transition-colors"
                >
                  Listo
                </button>
              </motion.div>
            ) : (
              <form noValidate onSubmit={handleSubmit} className="group flex-1 min-h-0 flex flex-col">
                <div ref={cuerpo} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-5 pt-5 pb-6">
                  <h2 ref={tituloPaso} tabIndex={-1} className="outline-none text-[27px] leading-[1.14] font-extrabold tracking-tight text-brand-dark">
                    {paso === 1 ? '¿Qué trabajo hacés?' : paso === 2 ? '¿Cómo te contactan?' : 'Mostrá tu trabajo'}
                  </h2>
                  <p className="mt-1.5 text-[15px] leading-snug text-gray-600">
                    {paso === 1
                      ? 'Escribilo como lo buscaría un cliente.'
                      : paso === 2
                        ? 'Los clientes te escriben directo, sin intermediarios.'
                        : 'Las fotos de trabajos terminados ayudan a que te elijan. También podés subir tu flyer.'}
                  </p>

                  {/* Paso 1: el trabajo */}
                  <div hidden={paso !== 1} className="mt-5 space-y-5">
                    <Campo id="post-titulo" etiqueta="Tu servicio" error={errors.title} ayuda="Mejor algo concreto que solo “Servicios”.">
                      <input
                        id="post-titulo"
                        maxLength={80}
                        placeholder="Ej: Arreglo de aires split"
                        value={formData.title}
                        onChange={(e) => cambiar('title', e.target.value)}
                        aria-invalid={Boolean(errors.title)}
                        aria-describedby={errors.title ? 'post-titulo-error' : 'post-titulo-ayuda'}
                        className={`h-[54px] ${claseCampo(errors.title)}`}
                      />
                    </Campo>

                    <Campo id="post-categoria" etiqueta="Categoría" error={errors.category} ayuda={formData.category ? undefined : 'Si no está tu rubro, elegí «Otros servicios», al final de la lista.'}>
                      <div className="relative">
                        <select
                          id="post-categoria"
                          value={formData.category}
                          onChange={(e) => {
                            const elegida = e.target.value as Category;
                            setFormData((f: Formulario) => ({ ...f, category: elegida, extraCategories: (f.extraCategories ?? []).filter((r) => r !== elegida) }));
                            limpiarError('category');
                          }}
                          aria-invalid={Boolean(errors.category)}
                          aria-describedby={errors.category ? 'post-categoria-error' : undefined}
                          className={`h-[54px] appearance-none pr-11 ${claseCampo(errors.category)} ${formData.category ? '' : '!text-gray-500'}`}
                        >
                          <option value="" disabled>Elegí una…</option>
                          {sections.map(section => (
                            <optgroup key={section} label={section}>
                              {CATEGORIES_CONFIG.filter(c => c.section === section).map(c => (
                                <option key={c.id} value={c.id}>{c.label}</option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" aria-hidden="true" />
                      </div>
                    </Campo>

                    {pideRubroOtro(formData.category, formData.extraCategories) && (
                      <CampoRubroOtro
                        id="post-rubro-otro"
                        grande
                        value={formData.rubroOtro ?? ''}
                        onChange={(v) => cambiar('rubroOtro', v)}
                        error={errors.rubroOtro}
                      />
                    )}

                    <Campo id="post-zona" etiqueta="Zona" error={errors.zone}>
                      <div className="relative">
                        <select
                          id="post-zona"
                          value={formData.zone}
                          onChange={(e) => cambiar('zone', e.target.value)}
                          aria-invalid={Boolean(errors.zone)}
                          aria-describedby={errors.zone ? 'post-zona-error' : undefined}
                          className={`h-[54px] appearance-none pr-11 ${claseCampo(errors.zone)} ${formData.zone ? '' : '!text-gray-500'}`}
                        >
                          <option value="" disabled>Elegí una…</option>
                          <OpcionesZona />
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" aria-hidden="true" />
                      </div>
                    </Campo>

                    {formData.category && (
                      <Opcional titulo="Agregar otro rubro" detalle="Opcional, si hacés algo más" abierto={rubrosAbiertos} onAbrir={() => setMasRubros(true)}>
                        <div>
                          <label htmlFor="post-rubros" className="block mb-2 text-[15px] font-bold text-brand-dark">¿Hacés algo más? <span className="font-normal text-gray-500">(opcional)</span></label>
                          <RubrosExtra
                            id="post-rubros"
                            principal={formData.category}
                            value={formData.extraCategories ?? []}
                            onChange={(r) => { setMasRubros(true); setFormData((f: Formulario) => ({ ...f, extraCategories: r })); }}
                          />
                        </div>
                      </Opcional>
                    )}
                  </div>

                  {/* Paso 2: los datos de contacto */}
                  <div hidden={paso !== 2} className="mt-5 space-y-5">
                    <Campo id="post-nombre" etiqueta="Tu nombre" error={errors.professionalName}>
                      <input
                        id="post-nombre"
                        maxLength={60}
                        autoComplete="name"
                        placeholder="Nombre y apellido"
                        value={formData.professionalName}
                        onChange={(e) => cambiar('professionalName', e.target.value)}
                        aria-invalid={Boolean(errors.professionalName)}
                        aria-describedby={errors.professionalName ? 'post-nombre-error' : undefined}
                        className={`h-[54px] ${claseCampo(errors.professionalName)}`}
                      />
                    </Campo>

                    <Campo id="post-whatsapp" etiqueta="Tu WhatsApp" error={errors.whatsapp} ayuda="También lo usamos para avisarte novedades sobre tu publicación.">
                      <input
                        id="post-whatsapp"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="381 412-3456"
                        value={formData.whatsapp}
                        onChange={(e) => cambiar('whatsapp', soloTelefono(e.target.value))}
                        aria-invalid={Boolean(errors.whatsapp)}
                        aria-describedby={errors.whatsapp ? 'post-whatsapp-error' : 'post-whatsapp-ayuda'}
                        className={`h-[54px] ${claseCampo(errors.whatsapp)}`}
                      />
                    </Campo>

                    <Opcional titulo="Agregar Instagram o tu negocio" detalle="Opcional" abierto={datosAbiertos} onAbrir={() => setMasDatos(true)}>
                      <Campo id="post-instagram" etiqueta="Instagram (opcional)" error={errors.instagram} ayuda="Si mostrás tus trabajos ahí, da confianza.">
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[17px] text-gray-500" aria-hidden="true">@</span>
                          <input
                            id="post-instagram"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            placeholder="tu.usuario"
                            value={formData.instagram ?? ''}
                            onChange={(e) => { setMasDatos(true); cambiar('instagram', e.target.value); }}
                            aria-invalid={Boolean(errors.instagram)}
                            aria-describedby={errors.instagram ? 'post-instagram-error' : 'post-instagram-ayuda'}
                            className={`h-[54px] !pl-9 ${claseCampo(errors.instagram)}`}
                          />
                        </div>
                      </Campo>
                      <Campo id="post-negocio" etiqueta="Nombre de tu negocio (opcional)" error={errors.negocio} ayuda="Si lo completás, se muestra como nombre principal.">
                        <input
                          id="post-negocio"
                          maxLength={60}
                          placeholder="Ej: Ferretería Italia"
                          value={formData.negocio ?? ''}
                          onChange={(e) => { setMasDatos(true); cambiar('negocio', e.target.value); }}
                          aria-invalid={Boolean(errors.negocio)}
                          aria-describedby={errors.negocio ? 'post-negocio-error' : 'post-negocio-ayuda'}
                          className={`h-[54px] ${claseCampo(errors.negocio)}`}
                        />
                      </Campo>
                      <Campo id="post-alias" etiqueta="Tu link en TucuOficios" error={errors.alias}>
                        <AliasField
                          id="post-alias"
                          value={formData.alias}
                          onChange={(alias, manual) => setFormData((f: Formulario) => ({ ...f, alias, aliasManual: f.aliasManual || manual }))}
                          nombre={formData.professionalName}
                          negocio={formData.negocio ?? ''}
                          titulo={formData.title}
                          categoria={formData.category}
                          fijo={formData.aliasManual}
                          onEstado={(ok) => { setAliasOk(ok); if (ok) limpiarError('alias'); else setMasDatos(true); }}
                        />
                      </Campo>
                    </Opcional>
                  </div>

                  {/* Paso 3: fotos y descripción */}
                  <div hidden={paso !== 3} className="mt-5 space-y-5">
                    <div id="post-fotos">
                      <PhotoPicker
                        items={photos}
                        onChange={(items) => { setPhotos(items); limpiarError('image'); }}
                        error={errors.image}
                        onError={(message) => setErrors(prev => ({ ...prev, image: message }))}
                      />
                    </div>

                    <Campo id="post-descripcion" etiqueta="Contá un poco más" error={errors.description}>
                      <textarea
                        id="post-descripcion"
                        placeholder="Ej: 10 años de experiencia, matriculado. Atiendo de lunes a sábado, presupuesto sin cargo."
                        rows={4}
                        maxLength={600}
                        value={formData.description}
                        onChange={(e) => cambiar('description', e.target.value)}
                        aria-invalid={Boolean(errors.description)}
                        aria-describedby={errors.description ? 'post-descripcion-error' : 'post-descripcion-cuenta'}
                        className={`block py-3 leading-snug resize-none ${claseCampo(errors.description)}`}
                      />
                      <p id="post-descripcion-cuenta" className="mt-1.5 flex justify-between gap-3 text-[13px] text-gray-500">
                        <span>Experiencia, horarios y matrícula, si tenés.</span>
                        <span className="tabular-nums flex-none">{formData.description.trim().length}/600</span>
                      </p>
                    </Campo>

                    <label className="flex items-start gap-3 text-[13.5px] leading-snug text-gray-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acepta}
                        onChange={(e) => { setAcepta(e.target.checked); limpiarError('submit'); }}
                        className="mt-0.5 w-6 h-6 flex-none accent-brand-dark"
                      />
                      <span>
                        Leí y acepto los{' '}
                        <Link to="/terminos" target="_blank" className="underline text-gray-800">Términos de uso</Link> y la{' '}
                        <Link to="/privacidad" target="_blank" className="underline text-gray-800">Política de privacidad</Link>, y doy mi
                        consentimiento para que se publiquen los datos de mi aviso.
                      </span>
                    </label>
                    <p className="text-[13px] text-gray-500">
                      Antes de publicar, mirá{' '}
                      <Link to="/terminos#que-no-se-puede-publicar" target="_blank" className="underline text-gray-700">qué no se puede publicar</Link>.
                    </p>
                  </div>
                </div>

                {/* Pie fijo: cómo va quedando y el botón */}
                <div className="flex-none border-t border-gray-200 px-5 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
                  {errors.submit && <p role="alert" className="mb-3 text-red-700 text-sm font-semibold text-center bg-red-50 py-2.5 px-3 rounded-lg">{errors.submit}</p>}
                  <div className={`items-center gap-3 mb-3 ${area ? 'hidden' : 'flex'}`}>
                    <span className="w-[50px] h-[50px] flex-none rounded-[10px] bg-[#E3E7F3] overflow-hidden grid place-items-center">
                      {photos[0]
                        ? <img src={photos[0].url} alt="" className="w-full h-full object-cover" />
                        : <CatIcon className="w-6 h-6 text-brand-dark" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] leading-tight font-bold text-brand-dark truncate">{formData.negocio?.trim() || formData.professionalName || 'Tu nombre'}</p>
                      <p className="text-[13px] leading-snug text-gray-600 truncate">{cat?.label ?? 'Tu oficio'}</p>
                      <p className="flex items-center gap-1 text-[13px] leading-snug text-gray-600"><MapPin className="w-3.5 h-3.5 flex-none" aria-hidden="true" /><span className="truncate">{formData.zone || 'Tu zona'}</span></p>
                    </div>
                    <span className="self-start flex-none text-xs text-gray-500">Así se va a ver</span>
                  </div>
                  <div className="flex gap-2.5">
                    {paso > 1 && (
                      <button
                        type="button"
                        onClick={() => irAPaso(paso - 1)}
                        disabled={isSubmitting}
                        aria-label="Volver al paso anterior"
                        className="w-[54px] h-[54px] flex-none grid place-items-center rounded-xl border-[1.5px] border-gray-300 text-brand-dark hover:bg-gray-50 disabled:opacity-50"
                      >
                        <ChevronLeft className="w-6 h-6" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 h-[54px] rounded-xl bg-brand-strong hover:bg-brand-strong-hover text-white text-[17px] font-extrabold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {isSubmitting
                        ? <><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Publicando…</>
                        : paso < PASOS ? 'Siguiente' : 'Publicar gratis'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default PostJobModal;
