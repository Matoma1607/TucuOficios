import { describe, expect, it } from 'vitest';
import { buscarEnSitio, rubrosEn, zonaEn } from '../lib/buscarChat';
import { Job } from '../types';

const job = (p: Partial<Job>): Job => ({
  id: Math.random().toString(), ownerId: 'x', title: 'Trabajo', category: 'Plomería', extraCategories: [], zone: 'San Miguel de Tucumán',
  professionalName: 'Ana', negocio: null, alias: null, whatsapp: '549381' + Math.floor(Math.random() * 1e7), instagram: null, imageUrl: '', thumbUrl: '',
  cardUrl: '', imagePath: null, photoUrls: [], photoPaths: [], createdAt: '', estado: 'aprobado', verificado: false, recomendaciones: 0, rubroOtro: null, description: '', ...p,
});

describe('buscador del chat', () => {
  it('reconoce oficios por cómo los dice la gente', () => {
    expect(rubrosEn('necesito un plomero urgente')).toContain('Plomería');
    expect(rubrosEn('alguien que haga tortas?')).toContain('Repostería');
    expect(rubrosEn('profe de inglés en Yerba Buena')).toEqual(['Idiomas']);
    expect(rubrosEn('profesora de guitarra')).toEqual(['Música']);
    expect(rubrosEn('profe particular de matemática')).toContain('Apoyo Escolar');
    expect(rubrosEn('apoyo escolar y clases de inglés')).toContain('Apoyo Escolar');
    expect(rubrosEn('necesito un profe para matemáticas')).toEqual(['Apoyo Escolar']);
    expect(rubrosEn('tutor de inglés para el final')).toEqual(['Idiomas']);
    expect(rubrosEn('busco electricista')).toContain('Electricidad');
    expect(rubrosEn('me hago las uñas')).toContain('Uñas');
  });

  it('no confunde palabras comunes con rubros', () => {
    expect(rubrosEn('busco un profesional')).not.toContain('Apoyo Escolar');
    expect(rubrosEn('busco una peluquera')).not.toContain('Uñas');
    expect(rubrosEn('busco una peluquera')).toContain('Peluquería');
  });

  it('reconoce zonas, con o sin acentos', () => {
    expect(zonaEn('plomero en yerba buena')).toBe('Yerba Buena');
    expect(zonaEn('en tafi del valle')).toBe('Tafí del Valle');
    expect(zonaEn('electricista en santa lucia')).toBe('Santa Lucía');
    expect(rubrosEn('busco mates y bombillas')).toContain('Mates y Accesorios');
    for (const [q, r] of [['plomero', 'Plomería'], ['electricista', 'Electricidad'], ['gasista', 'Gasista Matriculado'], ['albañil', 'Albañilería'], ['mecanico', 'Mecánica']] as const) expect(rubrosEn(q), q).toContain(r);
    expect(rubrosEn('plomero en yerba buena')).not.toContain('Mates y Accesorios');
    expect(rubrosEn('arreglo de termotanque')).not.toContain('Mates y Accesorios');
    expect(zonaEn('algo en el cadillal')).toBe('El Cadillal');
    expect(zonaEn('peluqueria en alberdi')).toBe('Juan Bautista Alberdi');
    expect(zonaEn('gasista en san pedro de colalao')).toBe('San Pedro de Colalao');
    expect(zonaEn('algo en tafi')).toBe('Tafí Viejo');
    expect(zonaEn('en el centro')).toBe('San Miguel de Tucumán');
  });

  it('filtra por rubro y zona, y ofrece otras zonas si no hay', () => {
    const jobs = [
      job({ category: 'Plomería', zone: 'Yerba Buena' }),
      job({ category: 'Plomería', zone: 'Famaillá' }),
      job({ category: 'Mecánica', zone: 'Yerba Buena', extraCategories: ['Plomería'] }),
      job({ category: 'Plomería', zone: 'Yerba Buena', estado: 'pendiente' }),
    ];
    const r = buscarEnSitio('plomero en yerba buena', jobs)!;
    expect(r.jobs).toHaveLength(2);
    const r2 = buscarEnSitio('plomero en lules', jobs)!;
    expect(r2.jobs).toHaveLength(0);
    expect(r2.otrasZonas).toHaveLength(3);
  });

  it('devuelve null si no hay nada para buscar', () => {
    expect(buscarEnSitio('hola', [job({})])).toBeNull();
  });
});

describe('palabras de búsquedas reales sin resultado', () => {
  it('doméstica es Limpieza', () => expect(rubrosEn('busco doméstica')).toContain('Limpieza'));
  it('psico es Psicología', () => expect(rubrosEn('psico')).toContain('Psicología'));
  it('psicop es Psicopedagogía', () => expect(rubrosEn('psicop')).toContain('Psicopedagogía'));
  it('fonoaudióloga es Fonoaudiología', () => expect(rubrosEn('fonoaudióloga')).toContain('Fonoaudiología'));
  it('cocinera es Comidas', () => expect(rubrosEn('cocinera')).toContain('Comidas'));
  it('service máquina de coser es Costura', () => expect(rubrosEn('service maquina de coser')).toContain('Costura'));
  it('psicólogo no es Psicopedagogía', () => expect(rubrosEn('psicólogo')).not.toContain('Psicopedagogía'));
});

describe('rubro escrito en Otros', () => {
  it('se muestra lo que escribió en lugar de "Otros"', async () => {
    const { etiquetaRubro } = await import('../types');
    expect(etiquetaRubro('Otros Productos', { rubroOtro: 'Estética automotriz' })).toBe('Estética automotriz');
    expect(etiquetaRubro('Plomería', { rubroOtro: 'algo' })).toBe('Plomería');
  });
  it('el asistente encuentra por lo escrito', () => {
    const r = buscarEnSitio('estetica automotriz', [job({ id: 'x', category: 'Otros Productos', rubroOtro: 'Estética automotriz' })]);
    expect(r?.jobs.map((j) => j.id)).toEqual(['x']);
  });
  it('suplementos tiene rubro propio', () => expect(rubrosEn('proteínas y creatina')).toContain('Suplementos'));
});

describe('chat: problemas y errores de tipeo', () => {
  it('entiende problemas contados con palabras comunes', () => {
    expect(rubrosEn('se me rompió la canilla')).toContain('Plomería');
    expect(rubrosEn('no tengo luz en la cocina')).toContain('Electricidad');
    expect(rubrosEn('se llueve el techo')).toContain('Techos');
    expect(rubrosEn('el aire tira agua')).toContain('Aires');
    expect(rubrosEn('me quedé afuera de casa')).toContain('Cerrajería');
  });
  it('tolera errores de tipeo en rubros y zonas', () => {
    expect(rubrosEn('plomro')).toContain('Plomería');
    expect(rubrosEn('electrisista')).toContain('Electricidad');
    expect(zonaEn('en yerva buena')).toBe('Yerba Buena');
    expect(zonaEn('tafi biejo')).toBe('Tafí Viejo');
  });
  it('no inventa rubros con palabras parecidas', () => {
    expect(rubrosEn('quiero hacer una marca')).toEqual([]);
    expect(rubrosEn('busco un profesional')).not.toContain('Apoyo Escolar');
  });
});

describe('chat: frases de todos los días', () => {
  const casos: [string, string][] = [
    ['la cocina no prende', 'Gasista Matriculado'], ['el coche no arranca', 'Mecánica'], ['se me pinchó una rueda', 'Gomería'],
    ['la compu no prende', 'Soporte Técnico'], ['no tengo internet', 'Soporte Técnico'], ['se me rompió el celu', 'Servicio de Celulares'],
    ['me duele la rodilla', 'Kinesiología'], ['necesito alguien que cuide a mi bebé', 'Niñera'], ['busco quien cuide a mi abuela de noche', 'Cuidado de Personas'],
    ['mi perro necesita un baño', 'Peluquería Canina'], ['tengo que hacer la transferencia del auto', 'Gestoría'], ['se rompió la llave de la luz', 'Electricidad'],
    ['se tapó la pileta de la cocina', 'Plomería'], ['se me rompieron las zapatillas', 'Reparación de Calzado'], ['el aire hace ruido', 'Aires'],
    ['hay murciélagos en el techo', 'Control de Plagas'], ['tengo que hacer la declaración de ganancias', 'Contabilidad'],
  ];
  it.each(casos)('"%s" -> %s', (frase, rubro) => { expect(rubrosEn(frase)).toContain(rubro); });
  it('no se confunde con palabras parecidas', () => {
    expect(rubrosEn('se rompió la llave de la luz')).not.toContain('Cerrajería');
    expect(rubrosEn('busco quien cuide a mi abuela de noche')).not.toContain('Mecánica');
    expect(rubrosEn('el aire hace ruido')).not.toContain('Costura');
    expect(rubrosEn('¿es seguro contratar por acá?')).not.toContain('Seguros');
    expect(rubrosEn('tengo que hacer la declaración de ganancias')).not.toContain('Decoración de Eventos');
  });
});
