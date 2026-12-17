import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Loader2, MessageCircle, MapPin, BadgeCheck, Megaphone, ArrowRight } from 'lucide-react';
import { CATEGORIES_CONFIG, Job } from '../types';
import { buscarEnSitio } from '../lib/buscarChat';
import { whatsappLink } from './JobCard';
import IconoAsistente from './IconoAsistente';
import { contar, contarBusquedaVacia, contarChat } from '../lib/contador';
import { Link } from 'react-router-dom';
import { nombreVisible, etiquetaRubro } from '../types';

/** Si apareció por un rubro extra (pidió gasista y su rubro principal es Techos), se muestra primero ese */
function rubroTarjeta(j: Job, pedidos?: string[]): string {
  const principal = etiquetaRubro(j.category, j);
  if (!pedidos?.length || pedidos.includes(j.category)) return principal;
  const extra = pedidos.find((r) => j.extraCategories.includes(r));
  return extra ? `${etiquetaRubro(extra)} · ${principal}` : principal;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  /** Resultados de búsqueda que se muestran como tarjetitas */
  jobs?: Job[];
  /** Rubros que pidió, para mostrar en la tarjeta el que coincidió */
  rubros?: string[];
  /** Botón "Dejá tu pedido" con lo que buscó ya escrito */
  pedido?: PedidoChat;
  /** Botón "Ver todos en el sitio" con el rubro y la zona */
  verTodos?: { rubro: string | null; zona: string | null };
  /** Link a la página del catálogo online */
  catalogo?: boolean;
}

export interface PedidoChat { texto: string; rubro: string | null; zona: string | null }

interface TucuAssistantProps {
  open: boolean;
  onClose: () => void;
  /** Publicaciones del sitio, para buscar desde el chat */
  jobs: Job[];
  /** Abre el detalle de una publicación */
  onOpenJob: (job: Job) => void;
  /** Abre el formulario de pedido (cierra el chat) */
  onPedir: (p: PedidoChat) => void;
  /** Filtra el listado del sitio por rubro y zona (cierra el chat) */
  onVerEnSitio: (rubro: string | null, zona: string | null) => void;
}

// Verificados primero, después los más recomendados; el resto queda como venía
const mejoresPrimero = (lista: Job[]) =>
  [...lista].sort((a, b) => Number(b.verificado) - Number(a.verificado) || (b.recomendaciones ?? 0) - (a.recomendaciones ?? 0));

const etiqueta = (id: string) => CATEGORIES_CONFIG.find((c) => c.id === id)?.label ?? id;

/** Ventana de ayuda con respuestas a preguntas frecuentes. Se abre desde "¿Necesitás ayuda?" en el pie. */
const TucuAssistant = ({ open: isOpen, onClose, jobs, onOpenJob, onPedir, onVerEnSitio }: TucuAssistantProps) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: '¡Hola! Soy el asistente de TucuOficios. Escribime lo que necesitás, por ejemplo "plomero en Yerba Buena", y te muestro quiénes hay. O tocá una pregunta de abajo.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Se cuenta cada vez que se abre (sin guardar nada de lo que se escribe)
  useEffect(() => {
    if (isOpen) contarChat('abierto');
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (customMessage?: string) => {
    const textToSend = customMessage || input;
    if (!textToSend.trim() || isLoading) return;

    // Normalizar texto: minúsculas y quitar acentos básicos
    const userMessage = textToSend.trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: textToSend.trim() }]);
    setIsLoading(true);
    contarChat('pregunta');

    // Un pequeño retraso para que se sienta como una respuesta
    setTimeout(() => {
      const u = userMessage;
      const tiene = (...ps: string[]) => ps.some((x) => u.includes(x));
      let response = "No encontré una respuesta para eso. Probá escribiendo lo que necesitás, por ejemplo 'plomero en Yerba Buena' o 'masajes'. Si preferís, hablá con una persona por WhatsApp con el botón de abajo.";
      let resultados: Job[] | undefined;
      let extra: string | undefined;
      let pedido: PedidoChat | undefined;
      let verTodos: Message['verTodos'];
      let catalogo = false;
      let rubrosPedidos: string[] = [];
      const urgente = tiene('urgente', 'urgencia', 'emergencia', 'hoy', ' ya', 'ahora', 'domingo', 'feriado', '24 hs', '24 horas', 'esta noche');

      const busqueda = buscarEnSitio(textToSend, jobs);

      if (tiene('busco trabajo', 'busco empleo', 'empleo', 'curriculum', 'me postulo', 'postular', 'operario', 'atencion al cliente', 'vacante')) {
        response = "TucuOficios no es una bolsa de trabajo: acá la gente busca profesionales y emprendedores. Si ofrecés un servicio o un oficio, publicate gratis con 'Publicar oficio', y en 'Pedidos de vecinos' podés ver qué está necesitando la gente y escribirles.";
      } else if (tiene('catalogo', 'tienda online', 'tienda virtual', 'tienda web', 'tienda en la web', 'vender mis productos', 'vender productos', 'vendo productos', 'mis productos', 'vender online', 'vender por internet')) {
        response = "Sí. Para emprendedores que venden productos tenemos el catálogo online: una página con tu marca, tus productos con fotos y precios, y los pedidos te llegan por WhatsApp. El primer mes es gratis y el armado inicial lo hacemos nosotros. Después tiene un abono mensual, sin permanencia.";
        catalogo = true;
      } else if (tiene('pedido', 'pedidos', 'dejar un pedido', 'pedir algo', 'como pido')) {
        response = "Si no encontrás a quien buscás, dejá un pedido: contás qué necesitás y en qué zona, lo revisamos y se publica en 'Pedidos de vecinos' por 7 días. Los profesionales que puedan hacerlo te escriben a tu WhatsApp. Es gratis.";
        pedido = { texto: '', rubro: null, zona: null };
      } else if (tiene('recomend', 'recomiend', 'reseña', 'resena', 'opinion', 'calificar', 'puntuar')) {
        response = "Para recomendar a alguien, abrí su publicación y tocá 'Recomendar'. Contás en pocas palabras cómo te fue; la revisamos y aparece en su perfil. A los demás vecinos les sirve mucho.";
      } else if (tiene('persona', 'humano', 'soporte', 'equipo')) {
        response = "Claro. Tocá 'Hablar con una persona por WhatsApp' acá abajo y te responde alguien del equipo de TucuOficios.";
      } else if (tiene('no aparece', 'no veo', 'no encuentro mi', 'no sale', 'no figura')) {
        response = "Si la publicaste hace poco, puede estar en revisión: la aprobamos en el día. Podés ver en qué estado está en 'Mis publicaciones'. Si ya pasó más de un día, escribinos por WhatsApp con el botón de abajo.";
      } else if (tiene('tarda', 'demora', 'cuanto tiempo', 'cuando aparece', 'cuando sale', 'aprueban', 'aprobacion', 'aprobada', 'en revision')) {
        response = "Revisamos cada publicación a mano y la aprobamos en el día. Cuando está aprobada te avisamos por WhatsApp con el link para compartirla.";
      } else if (tiene('editar', 'edito', 'modific', 'borrar', 'borro', 'elimin', 'dar de baja')) {
        response = "Entrá con tu cuenta y andá a 'Mis publicaciones' (en el celular, desde 'Cuenta' en el menú de abajo). Ahí podés editarla o borrarla. Si la editás, vuelve a revisión y la aprobamos de nuevo en el día.";
      } else if (tiene('mas de un rubro', 'varios rubros', 'otro rubro', 'dos rubros', 'varias cosas', 'mas de una cosa')) {
        response = "Sí. Al publicar elegís tu rubro principal y en '¿Hacés algo más?' sumás hasta 3 rubros más. Así te encuentran en todos con una sola publicación.";
      } else if (tiene('cuantas publicaciones', 'varias publicaciones', 'mas de una publicacion', 'limite')) {
        response = "Cada cuenta puede tener hasta 5 publicaciones. Si hacés varias cosas, te conviene una sola publicación con varios rubros.";
      } else if (tiene('compartir', 'comparto', 'difundir', 'link', ' qr', 'codigo qr', 'historia')) {
        response = "Cada publicación tiene su link corto (por ejemplo tucuoficios.net.ar/tu-nombre). Desde 'Mis publicaciones' también podés descargar tu código QR y una imagen lista para historias de Instagram o WhatsApp.";
      } else if (tiene('seguro', 'confiable', 'confianza', 'estafa', 'verific', 'revisan')) {
        response = "Cada aviso se revisa antes de publicarse, y los que tienen el tilde azul ya fueron verificados. El trato y el pago se arreglan directo entre ustedes por WhatsApp: TucuOficios no cobra ni intermedia. Antes de contratar, pedí fotos de trabajos y referencias.";
      } else if (tiene('publicar', 'publico', 'anuncio', 'postear')) {
        response = "Para publicar tu oficio, tocá el botón naranja 'Publicar oficio' de arriba (en el celular está abajo). Entrás con tu cuenta de Google. Completás el formulario y listo: revisamos tu publicación y la aprobamos en el día.";
      } else if (tiene('gratis', 'precio', 'costo', 'pagar', 'cobran')) {
        response = "Hoy publicar en TucuOficios es gratis: no te pedimos tarjeta, no cobramos comisión y los clientes te escriben directo a tu WhatsApp, sin intermediarios. Buscar y contactar profesionales tampoco tiene costo. Aparte, para quien vende productos hay un catálogo online opcional, con 1 mes gratis.";
        catalogo = true;
      } else if (busqueda) {
        rubrosPedidos = busqueda.rubros;
        const rubroId = busqueda.rubros[0] ?? null;
        const rubro = rubroId ? etiqueta(rubroId) : null;
        const que = rubro ? ` de ${rubro.toLowerCase()}` : '';
        const donde = busqueda.zona ? ` en ${busqueda.zona}` : '';
        const textoPedido = `Busco ${rubro ? rubro.toLowerCase() : textToSend.trim()}${donde}. `;
        // Del chat no se guarda lo escrito: solo el rubro y la zona que se reconocieron
        if (!busqueda.jobs.length && rubro) contarBusquedaVacia({ rubro, zona: busqueda.zona, origen: 'chat' });
        contarChat(busqueda.jobs.length || busqueda.otrasZonas.length ? 'con_resultados' : 'sin_resultados');
        if (busqueda.jobs.length) {
          const n = busqueda.jobs.length;
          response = n === 1 ? `Encontré 1 opción${que}${donde}:` : `Encontré ${n} opciones${que}${donde}:`;
          resultados = mejoresPrimero(busqueda.jobs).slice(0, 4);
          extra = urgente
            ? 'Como es urgente, escribile a 2 o 3 y preguntá quién puede hoy.'
            : 'Tocá una para ver sus trabajos, o el botón verde para escribirle.';
          if (n > 4 && rubroId) verTodos = { rubro: rubroId, zona: busqueda.zona };
        } else if (busqueda.otrasZonas.length) {
          response = `${busqueda.zona ? `En ${busqueda.zona}` : 'En esa zona'} todavía no hay nadie${que}, pero sí en otras zonas:`;
          resultados = mejoresPrimero(busqueda.otrasZonas).slice(0, 4);
          extra = 'Muchos se mueven por toda la provincia: preguntales si llegan hasta tu zona.';
          pedido = { texto: textoPedido, rubro: rubroId, zona: busqueda.zona };
        } else {
          response = rubro
            ? `Todavía no tenemos publicaciones${que}${donde}. Dejá tu pedido y los profesionales que puedan hacerlo te escriben a tu WhatsApp.`
            : `No encontré publicaciones con eso${donde}. Probá con el oficio ('plomero', 'masajes', 'imprenta') o dejá tu pedido y te escriben.`;
          pedido = { texto: textoPedido, rubro: rubroId, zona: busqueda.zona };
        }
      } else if (tiene('mi zona', 'cerca', 'zona')) {
        response = "Escribime el oficio y la zona, por ejemplo 'mecánico en Yerba Buena', y te muestro quiénes hay. También podés elegir la zona en el buscador de arriba o tocar 'Ver primero los más cercanos a mí'.";
      } else if (tiene('como busco', 'buscar')) {
        response = "Escribime acá lo que necesitás, por ejemplo 'plomero en Tafí Viejo', y te muestro quiénes hay. También podés usar el buscador de arriba o 'Cerca tuyo' para ver primero a los de tu zona.";
      } else if (tiene('contacto', 'whatsapp', 'llamar', 'hablar')) {
        response = "Para hablar con un profesional, buscá su tarjeta y tocá el botón verde de WhatsApp. Te abre directamente su WhatsApp para que acuerden el trabajo.";
      } else if (tiene('categoria', 'rubro', 'oficio')) {
        response = "Tenemos rubros de todo tipo: Hogar, Construcción, Tecnología, Vehículos, Salud, Educación, Eventos, Mascotas, Emprendimientos y más. Decime qué necesitás y te muestro quiénes hay.";
      } else if (tiene('hola', 'buen', 'asistente', 'quien')) {
        response = "¡Hola! Soy el asistente de TucuOficios. Decime qué necesitás (por ejemplo 'plomero en Yerba Buena') y te muestro quiénes hay, o preguntame cómo publicar.";
      } else if (tiene('matias', 'administrador', 'dueño', 'dueno')) {
        response = "Matias es quien administra el sitio. Podés contactarlo si tenés dudas técnicas o querés sugerir una mejora para la página.";
      } else if (tiene('busco', 'necesito', 'donde hay', 'alguien que')) {
        response = "Contame qué oficio o producto buscás (por ejemplo 'plomero', 'masajes' o 'clases de inglés') y, si querés, en qué zona. Te muestro quiénes hay.";
      }

      if (!busqueda && response.startsWith('No encontré una respuesta')) contarChat('sin_resultados');
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: response, ...(!resultados && pedido ? { pedido } : {}), ...(catalogo ? { catalogo } : {}) },
        ...(resultados ? [{ role: 'assistant' as const, content: extra ?? '', jobs: resultados, rubros: rubrosPedidos, verTodos, pedido }] : []),
      ]);
      setIsLoading(false);
    }, 700);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="fondo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-[94] bg-black/35 sm:hidden"
          />
        )}
      </AnimatePresence>
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto md:bottom-6 md:right-6 z-[95]">
      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            role="dialog"
            aria-label="Ayuda"
            className="sm:w-[360px] h-[480px] max-h-[75vh] bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-300 flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-brand-dark">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-brand-strong rounded-full flex items-center justify-center">
                  <IconoAsistente auricular="#1E2A5A" className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-sm text-white">Ayuda</h3>
                  <p className="text-xs text-gray-300">Buscá profesionales o hacé tu consulta</p>
                </div>
                <button onClick={onClose} aria-label="Cerrar ayuda" className="p-2 -mr-2 rounded-full text-gray-300 hover:bg-white/10 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div 
              ref={scrollRef}
              className="flex-grow overflow-y-auto p-4 space-y-3 bg-gray-50"
            >
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: m.role === 'user' ? 20 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.jobs ? (
                    <div className="w-full space-y-2">
                      {m.jobs.map((j) => (
                        <div key={j.id} className="flex items-center gap-2.5 bg-white border border-gray-200 rounded-xl p-2">
                          <button
                            type="button"
                            onClick={() => onOpenJob(j)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                            aria-label={`Ver la publicación de ${j.professionalName}`}
                          >
                            {j.thumbUrl || j.imageUrl ? (
                              <img src={j.thumbUrl || j.imageUrl} alt="" loading="lazy" className="w-11 h-11 rounded-lg object-cover flex-none bg-gray-100" />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-gray-100 flex-none" />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate flex items-center gap-1">
                                {nombreVisible(j)}
                                {j.verificado && <BadgeCheck className="w-3.5 h-3.5 flex-none text-sky-600" aria-label="Verificado" />}
                              </p>
                              <p className="text-xs text-gray-500 truncate">{rubroTarjeta(j, m.rubros)}</p>
                              <p className="text-xs text-gray-500 truncate flex items-center gap-1"><MapPin className="w-3 h-3 flex-none" aria-hidden="true" />{j.zone}</p>
                            </div>
                          </button>
                          <a
                            href={whatsappLink(j)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => { contar('whatsapp', j.id); contarChat('whatsapp'); }}
                            aria-label={`Escribirle por WhatsApp a ${j.professionalName}`}
                            className="flex-none w-10 h-10 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 inline-flex items-center justify-center"
                          >
                            <MessageCircle className="w-5 h-5" />
                          </a>
                        </div>
                      ))}
                      {m.content && <p className="text-xs text-gray-500 px-1">{m.content}</p>}
                      {m.verTodos && (
                        <button
                          type="button"
                          onClick={() => onVerEnSitio(m.verTodos!.rubro, m.verTodos!.zona)}
                          className="mx-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-dark hover:underline"
                        >
                          Ver todos en el sitio <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                      {m.pedido && <BotonPedido onClick={() => { contarChat('pedido'); onPedir(m.pedido!); }} />}
                    </div>
                  ) : (
                  <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    m.role === 'user' 
                      ? 'bg-brand-dark text-white rounded-br-md' 
                      : 'bg-white text-gray-700 border border-gray-200 rounded-bl-md'
                  }`}>
                    {m.content}
                    {m.pedido && <div className="mt-2"><BotonPedido onClick={() => { contarChat('pedido'); onPedir(m.pedido!); }} /></div>}
                    {m.catalogo && (
                      <Link
                        to="/catalogo"
                        onClick={onClose}
                        className="mt-2 flex w-fit items-center gap-1 text-xs font-semibold text-brand-dark hover:underline"
                      >
                        Ver el catálogo <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                  )}
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 px-3.5 py-2.5 rounded-2xl rounded-bl-md flex items-center gap-2">
                    <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
                    <span className="text-xs text-gray-500">Escribiendo…</span>
                  </div>
                </div>
              )}
            </div>

            {/* Suggestions */}
            <div className="p-2 border-t border-gray-100 bg-white">
              <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 sm:flex-wrap sm:overflow-visible">
                {['¿Cómo busco?', '¿Cómo dejo un pedido?', '¿Cómo publico?', '¿Es gratis?'].map((s, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(s)}
                    className="flex-shrink-0 px-3 py-1.5 bg-white text-xs text-gray-600 rounded-full border border-gray-200 hover:border-gray-400 hover:text-gray-900 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <a
              href="https://wa.me/5493813217398?text=Hola%20TucuOficios%2C%20tengo%20una%20consulta%3A%20"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 border-t border-gray-100"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Hablar con una persona por WhatsApp
            </a>

            {/* Input */}
            <div className="p-3 bg-white border-t border-gray-100">
              <div className="relative flex items-center">
                <input
                  type="text"
                  placeholder="Escribí tu mensaje..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  aria-label="Tu pregunta"
                  className="w-full bg-white border border-gray-300 focus:border-gray-900 rounded-lg py-2.5 pl-3 pr-11 text-sm outline-none transition-colors"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isLoading}
                  aria-label="Enviar"
                  className={`absolute right-1.5 p-2 rounded-md transition-colors ${
                    input.trim() && !isLoading ? 'bg-brand-dark text-white' : 'text-gray-300'
                  }`}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </>
  );
};

function BotonPedido({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
    >
      <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
      Dejá tu pedido
    </button>
  );
}

export default TucuAssistant;
