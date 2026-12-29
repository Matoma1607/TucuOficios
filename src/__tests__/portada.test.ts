import { describe, expect, it } from 'vitest';
import type { Job } from '../types';
import { ordenPortada } from '../lib/portada';

const RUBROS = ['Plomería', 'Electricidad', 'Pintura', 'Albañilería', 'Mecánica', 'Techos', 'Cerrajería', 'Limpieza', 'Jardinería', 'Carpintería', 'Masajes', 'Imprenta y Gráfica'];
const job = (i: number, over: Partial<Job> = {}) => ({
  id: `id-${i}`, category: RUBROS[i % RUBROS.length], whatsapp: `w${i}`, imageUrl: 'foto', photoUrls: ['foto'],
  description: 'Trabajos con garantía en toda la zona', verificado: false, recomendaciones: 0, ...over,
}) as Job;
const jobs = Array.from({ length: 48 }, (_, i) => job(i, { verificado: i === 12 }));

describe('orden del inicio', () => {
  it('no pierde ni repite a nadie', () => {
    const r = ordenPortada(jobs, 8, '2026-12-29');
    expect(r).toHaveLength(48);
    expect(new Set(r.map((j) => j.id)).size).toBe(48);
  });
  it('los primeros son oficios, uno por rubro', () => {
    const r = ordenPortada(jobs, 8, '2026-12-29').slice(0, 8).map((j) => j.category);
    expect(new Set(r).size).toBe(8);
    expect(r).not.toContain('Masajes');
    expect(r).not.toContain('Imprenta y Gráfica');
  });
  it('en cada rubro va primero el verificado, y los rubros se turnan por día', () => {
    const dias = Array.from({ length: 12 }, (_, d) => ordenPortada(jobs, 8, `2027-01-${d + 10}`).slice(0, 8));
    const plomeros = dias.flat().filter((j) => j.category === 'Plomería');
    expect(plomeros.length).toBeGreaterThan(0);
    expect(plomeros.every((j) => j.id === 'id-12')).toBe(true);
    expect(new Set(dias.flat().map((j) => j.category)).size).toBe(10);
  });
});
