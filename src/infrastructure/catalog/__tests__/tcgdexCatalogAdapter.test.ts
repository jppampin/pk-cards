import { describe, expect, it } from 'vitest';
import {
  normalizeTcgdexRarity,
  sanitizeCardImageUrl,
} from '../tcgdexCatalogAdapter';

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

  it('allows safe local /cards/*.webp paths and rejects path traversal or untrusted origins', () => {
    expect(sanitizeCardImageUrl('/cards/sv03.5/199.webp')).toBe('/cards/sv03.5/199.webp');
    expect(sanitizeCardImageUrl('https://assets.tcgdex.net/es/sv/sv03.5/199/high.webp')).toBe(
      'https://assets.tcgdex.net/es/sv/sv03.5/199/high.webp',
    );
    expect(sanitizeCardImageUrl('/cards/../etc/passwd.webp')).toBeUndefined();
    expect(sanitizeCardImageUrl('https://evil.example.com/card.webp')).toBeUndefined();
    expect(sanitizeCardImageUrl('javascript:alert(1)')).toBeUndefined();
  });
});
