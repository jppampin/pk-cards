import { describe, expect, it } from 'vitest';
import { normalizeTcgdexRarity } from '../tcgdexCatalogAdapter';

describe('tcgdexCatalogAdapter', () => {
  it('maps Spanish and English TCGdex rarities into domain tiers', () => {
    expect(normalizeTcgdexRarity('Común')).toBe('common');
    expect(normalizeTcgdexRarity('Infrecuente')).toBe('uncommon');
    expect(normalizeTcgdexRarity('Rare')).toBe('rare');
    expect(normalizeTcgdexRarity('Rare Holo')).toBe('holo_rare');
    expect(normalizeTcgdexRarity('Ilustración Rara')).toBe('ultra_rare');
    expect(normalizeTcgdexRarity('Doble Rara')).toBe('ultra_rare');
    expect(normalizeTcgdexRarity('Ilustración Rara Especial')).toBe('secret_rare');
    expect(normalizeTcgdexRarity('Hiper Rara')).toBe('secret_rare');
  });
});
