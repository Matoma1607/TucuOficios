import { CATEGORIES_CONFIG, Job, ZONES, rubrosDe } from '../types';

/** Minúsculas, sin acentos ni signos: "¿Plomero en Tafí?" -> "plomero en tafi" */
export const normalizar = (t: string) =>
  t.toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0001/g, 'ñ').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Palabras que usa la gente para cada rubro (además del nombre del rubro).
 * Se comparan sin acentos y por comienzo de palabra ("plomer" encuentra plomero, plomera, plomeros).
 */
const SINONIMOS: Record<string, string[]> = {
  'Electricidad': ['electricist', 'electrici', 'luz', 'enchufe', 'instalacion electrica'],
  'Plomería': ['agua caliente', 'bacha', 'ducha', 'plomer', 'cañeri', 'caneri', 'perdida de agua', 'canilla', 'sanitari', 'destapacion', 'destapar', 'desagote'],
  'Gasista Matriculado': ['horno', 'anafe', 'calefactor', 'cocina a gas', 'gasist', 'gas'],
  'Aires': ['aire', 'aire acondicionado', 'aires', 'split'],
  'Refrigeración': ['heladera', 'freezer', 'refrigeracion'],
  'Electrodomésticos': ['lavarropa', 'electrodomestic', 'microondas', 'cocina electrica'],
  'Pintura': ['pintor', 'pintura', 'pintar'],
  'Limpieza': ['limpieza', 'limpiar', 'empleada domestica', 'domestica', 'domesticas', 'limpieza de casa', 'personal de limpieza'],
  'Jardinería': ['jardiner', 'jardin', 'pasto', 'poda'],
  'Piletas': ['pileta', 'piscina'],
  'Control de Plagas': ['murcielago', 'murcielagos', 'paloma', 'palomas', 'abeja', 'abejas', 'avispa', 'avispas', 'pulga', 'pulgas', 'garrapata', 'garrapatas', 'chinche', 'chinches', 'plaga', 'plagas', 'fumiga', 'cucaracha', 'raton'],
  'Cerrajería': ['cerrajer', 'llave', 'llaves', 'cerradura'],
  'Vidriería': ['vidrier', 'vidrio'],
  'Tapicería': ['tapicer', 'tapizar', 'sillon'],
  'Fletes y Mudanzas': ['flete', 'fletes', 'mudanza'],
  'Albañilería': ['remodelar', 'remodelacion', 'reforma', 'reformas', 'refaccion', 'albañil', 'albanil', 'albañileria', 'albanileria', 'construccion', 'obra'],
  'Carpintería': ['carpinter', 'mueble'],
  'Herrería': ['herrer', 'reja', 'rejas', 'porton'],
  'Soldadura': ['soldad', 'soldar'],
  'Techos': ['techo', 'impermeabiliz', 'gotera', 'membrana'],
  'Durlock': ['durlock', 'yeseria', 'yesero', 'cielorraso'],
  'Ferretería y Materiales': ['ferreter', 'materiales', 'corralon'],
  'Soporte Técnico': ['compu', 'computadora', 'internet', 'wifi', 'router', 'modem', 'impresora', 'computadora', 'notebook', 'pc', 'soporte tecnico', 'tecnico de pc', 'formatear'],
  'Servicio de Celulares': ['celu', 'telefono', 'iphone', 'samsung', 'motorola', 'celular', 'pantalla rota'],
  'Cámaras y Alarmas': ['camara', 'alarma', 'seguridad'],
  'Desarrollo Web': ['web', 'pagina para mi negocio', 'tienda online para', 'pagina web', 'sitio web', 'desarrollo web', 'programador'],
  'Diseño y Marketing': ['diseño', 'diseno', 'logo', 'logos', 'marketing', 'redes sociales'],
  'Mecánica': ['coche', 'camioneta', 'camion', 'vehiculo', 'motor', 'aceite', 'mecanic', 'auto', 'autos', 'taller'],
  'Gomería': ['rueda', 'ruedas', 'pincho', 'pinchada', 'pinchadura', 'gomeria', 'gomero', 'goma', 'gomas', 'cubierta', 'neumatico'],
  'Chapa y Pintura': ['chapa', 'choque'],
  'Clases de Manejo': ['manejo', 'manejar', 'conducir'],
  'Electricidad del Automotor': ['electricidad del automotor', 'bateria', 'alternador'],
  'Lavadero de Autos': ['lavadero', 'lavado de auto'],
  'Motos': ['moto', 'motos'],
  'Bicicletas': ['bici', 'bicis', 'bicicleta'],
  'Enfermería': ['enfermer', 'inyeccion'],
  'Cuidado de Personas': ['cuidador', 'cuidado de', 'acompañante', 'acompanante', 'abuelo'],
  'Niñera': ['bebe', 'beba', 'bebes', 'babysitter', 'niñera', 'ninera', 'cuidar chicos', 'cuidar niños', 'cuidar ninos'],
  'Masajes': ['masaje', 'masajes', 'masoterap'],
  'Kinesiología': ['rodilla', 'esguince', 'lesion', 'rehabilitacion', 'tobillo', 'hombro', 'cervical', 'lumbar', 'fractura', 'kinesi', 'kine'],
  'Mantenimiento General': ['mantenimiento', 'changa', 'changarin', 'marido de alquiler', 'todo terreno'],
  'Lavandería': ['lavanderia', 'lavadero de ropa', 'planchado', 'planchar'],
  'Tanques y Bombas': ['tanque', 'tanques', 'bomba de agua', 'limpieza de tanque', 'presurizador'],
  'Pisos y Revestimientos': ['piso', 'pisos', 'ceramic', 'porcelanato', 'colocador', 'revestimiento', 'pulido'],
  'Aberturas': ['persiana', 'persianas', 'cortina de enrollar', 'abertura', 'aberturas', 'aluminio', 'pvc', 'ventana', 'ventanas', 'mosquitero'],
  'Energía Solar': ['solar', 'paneles', 'panel solar', 'termotanque solar'],
  'Electrónica y TV': ['tele', 'tv', 'televisor', 'smart tv', 'electronica', 'parlante', 'consola', 'play'],
  'Grúa y Auxilio': ['grua', 'auxilio', 'remolque', 'acarreo'],
  'Traslados': ['traslado', 'traslados', 'remis', 'remises', 'chofer', 'viaje', 'aeropuerto'],
  'Odontología': ['odontolog', 'dentista', 'dental', 'muela', 'muelas', 'ortodoncia', 'brackets', 'caries'],
  'Podología': ['podolog', 'podoestetica', 'uña encarnada', 'pies'],
  'Fonoaudiología': ['fonoaudiolog', 'fono', 'tartamudez', 'habla', 'lenguaje'],
  'Psicopedagogía': ['psicopedagog', 'psicop', 'dificultades de aprendizaje'],
  'Acompañante Terapéutico': ['acompañante terapeutico', 'acompanante terapeutico'],
  'Danza': ['danza', 'baile', 'bailar', 'folklore', 'zumba', 'ritmos'],
  'Computación': ['clases de computacion', 'computacion', 'excel', 'word', 'informatica'],
  'Arte y Manualidades': ['dibujo', 'pintura artistica', 'manualidades', 'arte', 'ceramica'],
  'Salones de Fiestas': ['salon de fiesta', 'salones de fiesta', 'quinta', 'quintas'],
  'Barra de Tragos': ['barra', 'tragos', 'bartender', 'barra movil'],
  'Inflables y Juegos': ['inflable', 'inflables', 'castillo', 'metegol', 'plaza blanda'],
  'Adiestramiento Canino': ['adiestra', 'educacion canina', 'entrenamiento de perro'],
  'Escribanía': ['escriban', 'escritura', 'certificacion de firma'],
  'Seguros': ['seguro de', 'seguro del', 'seguro para', 'seguros', 'productor de seguros', 'poliza'],
  'Agrimensura': ['agrimensor', 'mensura', 'loteo', 'planos de terreno'],
  'Traducciones': ['traduccion', 'traductor', 'traductora'],
  'Relojería': ['relojer', 'reloj', 'relojes', 'pila de reloj'],
  'Afilado': ['afilado', 'afilar', 'cuchillo', 'tijera'],
  'Nutrición': ['nutricion', 'nutricionista', 'dieta'],
  'Psicología': ['angustiad', 'deprimid', 'ansios', 'psicolog', 'terapia', 'psico'],
  'Estética': ['estetica', 'depilacion', 'facial', 'pestaña', 'pestana'],
  'Peluquería': ['peluquer', 'corte de pelo', 'tintura'],
  'Barbería': ['barber', 'barba'],
  'Uñas': ['uña', 'uñas', 'manicur', 'esmaltado'],
  'Maquillaje': ['maquill', 'makeup'],
  'Apoyo Escolar': ['apoyo escolar', 'maestra', 'particular', 'profe', 'profesor', 'clases de matematica', 'matematica', 'fisica', 'quimica', 'tutor', 'tutora', 'ingreso', 'universitari', 'tarea', 'tareas'],
  'Idiomas': ['ingles', 'idioma', 'frances', 'portugues', 'italiano'],
  'Música': ['musica', 'guitarra', 'piano', 'canto'],
  'Entrenamiento Personal': ['entrenador', 'personal trainer', 'gimnasio', 'entrenamiento'],
  'Comidas': ['comida', 'vianda', 'empanada', 'cociner', 'comida casera'],
  'Panadería': ['panader', 'pan'],
  'Repostería': ['reposter', 'torta', 'tortas', 'postre', 'cumple'],
  'Fotografía': ['fotograf', 'foto', 'fotos', 'video', 'videos'],
  'DJ y Sonido': ['dj', 'sonido'],
  'Catering': ['catering'],
  'Animación': ['animacion', 'animador', 'payaso', 'infantil'],
  'Decoración de Eventos': ['decoracion', 'globos'],
  'Alquiler para Eventos': ['alquiler de', 'vajilla', 'mesas', 'sillas'],
  'Peluquería Canina': ['peluqueria canina', 'baño de perro', 'bano de perro'],
  'Veterinaria / Paseadores': ['veterinari', 'vete'],
  'Paseo de Perros': ['paseador', 'pasear perro', 'paseo de perro'],
  'Guardería de Mascotas': ['guarderia', 'cuidar perro', 'cuidar gato'],
  'Contabilidad': ['ganancias', 'declaracion jurada', 'balance', 'facturacion', 'contador', 'contabilidad', 'monotributo', 'impuesto'],
  'Gestoría': ['transferencia', 'patente', 'licencia de conducir', 'cedula verde', 'cedula azul', 'registro automotor', 'gestor', 'tramite'],
  'Fotocopias e Impresiones': ['fotocopia', 'fotocopias', 'fotocopiadora', 'copias', 'impresion', 'imprimir', 'anillado', 'anillados', 'escaneo'],
  'Imprenta y Gráfica': ['imprenta', 'grafica', 'graficas', 'tarjetas', 'folletos', 'volantes', 'talonarios', 'banner', 'banners', 'ploteo', 'vinilo', 'vinilos', 'cartel', 'carteles', 'carteleria', 'stickers', 'etiquetas', 'sublimacion'],
  'Abogacía': ['abogad', 'legal'],
  'Arquitectura': ['arquitect', 'plano', 'planos'],
  'Ropa y Accesorios': ['ropa', 'accesorio', 'zapatilla', 'indumentaria'],
  'Cocina y Hogar': ['bazar', 'cocina y hogar'],
  // "yerba" sola no: chocaría con Yerba Buena
  'Suplementos': ['suplemento', 'suplementos', 'proteina', 'proteinas', 'creatina', 'whey', 'nutricion deportiva'],
  'Mates y Accesorios': ['mate', 'mates', 'matero', 'materos', 'matera', 'materas', 'bombilla', 'termo', 'termos', 'yerbera', 'yerberas', 'azucarera'],
  'Celulares y Electrónica': ['funda', 'fundas', 'cargador', 'electronica', 'auricular'],
  'Belleza y Cosmética': ['cosmetic', 'perfume', 'crema', 'cremas', 'belleza'],
  'Costura': ['cierre', 'campera', 'pantalon', 'ruedo', 'costur', 'modista', 'arreglo de ropa', 'maquina de coser', 'coser'],
  'Sastrería': ['sastre'],
  'Reparación de Calzado': ['suela', 'zapato roto', 'zapatillas rotas', 'zapater', 'calzado'],
  'Tatuajes': ['tatuaje', 'tatuajes', 'tatuador', 'tattoo'],
};


/**
 * Problemas como los cuenta la gente, y el rubro que los resuelve.
 * Se buscan como frase dentro del texto (sin acentos): "se me rompio la canilla" -> Plomería.
 */
const PROBLEMAS: [string[], string][] = [
  [['no tengo luz', 'se corto la luz', 'salta la termica', 'salto la termica', 'salta el disyuntor', 'disyuntor', 'termica', 'cortocircuito', 'chispa', 'no anda el enchufe', 'toma corriente', 'tomacorriente', 'cable quemado', 'olor a quemado', 'tablero electrico', 'tablero de luz', 'no prende la luz', 'se quemo la lampara', 'instalar una luz', 'ventilador de techo'], 'Electricidad'],
  [['canilla', 'gotea', 'perdida de agua', 'se tapo', 'tapado', 'tapada', 'inodoro', 'mochila del baño', 'mochila del bano', 'cloaca', 'olor a cloaca', 'no sale agua', 'poca presion', 'caño roto', 'cano roto', 'rompio un caño', 'rompio un cano', 'humedad en la pared', 'termotanque', 'calefon'], 'Plomería'],
  [['olor a gas', 'perdida de gas', 'conexion de gas', 'instalar la cocina', 'estufa', 'garrafa', 'caldera'], 'Gasista Matriculado'],
  [['el aire no enfria', 'aire no enfria', 'aire tira agua', 'gotea el aire', 'cargar gas al aire', 'carga de gas', 'instalar un aire', 'instalar aire', 'service de aire', 'limpiar el aire'], 'Aires'],
  [['heladera no enfria', 'la heladera', 'freezer no congela'], 'Refrigeración'],
  [['lavarropas', 'no centrifuga', 'microondas no calienta'], 'Electrodomésticos'],
  [['se llueve', 'llueve adentro', 'entra agua', 'gotera', 'goteras', 'filtra el techo', 'mancha en el techo'], 'Techos'],
  [['pintar la casa', 'pintar una pieza', 'pintar el frente', 'pintar paredes', 'pintar la pared'], 'Pintura'],
  [['me quede afuera', 'perdi la llave', 'perdi las llaves', 'no abre la puerta', 'cambiar la cerradura', 'abrir una puerta', 'abrir el auto'], 'Cerrajería'],
  [['vidrio roto', 'se rompio el vidrio', 'espejo'], 'Vidriería'],
  [['revoque', 'grieta', 'rajadura', 'pared rajada', 'contrapiso', 'hacer una pieza', 'ampliar la casa', 'levantar una pared', 'construir'], 'Albañilería'],
  [['cortar el pasto', 'el pasto', 'podar', 'arbol', 'desmalezar'], 'Jardinería'],
  [['pileta verde', 'agua verde', 'limpiar la pileta'], 'Piletas'],
  [['cucarachas', 'ratas', 'ratones', 'hormigas', 'mosquitos', 'alacran', 'alacranes', 'vinchucas', 'termitas'], 'Control de Plagas'],
  [['mudarme', 'me mudo', 'llevar unos muebles', 'trasladar muebles', 'llevar una heladera'], 'Fletes y Mudanzas'],
  [['el auto no arranca', 'no arranca el auto', 'hace ruido el auto', 'service del auto', 'cambio de aceite', 'frenos', 'embrague', 'luz del motor'], 'Mecánica'],
  [['pinchadura', 'pinche', 'pinché', 'rueda pinchada', 'goma pinchada', 'cambiar una rueda'], 'Gomería'],
  [['me quede sin bateria', 'se descargo la bateria', 'no arranca y hace clic'], 'Electricidad del Automotor'],
  [['me quede en la ruta', 'me quede tirado', 'quede tirado', 'llevar el auto al taller'], 'Grúa y Auxilio'],
  [['la compu anda lenta', 'la pc anda lenta', 'la notebook no prende', 'virus', 'se me lleno la compu', 'instalar windows', 'recuperar archivos'], 'Soporte Técnico'],
  [['se me rompio la pantalla', 'pantalla rota', 'cambiar el modulo', 'no carga el celu', 'no carga el celular', 'se mojo el celu', 'se mojo el celular'], 'Servicio de Celulares'],
  [['la tele no prende', 'el televisor no prende', 'no anda la tele'], 'Electrónica y TV'],
  [['me duele la espalda', 'contractura', 'contracturado', 'estres', 'relajarme'], 'Masajes'],
  [['me duele la muela', 'dolor de muela', 'limpieza dental', 'blanqueamiento'], 'Odontología'],
  [['uña encarnada', 'callos', 'durezas', 'pie diabetico'], 'Podología'],
  [['bajar de peso', 'adelgazar', 'plan de alimentacion', 'comer sano'], 'Nutrición'],
  [['ansiedad', 'angustia', 'hablar con alguien', 'depresion'], 'Psicología'],
  [['mi hijo necesita apoyo', 'le va mal en', 'se lleva materias', 'se llevo materias', 'rendir una materia', 'previa', 'previas', 'mesas de examen', 'aprender a leer'], 'Apoyo Escolar'],
  [['aprender ingles', 'clases de ingles', 'hablar ingles'], 'Idiomas'],
  [['cuide a mi abuel', 'cuide a mi mama', 'cuide a mi papa', 'cuidar a una persona', 'cuidado de un adulto', 'cuidar a mi abuela', 'cuidar a mi abuelo', 'cuidar a mi mama', 'cuidar a mi papa', 'acompañar a mi', 'acompanar a mi'], 'Cuidado de Personas'],
  [['cuide a mi hij', 'cuide a los chicos', 'cuide a mis hij', 'cuidar a mis hijos', 'cuidar a los chicos', 'cuidar a mi hijo', 'cuidar a mi hija'], 'Niñera'],
  [['cortarme el pelo', 'teñirme', 'tenirme', 'alisado', 'mechas', 'brushing'], 'Peluquería'],
  [['para el cumple', 'cumpleaños', 'cumpleanos', 'torta de cumple', 'mesa dulce'], 'Repostería'],
  [['fotos para el casamiento', 'fotos de 15', 'sesion de fotos', 'fotos del cumple'], 'Fotografía'],
  [['bañar al perro', 'banar al perro', 'cortarle el pelo al perro'], 'Peluquería Canina'],
  [['monotributo', 'facturar', 'declaracion jurada', 'ingresos brutos', 'afip', 'arca'], 'Contabilidad'],
  [['hacer un logo', 'manejar mis redes', 'publicidad en redes'], 'Diseño y Marketing'],
  [['hacer una pagina', 'armar una pagina', 'tener una pagina web'], 'Desarrollo Web'],
  [['arreglar un pantalon', 'subir un ruedo', 'ruedo', 'cambiar un cierre', 'achicar un vestido'], 'Costura'],
];

/**
 * Frases que no dejan dudas: si aparecen, mandan solo esos rubros
 * ("la llave de la luz" no es Cerrajería; "transferencia del auto" no es Mecánica).
 */
const EXACTOS: [string[], string[]][] = [
  [['llave de la luz', 'llave de luz', 'ducha electrica', 'se quemo la ducha', 'agregar un enchufe', 'poner un enchufe'], ['Electricidad']],
  [['pileta de la cocina', 'pileta del baño', 'pileta del bano', 'bacha', 'se tapo la pileta', 'se tapo el baño', 'se tapo el bano'], ['Plomería']],
  [['transferencia del auto', 'transferir el auto', 'transferencia de la moto', 'sacar la licencia', 'renovar la licencia', 'cedula verde', 'cedula azul'], ['Gestoría']],
  [['no tengo agua caliente', 'no sale agua caliente', 'el calefon no prende', 'el termotanque no prende'], ['Plomería', 'Gasista Matriculado']],
  [['la cocina no prende', 'el horno no prende', 'el horno no calienta', 'la cocina no anda', 'el horno no anda', 'olor a gas', 'huele a gas'], ['Gasista Matriculado']],
  [['la puerta no cierra', 'se trabo la puerta', 'puerta trabada', 'no cierra la puerta', 'arreglar la puerta'], ['Carpintería', 'Cerrajería']],
  [['arreglar una silla', 'arreglar la silla', 'se rompio la silla', 'arreglar una mesa', 'se rompio la mesa', 'arreglar un mueble', 'arreglar el placard', 'se rompio el placard', 'armar un mueble', 'armar muebles'], ['Carpintería']],
  [['rompieron las zapatillas', 'rompio la zapatilla', 'rompieron los zapatos', 'se rompieron las zapatillas', 'se rompio la zapatilla', 'arreglar zapatillas', 'arreglar las zapatillas', 'arreglar zapatos', 'arreglar los zapatos', 'se despego la suela'], ['Reparación de Calzado']],
  [['se rompio el cierre', 'cambiar el cierre', 'arreglar la campera', 'arreglar un pantalon', 'arreglar ropa'], ['Costura']],
  [['perro necesita un baño', 'perro necesita un bano', 'bañar a mi perro', 'banar a mi perro', 'bañar al perro', 'banar al perro', 'baño para mi perro', 'bano para mi perro'], ['Peluquería Canina']],
  [['cortar el pelo', 'cortarme el pelo', 'corte de pelo'], ['Peluquería', 'Barbería']],
  [['declaracion de ganancias', 'declaracion jurada', 'inscribirme en el monotributo', 'darme de alta en el monotributo'], ['Contabilidad']],
  [['hacer un baño', 'hacer un bano', 'baño nuevo', 'bano nuevo', 'agrandar la casa', 'hacer una pieza'], ['Albañilería']],
  [['web para mi negocio', 'pagina para mi negocio', 'pagina web para'], ['Desarrollo Web']],
  [['se me rompio el celu', 'se me cayo el celu', 'se me cayo el telefono', 'se rompio el telefono', 'se me mojo el telefono'], ['Servicio de Celulares']],
];

/** Distancia entre dos palabras (cuántas letras hay que cambiar), para tolerar errores de tipeo */
function distancia(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]; prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}
/** "plomro" ~ "plomero", "electrisista" ~ "electricista": palabras de 5+ letras con 1 error (2 si son largas) */
function parecida(palabra: string, termino: string): boolean {
  // términos cortos solo exactos: "noche" no es "coche", "ruido" no es "ruedo"
  if (termino.length < 6 || palabra.length < 5) return false;
  const tope = termino.length >= 8 ? 2 : 1;
  // el término puede ser un comienzo ("plomer"): se compara contra el mismo largo de la palabra
  // los términos suelen ser comienzos ("plomer"): se prueban también con la terminación más común
  return [termino, termino + 'o', termino + 'a', termino + 'os', termino + 'as'].some((x) => distancia(palabra, x) <= tope);
}

/** Palabras sueltas que no sirven para buscar */
const VACIAS = new Set(['busco', 'buscar', 'necesito', 'quiero', 'alguien', 'que', 'en', 'de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'para', 'por', 'hay', 'tenes', 'tienen', 'algun', 'alguna', 'me', 'mi', 'zona', 'cerca', 'y', 'o', 'con', 'hola', 'por favor', 'donde', 'como', 'se', 'sea', 'seguro', 'segura', 'contratar', 'precio', 'gratis', 'publicar', 'ayuda', 'gracias']);

/** Términos cortos (hasta 5 letras) tienen que coincidir con la palabra entera: "profe" no encuentra "profesional" */
const empiezaPalabra = (texto: string, termino: string) =>
  termino.length <= 5
    ? new RegExp(`(^|\\s)${termino}(\\s|$)`).test(texto)
    : new RegExp(`(^|\\s)${termino}`).test(texto);

/** Rubros que menciona el texto */
export function rubrosEn(texto: string): string[] {
  const t = normalizar(texto);
  const exactos = EXACTOS.filter(([frases]) => frases.some((f) => t.includes(normalizar(f)))).flatMap(([, r]) => r);
  if (exactos.length) return [...new Set(exactos)];
  const hallados: string[] = [];
  for (const cat of CATEGORIES_CONFIG) {
    if (cat.id === 'Otros' || cat.id === 'Otros Productos') continue;
    const terminos = [normalizar(cat.label), ...(SINONIMOS[cat.id] ?? []).map(normalizar)];
    if (terminos.some((x) => x && empiezaPalabra(t, x))) hallados.push(cat.id);
  }
  // Problemas contados con palabras de todos los días
  for (const [frases, rubro] of PROBLEMAS) {
    if (!hallados.includes(rubro) && frases.some((f) => { const n = normalizar(f); return n.length <= 6 ? empiezaPalabra(t, n) : t.includes(n); })) hallados.push(rubro);
  }
  // Errores de tipeo: solo si no se reconoció nada de forma exacta
  if (!hallados.length) {
    const palabras = t.split(' ').filter((p) => p.length >= 4 && !VACIAS.has(p));
    for (const cat of CATEGORIES_CONFIG) {
      if (cat.id === 'Otros' || cat.id === 'Otros Productos') continue;
      const terminos = [normalizar(cat.label), ...(SINONIMOS[cat.id] ?? []).map(normalizar)].filter((x) => !x.includes(' '));
      if (terminos.some((x) => palabras.some((p) => parecida(p, x)))) hallados.push(cat.id);
    }
    if (hallados.length > 3) return [];  // demasiado ambiguo: mejor no adivinar
  }
  // "profe de inglés": "profe" es genérico; si además nombra otro rubro, manda ese
  const genericas = ['profe', 'profesor', 'profesora', 'particular', 'particulares', 'maestra', 'clases', 'tutor', 'tutora'];
  const soloGenerico = !['apoyo escolar', 'matematica', 'fisica', 'quimica', 'ingreso', 'universitari', 'tarea', 'tareas'].some((x) => empiezaPalabra(t, x))
    && genericas.some((x) => empiezaPalabra(t, x));
  if (hallados.length > 1 && hallados.includes('Apoyo Escolar') && soloGenerico) {
    return hallados.filter((r) => r !== 'Apoyo Escolar');
  }
  return hallados;
}

/** Zona que menciona el texto (la más larga que coincida, para no confundir "Tafí" con "Tafí del Valle") */
export function zonaEn(texto: string): string | null {
  const t = normalizar(texto);
  const alias: Record<string, string> = { 'san miguel': 'San Miguel de Tucumán', 'capital': 'San Miguel de Tucumán', 'centro': 'San Miguel de Tucumán', 'tafi': 'Tafí Viejo', 'banda': 'Banda del Río Salí', 'yb': 'Yerba Buena', 'cadillal': 'El Cadillal', 'alberdi': 'Juan Bautista Alberdi', 'amaicha': 'Amaicha del Valle', 'mollar': 'El Mollar', 'leales': 'Santa Rosa de Leales', 'quinteros': 'Villa Quinteros' };
  const zonas = ZONES.filter((z) => z !== 'Todo Tucumán').sort((a, b) => b.length - a.length);
  for (const z of zonas) if (t.includes(normalizar(z))) return z;
  for (const [k, z] of Object.entries(alias)) if (empiezaPalabra(t, k)) return z;
  // Con un error de tipeo ("yerva buena", "tafi biejo"): se compara palabra por palabra
  const pal = t.split(' ');
  for (const z of zonas) {
    const zp = normalizar(z).split(' ');
    for (let i = 0; i + zp.length <= pal.length; i++) {
      const trozo = pal.slice(i, i + zp.length).join(' '); const nz = zp.join(' ');
      if (nz.length >= 6 && distancia(trozo, nz) <= (nz.length >= 10 ? 2 : 1)) return z;
    }
  }
  return null;
}

export interface ResultadoBusqueda {
  rubros: string[];
  zona: string | null;
  jobs: Job[];          // los de esa zona (o todos, si no dijo zona)
  otrasZonas: Job[];    // del rubro pero en otras zonas, si en la pedida no hay
}

/**
 * Busca publicaciones aprobadas a partir de lo que escribió la persona.
 * Devuelve null si el texto no menciona ningún rubro ni palabra que coincida.
 */
export function buscarEnSitio(texto: string, jobs: Job[]): ResultadoBusqueda | null {
  const aprobados = jobs.filter((j) => j.estado === 'aprobado');
  const rubros = rubrosEn(texto);
  const zona = zonaEn(texto);

  let candidatos: Job[];
  // Lo que escribieron quienes eligieron "Otros" ("estética automotriz") también cuenta
  const palabrasQ = normalizar(texto).split(' ').filter((p) => p.length >= 4 && !VACIAS.has(p));
  const porRubroOtro = (j: Job) => !!j.rubroOtro && palabrasQ.some((p) => empiezaPalabra(normalizar(j.rubroOtro!), p));
  if (rubros.length) {
    candidatos = aprobados.filter((j) => rubrosDe(j).some((r) => rubros.includes(r)) || porRubroOtro(j));
  } else {
    // Sin rubro reconocido: probamos con las palabras sueltas en el título
    const palabras = normalizar(texto).split(' ').filter((p) => p.length >= 4 && !VACIAS.has(p));
    if (!palabras.length) return null;
    candidatos = aprobados.filter((j) => {
      const t = normalizar(`${j.title} ${j.rubroOtro ?? ''} ${j.description}`);
      return palabras.some((p) => empiezaPalabra(t, p));
    });
    if (!candidatos.length && !zona) return null;
    if (!candidatos.length && zona) candidatos = aprobados;
  }

  const enZona = (j: Job) => !zona || j.zone === zona || j.zone === 'Todo Tucumán';
  const deLaZona = candidatos.filter(enZona);
  return {
    rubros,
    zona,
    jobs: deLaZona,
    otrasZonas: zona && !deLaZona.length ? candidatos : [],
  };
}
