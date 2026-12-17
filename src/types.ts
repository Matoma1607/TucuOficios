export interface Job {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  extraCategories: string[]; // hasta 3 rubros más, además del principal
  zone: string;
  professionalName: string;
  negocio: string | null;    // nombre del emprendimiento o negocio (opcional)
  alias: string | null;      // link corto: tucuoficios.net.ar/<alias>
  whatsapp: string; // formato 549XXXXXXXXXX
  instagram: string | null; // usuario, sin @
  imageUrl: string;          // portada
  thumbUrl: string;          // portada en miniatura (listado)
  cardUrl: string;           // portada mediana (tarjeta en compu)
  imagePath: string | null;
  photoUrls: string[];       // todas las fotos, la portada primero
  photoPaths: string[];
  createdAt: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  verificado: boolean;       // lo marca el admin después de comprobar los datos
  recomendaciones: number;   // recomendaciones aprobadas de clientes
  tienda?: string | null;    // alias de su catálogo online activo (tucuoficios.net.ar/tienda/<alias>)
  rubroOtro: string | null;  // qué hace, cuando eligió "Otros servicios" u "Otros productos"
  description: string;
}

/** Nombre que se muestra: el del negocio si tiene, si no el de la persona */
export const nombreVisible = (job: Pick<Job, 'negocio' | 'professionalName'>) => job.negocio || job.professionalName;

export type Category = string;

export interface CategoryInfo {
  id: string;
  label: string;
  section: string;
  iconName: string; // Nombre del icono de Lucide
}

// Secciones en el orden en que se muestran, con su ícono de Lucide y sus colores
// (fondo gris parejo + ícono azul marino de la marca, para todas igual).
export interface SectionInfo { id: string; iconName: string; tint: string; ink: string }

export const SECTIONS: SectionInfo[] = [
  { id: 'Hogar', iconName: 'House', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Construcción', iconName: 'HardHat', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Tecnología', iconName: 'Cpu', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Vehículos', iconName: 'Car', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Salud y Cuidado', iconName: 'HeartPulse', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Educación', iconName: 'BookOpen', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Gastronomía', iconName: 'Utensils', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Eventos', iconName: 'PartyPopper', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Mascotas', iconName: 'Dog', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Servicios Profesionales', iconName: 'Briefcase', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Emprendimientos', iconName: 'Store', tint: '#E8EBF0', ink: '#1E2A5A' },
  { id: 'Varios', iconName: 'Shapes', tint: '#E8EBF0', ink: '#1E2A5A' },
];

const DEFAULT_SECTION: SectionInfo = { id: 'Varios', iconName: 'Shapes', tint: '#E8EBF0', ink: '#1E2A5A' };

/** Colores e ícono de la sección a la que pertenece una categoría. */
export function sectionOf(categoryId: string): SectionInfo {
  const section = CATEGORIES_CONFIG.find(c => c.id === categoryId)?.section;
  return SECTIONS.find(s => s.id === section) ?? DEFAULT_SECTION;
}

// El "id" se guarda en la base de datos: no cambiar los existentes.
export const CATEGORIES_CONFIG: CategoryInfo[] = [
  // Hogar
  { id: 'Electricidad', label: 'Electricidad', section: 'Hogar', iconName: 'Zap' },
  { id: 'Plomería', label: 'Plomería', section: 'Hogar', iconName: 'Droplets' },
  { id: 'Gasista Matriculado', label: 'Gasista', section: 'Hogar', iconName: 'Flame' },
  { id: 'Aires', label: 'Aire acondicionado', section: 'Hogar', iconName: 'Wind' },
  { id: 'Refrigeración', label: 'Refrigeración', section: 'Hogar', iconName: 'Snowflake' },
  { id: 'Electrodomésticos', label: 'Reparación de electrodomésticos', section: 'Hogar', iconName: 'WashingMachine' },
  { id: 'Pintura', label: 'Pintura', section: 'Hogar', iconName: 'Paintbrush' },
  { id: 'Limpieza', label: 'Limpieza', section: 'Hogar', iconName: 'Sparkles' },
  { id: 'Jardinería', label: 'Jardinería', section: 'Hogar', iconName: 'Leaf' },
  { id: 'Piletas', label: 'Piletas', section: 'Hogar', iconName: 'Waves' },
  { id: 'Control de Plagas', label: 'Control de plagas', section: 'Hogar', iconName: 'Bug' },
  { id: 'Cerrajería', label: 'Cerrajería', section: 'Hogar', iconName: 'Key' },
  { id: 'Vidriería', label: 'Vidriería', section: 'Hogar', iconName: 'AppWindow' },
  { id: 'Tapicería', label: 'Tapicería', section: 'Hogar', iconName: 'Sofa' },
  { id: 'Fletes y Mudanzas', label: 'Fletes y mudanzas', section: 'Hogar', iconName: 'Truck' },
  { id: 'Mantenimiento General', label: 'Mantenimiento general', section: 'Hogar', iconName: 'Wrench' },
  { id: 'Lavandería', label: 'Lavandería y planchado', section: 'Hogar', iconName: 'WashingMachine' },
  { id: 'Tanques y Bombas', label: 'Tanques y bombas de agua', section: 'Hogar', iconName: 'Droplets' },

  // Construcción
  { id: 'Albañilería', label: 'Albañilería', section: 'Construcción', iconName: 'BrickWall' },
  { id: 'Carpintería', label: 'Carpintería', section: 'Construcción', iconName: 'Hammer' },
  { id: 'Herrería', label: 'Herrería', section: 'Construcción', iconName: 'Anvil' },
  { id: 'Soldadura', label: 'Soldadura', section: 'Construcción', iconName: 'Flame' },
  { id: 'Techos', label: 'Techos e impermeabilización', section: 'Construcción', iconName: 'House' },
  { id: 'Durlock', label: 'Durlock y yesería', section: 'Construcción', iconName: 'PanelsTopLeft' },
  { id: 'Pisos y Revestimientos', label: 'Pisos y revestimientos', section: 'Construcción', iconName: 'BrickWall' },
  { id: 'Aberturas', label: 'Aberturas de aluminio y PVC', section: 'Construcción', iconName: 'AppWindow' },
  { id: 'Energía Solar', label: 'Energía solar', section: 'Construcción', iconName: 'Zap' },
  { id: 'Ferretería y Materiales', label: 'Ferretería y materiales', section: 'Construcción', iconName: 'Wrench' },

  // Tecnología
  { id: 'Soporte Técnico', label: 'Soporte técnico', section: 'Tecnología', iconName: 'Monitor' },
  { id: 'Servicio de Celulares', label: 'Reparación de celulares', section: 'Tecnología', iconName: 'Smartphone' },
  { id: 'Electrónica y TV', label: 'Reparación de TV y electrónica', section: 'Tecnología', iconName: 'Monitor' },
  { id: 'Cámaras y Alarmas', label: 'Cámaras y alarmas', section: 'Tecnología', iconName: 'Cctv' },
  { id: 'Desarrollo Web', label: 'Desarrollo web', section: 'Tecnología', iconName: 'Code' },
  { id: 'Diseño y Marketing', label: 'Diseño y marketing', section: 'Tecnología', iconName: 'Palette' },

  // Vehículos
  { id: 'Mecánica', label: 'Mecánica', section: 'Vehículos', iconName: 'Wrench' },
  { id: 'Gomería', label: 'Gomería', section: 'Vehículos', iconName: 'CircleDot' },
  { id: 'Chapa y Pintura', label: 'Chapa y pintura', section: 'Vehículos', iconName: 'SprayCan' },
  { id: 'Clases de Manejo', label: 'Clases de manejo', section: 'Vehículos', iconName: 'Car' },
  { id: 'Electricidad del Automotor', label: 'Electricidad del automotor', section: 'Vehículos', iconName: 'BatteryCharging' },
  { id: 'Lavadero de Autos', label: 'Lavadero de autos', section: 'Vehículos', iconName: 'Droplet' },
  { id: 'Motos', label: 'Motos', section: 'Vehículos', iconName: 'Motorbike' },
  { id: 'Bicicletas', label: 'Bicicletas', section: 'Vehículos', iconName: 'Bike' },
  { id: 'Grúa y Auxilio', label: 'Grúa y auxilio mecánico', section: 'Vehículos', iconName: 'Truck' },
  { id: 'Traslados', label: 'Traslados y remises', section: 'Vehículos', iconName: 'Car' },

  // Salud y Cuidado
  { id: 'Enfermería', label: 'Enfermería', section: 'Salud y Cuidado', iconName: 'Stethoscope' },
  { id: 'Odontología', label: 'Odontología', section: 'Salud y Cuidado', iconName: 'Stethoscope' },
  { id: 'Podología', label: 'Podología', section: 'Salud y Cuidado', iconName: 'Footprints' },
  { id: 'Fonoaudiología', label: 'Fonoaudiología', section: 'Salud y Cuidado', iconName: 'Activity' },
  { id: 'Cuidado de Personas', label: 'Cuidado de personas', section: 'Salud y Cuidado', iconName: 'Heart' },
  { id: 'Niñera', label: 'Niñera', section: 'Salud y Cuidado', iconName: 'Baby' },
  { id: 'Masajes', label: 'Masajes', section: 'Salud y Cuidado', iconName: 'HandHeart' },
  { id: 'Kinesiología', label: 'Kinesiología', section: 'Salud y Cuidado', iconName: 'Activity' },
  { id: 'Nutrición', label: 'Nutrición', section: 'Salud y Cuidado', iconName: 'Apple' },
  { id: 'Psicología', label: 'Psicología', section: 'Salud y Cuidado', iconName: 'Brain' },
  { id: 'Psicopedagogía', label: 'Psicopedagogía', section: 'Salud y Cuidado', iconName: 'Brain' },
  { id: 'Acompañante Terapéutico', label: 'Acompañante terapéutico', section: 'Salud y Cuidado', iconName: 'HandHeart' },
  { id: 'Estética', label: 'Estética', section: 'Salud y Cuidado', iconName: 'Sparkles' },
  { id: 'Peluquería', label: 'Peluquería', section: 'Salud y Cuidado', iconName: 'Scissors' },
  { id: 'Barbería', label: 'Barbería', section: 'Salud y Cuidado', iconName: 'Scissors' },
  { id: 'Uñas', label: 'Uñas', section: 'Salud y Cuidado', iconName: 'Sparkle' },
  { id: 'Maquillaje', label: 'Maquillaje', section: 'Salud y Cuidado', iconName: 'Brush' },

  // Educación
  { id: 'Apoyo Escolar', label: 'Apoyo escolar', section: 'Educación', iconName: 'GraduationCap' },
  { id: 'Idiomas', label: 'Idiomas', section: 'Educación', iconName: 'Languages' },
  { id: 'Música', label: 'Clases de música', section: 'Educación', iconName: 'Music' },
  { id: 'Danza', label: 'Clases de danza', section: 'Educación', iconName: 'Music' },
  { id: 'Computación', label: 'Clases de computación', section: 'Educación', iconName: 'Monitor' },
  { id: 'Arte y Manualidades', label: 'Arte y manualidades', section: 'Educación', iconName: 'Palette' },
  { id: 'Entrenamiento Personal', label: 'Entrenamiento', section: 'Educación', iconName: 'Dumbbell' },

  // Gastronomía
  { id: 'Comidas', label: 'Comidas y viandas', section: 'Gastronomía', iconName: 'Utensils' },
  { id: 'Panadería', label: 'Panadería', section: 'Gastronomía', iconName: 'Croissant' },
  { id: 'Repostería', label: 'Repostería', section: 'Gastronomía', iconName: 'CakeSlice' },

  // Eventos
  { id: 'Fotografía', label: 'Fotografía y video', section: 'Eventos', iconName: 'Camera' },
  { id: 'DJ y Sonido', label: 'DJ y sonido', section: 'Eventos', iconName: 'Disc3' },
  { id: 'Catering', label: 'Catering', section: 'Eventos', iconName: 'ChefHat' },
  { id: 'Animación', label: 'Animación infantil', section: 'Eventos', iconName: 'PartyPopper' },
  { id: 'Decoración de Eventos', label: 'Decoración de eventos', section: 'Eventos', iconName: 'Flower2' },
  { id: 'Alquiler para Eventos', label: 'Alquiler de vajilla y mobiliario', section: 'Eventos', iconName: 'Armchair' },
  { id: 'Salones de Fiestas', label: 'Salones de fiestas', section: 'Eventos', iconName: 'PartyPopper' },
  { id: 'Barra de Tragos', label: 'Barra de tragos', section: 'Eventos', iconName: 'Coffee' },
  { id: 'Inflables y Juegos', label: 'Inflables y juegos', section: 'Eventos', iconName: 'PartyPopper' },

  // Mascotas
  { id: 'Peluquería Canina', label: 'Peluquería canina', section: 'Mascotas', iconName: 'Dog' },
  { id: 'Veterinaria / Paseadores', label: 'Veterinaria', section: 'Mascotas', iconName: 'PawPrint' },
  { id: 'Paseo de Perros', label: 'Paseo de perros', section: 'Mascotas', iconName: 'Footprints' },
  { id: 'Guardería de Mascotas', label: 'Guardería de mascotas', section: 'Mascotas', iconName: 'HouseHeart' },
  { id: 'Adiestramiento Canino', label: 'Adiestramiento canino', section: 'Mascotas', iconName: 'Dog' },

  // Servicios profesionales
  { id: 'Contabilidad', label: 'Contabilidad', section: 'Servicios Profesionales', iconName: 'Calculator' },
  { id: 'Gestoría', label: 'Gestoría y trámites', section: 'Servicios Profesionales', iconName: 'FileText' },
  { id: 'Abogacía', label: 'Abogacía', section: 'Servicios Profesionales', iconName: 'Gavel' },
  { id: 'Escribanía', label: 'Escribanía', section: 'Servicios Profesionales', iconName: 'FileText' },
  { id: 'Seguros', label: 'Seguros', section: 'Servicios Profesionales', iconName: 'Briefcase' },
  { id: 'Arquitectura', label: 'Arquitectura', section: 'Servicios Profesionales', iconName: 'DraftingCompass' },
  { id: 'Agrimensura', label: 'Agrimensura', section: 'Servicios Profesionales', iconName: 'DraftingCompass' },
  { id: 'Traducciones', label: 'Traducciones', section: 'Servicios Profesionales', iconName: 'Languages' },
  { id: 'Fotocopias e Impresiones', label: 'Fotocopias e impresiones', section: 'Servicios Profesionales', iconName: 'Copy' },
  { id: 'Imprenta y Gráfica', label: 'Imprenta y gráfica', section: 'Servicios Profesionales', iconName: 'Printer' },

  // Emprendimientos (venta de productos)
  { id: 'Ropa y Accesorios', label: 'Ropa y accesorios', section: 'Emprendimientos', iconName: 'Shirt' },
  { id: 'Cocina y Hogar', label: 'Cocina y hogar', section: 'Emprendimientos', iconName: 'CookingPot' },
  { id: 'Celulares y Electrónica', label: 'Celulares y electrónica', section: 'Emprendimientos', iconName: 'Smartphone' },
  { id: 'Belleza y Cosmética', label: 'Belleza y cosmética', section: 'Emprendimientos', iconName: 'Sparkles' },
  { id: 'Mates y Accesorios', label: 'Mates y accesorios', section: 'Emprendimientos', iconName: 'Coffee' },
  { id: 'Suplementos', label: 'Suplementos deportivos', section: 'Emprendimientos', iconName: 'Dumbbell' },
  { id: 'Otros Productos', label: 'Otros productos', section: 'Emprendimientos', iconName: 'ShoppingBag' },

  // Varios
  { id: 'Costura', label: 'Costura y arreglos', section: 'Varios', iconName: 'Shirt' },
  { id: 'Sastrería', label: 'Sastrería', section: 'Varios', iconName: 'Shirt' },
  { id: 'Reparación de Calzado', label: 'Reparación de calzado', section: 'Varios', iconName: 'Hammer' },
  { id: 'Relojería', label: 'Relojería', section: 'Varios', iconName: 'CircleDot' },
  { id: 'Afilado', label: 'Afilado de cuchillos y herramientas', section: 'Varios', iconName: 'Scissors' },
  { id: 'Tatuajes', label: 'Tatuajes', section: 'Varios', iconName: 'PenTool' },
  { id: 'Otros', label: 'Otros servicios', section: 'Varios', iconName: 'Ellipsis' },
];

export const CATEGORIES = CATEGORIES_CONFIG.map(c => c.id);

// Localidades de Tucumán para el campo "Zona", agrupadas por región para los desplegables.
export const ZONAS_POR_REGION: { region: string; zonas: string[] }[] = [
  {
    region: 'Gran Tucumán',
    zonas: ['San Miguel de Tucumán', 'Alderetes', 'Banda del Río Salí', 'El Cadillal', 'El Manantial', 'Las Talitas', 'Los Pocitos', 'Lules', 'Raco', 'San Javier', 'San Pablo', 'Tafí Viejo', 'Yerba Buena'],
  },
  {
    region: 'Este',
    zonas: ['Bella Vista', 'Burruyacú', 'Colombres', 'Delfín Gallo', 'Los Ralos', 'Ranchillos', 'Santa Rosa de Leales'],
  },
  {
    region: 'Sur',
    zonas: ['Acheral', 'Aguilares', 'Alpachiri', 'Concepción', 'Famaillá', 'Graneros', 'Juan Bautista Alberdi', 'La Cocha', 'Monteros', 'Río Seco', 'Santa Ana', 'Santa Lucía', 'Simoca', 'Villa Quinteros'],
  },
  { region: 'Valles', zonas: ['Amaicha del Valle', 'Colalao del Valle', 'El Mollar', 'Tafí del Valle'] },
  { region: 'Norte', zonas: ['San Pedro de Colalao', 'Trancas'] },
];

/** Todas las zonas (sin agrupar) + "Todo Tucumán" para quien trabaja en toda la provincia */
export const ZONES: string[] = [...ZONAS_POR_REGION.flatMap((r) => r.zonas), 'Todo Tucumán'];

/** Máximo de rubros extra por publicación (además del principal) */
export const MAX_RUBROS_EXTRA = 3;

/** Todos los rubros de una publicación: el principal primero */
export function rubrosDe(job: { category: string; extraCategories?: string[] }): string[] {
  return [job.category, ...(job.extraCategories ?? [])];
}

/** Rubros "comodín": quien los elige escribe qué hace */
export const RUBROS_OTROS = ['Otros', 'Otros Productos'];

/** ¿Hay que pedirle que escriba qué hace? (eligió "Otros" como principal o como extra) */
export const pideRubroOtro = (category: string, extras: string[] = []) =>
  [category, ...extras].some((r) => RUBROS_OTROS.includes(r));

/** Nombre del rubro para mostrar: en "Otros" se ve lo que escribió la persona */
export function etiquetaRubro(id: string, job?: { rubroOtro?: string | null }): string {
  if (job?.rubroOtro && RUBROS_OTROS.includes(id)) return job.rubroOtro;
  return CATEGORIES_CONFIG.find((c) => c.id === id)?.label ?? id;
}
