import { describe, expect, it } from 'vitest';
import { lazyConReintento } from '../lib/lazyConReintento';

// React.lazy guarda la función de carga en _payload._result
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cargador = (c: any) => c._payload._result as () => Promise<unknown>;

describe('lazyConReintento', () => {
  it('si Vite devuelve el módulo vacío (pestaña vieja recargando), espera en vez de romper', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const C = lazyConReintento(() => Promise.resolve(undefined as any));
    const resultado = await Promise.race([cargador(C)().then(() => 'resolvió'), new Promise((r) => setTimeout(() => r('espera'), 50))]);
    expect(resultado).toBe('espera');
  });

  it('un módulo normal carga igual que siempre', async () => {
    const Comp = () => null;
    const C = lazyConReintento(() => Promise.resolve({ default: Comp }));
    await expect(cargador(C)()).resolves.toEqual({ default: Comp });
  });
});
