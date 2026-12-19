import { describe, expect, it } from 'vitest';
import type { CardCondition } from '../../models/collection';
import { rollCardCondition } from '../conditionEngine';
import { gradeCardWithRng } from '../gradingEngine';

describe('conditionEngine & defect-aware grading', () => {
  it('generates Pack Fresh cards with zero defects on high quality rolls', () => {
    const condition = rollCardCondition(() => 0.05);
    expect(condition.defects).toHaveLength(0);
    expect(Math.abs(condition.centeringOffsetX)).toBeLessThanOrEqual(1.5);
  });

  it('generates realistic physical defects on imperfect rolls', () => {
    const rolls = [0.92, 0.2, 0.7, 0.4, 0.85, 0.6, 0.3, 0.5];
    let idx = 0;
    const condition = rollCardCondition(() => rolls[idx++ % rolls.length]);
    expect(condition.defects.length).toBeGreaterThanOrEqual(2);
  });

  it('penalizes grading score strongly when a card has moderate/heavy defects', () => {
    const damagedCondition: CardCondition = {
      centeringOffsetX: 11,
      centeringOffsetY: -6,
      defects: [
        {
          kind: 'off_center',
          severity: 'heavy',
          label: 'Muy descentrada',
          impactArea: 'centering',
          position: { xPct: 50, yPct: 50 },
        },
        {
          kind: 'surface_scratch',
          severity: 'heavy',
          label: 'Rayón profundo en superficie',
          impactArea: 'surface',
          position: { xPct: 45, yPct: 40 },
        },
        {
          kind: 'whitened_corners',
          severity: 'moderate',
          label: 'Esquinas blanqueadas',
          impactArea: 'corners',
          position: { xPct: 92, yPct: 92 },
        },
      ],
    };

    // Even with a very lucky RNG roll, heavily flawed cards cannot achieve PSA 10.
    const report = gradeCardWithRng(
      'PSA',
      'standard',
      () => 0.92,
      '2026-12-19T12:00:00.000Z',
      undefined,
      damagedCondition,
    );

    expect(report.overallGrade).toBeLessThanOrEqual(7);
    expect(report.subgrades.centering).toBeLessThanOrEqual(6.5);
    expect(report.subgrades.surface).toBeLessThanOrEqual(6.5);
    expect(report.isPristine).toBe(false);
  });

  it('allows Gem Mint 10 and Pristine 10 when card condition is Pack Fresh', () => {
    const mintCondition: CardCondition = {
      centeringOffsetX: 0,
      centeringOffsetY: 0,
      defects: [],
    };
    const report = gradeCardWithRng(
      'BGS',
      'prestige',
      () => 0.999,
      '2026-12-19T12:00:00.000Z',
      undefined,
      mintCondition,
    );
    expect(report.overallGrade).toBe(10);
    expect(report.isPristine).toBe(true);
  });
});
