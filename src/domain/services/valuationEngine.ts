import type { CardDefinition, CardFinish, RarityTier } from '../models/card';
import type { GradingReport, OwnedCard } from '../models/collection';
import { COINS_PER_USD, SELL_RATE } from '../models/shop';

const FINISH_MULTIPLIERS: Record<CardFinish, number> = {
  normal: 1,
  reverse_holo: 1.35,
  holo: 1.8,
  full_art: 2.6,
};

const FALLBACK_BASE_VALUES_USD: Record<RarityTier, number> = {
  common: 0.2,
  uncommon: 0.55,
  rare: 1.8,
  holo_rare: 5.5,
  ultra_rare: 19,
  secret_rare: 58,
};

const MIN_SELL_COINS = 5;

export function getFallbackBaseValueUsd(rarity: RarityTier): number {
  return FALLBACK_BASE_VALUES_USD[rarity];
}

export function getFinishMultiplier(finish: CardFinish): number {
  return FINISH_MULTIPLIERS[finish];
}

export function getGradeMultiplier(overallGrade: number, isPristine: boolean): number {
  if (overallGrade >= 10 && isPristine) return 8;
  if (overallGrade >= 10) return 4.5;
  if (overallGrade === 9) return 2;
  if (overallGrade === 8) return 1.35;
  if (overallGrade === 7) return 1.05;
  if (overallGrade === 6) return 0.85;
  if (overallGrade === 5) return 0.72;
  if (overallGrade === 4) return 0.6;
  return 0.5;
}

export function computeCardValueUsd(
  card: Pick<CardDefinition, 'baseMarketValueUsd' | 'rarityTier'>,
  finish: CardFinish,
  grade: GradingReport | null,
): number {
  const base =
    Number.isFinite(card.baseMarketValueUsd) && card.baseMarketValueUsd > 0
      ? card.baseMarketValueUsd
      : getFallbackBaseValueUsd(card.rarityTier);
  const finishMult = getFinishMultiplier(finish);
  const gradeMult = grade ? grade.valueMultiplier : 1;
  return Math.round(base * finishMult * gradeMult * 100) / 100;
}

export function computeOwnedCardValueUsd(owned: OwnedCard): number {
  return computeCardValueUsd(owned.snapshot, owned.finish, owned.grade);
}

export function computeGradedScenarioValueUsd(
  card: Pick<CardDefinition, 'baseMarketValueUsd' | 'rarityTier'>,
  finish: CardFinish,
  overallGrade: number,
  isPristine: boolean,
): number {
  const base =
    Number.isFinite(card.baseMarketValueUsd) && card.baseMarketValueUsd > 0
      ? card.baseMarketValueUsd
      : getFallbackBaseValueUsd(card.rarityTier);
  const finishMult = getFinishMultiplier(finish);
  const gradeMult = getGradeMultiplier(overallGrade, isPristine);
  return Math.round(base * finishMult * gradeMult * 100) / 100;
}

export function computeSellPriceCoins(valueUsd: number): number {
  const coins = Math.round(valueUsd * COINS_PER_USD * SELL_RATE);
  return Math.max(MIN_SELL_COINS, coins);
}

export function computeCollectionTotalUsd(collection: readonly OwnedCard[]): number {
  const sum = collection.reduce(
    (total, owned) => total + computeOwnedCardValueUsd(owned),
    0,
  );
  return Math.round(sum * 100) / 100;
}
