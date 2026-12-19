import { describe, expect, it } from 'vitest';
import type { CardDefinition, RarityTier } from '../../models/card';
import { findMysteryBoxTier } from '../../models/shop';
import { openBoosterPack, openMysteryBox } from '../packOpeningEngine';

function buildCard(id: string, rarityTier: RarityTier): CardDefinition {
  return {
    id,
    localId: id,
    setId: 'test-set',
    setName: 'Test Set',
    name: `Pokemon ${id}`,
    category: 'Pokemon',
    hp: 80,
    types: ['Rayo'],
    rarityTier,
    rawRarity: rarityTier,
    attacks: [],
    weaknesses: [],
    baseMarketValueUsd: rarityTier === 'secret_rare' ? 80 : rarityTier === 'ultra_rare' ? 25 : 2,
  };
}

const pool: CardDefinition[] = [
  buildCard('c1', 'common'),
  buildCard('c2', 'common'),
  buildCard('c3', 'common'),
  buildCard('c4', 'common'),
  buildCard('u1', 'uncommon'),
  buildCard('u2', 'uncommon'),
  buildCard('u3', 'uncommon'),
  buildCard('r1', 'rare'),
  buildCard('h1', 'holo_rare'),
  buildCard('ur1', 'ultra_rare'),
  buildCard('sr1', 'secret_rare'),
];

function createSequenceRng(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
}

describe('packOpeningEngine', () => {
  it('produces 10 cards with reverse holo and a top hit slot', () => {
    let seq = 0;
    const cards = openBoosterPack(
      pool,
      createSequenceRng([0.1, 0.3, 0.5, 0.7, 0.99]),
      '2026-12-19T12:00:00.000Z',
      () => `inst-${++seq}`,
    );

    expect(cards).toHaveLength(10);
    expect(cards.some((c) => c.finish === 'reverse_holo')).toBe(true);
    expect(cards.every((c) => c.source === 'pack')).toBe(true);
    expect(new Set(cards.map((c) => c.instanceId)).size).toBe(10);
  });

  it('guarantees a pre-graded secret rare slab in the Mythic Mystery Box', () => {
    let seq = 0;
    const mythic = findMysteryBoxTier('mythic');
    const result = openMysteryBox(
      mythic,
      pool,
      createSequenceRng([0.2, 0.6, 0.85, 0.95]),
      '2026-12-19T12:00:00.000Z',
      () => `box-${++seq}`,
    );

    expect(result.bonusCoins).toBeGreaterThanOrEqual(mythic.bonusCoinsRange[0]);
    expect(result.bonusCoins).toBeLessThanOrEqual(mythic.bonusCoinsRange[1]);
    expect(result.featuredCard.snapshot.rarityTier).toBe('secret_rare');
    expect(result.featuredCard.grade).not.toBeNull();
    expect(result.featuredCard.grade!.overallGrade).toBeGreaterThanOrEqual(9);
    expect(result.cards.length).toBe(mythic.packCount * 10 + 1);
  });
});
