import { describe, expect, it } from 'vitest';
import type { CardCondition, OwnedCard } from '../../models/collection';
import {
  buildGradingValueProjection,
  estimateGradeDistribution,
  gradeCardWithRng,
} from '../gradingEngine';

describe('gradingEngine', () => {
  it('assigns valid subgrades between 5.0 and 10.0 and formats certificate number', () => {
    const rolls = [0.5, 0.6, 0.55, 0.45, 0.33];
    let idx = 0;
    const report = gradeCardWithRng(
      'PSA',
      'standard',
      () => rolls[idx++ % rolls.length],
      '2026-12-19T12:00:00.000Z',
    );

    expect(report.company).toBe('PSA');
    expect(report.overallGrade).toBeGreaterThanOrEqual(5);
    expect(report.overallGrade).toBeLessThanOrEqual(10);
    expect(report.certNumber).toMatch(/^PSA-\d{6}$/);
    expect(report.subgrades.centering).toBeGreaterThanOrEqual(5);
    expect(report.subgrades.centering).toBeLessThanOrEqual(10);
  });

  it('produces Pristine 10 Black Label when all subgrades roll at peak perfection', () => {
    const report = gradeCardWithRng(
      'BGS',
      'prestige',
      () => 0.999,
      '2026-12-19T12:00:00.000Z',
    );

    expect(report.overallGrade).toBe(10);
    expect(report.isPristine).toBe(true);
    expect(report.valueMultiplier).toBe(8);
  });

  it('computes exact grade distribution summing to 1.0 and boosts high grades in prestige tier', () => {
    const standard = estimateGradeDistribution('standard');
    const prestige = estimateGradeDistribution('prestige');

    const stdSum = standard.probabilities.reduce((sum, entry) => sum + entry.probability, 0);
    const preSum = prestige.probabilities.reduce((sum, entry) => sum + entry.probability, 0);

    expect(stdSum).toBeCloseTo(1, 6);
    expect(preSum).toBeCloseTo(1, 6);
    expect(standard.canBePristine).toBe(true);
    expect(prestige.canBePristine).toBe(true);

    const stdTenProb = standard.probabilities
      .filter((p) => p.overallGrade === 10)
      .reduce((sum, p) => sum + p.probability, 0);
    const preTenProb = prestige.probabilities
      .filter((p) => p.overallGrade === 10)
      .reduce((sum, p) => sum + p.probability, 0);

    expect(preTenProb).toBeGreaterThan(stdTenProb);
    expect(prestige.minPossibleGrade).toBeGreaterThanOrEqual(7);
  });

  it('blocks Pristine 10 and caps achievable overall grade when card has physical defects', () => {
    const damagedCondition: CardCondition = {
      centeringOffsetX: 0,
      centeringOffsetY: 0,
      defects: [
        {
          kind: 'edge_wear',
          severity: 'heavy',
          impactArea: 'edges',
          label: 'Desgaste fuerte en borde',
          position: { xPct: 92, yPct: 40 },
        },
      ],
    };

    const dist = estimateGradeDistribution('prestige', damagedCondition);
    const probSum = dist.probabilities.reduce((sum, entry) => sum + entry.probability, 0);

    expect(probSum).toBeCloseTo(1, 6);
    expect(dist.canBePristine).toBe(false);
    // Heavy defect caps edges at 5.5 -> lowestCap = ceil(5.5 + 1.5) = 7
    expect(dist.maxPossibleGrade).toBe(7);
    expect(dist.areaMaxScores.edges).toBe(5.5);
  });

  it('projects graded USD values, sell coins, net coin gain and break-even grade before submission', () => {
    const ownedCard: OwnedCard = {
      instanceId: 'inst-1',
      cardId: 'sv03.5-006',
      finish: 'holo',
      obtainedAt: '2026-12-19T12:00:00.000Z',
      source: 'pack',
      isFavorite: false,
      grade: null,
      snapshot: {
        id: 'sv03.5-006',
        localId: '006',
        setId: 'sv03.5',
        setName: '151',
        name: 'Charizard ex',
        category: 'Pokemon',
        hp: 330,
        types: ['Fuego'],
        rarityTier: 'ultra_rare',
        rawRarity: 'Ultra Rare',
        attacks: [],
        weaknesses: ['Agua'],
        baseMarketValueUsd: 20,
      },
    };

    // Unscored holo: 20 * 1.8 = $36 -> sell coins = round(36 * 17.5) = 630
    const stdProjection = buildGradingValueProjection(ownedCard, 'standard', false);
    expect(stdProjection.currentValueUsd).toBe(36);
    expect(stdProjection.currentSellCoins).toBe(630);
    expect(stdProjection.gradingCostCoins).toBe(150);

    const pristineRow = stdProjection.rows.find((r) => r.overallGrade === 10 && r.isPristine);
    const gemMintRow = stdProjection.rows.find((r) => r.overallGrade === 10 && !r.isPristine);
    const mint9Row = stdProjection.rows.find((r) => r.overallGrade === 9);
    const nm8Row = stdProjection.rows.find((r) => r.overallGrade === 8);

    expect(pristineRow?.estimatedValueUsd).toBe(288);
    expect(gemMintRow?.estimatedValueUsd).toBe(162);
    expect(mint9Row?.estimatedValueUsd).toBe(72);
    // Mint 9 sell = 1260; net = 1260 - 630 - 150 = +480
    expect(mint9Row?.netGainCoins).toBe(480);
    // NM 8 value = 48.6; sell = 851; net = 851 - 630 - 150 = +71
    expect(nm8Row?.netGainCoins).toBe(71);
    expect(stdProjection.breakEvenGrade).toBe(8);
    expect(stdProjection.expectedValueUsd).toBeGreaterThan(stdProjection.currentValueUsd);

    const freeProjection = buildGradingValueProjection(ownedCard, 'prestige', true);
    expect(freeProjection.gradingCostCoins).toBe(0);
    expect(freeProjection.expectedNetCoins).toBeGreaterThan(stdProjection.expectedNetCoins);
  });
});
