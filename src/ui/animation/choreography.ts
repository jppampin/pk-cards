export type RevealIntensityTier = 'normal' | 'high' | 'absol';

export interface RevealTimings {
  readonly flipHalfMs: number;
  readonly chargeMs: number;
  readonly climaxPeakMs: number;
  readonly climaxDecayMs: number;
  readonly cardExitMs: number;
  readonly cardEnterMs: number;
}

export interface OpenContainerTimings {
  readonly autoRipMs: number;
  readonly tearBurstMs: number;
}

export interface SimulationStep {
  readonly nextSec: number;
  readonly dt: number;
}

/**
 * Caps a single animation frame step at 50ms so transient CPU/GC stalls
 * never teleport particles or skip past climax peaks.
 */
export const MAX_FRAME_DELTA_SEC = 0.05;

export const OPEN_TIMINGS: Readonly<{
  pack: OpenContainerTimings;
  chest: OpenContainerTimings;
}> = {
  pack: {
    autoRipMs: 620,
    tearBurstMs: 820,
  },
  chest: {
    autoRipMs: 740,
    tearBurstMs: 1350,
  },
};

const REVEAL_TIMINGS_BY_TIER: Readonly<Record<RevealIntensityTier, RevealTimings>> = {
  normal: {
    flipHalfMs: 340,
    chargeMs: 1950,
    climaxPeakMs: 340,
    climaxDecayMs: 650,
    cardExitMs: 260,
    cardEnterMs: 320,
  },
  high: {
    flipHalfMs: 340,
    chargeMs: 2900,
    climaxPeakMs: 480,
    climaxDecayMs: 850,
    cardExitMs: 260,
    cardEnterMs: 320,
  },
  absol: {
    flipHalfMs: 340,
    chargeMs: 4200,
    climaxPeakMs: 880,
    climaxDecayMs: 1100,
    cardExitMs: 260,
    cardEnterMs: 320,
  },
};

function clampUnit(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function clampDeltaSec(rawDeltaMs: number, maxSec: number = MAX_FRAME_DELTA_SEC): number {
  if (!Number.isFinite(rawDeltaMs) || rawDeltaMs <= 0) return 0;
  const rawSec = rawDeltaMs / 1000;
  return Math.min(rawSec, maxSec);
}

export function advanceSimulationClock(
  currentSec: number,
  rawDeltaMs: number,
  maxSec: number = MAX_FRAME_DELTA_SEC,
): SimulationStep {
  const dt = clampDeltaSec(rawDeltaMs, maxSec);
  return {
    nextSec: currentSec + dt,
    dt,
  };
}

/**
 * Slow, readable anticipation in the first half that accelerates sharply into the climax.
 */
export function easeInAnticipate(progress: number): number {
  const t = clampUnit(progress);
  return 0.2 * t * t + 0.8 * t * t * t * t;
}

/**
 * Gradual tear/lid buildup that accelerates cleanly through the final snap.
 */
export function easeProgressiveRip(progress: number): number {
  const t = clampUnit(progress);
  return Math.pow(t, 2.3);
}

export function easeOutSmooth(progress: number): number {
  const t = clampUnit(progress);
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

export function easeInOutSine(progress: number): number {
  const t = clampUnit(progress);
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

export function getRevealTimings(tier: RevealIntensityTier): RevealTimings {
  return REVEAL_TIMINGS_BY_TIER[tier];
}
