import { describe, expect, it } from 'vitest';
import type { CardDefinition } from '../../models/card';
import type { GradingReport } from '../../models/collection';
import {
  computeCardValueUsd,
  computeSellPriceCoins,
  getGradeMultiplier,
} from '../valuationEngine';

const sampleCard: CardDefinition = {
  id: 'kanto-004',
  localId: '004',
  setId: 'kanto-151',
  setName: 'Clásicos de Kanto',
  name: 'Charizard',
  category: 'Pokemon',
  hp: 120,
  types: ['Fuego'],
  rarityTier: 'holo_rare',
  rawRarity: 'Holo Rare',
  attacks: [],
  weaknesses: ['Agua'],
  baseMarketValueUsd: 10,
};

describe('valuationEngine', () => {
  it('computes base value multiplied by finish when ungraded', () => {
    expect(computeCardValueUsd(sampleCard, 'normal', null)).toBe(10);
    expect(computeCardValueUsd(sampleCard, 'reverse_holo', null)).toBe(13.5);
    expect(computeCardValueUsd(sampleCard, 'holo', null)).toBe(18);
    expect(computeCardValueUsd(sampleCard, 'full_art', null)).toBe(26);
  });

  it('multiplies value strongly for Gem Mint 10 and Pristine 10 slabs', () => {
    const gemMint: GradingReport = {
      company: 'PSA',
      overallGrade: 10,
      isPristine: false,
      label: 'GEM MINT 10',
      subgrades: { centering: 10, corners: 10, edges: 9.5, surface: 10 },
      certNumber: 'PSA-000001',
      gradedAt: '2026-12-19T00:00:00.000Z',
      valueMultiplier: getGradeMultiplier(10, false),
    };
    const pristine: GradingReport = {
      ...gemMint,
      company: 'BGS',
      isPristine: true,
      label: 'PRISTINE 10 BLACK LABEL',
      valueMultiplier: getGradeMultiplier(10, true),
    };

    expect(computeCardValueUsd(sampleCard, 'holo', gemMint)).toBe(81);
    expect(computeCardValueUsd(sampleCard, 'holo', pristine)).toBe(144);
  });

  it('converts USD value to sell coins with a minimum of 5 coins', () => {
    expect(computeSellPriceCoins(10)).toBe(175);
    expect(computeSellPriceCoins(0.05)).toBe(5);
  });
});
