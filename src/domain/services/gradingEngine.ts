import type {
  CardCondition,
  CardDefectSeverity,
  DefectImpactArea,
  GradingCompany,
  GradingReport,
  GradingServiceTier,
  OwnedCard,
  Subgrades,
} from '../models/collection';
import { GRADING_SERVICE_COSTS } from '../models/shop';
import {
  computeGradedScenarioValueUsd,
  computeOwnedCardValueUsd,
  computeSellPriceCoins,
  getGradeMultiplier,
} from './valuationEngine';

export type RandomFn = () => number;

export interface GradeProbabilityEntry {
  readonly overallGrade: number;
  readonly isPristine: boolean;
  readonly label: string;
  readonly probability: number;
}

export interface GradeDistributionEstimate {
  readonly minPossibleGrade: number;
  readonly maxPossibleGrade: number;
  readonly canBePristine: boolean;
  readonly areaMaxScores: Readonly<Record<DefectImpactArea, number>>;
  readonly probabilities: readonly GradeProbabilityEntry[];
}

export interface GradingOutcomeEstimate {
  readonly overallGrade: number;
  readonly isPristine: boolean;
  readonly label: string;
  readonly multiplier: number;
  readonly estimatedValueUsd: number;
  readonly estimatedSellCoins: number;
  readonly netGainCoins: number;
  readonly probabilityPct: number;
  readonly achievable: boolean;
}

export interface GradingValueProjection {
  readonly currentValueUsd: number;
  readonly currentSellCoins: number;
  readonly gradingCostCoins: number;
  readonly expectedValueUsd: number;
  readonly expectedSellCoins: number;
  readonly expectedNetCoins: number;
  readonly minPossibleGrade: number;
  readonly maxPossibleGrade: number;
  readonly canBePristine: boolean;
  readonly breakEvenGrade: number | null;
  readonly rows: readonly GradingOutcomeEstimate[];
}

interface SubgradeBracket {
  readonly minAdjusted: number;
  readonly maxAdjusted: number;
  readonly score: number;
}

const PRESTIGE_ROLL_BOOST = 0.06;

const SUBGRADE_BRACKETS: readonly SubgradeBracket[] = [
  { minAdjusted: 0.9, maxAdjusted: 1.0, score: 10 },
  { minAdjusted: 0.72, maxAdjusted: 0.9, score: 9.5 },
  { minAdjusted: 0.48, maxAdjusted: 0.72, score: 9 },
  { minAdjusted: 0.28, maxAdjusted: 0.48, score: 8.5 },
  { minAdjusted: 0.14, maxAdjusted: 0.28, score: 8 },
  { minAdjusted: 0.06, maxAdjusted: 0.14, score: 7 },
  { minAdjusted: 0, maxAdjusted: 0.06, score: 6 },
];

const SEVERITY_PENALTIES: Record<CardDefectSeverity, { drop: number; cap: number }> = {
  minor: { drop: 1.0, cap: 9.0 },
  moderate: { drop: 2.5, cap: 7.5 },
  heavy: { drop: 4.5, cap: 5.5 },
};

const STANDARD_PREVIEW_SCENARIOS: readonly { overallGrade: number; isPristine: boolean }[] = [
  { overallGrade: 10, isPristine: true },
  { overallGrade: 10, isPristine: false },
  { overallGrade: 9, isPristine: false },
  { overallGrade: 8, isPristine: false },
  { overallGrade: 7, isPristine: false },
  { overallGrade: 6, isPristine: false },
];

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(0.999999, Math.max(0, value));
}

function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

function computeAreaPenalty(
  area: DefectImpactArea,
  condition?: CardCondition,
): { totalDrop: number; maxCap: number } {
  if (!condition || condition.defects.length === 0) {
    return { totalDrop: 0, maxCap: 10 };
  }

  let totalDrop = 0;
  let maxCap = 10;

  for (const defect of condition.defects) {
    if (defect.impactArea !== area) continue;
    const penalty = SEVERITY_PENALTIES[defect.severity];
    totalDrop += penalty.drop;
    maxCap = Math.min(maxCap, penalty.cap);
  }

  return { totalDrop, maxCap };
}

function penalizeSubgrade(
  baseScore: number,
  area: DefectImpactArea,
  condition?: CardCondition,
  minGrade?: number,
): number {
  const { totalDrop, maxCap } = computeAreaPenalty(area, condition);
  const penalized = Math.min(maxCap, Math.max(2, roundToHalf(baseScore - totalDrop)));
  return minGrade !== undefined ? Math.max(minGrade, penalized) : penalized;
}

function resolveBaseSubgrade(adjustedRoll: number): number {
  for (const bracket of SUBGRADE_BRACKETS) {
    if (adjustedRoll >= bracket.minAdjusted) {
      return bracket.score;
    }
  }
  return 6;
}

function rollSubgrade(
  area: DefectImpactArea,
  rng: RandomFn,
  serviceTier: GradingServiceTier,
  minGrade?: number,
  condition?: CardCondition,
): number {
  const roll = clampUnit(rng());
  const prestigeBoost = serviceTier === 'prestige' ? PRESTIGE_ROLL_BOOST : 0;
  const adjusted = Math.min(0.999999, roll + prestigeBoost);
  const baseScore = resolveBaseSubgrade(adjusted);
  return penalizeSubgrade(baseScore, area, condition, minGrade);
}

function computeOverallGrade(
  centering: number,
  corners: number,
  edges: number,
  surface: number,
  minGrade?: number,
): { overallGrade: number; isPristine: boolean } {
  const average = (centering + corners + edges + surface) / 4;
  const lowest = Math.min(centering, corners, edges, surface);
  // Like real PSA/BGS grading, a severely damaged area caps the final overall grade.
  const lowestCap = Math.min(10, Math.ceil(lowest + 1.5));
  const overallGrade = Math.min(
    10,
    lowestCap,
    Math.max(minGrade ?? 2, Math.round(average)),
  );
  const isPristine =
    overallGrade === 10 &&
    centering === 10 &&
    corners === 10 &&
    edges === 10 &&
    surface === 10;

  return { overallGrade, isPristine };
}

export function formatGradeLabel(overallGrade: number, isPristine: boolean): string {
  if (overallGrade === 10 && isPristine) return 'PRISTINE 10 BLACK LABEL';
  if (overallGrade === 10) return 'GEM MINT 10';
  if (overallGrade === 9) return 'MINT 9';
  if (overallGrade === 8) return 'NM-MT 8';
  if (overallGrade === 7) return 'NEAR MINT 7';
  if (overallGrade === 6) return 'EX-MT 6';
  if (overallGrade === 5) return 'EXCELLENT 5';
  if (overallGrade === 4) return 'VG-EX 4';
  if (overallGrade === 3) return 'VERY GOOD 3';
  return `GOOD ${overallGrade}`;
}

function generateCertNumber(company: GradingCompany, rng: RandomFn): string {
  const digits = Math.floor(clampUnit(rng()) * 900000) + 100000;
  return `${company}-${digits}`;
}

function buildAreaScoreDistribution(
  area: DefectImpactArea,
  serviceTier: GradingServiceTier,
  condition?: CardCondition,
): readonly { score: number; prob: number }[] {
  const boost = serviceTier === 'prestige' ? PRESTIGE_ROLL_BOOST : 0;
  const weights = new Map<number, number>();

  for (const bracket of SUBGRADE_BRACKETS) {
    // Shift adjusted interval [minAdjusted, maxAdjusted) back into raw roll space [0, 1).
    const rawMin = Math.max(0, bracket.minAdjusted - boost);
    const rawMax =
      bracket.maxAdjusted >= 1 ? 1 : Math.max(0, Math.min(1, bracket.maxAdjusted - boost));
    const prob = Math.max(0, rawMax - rawMin);
    if (prob <= 0) continue;

    const finalScore = penalizeSubgrade(bracket.score, area, condition);
    weights.set(finalScore, (weights.get(finalScore) ?? 0) + prob);
  }

  return Array.from(weights.entries()).map(([score, prob]) => ({ score, prob }));
}

function outcomeKey(overallGrade: number, isPristine: boolean): string {
  return `${overallGrade}:${isPristine ? 1 : 0}`;
}

export function estimateGradeDistribution(
  serviceTier: GradingServiceTier,
  condition?: CardCondition,
): GradeDistributionEstimate {
  const centeringDist = buildAreaScoreDistribution('centering', serviceTier, condition);
  const cornersDist = buildAreaScoreDistribution('corners', serviceTier, condition);
  const edgesDist = buildAreaScoreDistribution('edges', serviceTier, condition);
  const surfaceDist = buildAreaScoreDistribution('surface', serviceTier, condition);

  const areaMaxScores: Record<DefectImpactArea, number> = {
    centering: Math.max(...centeringDist.map((d) => d.score)),
    corners: Math.max(...cornersDist.map((d) => d.score)),
    edges: Math.max(...edgesDist.map((d) => d.score)),
    surface: Math.max(...surfaceDist.map((d) => d.score)),
  };

  const totals = new Map<string, { overallGrade: number; isPristine: boolean; probability: number }>();

  for (const c of centeringDist) {
    for (const co of cornersDist) {
      const pCCo = c.prob * co.prob;
      for (const e of edgesDist) {
        const pCCoE = pCCo * e.prob;
        for (const s of surfaceDist) {
          const prob = pCCoE * s.prob;
          const { overallGrade, isPristine } = computeOverallGrade(
            c.score,
            co.score,
            e.score,
            s.score,
          );
          const key = outcomeKey(overallGrade, isPristine);
          const prev = totals.get(key);
          if (prev) {
            prev.probability += prob;
          } else {
            totals.set(key, { overallGrade, isPristine, probability: prob });
          }
        }
      }
    }
  }

  const probabilities: GradeProbabilityEntry[] = Array.from(totals.values())
    .sort((a, b) => {
      if (b.overallGrade !== a.overallGrade) return b.overallGrade - a.overallGrade;
      return Number(b.isPristine) - Number(a.isPristine);
    })
    .map((entry) => ({
      overallGrade: entry.overallGrade,
      isPristine: entry.isPristine,
      label: formatGradeLabel(entry.overallGrade, entry.isPristine),
      probability: entry.probability,
    }));

  const grades = probabilities.map((p) => p.overallGrade);
  const minPossibleGrade = Math.min(...grades);
  const maxPossibleGrade = Math.max(...grades);
  const canBePristine = probabilities.some((p) => p.overallGrade === 10 && p.isPristine);

  return {
    minPossibleGrade,
    maxPossibleGrade,
    canBePristine,
    areaMaxScores,
    probabilities,
  };
}

export function buildGradingValueProjection(
  card: OwnedCard,
  serviceTier: GradingServiceTier,
  freePlayMode = false,
): GradingValueProjection {
  const currentValueUsd = computeOwnedCardValueUsd(card);
  const currentSellCoins = computeSellPriceCoins(currentValueUsd);
  const gradingCostCoins = freePlayMode ? 0 : GRADING_SERVICE_COSTS[serviceTier];
  const distribution = estimateGradeDistribution(serviceTier, card.condition);

  const probByKey = new Map<string, number>();
  for (const entry of distribution.probabilities) {
    probByKey.set(outcomeKey(entry.overallGrade, entry.isPristine), entry.probability);
  }

  const scenarios: { overallGrade: number; isPristine: boolean }[] = [
    ...STANDARD_PREVIEW_SCENARIOS,
  ];
  for (const entry of distribution.probabilities) {
    if (entry.overallGrade < 6) {
      scenarios.push({ overallGrade: entry.overallGrade, isPristine: false });
    }
  }

  let expectedValueUsd = 0;
  let expectedSellCoins = 0;

  for (const entry of distribution.probabilities) {
    const valUsd = computeGradedScenarioValueUsd(
      card.snapshot,
      card.finish,
      entry.overallGrade,
      entry.isPristine,
    );
    const sellCoins = computeSellPriceCoins(valUsd);
    expectedValueUsd += valUsd * entry.probability;
    expectedSellCoins += sellCoins * entry.probability;
  }

  const rows: GradingOutcomeEstimate[] = scenarios.map(({ overallGrade, isPristine }) => {
    const prob = probByKey.get(outcomeKey(overallGrade, isPristine)) ?? 0;
    const multiplier = getGradeMultiplier(overallGrade, isPristine);
    const estimatedValueUsd = computeGradedScenarioValueUsd(
      card.snapshot,
      card.finish,
      overallGrade,
      isPristine,
    );
    const estimatedSellCoins = computeSellPriceCoins(estimatedValueUsd);
    const netGainCoins = estimatedSellCoins - currentSellCoins - gradingCostCoins;

    return {
      overallGrade,
      isPristine,
      label: formatGradeLabel(overallGrade, isPristine),
      multiplier,
      estimatedValueUsd,
      estimatedSellCoins,
      netGainCoins,
      probabilityPct: Math.round(prob * 1000) / 10,
      achievable: prob > 0,
    };
  });

  const achievableProfitableGrades = rows
    .filter((row) => row.achievable && row.netGainCoins >= 0)
    .map((row) => row.overallGrade);
  const breakEvenGrade =
    achievableProfitableGrades.length > 0 ? Math.min(...achievableProfitableGrades) : null;

  const roundedExpectedUsd = Math.round(expectedValueUsd * 100) / 100;
  const roundedExpectedSell = Math.round(expectedSellCoins);
  const expectedNetCoins = roundedExpectedSell - currentSellCoins - gradingCostCoins;

  return {
    currentValueUsd,
    currentSellCoins,
    gradingCostCoins,
    expectedValueUsd: roundedExpectedUsd,
    expectedSellCoins: roundedExpectedSell,
    expectedNetCoins,
    minPossibleGrade: distribution.minPossibleGrade,
    maxPossibleGrade: distribution.maxPossibleGrade,
    canBePristine: distribution.canBePristine,
    breakEvenGrade,
    rows,
  };
}

export function gradeCardWithRng(
  company: GradingCompany,
  serviceTier: GradingServiceTier,
  rng: RandomFn,
  nowIso: string,
  minGrade?: number,
  condition?: CardCondition,
): GradingReport {
  const subgrades: Subgrades = {
    centering: rollSubgrade('centering', rng, serviceTier, minGrade, condition),
    corners: rollSubgrade('corners', rng, serviceTier, minGrade, condition),
    edges: rollSubgrade('edges', rng, serviceTier, minGrade, condition),
    surface: rollSubgrade('surface', rng, serviceTier, minGrade, condition),
  };

  const { overallGrade, isPristine } = computeOverallGrade(
    subgrades.centering,
    subgrades.corners,
    subgrades.edges,
    subgrades.surface,
    minGrade,
  );

  return {
    company,
    overallGrade,
    isPristine,
    label: formatGradeLabel(overallGrade, isPristine),
    subgrades,
    certNumber: generateCertNumber(company, rng),
    gradedAt: nowIso,
    valueMultiplier: getGradeMultiplier(overallGrade, isPristine),
  };
}
