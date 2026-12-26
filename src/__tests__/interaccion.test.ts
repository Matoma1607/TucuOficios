import { beforeEach, describe, expect, it, vi } from 'vitest';

type Oyente = (e: { isTrusted: boolean }) => void;
let oyentes: Map<string, Set<Oyente>>;
const pasa = (tipo: string, isTrusted = true) => [...(oyentes.get(tipo) ?? [])].forEach((f) => f({ isTrusted }));

beforeEach(() => {
  vi.resetModules();
  oyentes = new Map();
  vi.stubGlobal('window', {
    addEventListener: (t: string, f: Oyente) => oyentes.set(t, (oyentes.get(t) ?? new Set()).add(f)),
    removeEventListener: (t: string, f: Oyente) => oyentes.get(t)?.delete(f),
  });
});

describe('cuandoHayaPersona', () => {
  it('no cuenta si nadie toca nada', async () => {
    const { cuandoHayaPersona } = await import('../lib/interaccion');
    const fn = vi.fn();
    cuandoHayaPersona(fn);
    pasa('scroll');
    expect(fn).not.toHaveBeenCalled();
  });

  it('no cuenta los toques inventados por un programa', async () => {
    const { cuandoHayaPersona } = await import('../lib/interaccion');
    const fn = vi.fn();
    cuandoHayaPersona(fn);
    pasa('click', false);
    expect(fn).not.toHaveBeenCalled();
  });

  it.each(['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown', 'click'])('cuenta una sola vez con %s', async (tipo) => {
    const { cuandoHayaPersona } = await import('../lib/interaccion');
    const visita = vi.fn();
    const perfil = vi.fn();
    cuandoHayaPersona(visita);
    cuandoHayaPersona(perfil);
    pasa(tipo);
    pasa(tipo);
    expect(visita).toHaveBeenCalledTimes(1);
    expect(perfil).toHaveBeenCalledTimes(1);
  });

  it('después del primer toque cuenta enseguida', async () => {
    const { cuandoHayaPersona } = await import('../lib/interaccion');
    cuandoHayaPersona(() => undefined);
    pasa('touchstart');
    const fn = vi.fn();
    cuandoHayaPersona(fn);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
