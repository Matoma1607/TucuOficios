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
  'Fotocopias e Impresiones': 'Fotocopias, impresiones a color y en blanco y negro, anillados y escaneos.',
  'Imprenta y Gráfica': 'Tarjetas, folletos, talonarios, banners, vinilos, stickers y cartelería.',
  'Apoyo Escolar': 'Clases particulares y ayuda con la tarea, para primaria, secundaria y facultad.',
};

export const INTRO_GENERAL = 'Gente de Tucumán que ofrece este servicio.';
