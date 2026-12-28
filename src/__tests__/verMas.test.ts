import { describe, expect, it } from 'vitest';
import { loteDe, repartir } from '../hooks/useVerMas';

describe('ver más profesionales', () => {
  it('muestra filas completas en cualquier pantalla', () => {
    for (const c of [2, 3, 4]) expect(loteDe(c) % c).toBe(0);
  });
  it('con pocos resultados no hay botón', () => {
    expect(repartir(6, 1, 1)).toEqual({ visibles: 6, asoman: 0 });
    expect(repartir(18, 1, 1)).toEqual({ visibles: 18, asoman: 0 });
  });
  it('asoma la fila siguiente cuando quedan más', () => {
    expect(repartir(98, 1, 1)).toEqual({ visibles: 15, asoman: 2 });
    expect(repartir(98, 1, 4)).toEqual({ visibles: 24, asoman: 4 });
  });
  it('tocando el botón se llega a todos', () => {
    for (const c of [1, 2, 3, 4]) expect(repartir(98, 7, c)).toEqual({ visibles: 98, asoman: 0 });
  });
});
