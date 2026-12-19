export type RarityTier =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'holo_rare'
  | 'ultra_rare'
  | 'secret_rare';

export type CardFinish = 'normal' | 'reverse_holo' | 'holo' | 'full_art';

export type CardCategory = 'Pokemon' | 'Trainer' | 'Energy';

export interface CardAttack {
  readonly name: string;
  readonly damage?: string;
  readonly cost?: readonly string[];
  readonly effect?: string;
}

export interface CardDefinition {
  readonly id: string;
  readonly localId: string;
  readonly setId: string;
  readonly setName: string;
  readonly name: string;
  readonly category: CardCategory;
  readonly hp?: number;
  readonly types: readonly string[];
  readonly stage?: string;
  readonly illustrator?: string;
  readonly rarityTier: RarityTier;
  readonly rawRarity: string;
  readonly attacks: readonly CardAttack[];
  readonly weaknesses: readonly string[];
  readonly description?: string;
  readonly imageUrl?: string;
  readonly baseMarketValueUsd: number;
}

export interface SetSummary {
  readonly id: string;
  readonly name: string;
  readonly releaseDate?: string;
  readonly totalCards: number;
  readonly logoUrl?: string;
  readonly symbolUrl?: string;
  readonly source: 'embedded' | 'offline' | 'tcgdex';
  readonly packPriceCoins: number;
  readonly accentColor: string;
}

export const RARITY_ORDER: readonly RarityTier[] = [
  'common',
  'uncommon',
  'rare',
  'holo_rare',
  'ultra_rare',
  'secret_rare',
] as const;

export const RARITY_LABELS_ES: Record<RarityTier, string> = {
  common: 'Común',
  uncommon: 'Infrecuente',
  rare: 'Rara',
  holo_rare: 'Holo Rara',
  ultra_rare: 'Ultra Rara',
  secret_rare: 'Secreta / Mítica',
};

export const FINISH_LABELS_ES: Record<CardFinish, string> = {
  normal: 'Normal',
  reverse_holo: 'Reverse Holo',
  holo: 'Holográfica',
  full_art: 'Full Art Holo',
};
