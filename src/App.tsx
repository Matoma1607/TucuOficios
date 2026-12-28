import { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { lazyConReintento } from './lib/lazyConReintento';
import { misNumeros, numerosAdmin, type Numeros } from './lib/misNumeros';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Plus, LogIn, LogOut, MapPin, BadgeCheck, MessageCircle, Heart, ChevronDown, BarChart3, LocateFixed, Loader2, X, Instagram } from 'lucide-react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import CategoryFilter from './components/CategoryFilter';
import JobCard from './components/JobCard';
import PorQueGratis from './components/PorQueGratis';
import VolverArriba from './components/VolverArriba';
import AyudaFlotante from './components/AyudaFlotante';
import GloboChat from './components/GloboChat';
import IconoChat from './components/IconoChat';
import { esTemporadaFiestas } from './lib/fiestas';
import { pedirUbicacion, ordenarPorCercania, type Ubicacion } from './lib/cercania';
import { INSTAGRAM_OFICIAL_URL, INSTAGRAM_OFICIAL } from './lib/alias';
import JobCardSkeleton from './components/JobCardSkeleton';
import SplashScreen from './components/SplashScreen';
import CookieBanner from './components/CookieBanner';
import { logPageView } from './lib/analytics';
import { contar, contarBusquedaVacia } from './lib/contador';
import { rubrosEn, zonaEn } from './lib/buscarChat';
import { deRubro, rutaRubro, tituloRubro } from './lib/rubrosZonas';
import { RUBROS_SIN_GOOGLE } from './lib/rubrosTextos';
import PedidoWhatsApp from './components/PedidoWhatsApp';
import PedidoModal from './components/PedidoModal';
import Logo from './components/Logo';
import { MenuCuenta, MenuAyuda } from './components/MenuEscritorio';
import NovedadesInicio from './components/NovedadesInicio';
import BannerTiendaInicio from './components/BannerTiendaInicio';
import AvisoRecomendar from './components/AvisoRecomendar';
import CerrosTucuman from './components/CerrosTucuman';

// Se descargan recién cuando hacen falta: la página inicial carga menos código.
const PostJobModal = lazyConReintento(() => import('./components/PostJobModal'));
const EditJobModal = lazyConReintento(() => import('./components/EditJobModal'));
const JobDetailModal = lazyConReintento(() => import('./components/JobDetailModal'));
const GuidedTour = lazyConReintento(() => import('./components/GuidedTour'));
const TucuAssistant = lazyConReintento(() => import('./components/AssistantChat'));
const ProfilePage = lazyConReintento(() => import('./components/ProfilePage'));
const PrivacyPolicy = lazyConReintento(() => import('./components/PrivacyPolicy'));
const NotFound = lazyConReintento(() => import('./components/NotFound'));
const RubroZonaPage = lazyConReintento(() => import('./components/RubroZonaPage'));
const EstadisticasPage = lazyConReintento(() => import('./components/EstadisticasPage'));
const EntregaPage = lazyConReintento(() => import('./components/EntregaPage'));
const TerminosPage = lazyConReintento(() => import('./components/TerminosPage'));
const NosotrosPage = lazyConReintento(() => import('./components/NosotrosPage'));
const RevisarRecomendacion = lazyConReintento(() => import('./components/RevisarRecomendacion'));
const PedidosPage = lazyConReintento(() => import('./components/PedidosPage'));
const CatalogoPage = lazyConReintento(() => import('./components/CatalogoPage'));
const BajaCatalogoPage = lazyConReintento(() => import('./components/BajaCatalogoPage'));
const TiendaPage = lazyConReintento(() => import('./components/TiendaPage'));
const MiTiendaPage = lazyConReintento(() => import('./components/MiTiendaPage'));
const RevisarPedido = lazyConReintento(() => import('./components/RevisarPedido'));

/** true en pantallas de 1024px o más (el breakpoint `lg` de Tailwind): ahí entra el texto largo del buscador. */
function useIsWide() {
  const query = '(min-width: 1024px)';
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return wide;
}

/** true desde la primera vez que `flag` fue true (para montar un modal recién al abrirlo y conservar su animación de cierre). */
function useOnceTrue(flag: boolean) {
  const [seen, setSeen] = useState(flag);
  useEffect(() => { if (flag) setSeen(true); }, [flag]);
  return seen || flag;
}
import { Job, Category, CATEGORIES_CONFIG, rubrosDe, sectionOf } from './types';
import AvisoCatalogo, { vendeProductos } from './components/AvisoCatalogo';
import OpcionesZona from './components/OpcionesZona';
import { useAuth } from './hooks/useAuth';
import { useInstallApp } from './hooks/useInstallApp';
import { InstallBanner, IosInstallHelp, useInstallAction } from './components/InstallApp';
import BottomNav from './components/BottomNav';
import AccountSheet from './components/AccountSheet';
import { useFavorites } from './hooks/useFavorites';
import { useVerMas } from './hooks/useVerMas';
import { fetchJobs } from './services/jobs';
import { useToast } from './components/Toast';

function HomePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { user, isAdmin, signingIn, signInWithGoogle, signOut } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  // Compu: la tecla "/" lleva al buscador (si no se está escribiendo en otro campo)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const b = document.getElementById('buscador') as HTMLInputElement | null;
      if (!b) return;
      e.preventDefault();
      b.focus();
      b.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  const [selectedZone, setSelectedZone] = useState('');
  // "Cerca tuyo": la ubicación solo se usa acá, en el navegador
  const [cerca, setCerca] = useState<Ubicacion | null>(null);
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false);
  const [view, setView] = useState<'all' | 'mine' | 'pending' | 'saved'>('all');
  const favorites = useFavorites();
  const [accountOpen, setAccountOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [selectedJobDetail, setSelectedJobDetail] = useState<Job | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // El splash solo aparece en la primera visita
  const [showSplash, setShowSplash] = useState(() => {
    try { return !localStorage.getItem('tucu_onboarding_seen'); } catch { return false; }
  });
  const [showOnboarding, setShowOnboarding] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const consent = localStorage.getItem('cookie-consent');
    if (consent === 'accepted') {
      logPageView();
    }
  }, [location]);

  // Link "Publicar gratis" desde otras páginas (/?publicar=1): abre el formulario
  useEffect(() => {
    if (new URLSearchParams(location.search).get('publicar') === '1') {
      setIsModalOpen(true);
      navigate('/', { replace: true });
    }
  }, [location.search, navigate]);

  // "Buscá por rubro": se ven 8 (celu) o 12 (compu); el resto se despliega
  const [verTodosRubros, setVerTodosRubros] = useState(false);

  // Rubros con gente publicada, para los links "Buscá por rubro"
  const rubrosConGente = useMemo(
    () =>
      CATEGORIES_CONFIG.filter((c) => !RUBROS_SIN_GOOGLE.has(c.id))
        .map((c) => ({ id: c.id, n: deRubro(jobs, c.id).length }))
        .filter((c) => c.n > 0)
        .sort((a, b) => b.n - a.n),
    [jobs]
  );

  // Si el usuario se fue a loguear con Google desde "Publicar", reabrimos el formulario
  useEffect(() => {
    if (user && sessionStorage.getItem('tucu_open_post') === '1') {
      sessionStorage.removeItem('tucu_open_post');
      setIsModalOpen(true);
    }
  }, [user]);

  useEffect(() => {
    // Links viejos (?jobId=...) ahora van a la página del profesional
    const jobId = new URLSearchParams(location.search).get('jobId');
    if (jobId) {
      navigate(`/p/${jobId}`, { replace: true });
      return;
    }

    if (!showSplash) return;
    const timer = setTimeout(() => {
      setShowSplash(false);
      setShowOnboarding(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Después de quedarse con una publicación entregada (/?ver=mias): abre "Mis publicaciones"
  useEffect(() => {
    if (new URLSearchParams(location.search).get('ver') !== 'mias' || !user) return;
    setView('mine');
    navigate('/', { replace: true });
    setTimeout(() => document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
  }, [location.search, user, navigate]);

  useEffect(() => {
    if ((view === 'mine' && !user) || (view === 'pending' && !isAdmin)) setView('all');
  }, [user, isAdmin, view]);

  // Con el teclado abierto (buscador u otro campo) el menú de abajo se esconde para dejar lugar
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
    const onIn = (e: FocusEvent) => { if (isField(e.target)) setTyping(true); };
    const onOut = () => setTimeout(() => setTyping(isField(document.activeElement)), 0);
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut); };
  }, []);

  const [pedidoChat, setPedidoChat] = useState<{ texto: string; zona: string | null; rubro: string | null } | null>(null);
  const anyModalOpen = isModalOpen || !!editingJob || !!selectedJobDetail || showOnboarding;
  const [assistantOpen, setAssistantOpen] = useState(false);
  /** Pregunta que se le pasa al chat desde el buscador de la home */
  const [consultaChat, setConsultaChat] = useState<{ texto: string; id: number } | null>(null);
  const preguntarAlChat = (texto: string) => { setConsultaChat({ texto, id: Date.now() }); setAssistantOpen(true); };
  const installApp = useInstallApp();
  const installAction = useInstallAction(installApp.install);
  const mountAssistant = useOnceTrue(assistantOpen);
  const isWide = useIsWide();
  const mountPost = useOnceTrue(isModalOpen);
  const mountEdit = useOnceTrue(!!editingJob);
  const mountDetail = useOnceTrue(!!selectedJobDetail);
  const mountOnboarding = useOnceTrue(showOnboarding);

  const handleCloseOnboarding = () => {
    setShowOnboarding(false);
    try { localStorage.setItem('tucu_onboarding_seen', 'true'); } catch { /* navegación privada: se vuelve a mostrar, no pasa nada */ }
  };

  const loadJobs = useCallback(async () => {
    try {
      const data = await fetchJobs();
      setJobs(data);
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'No se pudieron cargar las publicaciones.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Recarga cuando cambia la sesión (al loguearte ves también tus pendientes)
  useEffect(() => {
    loadJobs();
    const interval = setInterval(loadJobs, 120000);
    return () => clearInterval(interval);
  }, [loadJobs, user?.id, isAdmin]);

  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // Pestañas: lo público, lo mío y (admin) lo pendiente de revisión
  const tabJobs = useMemo(() => {
    if (view === 'mine') return jobs.filter(j => j.ownerId === user?.id);
    if (view === 'pending') return jobs.filter(j => j.estado === 'pendiente');
    if (view === 'saved') return jobs.filter(j => j.estado === 'aprobado' && favorites.ids.includes(j.id));
    return jobs.filter(j => j.estado === 'aprobado');
  }, [jobs, view, user?.id, favorites.ids]);

  const pendingCount = useMemo(() => jobs.filter(j => j.estado === 'pendiente').length, [jobs]);
  // Números de mis publicaciones: se piden al abrir "Mis publicaciones"
  const [numeros, setNumeros] = useState<Record<string, Numeros>>({});
  useEffect(() => {
    if (view !== 'mine' || !user) return;
    let vivo = true;
    misNumeros().then((n) => { if (vivo) setNumeros(n); });
    return () => { vivo = false; };
  }, [view, user]);

  // Admin: números de todas las publicaciones, para mandarle a cada uno su resumen
  const [resumenes, setResumenes] = useState<Record<string, Pick<Numeros, 'vistas' | 'contactos'>>>({});
  useEffect(() => {
    if (!isAdmin) return;
    let vivo = true;
    numerosAdmin().then((n) => { if (vivo) setResumenes(n); });
    return () => { vivo = false; };
  }, [isAdmin]);

  const mineCount = useMemo(() => jobs.filter(j => j.ownerId === user?.id).length, [jobs, user?.id]);
  // Solo cuentan los guardados que siguen publicados (si alguien borró su aviso, no suma)
  const savedCount = useMemo(() => jobs.filter(j => j.estado === 'aprobado' && favorites.ids.includes(j.id)).length, [jobs, favorites.ids]);

  // Búsqueda (sin importar mayúsculas ni acentos) + zona, antes de filtrar por categoría
  const searchedJobs = useMemo(() => {
    const q = norm(searchQuery.trim());
    // Rubros que nombra la búsqueda por cómo lo dice la gente ("plomero" → Plomería, "uñas" → Uñas)
    const rubrosQ = q.length >= 3 ? rubrosEn(searchQuery) : [];
    return tabJobs.filter(job => {
      const rubros = rubrosDe(job).flatMap(r => [r, CATEGORIES_CONFIG.find(c => c.id === r)?.label ?? '']);
      const matchesSearch = !q || rubrosDe(job).some(r => rubrosQ.includes(r)) ||
        [job.title, job.zone, job.professionalName, job.negocio ?? '', job.rubroOtro ?? '', ...rubros, job.description]
        .some(field => norm(field || '').includes(q));
      const matchesZone = !selectedZone || job.zone === selectedZone || job.zone === 'Todo Tucumán';
      return matchesSearch && matchesZone;
    });
  }, [tabJobs, searchQuery, selectedZone]);

  // Cantidad por categoría para los filtros
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const j of searchedJobs) {
      const rs = new Set(rubrosDe(j));
      for (const r of rs) counts[r] = (counts[r] ?? 0) + 1;
      // cada publicación suma una sola vez en su sección, aunque tenga varios rubros de ella
      for (const sec of new Set([...rs].map(r => CATEGORIES_CONFIG.find(c => c.id === r)?.section).filter(Boolean)))
        counts[`§${sec}`] = (counts[`§${sec}`] ?? 0) + 1;
    }
    // "Todo" muestra lo mismo que la lista: sin búsqueda, una publicación por profesional
    counts.__total = searchQuery.trim() || view !== 'all' ? searchedJobs.length : new Set(searchedJobs.map(j => `${j.whatsapp}|${sectionOf(j.category).id}`)).size;
    return counts;
  }, [searchedJobs, searchQuery, view]);

  const filteredJobs = useMemo(() => {
    if (selectedCategory === 'All') return searchedJobs;
    const isSection = CATEGORIES_CONFIG.some(c => c.section === selectedCategory);
    return searchedJobs.filter(job => rubrosDe(job).some(r =>
      r === selectedCategory ||
      (isSection && CATEGORIES_CONFIG.find(c => c.id === r)?.section === selectedCategory)
    ));
  }, [searchedJobs, selectedCategory]);

  // En el listado general, una sola publicación por profesional y por sección (la más nueva; al profesional
  // se lo reconoce por su WhatsApp), para que nadie ocupe la portada con avisos parecidos. Si tiene
  // publicaciones de secciones distintas (ej: clases y maquillaje) se ven todas. Al buscar o filtrar, todo.
  const listedJobs = useMemo(() => {
    const base = cerca && view === 'all' ? ordenarPorCercania(filteredJobs, cerca.punto) : filteredJobs;
    if (view !== 'all' || selectedCategory !== 'All' || searchQuery.trim()) return base;
    const vistos = new Set<string>();
    // Sin búsqueda ni cercanía, el orden cambia cada día (igual para todos ese día), así el inicio no
    // muestra siempre a los mismos primeros. Los más nuevos ya tienen su propia fila arriba.
    const ordenada = cerca || selectedZone ? base : rotarDelDia(base);
    return ordenada.filter(j => {
      const clave = `${j.whatsapp}|${sectionOf(j.category).id}`;
      return vistos.has(clave) ? false : (vistos.add(clave), true);
    });
  }, [filteredJobs, view, selectedCategory, searchQuery, cerca, selectedZone]);

  // El listado público se muestra por partes; la fila siguiente asoma desvanecida detrás del botón "Ver más"
  const { visibles, asoman, verMas } = useVerMas(
    listedJobs.length,
    `${selectedCategory}|${searchQuery.trim()}|${selectedZone}|${cerca ? 'cerca' : ''}`,
    view === 'all',
  );

  // Búsquedas sin resultado: si alguien busca y no aparece nadie, se anota el rubro (o la palabra) y la zona
  // para saber qué oficios faltan y dónde. Espera a que deje de escribir.
  useEffect(() => {
    if (isLoading || view !== 'all' || filteredJobs.length > 0) return;
    const q = searchQuery.trim();
    const hayCategoria = selectedCategory !== 'All';
    if (q.length < 3 && !hayCategoria && !selectedZone) return;
    const t = setTimeout(() => {
      const rubroQ = q ? rubrosEn(q)[0] : undefined;
      const rubro = hayCategoria
        ? CATEGORIES_CONFIG.find(c => c.id === selectedCategory)?.label ?? selectedCategory
        : rubroQ ? CATEGORIES_CONFIG.find(c => c.id === rubroQ)?.label ?? rubroQ : null;
      contarBusquedaVacia({ rubro, texto: q, zona: selectedZone || (q ? zonaEn(q) : null), origen: 'buscador' });
    }, 2500);
    return () => clearTimeout(t);
  }, [isLoading, view, filteredJobs.length, searchQuery, selectedCategory, selectedZone]);

  // Profesionales distintos (no publicaciones)
  const profesionalesCount = useMemo(() => new Set(filteredJobs.map(j => j.whatsapp)).size, [filteredJobs]);

  const toast = useToast();

  const buscarCerca = async () => {
    setBuscandoUbicacion(true);
    try {
      const u = await pedirUbicacion();
      setCerca(u);
      document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      const motivo = (e as Error).message;
      toast(
        motivo === 'denegado'
          ? 'No tenemos permiso para ver tu ubicación. Podés elegir tu zona en el filtro.'
          : motivo === 'fuera'
            ? 'Parece que no estás en Tucumán. Elegí una zona en el filtro.'
            : 'No pudimos obtener tu ubicación. Probá de nuevo o elegí tu zona en el filtro.',
      );
    } finally {
      setBuscandoUbicacion(false);
    }
  };
  const handleLogout = async () => {
    await signOut();
    toast('Sesión cerrada');
  };

  return (
    <div className="min-h-screen relative">
      <div aria-hidden="true" className="fondo-degrade fixed inset-0 -z-10 pointer-events-none" />
      <AnimatePresence mode="wait">
        {showSplash && <SplashScreen key="splash" />}
      </AnimatePresence>

      {!showSplash && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10">
          <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-200">
            <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
              <a href="/" aria-label="TucuOficios, inicio" className="text-[22px] md:text-[26px]">
                {esTemporadaFiestas() ? (
                  // Logo con gorrito navideño: solo del 8/12 al 6/1
                  <img src="/logo-navidad.webp" alt="TucuOficios" width={560} height={128} className="block h-[31px] md:h-[38px] w-auto" />
                ) : (
                  <Logo />
                )}
              </a>


              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                aria-label="Ayuda: preguntas frecuentes"
                className="sm:hidden inline-flex items-center gap-1.5 h-9 pl-2.5 pr-3.5 rounded-full bg-brand-dark text-white text-sm font-semibold active:bg-[#0D3574]"
              >
                <IconoChat className="w-[22px] h-[22px]" aria-hidden="true" />
                Ayuda
              </button>

              <div className="hidden sm:flex items-center gap-2 sm:gap-3">
                {!user ? (
                  <>
                    <MenuAyuda onHowItWorks={() => { window.scrollTo({ top: 0 }); setShowOnboarding(true); }} onFaq={() => setAssistantOpen(true)} />
                    <button
                      onClick={signInWithGoogle}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Entrar</span>
                    </button>
                  </>
                ) : (
                  <MenuCuenta
                    nombre={user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'Tu cuenta'}
                    email={user.email}
                    avatar={user.user_metadata?.avatar_url}
                    isAdmin={isAdmin}
                    mineCount={mineCount}
                    pendingCount={pendingCount}
                    onMine={() => { setView('mine'); setSelectedCategory('All'); setTimeout(() => document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}
                    onSaved={() => { setView('saved'); setSelectedCategory('All'); setTimeout(() => document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}
                    onPending={() => { setView('pending'); setSelectedCategory('All'); setTimeout(() => document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}
                    onHowItWorks={() => { window.scrollTo({ top: 0 }); setShowOnboarding(true); }}
                    onFaq={() => setAssistantOpen(true)}
                    onSignOut={handleLogout}
                  />
                )}
                <button
                  onClick={() => setIsModalOpen(true)}
                  data-tour="publicar"
                  className="hidden sm:inline-flex items-center gap-1.5 bg-brand-strong hover:bg-brand-strong-hover text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publicar oficio</span>
                </button>
              </div>
            </div>
          </header>

          <main className="pb-16">
            {/* Zona de búsqueda en blanco; los resultados van sobre el fondo cálido */}
            <div className="bg-brand-bg">
            <div className="max-w-6xl mx-auto px-4">
            {/* Bienvenida + buscador */}
            <section className="pt-4 pb-3 sm:pt-6 sm:pb-5 md:pt-14 md:pb-10 sm:text-center">
              <h1 className="text-xl leading-tight sm:text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 text-balance">
                <span className="sm:hidden">¿Qué profesional necesitás?</span>
                <span className="hidden sm:inline">Profesionales de confianza en <span className="text-[#F04C06]">Tucumán</span></span>
              </h1>
              <p className="hidden sm:block mt-2 md:mt-4 text-base md:text-lg text-gray-500 max-w-xl mx-auto">
                Plomeros, mecánicos, profes y más. Escribiles directo por WhatsApp, sin intermediarios.
              </p>

              {/* Buscador: qué + zona + botón. El filtrado es en vivo; el botón lleva a los resultados. */}
              <form
                role="search"
                data-tour="buscar"
                onSubmit={(e) => {
                  e.preventDefault();
                  (document.activeElement as HTMLElement | null)?.blur();
                  document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="max-w-3xl lg:max-w-4xl mx-auto mt-3 sm:mt-5 md:mt-8 flex flex-col sm:flex-row sm:items-stretch gap-2 sm:gap-0 sm:bg-white sm:border sm:border-gray-300 sm:rounded-xl sm:p-1.5 sm:focus-within:border-gray-900 transition-colors text-left"
              >
                <label className="relative flex-1 min-w-0">
                  <span className="sr-only">¿Qué necesitás?</span>
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" aria-hidden="true" />
                  <input
                    type="search"
                    id="buscador"
                    placeholder={isWide ? '¿Qué necesitás? Plomero, mecánico, clases…' : 'Plomero, mecánico, clases…'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-12 bg-white border border-gray-300 sm:border-0 rounded-xl sm:rounded-lg pl-12 pr-3 outline-none focus:border-gray-900 text-gray-900 placeholder:text-gray-400"
                  />
                </label>
                <div className="flex gap-2 sm:gap-0">
                  <label className="relative flex-1 sm:flex-none sm:w-56 sm:border-l sm:border-gray-200">
                    <span className="sr-only">Zona</span>
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
                    <select
                      value={selectedZone}
                      onChange={(e) => setSelectedZone(e.target.value)}
                      className={`w-full h-12 appearance-none bg-white border border-gray-300 sm:border-0 rounded-xl sm:rounded-none pl-10 pr-8 outline-none focus:border-gray-900 text-sm ${
                        selectedZone ? 'text-gray-900 font-medium' : 'text-gray-500'
                      }`}
                    >
                      <option value="">Toda la provincia</option>
                      <OpcionesZona conTodoTucuman={false} />
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
                  </label>
                  <button
                    type="submit"
                    className="h-12 px-6 rounded-xl sm:rounded-lg bg-brand-strong hover:bg-brand-strong-hover text-white font-semibold transition-colors"
                  >
                    Buscar
                  </button>
                </div>
              </form>
              {view === 'all' && searchQuery.trim().split(/\s+/).length >= 3 && (
                <button
                  type="button"
                  onClick={() => preguntarAlChat(searchQuery.trim())}
                  className="mt-3 inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full bg-[#E3E7F3] border border-[#C9D0E6] text-brand-dark text-sm font-medium hover:bg-[#D6DCEE] max-w-full"
                >
                  <span className="w-7 h-7 flex-none rounded-full bg-brand-dark text-white inline-flex items-center justify-center">
                    <IconoChat className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                  <span className="truncate">Contáselo al asistente<span className="hidden sm:inline"> y te dice a quién llamar</span></span>
                </button>
              )}
              {view === 'all' && (
                <div className="mt-3">
                  {cerca ? (
                    <span className="inline-flex items-center gap-2 pl-3 pr-1 py-1 rounded-full bg-[#E3E7F3] border border-[#C9D0E6] text-brand-dark text-sm font-medium">
                      <LocateFixed className="w-4 h-4" aria-hidden="true" />
                      Primero los más cercanos a {cerca.zona}
                      <button
                        type="button"
                        onClick={() => setCerca(null)}
                        aria-label="Dejar de ordenar por cercanía"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-full hover:bg-[#D6DCEE]"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={buscarCerca}
                      disabled={buscandoUbicacion}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#E3E7F3] border border-[#C9D0E6] text-brand-dark text-sm font-medium hover:bg-[#D6DCEE] disabled:opacity-70 transition-colors"
                    >
                      {buscandoUbicacion
                        ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        : <LocateFixed className="w-4 h-4" aria-hidden="true" />}
                      {buscandoUbicacion ? 'Buscando tu ubicación…' : 'Ver primero los más cercanos a mí'}
                    </button>
                  )}
                </div>
              )}
              {installApp.showBanner && (
                <InstallBanner onInstall={installAction.run} onDismiss={installApp.dismiss} />
              )}

              {/* Sellos de confianza */}
              <ul className="hidden sm:flex mt-4 md:mt-5 flex-wrap justify-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-gray-500">
                <li className="inline-flex items-center gap-1.5"><BadgeCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />Cada aviso es revisado</li>
                <li className="inline-flex items-center gap-1.5"><MessageCircle className="w-4 h-4 text-emerald-600" aria-hidden="true" />Contacto directo</li>
                <li className="inline-flex items-center gap-1.5"><Heart className="w-4 h-4 text-emerald-600" aria-hidden="true" />Gratis para todos</li>
              </ul>
            </section>

            {(user || savedCount > 0 || view === 'saved') && (
              <div role="tablist" aria-label="Vista" className="mb-5 hidden sm:flex gap-1 border-b border-gray-200">
                {([
                  { id: 'all', label: 'Todas', count: null },
                  ...(savedCount > 0 || view === 'saved' ? [{ id: 'saved', label: 'Guardados', count: savedCount }] : []),
                  ...(user ? [{ id: 'mine', label: 'Mis publicaciones', count: mineCount }] : []),
                  ...(isAdmin ? [{ id: 'pending', label: 'Pendientes', count: pendingCount }] : []),
                ] as { id: typeof view; label: string; count: number | null }[]).map(tab => (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={view === tab.id}
                    onClick={() => { setView(tab.id); setSelectedCategory('All'); }}
                    className={`-mb-px px-3 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                      view === tab.id ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    {tab.label}
                    {tab.count !== null && tab.count > 0 && (
                      <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                        tab.id === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            </div>
            </div>

            {/* Categorías: en compu quedan pegadas debajo del encabezado al bajar por la lista */}
            <div className="bg-white border-b border-gray-200 md:sticky md:top-16 md:z-40 md:backdrop-blur">
              <div data-tour="categorias" className="max-w-6xl mx-auto px-4 pb-4 md:pb-2">
                <CategoryFilter 
                  selectedCategory={selectedCategory} 
                  onSelectCategory={setSelectedCategory} 
                  counts={categoryCounts}
                />
              </div>
            </div>

            <div className="max-w-6xl mx-auto px-4">

            {loadError && (
              <div className="max-w-2xl mx-auto mt-6 bg-red-50 text-red-700 font-medium text-sm text-center rounded-lg py-3 px-4">
                {loadError}{' '}
                <button onClick={loadJobs} className="underline">Reintentar</button>
              </div>
            )}

            {!isLoading && view === 'all' && <AvisoRecomendar jobs={jobs} />}

            {!isLoading && view === 'all' && !searchQuery.trim() && selectedCategory === 'All' && !selectedZone && !cerca && (
              <BannerTiendaInicio />
            )}

            {!isLoading && view === 'all' && !searchQuery.trim() && selectedCategory === 'All' && !selectedZone && !cerca && (
              <NovedadesInicio
                jobs={jobs.filter((j) => j.estado === 'aprobado')}
                counts={categoryCounts}
                onSelectCategory={(id) => {
                  setSelectedCategory(id);
                  setTimeout(() => document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
                }}
                onOpenJob={(j) => setSelectedJobDetail(j)}
              />
            )}

            {!isLoading && view === 'mine' && listedJobs.some((j) => vendeProductos(rubrosDe(j))) && (
              <AvisoCatalogo variante="mias" className="mt-6" />
            )}

            {!isLoading && view === 'mine' && listedJobs.some((j) => j.estado === 'aprobado') && (
              <p className="mt-6 rounded-xl bg-white border border-gray-200 p-4 text-sm text-gray-600">
                <span className="font-semibold text-gray-900">Pedí recomendaciones a tus clientes.</span> Cuando termines un trabajo,
                tocá «Pedir recomendación» en tu publicación y mandale el link. Las recomendaciones de vecinos reales generan confianza.
              </p>
            )}

            {!isLoading && (
              <div id="resultados" className="scroll-mt-20 mt-6 sm:mt-10 flex items-baseline justify-between gap-3">
                <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-gray-900">
                  {view === 'pending'
                    ? 'Pendientes de revisión'
                    : view === 'mine'
                      ? 'Tus publicaciones'
                      : view === 'saved'
                        ? 'Tus guardados'
                      : searchQuery || selectedZone || selectedCategory !== 'All'
                        ? 'Resultados'
                        : cerca
                          ? 'Cerca tuyo'
                          : 'Todos los profesionales'}
                </h2>
                <p className="text-sm text-gray-600 text-right">
                  {view === 'all'
                    ? (profesionalesCount === 1 ? '1 profesional' : `${profesionalesCount} profesionales`)
                    : (listedJobs.length === 1 ? '1 publicación' : `${listedJobs.length} publicaciones`)}
                  {searchQuery && <> para <span className="font-medium text-gray-900">“{searchQuery}”</span></>}
                  {selectedZone && <> en <span className="font-medium text-gray-900">{selectedZone}</span></>}
                </p>
              </div>
            )}

            {/* Listado */}
            <div className="mt-3 sm:mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-6">
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => <JobCardSkeleton key={i} />)
              ) : filteredJobs.length === 0 ? (
                <div className="col-span-full py-16 text-center">
                  <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                    <Search className="w-6 h-6 text-gray-400" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {view === 'pending' && !searchQuery && !selectedZone
                      ? 'No hay nada pendiente'
                      : view === 'mine' && !searchQuery && !selectedZone
                        ? 'Todavía no publicaste nada'
                        : view === 'saved' && !searchQuery && !selectedZone
                          ? 'Todavía no guardaste a nadie'
                        : searchQuery || selectedZone ? 'No encontramos resultados' : 'Todavía no hay publicaciones acá'}
                  </h3>
                  <p className="mt-1 text-gray-600 max-w-sm mx-auto">
                    {view === 'saved' && !searchQuery
                      ? 'Tocá el corazón de un profesional para tenerlo a mano acá.'
                      : searchQuery
                      ? `Probá con otra palabra o mirá todas las categorías.`
                      : 'Si ofrecés este servicio, podés ser el primero en publicar.'}
                  </p>
                  {view === 'all' && (searchQuery.trim() || selectedCategory !== 'All' || selectedZone) && (
                    <PedidoWhatsApp
                      que={
                        searchQuery.trim() ||
                        (CATEGORIES_CONFIG.find((c) => c.id === selectedCategory)?.label.toLowerCase() ??
                          (selectedCategory !== 'All' ? `algo de ${String(selectedCategory).toLowerCase()}` : null))
                      }
                      zona={selectedZone || null}
                      rubro={selectedCategory !== 'All' ? String(selectedCategory) : null}
                    />
                  )}
                  {view === 'all' && searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => preguntarAlChat(searchQuery.trim())}
                      className="mt-5 inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full bg-[#E3E7F3] border border-[#C9D0E6] text-brand-dark text-sm font-medium hover:bg-[#D6DCEE]"
                    >
                      <span className="w-7 h-7 flex-none rounded-full bg-brand-dark text-white inline-flex items-center justify-center">
                        <IconoChat className="w-[18px] h-[18px]" aria-hidden="true" />
                      </span>
                      Preguntale al asistente
                    </button>
                  )}
                  <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
                    {(searchQuery || selectedCategory !== 'All' || selectedZone) && (
                      <button
                        onClick={() => { setSearchQuery(''); setSelectedCategory('All'); setSelectedZone(''); }}
                        className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Ver todo
                      </button>
                    )}
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-4 py-2.5 rounded-lg bg-brand-strong hover:bg-brand-strong-hover text-white text-sm font-semibold"
                    >
                      Publicar mi oficio
                    </button>
                  </div>
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {listedJobs.slice(0, visibles + asoman).map((job, i) => (
                    <JobCard 
                      key={job.id} 
                      job={job} 
                      asomada={i < visibles ? undefined : asoman === 2 && i > visibles ? 'segunda' : 'primera'}
                      rubro={selectedCategory !== 'All' ? selectedCategory : undefined}
                      isAdmin={isAdmin} 
                      canManage={isAdmin || job.ownerId === user?.id}
                      esMia={job.ownerId === user?.id}
                      numeros={view === 'mine' ? numeros[job.id] : undefined}
                      resumen={isAdmin ? resumenes[job.id] : undefined}
                      onEdit={(j) => setEditingJob(j)}
                      onDeleted={(id) => setJobs(prev => prev.filter(j => j.id !== id))}
                      onStatusChanged={(id, estado) => setJobs(prev => prev.map(j => j.id === id ? { ...j, estado } : j))}
                      onClick={() => setSelectedJobDetail(job)}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>
            {!isLoading && asoman > 0 && (
              <div className="relative z-10 -mt-20 sm:-mt-60 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={verMas}
                  className="inline-flex items-center gap-2 min-h-12 px-6 rounded-xl bg-brand-dark text-white text-[15px] font-semibold shadow-[0_8px_24px_rgb(0_36_90/0.28)] hover:bg-brand-dark/90 active:scale-[0.98] transition"
                >
                  Ver más profesionales
                  <ChevronDown className="w-5 h-5" aria-hidden="true" />
                </button>
                <p className="text-sm text-gray-600" aria-live="polite">Viste {visibles} de {listedJobs.length} publicaciones</p>
              </div>
            )}
            </div>
          </main>

          {mountPost && (
            <Suspense fallback={null}>
            <PostJobModal 
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              user={user}
              onSignIn={signInWithGoogle}
              onCreated={loadJobs}
            />
            </Suspense>
          )}

          {mountEdit && (
            <Suspense fallback={null}>
            <EditJobModal 
              isOpen={!!editingJob}
              onClose={() => setEditingJob(null)}
              job={editingJob}
              isAdmin={isAdmin}
              userId={user?.id}
              onSaved={loadJobs}
            />
            </Suspense>
          )}

          {mountOnboarding && (
            <Suspense fallback={null}>
            <GuidedTour
              isOpen={showOnboarding}
              onClose={handleCloseOnboarding}
            />
            </Suspense>
          )}

          {mountAssistant && (
            <Suspense fallback={null}>
              <TucuAssistant
                open={assistantOpen && !anyModalOpen && !pedidoChat}
                onClose={() => setAssistantOpen(false)}
                consulta={consultaChat}
                jobs={jobs}
                onOpenJob={(j) => setSelectedJobDetail(j)}
                onPedir={(p) => { setAssistantOpen(false); setPedidoChat(p); }}
                onVerEnSitio={(rubro, zona) => {
                  setAssistantOpen(false);
                  setView('all');
                  setSearchQuery('');
                  setSelectedCategory(rubro ?? 'All');
                  setSelectedZone(zona ?? '');
                  setTimeout(() => document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
                }}
              />
            </Suspense>
          )}

          {pedidoChat && (
            <PedidoModal texto={pedidoChat.texto} zona={pedidoChat.zona} rubro={pedidoChat.rubro} onClose={() => setPedidoChat(null)} />
          )}

          {mountDetail && (
            <Suspense fallback={null}>
            <JobDetailModal 
              job={selectedJobDetail}
              isOpen={!!selectedJobDetail}
              onClose={() => setSelectedJobDetail(null)}
            />
            </Suspense>
          )}

          {/* Invitación a publicar antes del pie (solo en la compu: en el celu ya está el botón Publicar abajo) */}
          {view === 'all' && (
            <section className="hidden sm:block max-w-6xl mx-auto px-4 mb-12 md:mb-16">
              <div
                className={[
                  'rounded-2xl bg-brand-dark px-6 py-8 md:px-12 md:py-12 flex flex-col md:flex-row md:items-start md:justify-between gap-6',
                  // Resplandor de atardecer lejos del botón: arriba a la derecha en el celu, abajo a la izquierda en la compu
                  'bg-[radial-gradient(70%_60%_at_100%_0%,rgba(255,122,61,.5)_0%,rgba(255,90,18,.2)_35%,rgba(255,90,18,0)_72%)]',
                  'md:bg-[radial-gradient(70%_90%_at_0%_100%,rgba(255,122,61,.5)_0%,rgba(255,90,18,.2)_35%,rgba(255,90,18,0)_72%)]',
                ].join(' ')}
              >
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">¿Ofrecés un servicio en Tucumán?</h2>
                  <p className="mt-2 text-gray-400 md:text-lg">Publicá gratis, mostrá tus trabajos y recibí consultas por WhatsApp.</p>
                  <PorQueGratis oscuro corto className="mt-4" />
                </div>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-brand-strong hover:bg-brand-strong-hover text-white font-semibold transition-colors flex-none"
                >
                  Publicar mi oficio
                </button>
              </div>
            </section>
          )}

          {/* Links a las páginas por rubro (las que lee Google) */}
          {view === 'all' && rubrosConGente.length > 0 && (
            <nav aria-label="Buscá por rubro" className="max-w-6xl mx-auto px-4 mb-12 md:mb-16">
              <h2 className="text-lg font-extrabold text-gray-900">Buscá por rubro</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {rubrosConGente.map((r, i) => (
                  <li
                    key={r.id}
                    className={verTodosRubros || i < 8 ? '' : i < 12 ? 'hidden sm:block' : 'hidden'}
                  >
                    <Link to={rutaRubro(r.id)} className="inline-block px-3 py-1.5 rounded-full bg-white border border-gray-300 text-sm font-semibold text-gray-700 hover:border-gray-500">
                      {tituloRubro(r.id)}
                    </Link>
                  </li>
                ))}
              </ul>
              {rubrosConGente.length > 8 && (
                <button
                  type="button"
                  onClick={() => setVerTodosRubros((v) => !v)}
                  aria-expanded={verTodosRubros}
                  className={`mt-3 text-sm font-semibold text-gray-700 underline underline-offset-4 hover:text-gray-900 ${
                    !verTodosRubros && rubrosConGente.length <= 12 ? 'sm:hidden' : ''
                  }`}
                >
                  {verTodosRubros ? 'Ver menos' : `Ver todos los rubros (${rubrosConGente.length})`}
                </button>
              )}
            </nav>
          )}

          <VolverArriba hidden={anyModalOpen || assistantOpen || typing} />
          <AyudaFlotante hidden={anyModalOpen || assistantOpen || typing || accountOpen} onOpen={() => setAssistantOpen(true)} />
          {location.pathname === '/' && (
            <GloboChat hidden={anyModalOpen || assistantOpen || typing || accountOpen || showOnboarding} onOpen={() => setAssistantOpen(true)} />
          )}

          {/* Menú de abajo en el celular */}
          <BottomNav
            active={accountOpen || view === 'mine' || view === 'pending' ? 'account' : view === 'saved' ? 'saved' : 'home'}
            savedCount={savedCount}
            hidden={(anyModalOpen && !showOnboarding) || assistantOpen || (typing && !showOnboarding)}
            avatarUrl={user?.user_metadata?.avatar_url}
            onHome={() => { setAccountOpen(false); setView('all'); setSelectedCategory('All'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            onSearch={() => { setAccountOpen(false); setView('all'); window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => document.getElementById('buscador')?.focus(), 250); }}
            onPublish={() => { setAccountOpen(false); setIsModalOpen(true); }}
            onSaved={() => { setAccountOpen(false); setView('saved'); setSelectedCategory('All'); document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
            onAccount={() => setAccountOpen((v) => !v)}
          />
          <AccountSheet
            open={accountOpen}
            onClose={() => setAccountOpen(false)}
            user={user}
            isAdmin={isAdmin}
            mineCount={mineCount}
            pendingCount={pendingCount}
            canInstall={installApp.canInstall}
            onSignIn={signInWithGoogle}
            onSignOut={handleLogout}
            onMine={() => { setView('mine'); setSelectedCategory('All'); setTimeout(() => document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}
            onStats={() => navigate('/estadisticas')}
            onPending={() => { setView('pending'); setSelectedCategory('All'); setTimeout(() => document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}
            onInstall={installAction.run}
            onHowItWorks={() => { window.scrollTo({ top: 0 }); setShowOnboarding(true); }}
            onFaq={() => setAssistantOpen(true)}
          />

          {/* Los cerros de Tucumán: el pie de página arranca en las yungas */}
          <CerrosTucuman className="mt-4 h-[124px] sm:hidden" viewBox="445 4 880 196" />
          <CerrosTucuman className="mt-4 hidden sm:block sm:h-auto sm:max-h-60" />
          <footer className="relative bg-brand-dark">
            {/* En el celular el pie completo no se muestra: todo está en "Más" del menú de abajo */}
            <div className="hidden sm:grid max-w-6xl mx-auto px-4 pt-2 pb-10 gap-8 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <p className="text-xl" translate="no">
                  <Logo sobreOscuro />
                </p>
                <p className="mt-3 text-sm text-white/70 max-w-xs leading-relaxed">
                  Profesionales y emprendedores de Tucumán, con contacto directo por WhatsApp. Cada aviso se revisa antes de publicarse.
                </p>
                <a
                  href={INSTAGRAM_OFICIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-white/85 hover:text-white"
                >
                  <span className="w-8 h-8 rounded-full bg-white/10 inline-flex items-center justify-center">
                    <Instagram className="w-4 h-4" aria-hidden="true" />
                  </span>
                  Seguinos en Instagram <span className="text-white/55">@{INSTAGRAM_OFICIAL}</span>
                </a>
              </div>
              <nav aria-label="Para profesionales" className="text-sm">
                <p className="font-semibold text-white">Para profesionales</p>
                <ul className="mt-3 space-y-2 text-white/70">
                  <li><button type="button" onClick={() => setIsModalOpen(true)} className="hover:text-white">Publicar mi oficio</button></li>
                  <li><Link to="/pedidos" className="hover:text-white">Pedidos de vecinos</Link></li>
                  <li><Link to="/catalogo" className="hover:text-white">Catálogo para emprendedores</Link></li>
                  {!user && <li><button type="button" onClick={signInWithGoogle} className="hover:text-white">Entrar a mi cuenta</button></li>}
                </ul>
              </nav>
              <nav aria-label="Ayuda" className="text-sm">
                <p className="font-semibold text-white">Ayuda</p>
                <ul className="mt-3 space-y-2 text-white/70">
                  <li><Link to="/nosotros" className="hover:text-white">Quiénes somos</Link></li>
                  <li><button type="button" onClick={() => { window.scrollTo({ top: 0 }); setShowOnboarding(true); }} className="hover:text-white">¿Cómo funciona?</button></li>
                  <li><button type="button" onClick={() => setAssistantOpen(true)} className="hover:text-white">Preguntas frecuentes</button></li>
                  {installApp.canInstall && <li><button type="button" onClick={installAction.run} className="hover:text-white">Instalar la app</button></li>}
                  <li><Link to="/privacidad" className="hover:text-white">Política de privacidad</Link></li>
                  <li><Link to="/terminos" className="hover:text-white">Términos de uso</Link></li>
                  <li><Link to="/arrepentimiento" className="hover:text-white">Botón de arrepentimiento</Link></li>
                  <li><Link to="/baja-catalogo" className="hover:text-white">Botón de baja del catálogo</Link></li>
                </ul>
              </nav>
            </div>
            {/* En el celular: el logo y una línea, así el pie no queda vacío */}
            <div className="sm:hidden px-4 -mt-9 text-center">
              <p className="text-[1.7rem]" translate="no"><Logo sobreOscuro /></p>
              <p className="mt-2 text-sm text-white/65">Profesionales y emprendedores de Tucumán</p>
              <a
                href={INSTAGRAM_OFICIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 py-1 text-sm font-medium text-white/85"
              >
                <Instagram className="w-4 h-4" aria-hidden="true" />
                @{INSTAGRAM_OFICIAL}
              </a>
            </div>
            <div className="sm:border-t border-white/10">
              <p className="max-w-6xl mx-auto px-6 sm:px-4 pt-5 sm:pt-4 pb-24 sm:pb-4 text-xs text-white/60 text-center sm:text-left">
                © {new Date().getFullYear()} TucuOficios. Un proyecto de <Link to="/nosotros" className="underline underline-offset-2 whitespace-nowrap">Matías Salazar</Link>.
                <span className="sm:hidden block mt-1">
                  <Link to="/privacidad" className="underline underline-offset-2">Privacidad</Link>
                  {' · '}<Link to="/terminos" className="underline underline-offset-2">Términos</Link>
                  {' · '}<Link to="/arrepentimiento" className="underline underline-offset-2">Arrepentimiento</Link>
                  {' · '}<Link to="/baja-catalogo" className="underline underline-offset-2">Baja</Link>
                </span>
              </p>
            </div>
          </footer>
          <IosInstallHelp open={installAction.iosHelp} onClose={installAction.closeIosHelp} />
          {signingIn && (
            <div role="status" aria-live="polite" className="fixed inset-0 z-[400] grid place-items-center bg-white/85">
              <div className="flex flex-col items-center gap-3 text-gray-900">
                <span className="w-9 h-9 rounded-full border-[3px] border-gray-200 border-t-brand-strong animate-spin" aria-hidden="true" />
                <p className="text-base font-semibold">Abriendo Google…</p>
              </div>
            </div>
          )}
        </motion.div>
      )}
      <CookieBanner paused={showOnboarding} />
    </div>
  );
}

export default function App() {
  // Una visita por carga del sitio (la base no repite el mismo dispositivo en 30 min)
  useEffect(() => {
    contar('visita');
  }, []);

  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-bg" />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/p/:id/:slug?" element={<ProfilePage />} />
        <Route path="/privacidad" element={<PrivacyPolicy />} />
        <Route path="/terminos" element={<TerminosPage />} />
        <Route path="/nosotros" element={<NosotrosPage />} />
        <Route path="/revisar-recomendacion" element={<RevisarRecomendacion />} />
        <Route path="/pedidos" element={<PedidosPage />} />
        <Route path="/catalogo" element={<CatalogoPage />} />
        <Route path="/baja-catalogo" element={<BajaCatalogoPage tipo="baja" />} />
        <Route path="/arrepentimiento" element={<BajaCatalogoPage tipo="arrepentimiento" />} />
        <Route path="/tienda/:alias" element={<TiendaPage />} />
        <Route path="/mi-tienda" element={<MiTiendaPage />} />
        <Route path="/revisar-pedido" element={<RevisarPedido />} />
        <Route path="/estadisticas" element={<EstadisticasPage />} />
        <Route path="/entregar/:codigo" element={<EntregaPage />} />
        <Route path="/rubros/:rubro/:zona?" element={<RubroZonaPage />} />
        <Route path="/:alias" element={<ProfilePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

/** Mezcla estable por día: misma fecha, mismo orden para todos; cambia a medianoche. */
function rotarDelDia<T extends { id: string }>(lista: T[]): T[] {
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Tucuman' });
  const hash = (t: string) => {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  return [...lista].sort((a, b) => hash(hoy + a.id) - hash(hoy + b.id));
}
