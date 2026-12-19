import type {
  GradingCompany,
  GradingReport,
  GradingServiceTier,
  Subgrades,
} from '../models/collection';
import { getGradeMultiplier } from './valuationEngine';

export type RandomFn = () => number;

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(0.999999, Math.max(0, value));
}

function rollSubgrade(rng: RandomFn, serviceTier: GradingServiceTier, minGrade?: number): number {
  const roll = clampUnit(rng());
  const prestigeBoost = serviceTier === 'prestige' ? 0.08 : 0;
  const adjusted = Math.min(0.999999, roll + prestigeBoost);

  let score: number;
  if (adjusted >= 0.94) score = 10;
  else if (adjusted >= 0.8) score = 9.5;
  else if (adjusted >= 0.58) score = 9;
  else if (adjusted >= 0.36) score = 8.5;
  else if (adjusted >= 0.2) score = 8;
  else if (adjusted >= 0.1) score = 7;
  else if (adjusted >= 0.04) score = 6;
  else score = 5;

  if (minGrade !== undefined) {
    return Math.max(minGrade, score);
  }
  return score;
}

function formatGradeLabel(overallGrade: number, isPristine: boolean): string {
  if (overallGrade === 10 && isPristine) return 'PRISTINE 10 BLACK LABEL';
  if (overallGrade === 10) return 'GEM MINT 10';
  if (overallGrade === 9) return 'MINT 9';
  if (overallGrade === 8) return 'NM-MT 8';
  if (overallGrade === 7) return 'NEAR MINT 7';
  if (overallGrade === 6) return 'EX-MT 6';
  return `EXCELLENT ${overallGrade}`;
}

function generateCertNumber(company: GradingCompany, rng: RandomFn): string {
  const digits = Math.floor(clampUnit(rng()) * 900000) + 100000;
  return `${company}-${digits}`;
}

export function gradeCardWithRng(
  company: GradingCompany,
  serviceTier: GradingServiceTier,
  rng: RandomFn,
  nowIso: string,
  minGrade?: number,
): GradingReport {
  const subgrades: Subgrades = {
    centering: rollSubgrade(rng, serviceTier, minGrade),
    corners: rollSubgrade(rng, serviceTier, minGrade),
    edges: rollSubgrade(rng, serviceTier, minGrade),
    surface: rollSubgrade(rng, serviceTier, minGrade),
  };

  const average =
    (subgrades.centering + subgrades.corners + subgrades.edges + subgrades.surface) / 4;
  const rawOverall = Math.min(10, Math.max(minGrade ?? 5, Math.round(average)));
  const isPristine =
    rawOverall === 10 &&
    subgrades.centering === 10 &&
    subgrades.corners === 10 &&
    subgrades.edges === 10 &&
    subgrades.surface === 10;

  return {
    company,
    overallGrade: rawOverall,
    isPristine,
    label: formatGradeLabel(rawOverall, isPristine),
    subgrades,
    certNumber: generateCertNumber(company, rng),
    gradedAt: nowIso,
    valueMultiplier: getGradeMultiplier(rawOverall, isPristine),
  };
}
