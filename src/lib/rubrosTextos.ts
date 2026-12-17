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
  Suplementos: 'Suplementos deportivos',
  Nutrición: 'Nutricionistas',
  'Ropa y Accesorios': 'Ropa y accesorios',
  'Soporte Técnico': 'Técnicos de computadoras',
  'Veterinaria / Paseadores': 'Veterinarios y paseadores de perros',
  'Mantenimiento General': 'Mantenimiento general y arreglos',
  'Pisos y Revestimientos': 'Colocadores de pisos y cerámicos',
  'Electrónica y TV': 'Técnicos de TV y electrónica',
  'Odontología': 'Dentistas',
  'Podología': 'Podólogos',
  'Fonoaudiología': 'Fonoaudiólogos',
  'Psicopedagogía': 'Psicopedagogos',
  'Acompañante Terapéutico': 'Acompañantes terapéuticos',
  'Adiestramiento Canino': 'Adiestradores de perros',
  'Escribanía': 'Escribanos',
  'Seguros': 'Productores de seguros',
  'Agrimensura': 'Agrimensores',
  'Traducciones': 'Traductores',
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
  Suplementos: 'Proteínas, creatina y suplementos para entrenar, de emprendedores de Tucumán.',
  Nutrición: 'Planes de alimentación y consultas con nutricionistas.',
  'Ropa y Accesorios': 'Ropa, calzado y accesorios de emprendedores de Tucumán.',
  'Soporte Técnico': 'Arreglo de computadoras y notebooks, formateo, instalación de programas y redes.',
  'Veterinaria / Paseadores': 'Atención veterinaria, paseos y cuidado de mascotas.',
  'Apoyo Escolar': 'Clases particulares y ayuda con la tarea, para primaria, secundaria y facultad.',
  'Mantenimiento General': 'Arreglos varios de la casa: colgar cosas, cambiar canillas, enchufes, arreglar puertas y más.',
  'Tanques y Bombas': 'Limpieza de tanques, instalación de bombas y presurizadores, y problemas de presión de agua.',
  'Pisos y Revestimientos': 'Colocación de cerámicos, porcelanatos, pisos flotantes y revestimientos.',
  'Aberturas': 'Ventanas, puertas, mamparas y mosquiteros de aluminio y PVC, a medida.',
  'Energía Solar': 'Paneles solares, termotanques solares e instalaciones de energía solar.',
  'Electrónica y TV': 'Arreglo de televisores, equipos de audio, consolas y otros aparatos electrónicos.',
  'Grúa y Auxilio': 'Remolque y auxilio mecánico cuando el auto o la moto te dejan a pie.',
  'Traslados': 'Traslados al aeropuerto, a la terminal, viajes y chofer por hora.',
  'Odontología': 'Consultas, limpiezas, arreglos, ortodoncia y urgencias dentales.',
  'Podología': 'Atención de pies: uñas encarnadas, callosidades y podología a domicilio.',
  'Fonoaudiología': 'Tratamiento de habla, lenguaje, voz y audición, para chicos y grandes.',
  'Psicopedagogía': 'Acompañamiento en dificultades de aprendizaje, evaluaciones y orientación.',
  'Acompañante Terapéutico': 'Acompañamiento terapéutico en casa, en la escuela o en tratamientos.',
  'Danza': 'Clases de folklore, ritmos, danza clásica y más.',
  'Computación': 'Clases de computación, Excel, Word y uso del celular, a tu ritmo.',
  'Arte y Manualidades': 'Clases de dibujo, pintura, cerámica y manualidades.',
  'Salones de Fiestas': 'Salones y quintas para cumpleaños, casamientos y reuniones.',
  'Barra de Tragos': 'Barras móviles y bartenders para fiestas y eventos.',
  'Inflables y Juegos': 'Alquiler de inflables, castillos y juegos para cumpleaños.',
  'Adiestramiento Canino': 'Educación y adiestramiento para que tu perro aprenda a convivir.',
  'Escribanía': 'Escrituras, poderes, certificaciones de firmas y trámites notariales.',
  'Seguros': 'Seguros de auto, moto, hogar y comercio, con asesoramiento.',
  'Agrimensura': 'Mensuras, loteos, planos de terrenos y trámites catastrales.',
  'Traducciones': 'Traducciones de documentos, simples y públicas.',
  'Relojería': 'Arreglo de relojes, cambio de pilas y mallas.',
  'Afilado': 'Afilado de cuchillos, tijeras y herramientas.',
};

export const INTRO_GENERAL = 'Gente de Tucumán que ofrece este servicio.';

/** Rubros de "varios": tienen página, pero no se la ofrecemos a Google */
export const RUBROS_SIN_GOOGLE = new Set(['Otros', 'Otros Productos']);

/**
 * Título y descripción de una página de rubro para Google y los links compartidos.
 * Con la cantidad y los primeros nombres, para que el resultado diga algo concreto
 * ("Barberías en Tucumán (5) – WhatsApp directo") en vez de un texto genérico.
 */
export function metaRubro(titulo: string, intro: string, nombres: string[]): { title: string; description: string } {
  const unicos = [...new Set(nombres.map((n) => n.trim()).filter(Boolean))];
  const n = unicos.length;
  if (n === 0) {
    return { title: `${titulo} | TucuOficios`, description: `${titulo}: ${intro} Escribiles directo por WhatsApp, gratis y sin registrarte.` };
  }
  const primeros = unicos.slice(0, 3);
  const quienes = n > 3 ? `${primeros.join(', ')} y ${n - 3} más` : primeros.length > 1
    ? `${primeros.slice(0, -1).join(', ')} y ${primeros[primeros.length - 1]}`
    : primeros[0];
  // Google corta el título cerca de los 60 caracteres: el agregado va solo si entra
  const base = n > 1 ? `${titulo} (${n})` : titulo;
  const largo = `${base} – WhatsApp directo`;
  return {
    title: `${largo.length <= 46 ? largo : base} | TucuOficios`,
    description: `${quienes}. ${intro} Mirá sus trabajos y escribiles por WhatsApp, gratis.`,
  };
}
