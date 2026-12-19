import { describe, expect, it } from 'vitest';
import type { OwnedCard } from '@domain/models/collection';
import {
  buildCardShareMessage,
  buildShareFilename,
  buildWhatsAppShareUrl,
  detectShareCapabilities,
} from '../cardShareFormatter';

const ungradedCard: OwnedCard = {
  instanceId: 'inst-1',
  cardId: 'sv03.5-006',
  obtainedAt: '2026-12-19T12:00:00.000Z',
  source: 'pack',
  finish: 'holo',
  isFavorite: true,
  grade: null,
  snapshot: {
    id: 'sv03.5-006',
    localId: '006',
    setId: 'sv03.5',
    setName: 'Escarlata y Púrpura — 151',
    name: 'Charizard ex',
    category: 'Pokemon',
    hp: 330,
    types: ['Fuego'],
    rarityTier: 'ultra_rare',
    rawRarity: 'Ultra Rare',
    attacks: [],
    weaknesses: ['Agua'],
    baseMarketValueUsd: 25,
  },
};

const pristineSlabCard: OwnedCard = {
  ...ungradedCard,
  instanceId: 'inst-2',
  snapshot: {
    ...ungradedCard.snapshot,
    name: 'Absol Élite / ../Prueba!',
  },
  grade: {
    company: 'BGS',
    overallGrade: 10,
    isPristine: true,
    label: 'PRISTINE 10 BLACK LABEL',
    subgrades: { centering: 10, corners: 10, edges: 10, surface: 10 },
    certNumber: 'BGS-999123',
    gradedAt: '2026-12-19T12:05:00.000Z',
    valueMultiplier: 8,
  },
};

describe('cardShareFormatter', () => {
  it('generates distinct Spanish share messages for hype, value and short presets', () => {
    const hype = buildCardShareMessage(ungradedCard, 'Juani', 'hype');
    const value = buildCardShareMessage(ungradedCard, 'Juani', 'value');
    const short = buildCardShareMessage(ungradedCard, 'Juani', 'short');

    expect(hype).toContain('Charizard ex');
    expect(hype).toContain('Escarlata y Púrpura — 151');
    expect(value).toContain('$45.00 USD');
    expect(value).toContain('Holo');
    expect(short.length).toBeLessThan(hype.length);
  });

  it('highlights slab grade and Pristine 10 Black Label across all 3 presets when card is graded', () => {
    const hype = buildCardShareMessage(pristineSlabCard, 'Juani', 'hype');
    const value = buildCardShareMessage(pristineSlabCard, 'Juani', 'value');
    const short = buildCardShareMessage(pristineSlabCard, 'Juani', 'short');

    expect(hype).toContain('BGS');
    expect(hype).toContain('PRISTINE 10 BLACK LABEL');
    expect(hype).toContain('$360.00 USD');

    expect(value).toContain('BGS PRISTINE 10 BLACK LABEL');
    expect(value).toContain('#BGS-999123');
    expect(value).toContain('$360.00 USD');

    expect(short).toContain('BGS 10');
    expect(short).toContain('$360.00 USD');
    expect(short.length).toBeLessThan(hype.length);
  });

  it('builds safe ASCII .png filenames without accents, traversal or special characters', () => {
    expect(buildShareFilename(ungradedCard)).toBe('pokevault-charizard-ex.png');
    expect(buildShareFilename(pristineSlabCard)).toBe(
      'pokevault-absol-elite-prueba-bgs-10.png',
    );
    expect(buildShareFilename(pristineSlabCard)).toMatch(/^[a-z0-9-]+\.png$/);
  });

  it('encodes WhatsApp share URL safely and trims whitespace', () => {
    const url = buildWhatsAppShareUrl('  ¡Mirá esta carta! 🔥 $45.00 & más  ');
    expect(url.startsWith('https://wa.me/?text=')).toBe(true);
    expect(url).toContain('%26');
    expect(decodeURIComponent(url.replace('https://wa.me/?text=', ''))).toBe(
      '¡Mirá esta carta! 🔥 $45.00 & más',
    );
  });

  it('detects browser share capabilities cleanly across desktop and mobile navigators', () => {
    expect(detectShareCapabilities(undefined)).toEqual({
      canShareFiles: false,
      canShareText: false,
      canCopyText: false,
    });

    const mobileCaps = detectShareCapabilities({
      share: async () => undefined,
      canShare: () => true,
      clipboard: { writeText: async () => undefined },
    });
    expect(mobileCaps).toEqual({
      canShareFiles: true,
      canShareText: true,
      canCopyText: true,
    });

    const desktopCaps = detectShareCapabilities({
      clipboard: { writeText: async () => undefined },
    });
    expect(desktopCaps).toEqual({
      canShareFiles: false,
      canShareText: false,
      canCopyText: true,
    });
  });
});
