import { describe, expect, it } from 'vitest';
import {
  MAX_FRAME_DELTA_SEC,
  OPEN_TIMINGS,
  advanceSimulationClock,
  clampDeltaSec,
  easeInAnticipate,
  easeInOutSine,
  easeOutSmooth,
  easeProgressiveRip,
  getRevealTimings,
} from '../choreography';

describe('choreography timing and delta clamping', () => {
  it('clamps invalid, negative and lag-spike frame deltas to prevent animation teleporting', () => {
    expect(clampDeltaSec(-16)).toBe(0);
    expect(clampDeltaSec(0)).toBe(0);
    expect(clampDeltaSec(Number.NaN)).toBe(0);
    expect(clampDeltaSec(16.67)).toBeCloseTo(0.01667, 4);
    expect(clampDeltaSec(8.33)).toBeCloseTo(0.00833, 4);
    expect(clampDeltaSec(420)).toBe(MAX_FRAME_DELTA_SEC);
  });

  it('advances simulation clock smoothly across a 350ms hitch without skipping the climax', () => {
    const start = advanceSimulationClock(0.1, 350);
    expect(start.dt).toBe(MAX_FRAME_DELTA_SEC);
    expect(start.nextSec).toBeCloseTo(0.1 + MAX_FRAME_DELTA_SEC, 5);
  });

  it('easeInAnticipate starts slowly and accelerates strongly toward the end', () => {
    expect(easeInAnticipate(-0.5)).toBe(0);
    expect(easeInAnticipate(0)).toBe(0);
    expect(easeInAnticipate(1)).toBe(1);
    expect(easeInAnticipate(1.5)).toBe(1);

    const quarter = easeInAnticipate(0.25);
    const half = easeInAnticipate(0.5);
    const threeQuarters = easeInAnticipate(0.75);

    expect(quarter).toBeLessThan(half);
    expect(half).toBeLessThan(threeQuarters);
    expect(half).toBeLessThan(0.25);
    expect(1 - half).toBeGreaterThan(half * 3);
  });

  it('easeProgressiveRip builds gradually and accelerates through the tear', () => {
    expect(easeProgressiveRip(0)).toBe(0);
    expect(easeProgressiveRip(1)).toBe(1);
    expect(easeProgressiveRip(0.5)).toBeLessThan(0.35);
    expect(easeProgressiveRip(0.8)).toBeGreaterThan(easeProgressiveRip(0.5));
  });

  it('easeOutSmooth and easeInOutSine stay bounded and monotonic', () => {
    expect(easeOutSmooth(0)).toBe(0);
    expect(easeOutSmooth(1)).toBe(1);
    expect(easeOutSmooth(0.5)).toBeGreaterThan(0.75);

    expect(easeInOutSine(0)).toBe(0);
    expect(easeInOutSine(0.5)).toBeCloseTo(0.5, 5);
    expect(easeInOutSine(1)).toBe(1);
  });

  it('provides coherent, unhurried reveal timelines scaling by rarity tier', () => {
    const normal = getRevealTimings('normal');
    const high = getRevealTimings('high');
    const absol = getRevealTimings('absol');

    expect(normal.chargeMs).toBeLessThan(high.chargeMs);
    expect(high.chargeMs).toBeLessThan(absol.chargeMs);

    for (const timing of [normal, high, absol]) {
      expect(timing.chargeMs).toBeGreaterThan(timing.flipHalfMs * 4);
      expect(timing.climaxDecayMs).toBeGreaterThanOrEqual(timing.climaxPeakMs);
      expect(timing.cardExitMs).toBeGreaterThan(0);
      expect(timing.cardEnterMs).toBeGreaterThan(0);
    }

    expect(OPEN_TIMINGS.pack.tearBurstMs).toBeGreaterThanOrEqual(OPEN_TIMINGS.pack.autoRipMs);
    expect(OPEN_TIMINGS.chest.tearBurstMs).toBeGreaterThan(OPEN_TIMINGS.pack.tearBurstMs);
  });
});
