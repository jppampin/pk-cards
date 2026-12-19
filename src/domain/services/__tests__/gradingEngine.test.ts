import { describe, expect, it } from 'vitest';
import { gradeCardWithRng } from '../gradingEngine';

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
});
