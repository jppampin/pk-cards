import type { CardDefinition, CardFinish } from './card';

export type GradingCompany = 'PKA' | 'PSA' | 'BGS';

export type GradingServiceTier = 'standard' | 'prestige';

export interface Subgrades {
  readonly centering: number;
  readonly corners: number;
  readonly edges: number;
  readonly surface: number;
}

export interface GradingReport {
  readonly company: GradingCompany;
  readonly overallGrade: number;
  readonly isPristine: boolean;
  readonly label: string;
  readonly subgrades: Subgrades;
  readonly certNumber: string;
  readonly gradedAt: string;
  readonly valueMultiplier: number;
}

export type CardDefectKind =
  | 'off_center'
  | 'whitened_corners'
  | 'edge_wear'
  | 'surface_scratch'
  | 'print_line';

export type CardDefectSeverity = 'minor' | 'moderate' | 'heavy';

export type DefectImpactArea = 'centering' | 'corners' | 'edges' | 'surface';

export interface CardDefect {
  readonly kind: CardDefectKind;
  readonly severity: CardDefectSeverity;
  readonly label: string;
  readonly impactArea: DefectImpactArea;
  readonly position: {
    readonly xPct: number;
    readonly yPct: number;
  };
}

export interface CardCondition {
  readonly centeringOffsetX: number;
  readonly centeringOffsetY: number;
  readonly defects: readonly CardDefect[];
}

export type CardSource = 'pack' | 'mystery_box' | 'starter';

export interface OwnedCard {
  readonly instanceId: string;
  readonly cardId: string;
  readonly obtainedAt: string;
  readonly source: CardSource;
  readonly finish: CardFinish;
  readonly isFavorite: boolean;
  readonly grade: GradingReport | null;
  readonly condition?: CardCondition;
  readonly snapshot: CardDefinition;
}

export type MissionId =
  | 'open_first_pack'
  | 'open_five_packs'
  | 'open_mystery_box'
  | 'pull_ultra_rare'
  | 'grade_first_card'
  | 'achieve_gem_mint_10'
  | 'collect_15_unique'
  | 'collect_30_unique';

export interface MissionState {
  readonly id: MissionId;
  readonly title: string;
  readonly description: string;
  readonly target: number;
  readonly progress: number;
  readonly rewardCoins: number;
  readonly claimed: boolean;
}

export interface PlayerStats {
  readonly packsOpened: number;
  readonly boxesOpened: number;
  readonly cardsGraded: number;
  readonly cardsSold: number;
  readonly highestPullValueUsd: number;
  readonly dailyStreak: number;
}

export interface PlayerProfile {
  readonly trainerName: string;
  readonly coins: number;
  readonly freePlayMode: boolean;
  readonly soundEnabled: boolean;
  readonly dailyRewardLastClaimed: string | null;
  readonly stats: PlayerStats;
}

export const CURRENT_SCHEMA_VERSION = 1 as const;

export interface GameState {
  readonly schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  readonly profile: PlayerProfile;
  readonly collection: readonly OwnedCard[];
  readonly missions: readonly MissionState[];
}
