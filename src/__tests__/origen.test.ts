import { describe, expect, it } from 'vitest';
import { limpiarOrigen, origenDeUrl } from '../lib/origen';

describe('origen de la visita', () => {
  it('usa la palabra del link de la publicidad', () => {
    expect(origenDeUrl('?de=ig-electricidad')).toBe('ig-electricidad');
    expect(origenDeUrl('?de=IG Plomería!&utm_source=ig&fbclid=x')).toBe('ig-plomeria');
  });
  it('si falta, usa lo que agregan las redes', () => {
    expect(origenDeUrl('?utm_source=ig&utm_medium=social&utm_content=link_in_bio')).toBe('ig');
    expect(origenDeUrl('?fbclid=abc')).toBe('facebook-instagram');
    expect(origenDeUrl('?publicar=1')).toBeNull();
    expect(origenDeUrl('')).toBeNull();
  });
  it('no deja pasar cosas raras ni largas', () => {
    expect(limpiarOrigen("';drop--")).toBe('drop');
    expect(limpiarOrigen('a')).toBeNull();
    expect(limpiarOrigen('a'.repeat(39) + '-bbbb')).toBe('a'.repeat(39));
  });
});
