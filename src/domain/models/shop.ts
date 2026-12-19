import type { RarityTier } from './card';
import type { GradingServiceTier } from './collection';

export type MysteryBoxTierId = 'bronze' | 'silver' | 'gold' | 'mythic';

export interface MysteryBoxTier {
  readonly id: MysteryBoxTierId;
  readonly name: string;
  readonly subtitle: string;
  readonly priceCoins: number;
  readonly packCount: number;
  readonly guaranteedRarity: RarityTier;
  readonly preGradedChance: number;
  readonly preGradedMinGrade: number;
  readonly bonusCoinsRange: readonly [number, number];
  readonly accentFrom: string;
  readonly accentTo: string;
  readonly badge: string;
}

export const COINS_PER_USD = 25;
export const SELL_RATE = 0.7;
export const INITIAL_COINS = 1000;
export const DAILY_REWARD_BASE_COINS = 350;
export const DAILY_REWARD_STREAK_BONUS = 50;
export const MAX_DAILY_REWARD_COINS = 750;
export const DEFAULT_PACK_PRICE_COINS = 120;

export const GRADING_SERVICE_COSTS: Record<GradingServiceTier, number> = {
  standard: 150,
  prestige: 350,
};

export const MYSTERY_BOX_TIERS: readonly MysteryBoxTier[] = [
  {
    id: 'bronze',
    name: 'Mystery Box Bronce',
    subtitle: 'Ideal para empezar a cazar brillos',
    priceCoins: 280,
    packCount: 1,
    guaranteedRarity: 'holo_rare',
    preGradedChance: 0.1,
    preGradedMinGrade: 8,
    bonusCoinsRange: [40, 120],
    accentFrom: '#b45309',
    accentTo: '#f59e0b',
    badge: 'Holo Garantizada',
  },
  {
    id: 'silver',
    name: 'Mystery Box Plata',
    subtitle: '2 sobres + carta Ultra Rara asegurada',
    priceCoins: 650,
    packCount: 2,
    guaranteedRarity: 'ultra_rare',
    preGradedChance: 0.3,
    preGradedMinGrade: 8,
    bonusCoinsRange: [100, 260],
    accentFrom: '#475569',
    accentTo: '#94a3b8',
    badge: 'Ultra Rara + 30% Slab',
  },
  {
    id: 'gold',
    name: 'Mystery Box Oro',
    subtitle: '3 sobres + hit épico con alta chance de Slab',
    priceCoins: 1300,
    packCount: 3,
    guaranteedRarity: 'ultra_rare',
    preGradedChance: 0.65,
    preGradedMinGrade: 9,
    bonusCoinsRange: [220, 500],
    accentFrom: '#ca8a04',
    accentTo: '#fde047',
    badge: '65% Slab 9–10',
  },
  {
    id: 'mythic',
    name: 'Mystery Box Mítica',
    subtitle: '4 sobres + Secreta garantizada en Slab de colección',
    priceCoins: 2500,
    packCount: 4,
    guaranteedRarity: 'secret_rare',
    preGradedChance: 1.0,
    preGradedMinGrade: 9,
    bonusCoinsRange: [400, 900],
    accentFrom: '#7c3aed',
    accentTo: '#ec4899',
    badge: 'Secreta en Slab 100%',
  },
] as const;

export function findMysteryBoxTier(tierId: MysteryBoxTierId): MysteryBoxTier {
  const found = MYSTERY_BOX_TIERS.find((tier) => tier.id === tierId);
  if (!found) {
    throw new Error(`Mystery Box desconocida: ${tierId}`);
  }
  return found;
}
