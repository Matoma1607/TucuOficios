import { describe, it, expect } from 'vitest';
import { mensajeEntrega } from '../lib/entregas';
import { mensajeResumen, vendeProductos } from '../lib/misNumeros';
import type { Job } from '../types';

const base = { id: 'abc', professionalName: 'Ana Pérez', title: 'Tortas por encargo', alias: 'ana-tortas' };

describe('mensajeEntrega', () => {
  it('pone el link del perfil antes que el de entrega', () => {
    const t = mensajeEntrega({ ...base, estado: 'aprobado' }, 'XYZ');
    expect(t.startsWith('¡Hola Ana!')).toBe(true);
    expect(t.indexOf('tucuoficios.net.ar/ana-tortas')).toBeLessThan(t.indexOf('/entregar/XYZ'));
  });
  it('sin aprobar no manda el link del perfil', () => {
    const t = mensajeEntrega({ ...base, estado: 'pendiente' }, 'XYZ');
    expect(t).not.toContain('/ana-tortas');
    expect(t).toContain('/entregar/XYZ');
  });
});

describe('oferta de catálogo en el resumen', () => {
  it('solo para rubros con productos', () => {
    expect(vendeProductos({ category: 'Repostería' })).toBe(true);
    expect(vendeProductos({ category: 'Plomería', extraCategories: ['Mates y Accesorios'] })).toBe(true);
    expect(vendeProductos({ category: 'Plomería' })).toBe(false);
  });
  it('el link del catálogo es el primero del mensaje', () => {
    const job = { ...base, category: 'Repostería', recomendaciones: 0 } as unknown as Job;
    const t = mensajeResumen(job, { vistas: 10, contactos: 2 });
    const primero = t.search(/tucuoficios\.net\.ar/);
    expect(t.slice(primero)).toMatch(/^tucuoficios\.net\.ar\/tienda\/demo/);
    const plomero = mensajeResumen({ ...job, category: 'Plomería' } as Job, { vistas: 10, contactos: 2 });
    expect(plomero).not.toContain('tienda/demo');
  });
});
