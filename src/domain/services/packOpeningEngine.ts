import {
  RARITY_ORDER,
  type CardDefinition,
  type CardFinish,
  type RarityTier,
} from '../models/card';
import type { CardSource, GradingCompany, OwnedCard } from '../models/collection';
import type { MysteryBoxTier } from '../models/shop';
import { createPackFreshCondition, rollCardCondition } from './conditionEngine';
import { gradeCardWithRng, type RandomFn } from './gradingEngine';

export interface MysteryBoxOpeningResult {
  readonly tier: MysteryBoxTier;
  readonly featuredCard: OwnedCard;
  readonly cards: readonly OwnedCard[];
  readonly bonusCoins: number;
}

const PACK_HIT_WEIGHTS: readonly { rarity: RarityTier; threshold: number }[] = [
  { rarity: 'secret_rare', threshold: 0.96 },
  { rarity: 'ultra_rare', threshold: 0.84 },
  { rarity: 'holo_rare', threshold: 0.56 },
  { rarity: 'rare', threshold: 0 },
];

const SLAB_COMPANIES: readonly GradingCompany[] = ['PKA', 'PSA', 'BGS'];

function pickRandom<T>(items: readonly T[], rng: RandomFn): T {
  const index = Math.floor(Math.min(0.999999, Math.max(0, rng())) * items.length);
  return items[index];
}

function pickByRarityWithFallback(
  pool: readonly CardDefinition[],
  target: RarityTier,
  rng: RandomFn,
): CardDefinition {
  const exact = pool.filter((card) => card.rarityTier === target);
  if (exact.length > 0) return pickRandom(exact, rng);

  const targetRank = RARITY_ORDER.indexOf(target);
  for (let distance = 1; distance < RARITY_ORDER.length; distance += 1) {
    const higher = RARITY_ORDER[targetRank + distance];
    if (higher) {
      const candidates = pool.filter((card) => card.rarityTier === higher);
      if (candidates.length > 0) return pickRandom(candidates, rng);
    }
    const lower = RARITY_ORDER[targetRank - distance];
    if (lower) {
      const candidates = pool.filter((card) => card.rarityTier === lower);
      if (candidates.length > 0) return pickRandom(candidates, rng);
    }
  }

  return pickRandom(pool, rng);
}

function determineFinishForRarity(rarity: RarityTier, isReverseSlot: boolean): CardFinish {
  if (isReverseSlot) return 'reverse_holo';
  if (rarity === 'secret_rare' || rarity === 'ultra_rare') return 'full_art';
  if (rarity === 'holo_rare') return 'holo';
  return 'normal';
}

function rollHitRarity(rng: RandomFn): RarityTier {
  const roll = rng();
  for (const band of PACK_HIT_WEIGHTS) {
    if (roll >= band.threshold) return band.rarity;
  }
  return 'rare';
}

function createOwnedCard(
  card: CardDefinition,
  finish: CardFinish,
  source: CardSource,
  nowIso: string,
  generateId: () => string,
  rng: RandomFn,
): OwnedCard {
  return {
    instanceId: generateId(),
    cardId: card.id,
    obtainedAt: nowIso,
    source,
    finish,
    isFavorite: false,
    grade: null,
    condition: rollCardCondition(rng),
    snapshot: card,
  };
}

export function openBoosterPack(
  pool: readonly CardDefinition[],
  rng: RandomFn,
  nowIso: string,
  generateId: () => string,
  source: CardSource = 'pack',
): OwnedCard[] {
  if (pool.length === 0) {
    throw new Error('No hay cartas disponibles en la expansión seleccionada.');
  }

  const pulled: OwnedCard[] = [];

  // 4 Comunes
  for (let i = 0; i < 4; i += 1) {
    const card = pickByRarityWithFallback(pool, 'common', rng);
    pulled.push(createOwnedCard(card, 'normal', source, nowIso, generateId, rng));
  }

  // 3 Infrecuentes
  for (let i = 0; i < 3; i += 1) {
    const card = pickByRarityWithFallback(pool, 'uncommon', rng);
    pulled.push(createOwnedCard(card, 'normal', source, nowIso, generateId, rng));
  }

  // 1 Bonus / Energía o Común
  const energyOrCommon = pool.filter((c) => c.category === 'Energy');
  const bonusCard =
    energyOrCommon.length > 0
      ? pickRandom(energyOrCommon, rng)
      : pickByRarityWithFallback(pool, 'common', rng);
  pulled.push(createOwnedCard(bonusCard, 'normal', source, nowIso, generateId, rng));

  // 1 Reverse Holo (Común, Infrecuente o Rara)
  const reverseRarity: RarityTier = rng() > 0.72 ? 'rare' : rng() > 0.35 ? 'uncommon' : 'common';
  const reverseCard = pickByRarityWithFallback(pool, reverseRarity, rng);
  pulled.push(
    createOwnedCard(
      reverseCard,
      determineFinishForRarity(reverseCard.rarityTier, true),
      source,
      nowIso,
      generateId,
      rng,
    ),
  );

  // 1 Hit final (Rara / Holo Rara / Ultra Rara / Secreta)
  const hitRarity = rollHitRarity(rng);
  const hitCard = pickByRarityWithFallback(pool, hitRarity, rng);
  pulled.push(
    createOwnedCard(
      hitCard,
      determineFinishForRarity(hitCard.rarityTier, false),
      source,
      nowIso,
      generateId,
      rng,
    ),
  );

  return pulled;
}

export function openMysteryBox(
  tier: MysteryBoxTier,
  pool: readonly CardDefinition[],
  rng: RandomFn,
  nowIso: string,
  generateId: () => string,
): MysteryBoxOpeningResult {
  if (pool.length === 0) {
    throw new Error('No hay cartas disponibles para abrir la Mystery Box.');
  }

  const packCards: OwnedCard[] = [];
  for (let i = 0; i < tier.packCount; i += 1) {
    packCards.push(...openBoosterPack(pool, rng, nowIso, generateId, 'mystery_box'));
  }

  const featuredDef = pickByRarityWithFallback(pool, tier.guaranteedRarity, rng);
  const featuredFinish = determineFinishForRarity(featuredDef.rarityTier, false);
  const isPreGraded = rng() <= tier.preGradedChance;
  const featuredCondition = isPreGraded
    ? createPackFreshCondition()
    : rollCardCondition(rng);
  const grade = isPreGraded
    ? gradeCardWithRng(
        pickRandom(SLAB_COMPANIES, rng),
        'prestige',
        rng,
        nowIso,
        tier.preGradedMinGrade,
        featuredCondition,
      )
    : null;

  const featuredCard: OwnedCard = {
    instanceId: generateId(),
    cardId: featuredDef.id,
    obtainedAt: nowIso,
    source: 'mystery_box',
    finish: featuredFinish,
    isFavorite: false,
    grade,
    condition: featuredCondition,
    snapshot: featuredDef,
  };

  const [minCoins, maxCoins] = tier.bonusCoinsRange;
  const bonusCoins = Math.round(minCoins + rng() * (maxCoins - minCoins));

  return {
    tier,
    featuredCard,
    cards: [...packCards, featuredCard],
    bonusCoins,
  };
}
