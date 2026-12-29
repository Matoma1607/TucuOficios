import { describe, it, expect } from 'vitest';
import { CATEGORIES_CONFIG, Job } from '../types';
import { categoryEmoji, channelText, resumir } from '../lib/channel';

const job = (over: Partial<Job> = {}) => ({
  id: '1', ownerId: 'o', title: 'Ventas de ollas Essen', category: 'Cocina y Hogar', zone: 'Famaillá',
  professionalName: 'Noelia Lazarte', whatsapp: '5493810000000', instagram: null, description: 'Cuotas sin interés',
  imagePath: null, imageUrl: '', thumbUrl: '', cardUrl: '', photoPaths: [], photoUrls: [], estado: 'aprobado',
  verificado: false, recomendaciones: 0, rubroOtro: null, createdAt: '2026-11-18T00:00:00Z', ...over,
}) as Job;

describe('texto para el canal', () => {
  it('cada rubro tiene su propio emoji (ninguno queda con el genérico salvo "Otros")', () => {
    for (const c of CATEGORIES_CONFIG) {
      if (c.id === 'Otros') continue;
      expect(categoryEmoji(c.id), c.id).not.toBe('📌');
    }
  });

  it('usa el emoji del rubro y no el de herramientas para algo que no lo es', () => {
    const text = channelText(job(), 'https://tucuoficios.net.ar/p/1/x');
    expect(text.startsWith('🍳 *Ventas de ollas Essen*')).toBe(true);
    expect(text).not.toContain('🛠️');
  });

  it('lleva un solo link, el del perfil y completo: WhatsApp arma la vista previa con ese', () => {
    const text = channelText(job({ instagram: 'noelia.essen', description: 'Mirá www.otra.com y consultá' }), 'https://tucuoficios.net.ar/noelia-ollas');
    expect(text).toContain('https://tucuoficios.net.ar/noelia-ollas');
    expect(text).not.toContain('instagram.com');
    expect(text).not.toContain('otra.com');
  });

  it('acorta las descripciones largas sin partir palabras', () => {
    expect(resumir('Cuotas sin interés')).toBe('Cuotas sin interés');
    const frase = 'Hago instalaciones completas y arreglos en toda la provincia de lunes a sábado. ';
    expect(resumir(frase.repeat(3))).toBe(frase.repeat(2).trim());
    const corrido = resumir('palabra '.repeat(60));
    expect(corrido.length).toBeLessThanOrEqual(161);
    expect(corrido.endsWith('palabra…')).toBe(true);
  });
});
