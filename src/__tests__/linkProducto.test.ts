import { describe, expect, it } from 'vitest';
import { idCortoProducto, linkProducto, buscarProductoPorIdCorto } from '../services/tienda';

const productos = [{ id: '3f2a9c1e-77aa-4b1c-9d0e-123456789abc' }, { id: 'a1b2c3d4-0000-4000-8000-000000000000' }];

describe('link de producto', () => {
  it('arma un link corto con las 8 primeras letras del id', () => {
    expect(idCortoProducto(productos[0]!.id)).toBe('3f2a9c1e');
    expect(linkProducto('demo', productos[0]!.id)).toBe('https://tucuoficios.net.ar/tienda/demo?p=3f2a9c1e');
  });
  it('encuentra el producto por su id corto', () => {
    expect(buscarProductoPorIdCorto(productos, 'A1B2C3D4')).toBe(productos[1]);
  });
  it('ignora ids vacíos, raros o que no existen', () => {
    expect(buscarProductoPorIdCorto(productos, null)).toBeUndefined();
    expect(buscarProductoPorIdCorto(productos, '<script>')).toBeUndefined();
    expect(buscarProductoPorIdCorto(productos, 'ffffffff')).toBeUndefined();
  });
});
