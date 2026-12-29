import { Job } from '../types';

/** Emoji que encabeza el aviso en el canal de WhatsApp, según el rubro. */
const EMOJI_BY_CATEGORY: Record<string, string> = {
  // Hogar
  'Electricidad': '⚡',
  'Plomería': '🚰',
  'Gasista Matriculado': '🔥',
  'Aires': '❄️',
  'Refrigeración': '🧊',
  'Electrodomésticos': '🔌',
  'Pintura': '🖌️',
  'Limpieza': '🧽',
  'Jardinería': '🌿',
  'Piletas': '🏊',
  'Control de Plagas': '🐜',
  'Cerrajería': '🔑',
  'Vidriería': '🪟',
  'Tapicería': '🛋️',
  'Fletes y Mudanzas': '🚚',
  // Construcción
  'Albañilería': '🧱',
  'Carpintería': '🪚',
  'Herrería': '⚒️',
  'Soldadura': '🔩',
  'Techos': '🏠',
  'Durlock': '📐',
  'Ferretería y Materiales': '🔧',
  // Tecnología
  'Soporte Técnico': '💻',
  'Servicio de Celulares': '📱',
  'Cámaras y Alarmas': '📹',
  'Desarrollo Web': '🌐',
  'Diseño y Marketing': '🎨',
  // Vehículos
  'Mecánica': '🔧',
  'Gomería': '🛞',
  'Chapa y Pintura': '🚗',
  'Clases de Manejo': '🚗',
  'Electricidad del Automotor': '🔋',
  'Lavadero de Autos': '🧼',
  'Motos': '🏍️',
  'Bicicletas': '🚲',
  // Salud y cuidado
  'Enfermería': '🩺',
  'Cuidado de Personas': '🤝',
  'Niñera': '🍼',
  'Masajes': '💆',
  'Kinesiología': '🦴',
  'Nutrición': '🥗',
  'Psicología': '🧠',
  'Estética': '✨',
  'Peluquería': '💇',
  'Barbería': '💈',
  'Uñas': '💅',
  'Maquillaje': '💄',
  // Educación
  'Apoyo Escolar': '📚',
  'Idiomas': '🗣️',
  'Música': '🎵',
  'Entrenamiento Personal': '🏋️',
  // Gastronomía
  'Comidas': '🍲',
  'Panadería': '🥐',
  'Repostería': '🍰',
  // Eventos
  'Fotografía': '📷',
  'DJ y Sonido': '🎧',
  'Catering': '🍽️',
  'Animación': '🎈',
  'Decoración de Eventos': '🎀',
  'Alquiler para Eventos': '🪑',
  // Mascotas
  'Peluquería Canina': '🐶',
  'Veterinaria / Paseadores': '🐾',
  'Paseo de Perros': '🦮',
  'Guardería de Mascotas': '🏡',
  // Servicios profesionales
  'Contabilidad': '🧮',
  'Gestoría': '📄',
  'Fotocopias e Impresiones': '🖨️',
  'Imprenta y Gráfica': '🖨️',
  'Abogacía': '⚖️',
  'Arquitectura': '📐',
  // Emprendimientos
  'Ropa y Accesorios': '👕',
  'Cocina y Hogar': '🍳',
  'Celulares y Electrónica': '📱',
  'Belleza y Cosmética': '💄',
  'Mates y Accesorios': '🧉',
  'Suplementos': '💪',
  'Otros Productos': '🛍️',
  // Varios
  'Costura': '🧵',
  'Sastrería': '🪡',
  'Reparación de Calzado': '👞',
  'Tatuajes': '🖋️',
  'Otros': '📌',
  'Mantenimiento General': '🧰',
  'Lavandería': '🧺',
  'Tanques y Bombas': '💧',
  'Pisos y Revestimientos': '🧩',
  'Aberturas': '🚪',
  'Energía Solar': '☀️',
  'Electrónica y TV': '📺',
  'Grúa y Auxilio': '🚛',
  'Traslados': '🚕',
  'Odontología': '🦷',
  'Podología': '🦶',
  'Fonoaudiología': '👂',
  'Psicopedagogía': '🧩',
  'Acompañante Terapéutico': '🤝',
  'Danza': '💃',
  'Computación': '🖥️',
  'Arte y Manualidades': '🎨',
  'Salones de Fiestas': '🏛️',
  'Barra de Tragos': '🍹',
  'Inflables y Juegos': '🏰',
  'Adiestramiento Canino': '🐕',
  'Escribanía': '✒️',
  'Seguros': '🛡️',
  'Agrimensura': '📏',
  'Traducciones': '🌎',
  'Relojería': '⌚',
  'Afilado': '🔪',
};

export const categoryEmoji = (categoryId: string) => EMOJI_BY_CATEGORY[categoryId] ?? '📌';

const LARGO_MAX = 160;

/** Deja la descripción en una o dos frases: corta en un punto si se puede, y si no, en una palabra entera. */
export function resumir(texto: string, max = LARGO_MAX): string {
  const t = texto.trim().replace(/\s+/g, ' ');
  if (t.length <= max) return t;
  const corte = t.slice(0, max);
  const punto = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('! '), corte.lastIndexOf('? '));
  if (punto > max * 0.4) return corte.slice(0, punto + 1);
  return `${corte.slice(0, corte.lastIndexOf(' ')).replace(/[\s,;:.-]+$/, '')}…`;
}

/**
 * Texto listo para pegar en el canal de WhatsApp. Es corto porque la vista previa ya muestra la foto y el nombre.
 * Lleva un solo link, el del perfil y con "https://": WhatsApp arma la vista previa con el primero que encuentra.
 */
export function channelText(job: Job, profileUrl: string): string {
  // Un link escrito en la descripción le ganaría la vista previa al del perfil
  const descripcion = resumir(job.description.replace(/(?:https?:\/\/|www\.)\S+/gi, ''));
  return [
    `${categoryEmoji(job.category)} *${job.title.trim()}*`,
    `${job.professionalName.trim()} · 📍 ${job.zone}`,
    ...(descripcion ? ['', descripcion] : []),
    '',
    '👉 Mirá sus trabajos y escribile:',
    profileUrl,
    '',
    '_¿Conocés a alguien que lo necesite? Reenviáselo._',
  ].join('\n');
}
