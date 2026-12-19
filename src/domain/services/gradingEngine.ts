import type {
  CardCondition,
  CardDefectSeverity,
  DefectImpactArea,
  GradingCompany,
  GradingReport,
  GradingServiceTier,
  Subgrades,
} from '../models/collection';
import { getGradeMultiplier } from './valuationEngine';

export type RandomFn = () => number;

const SEVERITY_PENALTIES: Record<CardDefectSeverity, { drop: number; cap: number }> = {
  minor: { drop: 1.0, cap: 9.0 },
  moderate: { drop: 2.5, cap: 7.5 },
  heavy: { drop: 4.5, cap: 5.5 },
};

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

function rollSubgrade(
  area: DefectImpactArea,
  rng: RandomFn,
  serviceTier: GradingServiceTier,
  minGrade?: number,
  condition?: CardCondition,
): number {
  const roll = clampUnit(rng());
  const prestigeBoost = serviceTier === 'prestige' ? 0.06 : 0;
  const adjusted = Math.min(0.999999, roll + prestigeBoost);

  let baseScore: number;
  if (adjusted >= 0.9) baseScore = 10;
  else if (adjusted >= 0.72) baseScore = 9.5;
  else if (adjusted >= 0.48) baseScore = 9;
  else if (adjusted >= 0.28) baseScore = 8.5;
  else if (adjusted >= 0.14) baseScore = 8;
  else if (adjusted >= 0.06) baseScore = 7;
  else baseScore = 6;

  const { totalDrop, maxCap } = computeAreaPenalty(area, condition);
  const penalized = Math.min(maxCap, Math.max(2, roundToHalf(baseScore - totalDrop)));

  if (minGrade !== undefined) {
    return Math.max(minGrade, penalized);
  }
  return penalized;
}

function formatGradeLabel(overallGrade: number, isPristine: boolean): string {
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

  const scores = [
    subgrades.centering,
    subgrades.corners,
    subgrades.edges,
    subgrades.surface,
  ];
  const average = scores.reduce((sum, s) => sum + s, 0) / 4;
  const lowest = Math.min(...scores);

  // Like real PSA/BGS grading, a severely damaged area caps the final overall grade.
  const lowestCap = Math.min(10, Math.ceil(lowest + 1.5));
  const rawOverall = Math.min(
    10,
    lowestCap,
    Math.max(minGrade ?? 2, Math.round(average)),
  );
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
