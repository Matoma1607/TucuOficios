import { Job } from '../types';
import { instagramUrl } from './instagram';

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

/** Texto listo para pegar en el canal de WhatsApp (los links quedan clickeables allá). */
export function channelText(job: Job, profileUrl: string): string {
  const lines = [
    `${categoryEmoji(job.category)} *${job.title}*`,
    `👤 ${job.professionalName}`,
    `📍 ${job.zone}`,
    '',
    job.description,
    '',
  ];
  // Sin "https://": se ve más limpio y WhatsApp igual lo hace clickeable
  const limpio = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '');
  if (job.instagram) lines.push(`📸 Instagram: ${limpio(instagramUrl(job.instagram))}`);
  lines.push(`👉 Ver trabajos y contacto: ${limpio(profileUrl)}`, '', '#TucuOficios #Tucumán');
  return lines.join('\n');
}
