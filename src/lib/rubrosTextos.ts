/**
 * Textos de las páginas por rubro. Sin imports: lo usan también las
 * funciones de Netlify (la página para Google y el sitemap).
 */

/** Cómo busca la gente: "Plomeros", no "Plomería" (clave = id del rubro) */
export const PERSONAS: Record<string, string> = {
  Electricidad: 'Electricistas',
  Plomería: 'Plomeros',
  'Gasista Matriculado': 'Gasistas',
  Aires: 'Técnicos de aire acondicionado',
  Refrigeración: 'Técnicos en refrigeración',
  Electrodomésticos: 'Técnicos de electrodomésticos',
  Pintura: 'Pintores',
  Limpieza: 'Servicio de limpieza',
  Jardinería: 'Jardineros',
  Piletas: 'Mantenimiento de piletas',
  Cerrajería: 'Cerrajeros',
  Albañilería: 'Albañiles',
  Carpintería: 'Carpinteros',
  Herrería: 'Herreros',
  Mecánica: 'Mecánicos',
  'Fletes y Mudanzas': 'Fletes y mudanzas',
  'Apoyo Escolar': 'Profes de apoyo escolar',
  Peluquería: 'Peluquerías',
  Barbería: 'Barberías',
  'Imprenta y Gráfica': 'Imprentas y gráficas',
  'Belleza y Cosmética': 'Belleza y cosmética',
  'Celulares y Electrónica': 'Arreglo de celulares',
  'Clases de Manejo': 'Clases de manejo',
  'Cocina y Hogar': 'Artículos de cocina y hogar',
  'Cuidado de Personas': 'Cuidadores de adultos mayores',
  'Diseño y Marketing': 'Diseño de logos y redes',
  Enfermería: 'Enfermeros a domicilio',
  'Entrenamiento Personal': 'Entrenadores personales',
  'Ferretería y Materiales': 'Ferreterías y materiales',
  Masajes: 'Masajes',
  'Mates y Accesorios': 'Mates y bombillas',
  Nutrición: 'Nutricionistas',
  'Ropa y Accesorios': 'Ropa y accesorios',
  'Soporte Técnico': 'Técnicos de computadoras',
  'Veterinaria / Paseadores': 'Veterinarios y paseadores de perros',
};

/** Un párrafo propio por rubro (los que no tienen uno usan el general) */
export const INTROS: Record<string, string> = {
  Plomería: 'Pérdidas, canillas que gotean, destapes, termotanques y cambios de cañerías.',
  Electricidad: 'Instalaciones, tableros, cortes de luz, enchufes que no andan y arreglos eléctricos.',
  'Gasista Matriculado': 'Instalaciones de gas, calefones, cocinas y revisiones. Pedí que sea matriculado.',
  Aires: 'Instalación, service y carga de gas de aires acondicionados, antes de que apriete el calor.',
  'Fletes y Mudanzas': 'Mudanzas, traslados de muebles y fletes chicos o grandes.',
  Pintura: 'Pintura de interiores, frentes y rejas, y arreglos de humedad.',
  Cerrajería: 'Aperturas, cambio de cerraduras y copias de llaves.',
  Albañilería: 'Arreglos, ampliaciones, revoques, contrapisos y trabajos de obra.',
  Refrigeración: 'Heladeras, freezers y cámaras de frío que no enfrían o pierden gas.',
  Electrodomésticos: 'Lavarropas, heladeras, microondas y otros electrodomésticos que dejaron de andar.',
  Carpintería: 'Muebles a medida, placares, puertas y arreglos en madera.',
  Herrería: 'Rejas, portones, estructuras y soldaduras.',
  Jardinería: 'Corte de pasto, poda, limpieza de terrenos y mantenimiento de jardines.',
  Limpieza: 'Limpieza de casas, oficinas y final de obra.',
  Mecánica: 'Service, frenos, tren delantero y arreglos del auto.',
  Piletas: 'Limpieza, desagote, mantenimiento y puesta a punto de piletas para el verano.',
  'Fotocopias e Impresiones': 'Fotocopias, impresiones a color y en blanco y negro, anillados y escaneos.',
  'Imprenta y Gráfica': 'Tarjetas, folletos, talonarios, banners, vinilos, stickers y cartelería.',
  'Belleza y Cosmética': 'Uñas, pestañas, depilación, maquillaje, podoestética y cuidado personal.',
  'Celulares y Electrónica': 'Cambio de pantalla y batería, celulares que no cargan y arreglos de electrónica.',
  'Clases de Manejo': 'Clases para aprender a manejar o perder el miedo, con auto propio o del instructor.',
  'Cocina y Hogar': 'Ollas, utensilios y artículos para la cocina y la casa.',
  'Cuidado de Personas': 'Acompañamiento y cuidado de adultos mayores y personas que lo necesiten, de día o de noche.',
  'Diseño y Marketing': 'Logos, flyers, manejo de redes sociales y publicidad para tu negocio.',
  Enfermería: 'Inyecciones, curaciones, control de presión y cuidados de enfermería a domicilio.',
  'Entrenamiento Personal': 'Rutinas, entrenamiento personalizado y clases para ponerte en forma.',
  'Ferretería y Materiales': 'Herramientas, materiales de construcción y todo lo que necesitás para tu obra o arreglo.',
  Masajes: 'Masajes descontracturantes, relajantes y terapéuticos.',
  'Mates y Accesorios': 'Mates, bombillas, materas y accesorios, también para regalar.',
  Nutrición: 'Planes de alimentación y consultas con nutricionistas.',
  'Ropa y Accesorios': 'Ropa, calzado y accesorios de emprendedores de Tucumán.',
  'Soporte Técnico': 'Arreglo de computadoras y notebooks, formateo, instalación de programas y redes.',
  'Veterinaria / Paseadores': 'Atención veterinaria, paseos y cuidado de mascotas.',
  'Apoyo Escolar': 'Clases particulares y ayuda con la tarea, para primaria, secundaria y facultad.',
};

export const INTRO_GENERAL = 'Gente de Tucumán que ofrece este servicio.';

/** Rubros de "varios": tienen página, pero no se la ofrecemos a Google */
export const RUBROS_SIN_GOOGLE = new Set(['Otros', 'Otros Productos']);
