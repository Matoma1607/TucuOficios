import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Loader2, MessageCircle, MapPin, BadgeCheck, Megaphone, ArrowRight } from 'lucide-react';
import { CATEGORIES_CONFIG, Job } from '../types';
import { buscarEnSitio, rubrosEn, zonaEn, normalizar } from '../lib/buscarChat';
import { globoChatVisto } from './GloboChat';
import { whatsappLink } from './JobCard';
import IconoChat from './IconoChat';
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
  /** Botoncitos de respuesta rápida (lo que dicen se manda como mensaje) */
  opciones?: { label: string; texto: string }[];
}

/** Elige una frase al azar, para que no conteste siempre igual */
const unaDe = (...frases: string[]) => frases[Math.floor(Math.random() * frases.length)];
/** Rubros para ofrecer cuando la consulta es muy general */
const RUBROS_HOGAR = [
  { label: 'Electricista', texto: 'electricista' }, { label: 'Plomero', texto: 'plomero' },
  { label: 'Gasista', texto: 'gasista' }, { label: 'Pintor', texto: 'pintor' },
  { label: 'Albañil', texto: 'albañil' }, { label: 'Aire acondicionado', texto: 'aire acondicionado' },
];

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
  /** Pregunta que llega desde afuera (el buscador de la home); se manda sola al abrir */
  consulta?: { texto: string; id: number } | null;
}

/** Botones de abajo: primero problemas típicos, después dudas sobre el sitio */
const SUGERENCIAS = [
  { label: 'Se cortó la luz', texto: 'no tengo luz' },
  { label: 'Pierde una canilla', texto: 'pierde la canilla' },
  { label: 'El aire no enfría', texto: 'el aire no enfria' },
  { label: 'Busco profe', texto: 'busco profe particular' },
  { label: '¿Es gratis?', texto: '¿Es gratis?' },
  { label: '¿Cómo publico?', texto: '¿Cómo publico?' },
  { label: '¿Cómo dejo un pedido?', texto: '¿Cómo dejo un pedido?' },
];

// Verificados primero, después los más recomendados; el resto queda como venía
const mejoresPrimero = (lista: Job[]) =>
  [...lista].sort((a, b) => Number(b.verificado) - Number(a.verificado) || (b.recomendaciones ?? 0) - (a.recomendaciones ?? 0));

const etiqueta = (id: string) => CATEGORIES_CONFIG.find((c) => c.id === id)?.label ?? id;

/** Ventana de ayuda con respuestas a preguntas frecuentes. Se abre desde "¿Necesitás ayuda?" en el pie. */
const TucuAssistant = ({ open: isOpen, onClose, jobs, onOpenJob, onPedir, onVerEnSitio, consulta }: TucuAssistantProps) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: '¡Hola! Soy el asistente de TucuOficios. Contame qué necesitás, por ejemplo "se me rompió la canilla" o "profe de inglés en Yerba Buena", y te muestro quién puede ayudarte.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  /** Lo último que buscó, para entender "¿y en Tafí?" o "mostrame más" */
  const ultima = useRef<{ rubros: string[]; zona: string | null; lista: Job[]; mostrados: number } | null>(null);

  // Se cuenta cada vez que se abre (sin guardar nada de lo que se escribe)
  useEffect(() => {
    if (isOpen) { contarChat('abierto'); globoChatVisto(); }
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

    // Un pequeño retraso, más largo si la pregunta es larga, para que se sienta como una respuesta
    const demora = 550 + Math.min(650, textToSend.length * 12) + Math.random() * 200;
    setTimeout(() => {
      const u = userMessage;
      const tiene = (...ps: string[]) => ps.some((x) => u.includes(x));
      const palabras = normalizar(textToSend).split(' ').filter(Boolean);
      const corto = palabras.length <= 4;
      const responder = (msgs: Message[]) => { setMessages((prev) => [...prev, ...msgs]); setIsLoading(false); };

      // --- Charla: saludos, gracias, despedidas ---
      if (corto && /^(hola|holaa+|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal)\b/.test(normalizar(textToSend)) && !rubrosEn(textToSend).length) {
        return responder([{ role: 'assistant', content: unaDe(
          '¡Hola! ¿Qué necesitás? Contame el problema o el oficio y te digo quién puede ayudarte.',
          '¡Buenas! Decime qué estás buscando, por ejemplo "se me rompió la canilla" o "profe de inglés".',
          '¡Hola! ¿En qué te ayudo? Podés contarme qué se rompió o qué servicio buscás.'),
          opciones: [{ label: 'Se cortó la luz', texto: 'no tengo luz' }, { label: 'Pierde una canilla', texto: 'pierde la canilla' }, { label: 'Busco profe', texto: 'busco profe particular' }] }]);
      }
      if (corto && /^(gracias|muchas gracias|genial|buenisimo|perfecto|joya|dale|ok|okey|listo)\b/.test(normalizar(textToSend))) {
        return responder([{ role: 'assistant', content: unaDe('¡De nada! Si necesitás otra cosa, acá estoy.', '¡Un gusto! Cualquier otra cosa, escribime.', '¡Para eso estamos! Si buscás otro servicio, contame.') }]);
      }
      if (corto && /^(chau|chao|adios|nos vemos|hasta luego)\b/.test(normalizar(textToSend))) {
        return responder([{ role: 'assistant', content: unaDe('¡Chau! Que salga todo bien.', '¡Hasta luego! Volvé cuando quieras.') }]);
      }
      // --- "Mostrame más" sobre la última búsqueda ---
      if (corto && ultima.current && /^(mas|ver mas|mostrame mas|mostra mas|otro|otros|otra|otras|hay otro|hay otros|hay mas|alguno mas|alguien mas)\b/.test(normalizar(textToSend))) {
        const ul = ultima.current;
        const siguientes = ul.lista.slice(ul.mostrados, ul.mostrados + 4);
        if (siguientes.length) {
          ul.mostrados += siguientes.length;
          const quedan = ul.lista.length - ul.mostrados;
          return responder([
            { role: 'assistant', content: unaDe('Dale, acá tenés más:', 'Mirá, estos también:', 'Te muestro otros:') },
            { role: 'assistant', content: quedan > 0 ? `Quedan ${quedan} más. Escribí "más" para verlos.` : 'Esos son todos los que hay por ahora.', jobs: siguientes, rubros: ul.rubros },
          ]);
        }
        return responder([{ role: 'assistant', content: 'Ya te mostré todos los que hay. Si querés, dejá un pedido y los profesionales te escriben.', pedido: { texto: '', rubro: ul.rubros[0] ?? null, zona: ul.zona } }]);
      }
      // --- Consulta muy general: preguntar qué tipo de arreglo ---
      if (!rubrosEn(textToSend).length && tiene('arreglo', 'arreglar', 'reparacion', 'reparar', 'refaccion', 'algo de la casa', 'algo en la casa', 'cosas de la casa', 'mantenimiento de la casa')) {
        return responder([{ role: 'assistant', content: '¿Qué tipo de arreglo? Elegí uno o contame qué pasó (por ejemplo "gotea el techo").', opciones: RUBROS_HOGAR }]);
      }
      // --- "¿Y en Tafí?": misma búsqueda de antes en otra zona ---
      let consulta = textToSend;
      if (ultima.current?.rubros.length && !rubrosEn(textToSend).length && zonaEn(textToSend)) {
        consulta = `${etiqueta(ultima.current.rubros[0])} ${textToSend}`;
      }
      let response = unaDe(
        "No te entendí bien. Contame qué necesitás con otras palabras, por ejemplo 'plomero en Yerba Buena' o 'se me cortó la luz'. Si preferís, hablá con una persona por WhatsApp con el botón de abajo.",
        "Mmm, no encontré nada con eso. Probá contarme el problema ('gotea el techo') o el oficio ('electricista'). También podés hablar con una persona por WhatsApp acá abajo.");
      let resultados: Job[] | undefined;
      let extra: string | undefined;
      let pedido: PedidoChat | undefined;
      let verTodos: Message['verTodos'];
      let catalogo = false;
      let rubrosPedidos: string[] = [];
      let opciones: Message['opciones'];
      const urgente = tiene('urgente', 'urgencia', 'emergencia', 'hoy', ' ya', 'ahora', 'domingo', 'feriado', '24 hs', '24 horas', 'esta noche');

      const busqueda = buscarEnSitio(consulta, jobs);
      // Si nombra un oficio o un problema y no pregunta por el sitio, buscamos (no contestamos una pregunta frecuente
      // por una palabra suelta: "productor de seguros" no es "¿es seguro?", "soporte técnico" no es "hablar con alguien")
      const rubrosMsg = busqueda?.rubros ?? [];
      const tn = normalizar(textToSend);
      const preguntaDelSitio = tiene('tucuoficios', 'la pagina', 'el sitio', 'mi publicacion', 'mis publicaciones', 'publicar', 'publicarme', 'publico', 'como funciona', 'catalogo', 'pedido', 'gratis', 'cobran', 'busco trabajo', 'busco empleo', 'es seguro', 'por aca', 'confiable');
      const ofrece = rubrosMsg.length > 0 && /(^|\s)(soy|hago|ofrezco|me dedico|trabajo de|trabajo como|doy clases)\s/.test(tn) && !/(^|\s)(busco|necesito)\s/.test(tn);
      const faq = (...ps: string[]) => !(rubrosMsg.length > 0 && !preguntaDelSitio) && tiene(...ps);

      if (ofrece) {
        response = `¡Qué bueno! Publicá tu oficio gratis en TucuOficios: tocá el botón naranja 'Publicar oficio' (en el celular está abajo), entrás con tu cuenta de Google y completás el formulario. Lo revisamos y lo aprobamos en el día.`;
      } else if (!rubrosMsg.length && tiene('me recomend', 'pueden recomendar', 'podes recomendar', 'podrias recomendar', 'recomendame', 'recomiendan a alguien', 'conocen a alguien', 'conoces a alguien', 'necesito ayuda', 'me ayudas', 'me podes ayudar', 'me pueden ayudar', 'algo para mi casa', 'algo de mi casa', 'algo en mi casa')) {
        response = unaDe('¡Claro! Contame qué necesitás o qué se rompió y te digo quién puede ayudarte. Por ejemplo:', '¡Dale! ¿Qué pasó o qué estás buscando? Elegí uno o contámelo con tus palabras:');
        opciones = [...RUBROS_HOGAR.slice(0, 4), { label: 'Mecánico', texto: 'mecánico' }, { label: 'Profe particular', texto: 'profe particular' }];
      } else if (faq('busco trabajo', 'busco empleo', 'empleo', 'curriculum', 'me postulo', 'postular', 'operario', 'atencion al cliente', 'vacante')) {
        response = "TucuOficios no es una bolsa de trabajo: acá la gente busca profesionales y emprendedores. Si ofrecés un servicio o un oficio, publicate gratis con 'Publicar oficio', y en 'Pedidos de vecinos' podés ver qué está necesitando la gente y escribirles.";
      } else if (faq('catalogo', 'tienda online', 'tienda virtual', 'tienda web', 'tienda en la web', 'vender mis productos', 'vender productos', 'vendo productos', 'mis productos', 'vender online', 'vender por internet')) {
        response = "Sí. Para emprendedores que venden productos tenemos el catálogo online: una página con tu marca, tus productos con fotos y precios, y los pedidos te llegan por WhatsApp. El primer mes es gratis y el armado inicial lo hacemos nosotros. Después tiene un abono mensual, sin permanencia.";
        catalogo = true;
      } else if (faq('pedido', 'pedidos', 'dejar un pedido', 'pedir algo', 'como pido')) {
        response = "Si no encontrás a quien buscás, dejá un pedido: contás qué necesitás y en qué zona, lo revisamos y se publica en 'Pedidos de vecinos' por 7 días. Los profesionales que puedan hacerlo te escriben a tu WhatsApp. Es gratis.";
        pedido = { texto: '', rubro: null, zona: null };
      } else if (faq('recomend', 'recomiend', 'reseña', 'resena', 'opinion', 'calificar', 'puntuar')) {
        response = "Para recomendar a alguien, abrí su publicación y tocá 'Recomendar'. Contás en pocas palabras cómo te fue; la revisamos y aparece en su perfil. A los demás vecinos les sirve mucho.";
      } else if (faq('persona', 'humano', 'soporte', 'equipo')) {
        response = "Claro. Tocá 'Hablar con una persona por WhatsApp' acá abajo y te responde alguien del equipo de TucuOficios.";
      } else if (faq('no aparece', 'no veo', 'no encuentro mi', 'no sale', 'no figura')) {
        response = "Si la publicaste hace poco, puede estar en revisión: la aprobamos en el día. Podés ver en qué estado está en 'Mis publicaciones'. Si ya pasó más de un día, escribinos por WhatsApp con el botón de abajo.";
      } else if (faq('tarda', 'demora', 'cuanto tiempo', 'cuando aparece', 'cuando sale', 'aprueban', 'aprobacion', 'aprobada', 'en revision')) {
        response = "Revisamos cada publicación a mano y la aprobamos en el día. Cuando está aprobada te avisamos por WhatsApp con el link para compartirla.";
      } else if (faq('editar', 'edito', 'modific', 'borrar', 'borro', 'elimin', 'dar de baja')) {
        response = "Entrá con tu cuenta y andá a 'Mis publicaciones' (en el celular, desde 'Cuenta' en el menú de abajo). Ahí podés editarla o borrarla. Si la editás, vuelve a revisión y la aprobamos de nuevo en el día.";
      } else if (faq('mas de un rubro', 'varios rubros', 'otro rubro', 'dos rubros', 'varias cosas', 'mas de una cosa')) {
        response = "Sí. Al publicar elegís tu rubro principal y en '¿Hacés algo más?' sumás hasta 3 rubros más. Así te encuentran en todos con una sola publicación.";
      } else if (faq('cuantas publicaciones', 'varias publicaciones', 'mas de una publicacion', 'limite')) {
        response = "Cada cuenta puede tener hasta 5 publicaciones. Si hacés varias cosas, te conviene una sola publicación con varios rubros.";
      } else if (faq('compartir', 'comparto', 'difundir', 'link', ' qr', 'codigo qr', 'historia')) {
        response = "Cada publicación tiene su link corto (por ejemplo tucuoficios.net.ar/tu-nombre). Desde 'Mis publicaciones' también podés descargar tu código QR y una imagen lista para historias de Instagram o WhatsApp.";
      } else if (faq('seguro', 'confiable', 'confianza', 'estafa', 'verific', 'revisan')) {
        response = "Cada aviso se revisa antes de publicarse, y los que tienen el tilde azul ya fueron verificados. El trato y el pago se arreglan directo entre ustedes por WhatsApp: TucuOficios no cobra ni intermedia. Antes de contratar, pedí fotos de trabajos y referencias.";
      } else if (faq('gratis', 'precio', 'costo', 'cuesta', 'cuanto sale', 'pagar', 'cobran')) {
        response = "Hoy publicar en TucuOficios es gratis: no te pedimos tarjeta, no cobramos comisión y los clientes te escriben directo a tu WhatsApp, sin intermediarios. Buscar y contactar profesionales tampoco tiene costo. Aparte, para quien vende productos hay un catálogo online opcional, con 1 mes gratis.";
        catalogo = true;
      } else if (faq('publicar', 'publico', 'anuncio', 'postear')) {
        response = "Para publicar tu oficio, tocá el botón naranja 'Publicar oficio' de arriba (en el celular está abajo). Entrás con tu cuenta de Google. Completás el formulario y listo: revisamos tu publicación y la aprobamos en el día.";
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
          response = n === 1
            ? unaDe(`Encontré 1 opción${que}${donde}:`, `Hay 1${que}${donde}:`)
            : unaDe(`Encontré ${n} opciones${que}${donde}:`, `Mirá, hay ${n} opciones${que}${donde}:`, `Tengo ${n} opciones${que}${donde}:`);
          const ordenados = mejoresPrimero(busqueda.jobs);
          resultados = ordenados.slice(0, 4);
          ultima.current = { rubros: busqueda.rubros, zona: busqueda.zona, lista: ordenados, mostrados: resultados.length };
          // Si no dijo zona y hay muchos, ofrecemos filtrar por las zonas donde hay gente
          if (!busqueda.zona && n > 4) {
            const cuenta = new Map<string, number>();
            for (const j of busqueda.jobs) if (j.zone !== 'Todo Tucumán') cuenta.set(j.zone, (cuenta.get(j.zone) ?? 0) + 1);
            opciones = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([z]) => ({ label: z, texto: `En ${z}` }));
          } else if (n > 4) {
            opciones = [{ label: 'Ver más', texto: 'más' }];
          }
          extra = urgente
            ? 'Como es urgente, escribile a 2 o 3 y preguntá quién puede hoy.'
            : !busqueda.zona && n > 4
              ? '¿En qué zona estás? Tocá la tuya y te muestro los más cercanos.'
              : unaDe('Tocá una para ver sus trabajos, o el botón verde para escribirle.', 'Abrí una para ver fotos de sus trabajos, o escribile directo con el botón verde.');
          if (n > 4 && rubroId) verTodos = { rubro: rubroId, zona: busqueda.zona };
        } else if (busqueda.otrasZonas.length) {
          ultima.current = { rubros: busqueda.rubros, zona: busqueda.zona, lista: mejoresPrimero(busqueda.otrasZonas), mostrados: 4 };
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

      if (!busqueda && (response.startsWith('No te entendí') || response.startsWith('Mmm'))) contarChat('sin_resultados');
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: response, ...(!resultados && pedido ? { pedido } : {}), ...(catalogo ? { catalogo } : {}) },
        ...(resultados ? [{ role: 'assistant' as const, content: extra ?? '', jobs: resultados, rubros: rubrosPedidos, verTodos, pedido, opciones }] : []),
      ]);
      setIsLoading(false);
    }, demora);
  };

  // Lo que escribió en el buscador de la home llega como primera pregunta
  const consultaHecha = useRef(0);
  useEffect(() => {
    if (!isOpen || !consulta || consulta.id === consultaHecha.current || isLoading) return;
    consultaHecha.current = consulta.id;
    handleSend(consulta.texto);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, consulta, isLoading]);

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
            className="sm:w-[360px] h-[min(620px,calc(100dvh-88px))] sm:h-[480px] sm:max-h-[75vh] bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-300 flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-brand-dark">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-brand-strong rounded-full flex items-center justify-center text-brand-dark">
                  <IconoChat relleno="#FF7A1A" className="w-6 h-6" aria-hidden="true" />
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
                      {m.opciones && <Opciones opciones={m.opciones} onElegir={(t) => handleSend(t)} />}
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
                    {m.opciones && <div className="mt-2"><Opciones opciones={m.opciones} onElegir={(t) => handleSend(t)} /></div>}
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
                {SUGERENCIAS.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => handleSend(s.texto)}
                    className="flex-shrink-0 px-3 py-1.5 bg-white text-xs text-gray-600 rounded-full border border-gray-200 hover:border-gray-400 hover:text-gray-900 transition-colors"
                  >
                    {s.label}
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
                  placeholder="Ej: se cortó la luz en Yerba Buena"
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

function Opciones({ opciones, onElegir }: { opciones: { label: string; texto: string }[]; onElegir: (t: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {opciones.map((o) => (
        <button
          key={o.label}
          type="button"
          onClick={() => onElegir(o.texto)}
          className="px-3 py-1.5 rounded-full border border-brand-dark/25 bg-white text-xs font-semibold text-brand-dark hover:bg-brand-dark hover:text-white transition-colors"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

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
