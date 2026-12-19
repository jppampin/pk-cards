import { describe, expect, it } from 'vitest';
import {
  clampPan,
  clampZoom,
  computePinchTransform,
  computeWheelZoom,
} from '../pinchZoomMath';

describe('pinchZoomMath', () => {
  it('clamps zoom safely within min and max bounds', () => {
    expect(clampZoom(Number.NaN, 1, 3.5)).toBe(1);
    expect(clampZoom(0.4, 1, 3.5)).toBe(1);
    expect(clampZoom(2.25, 1, 3.5)).toBe(2.25);
    expect(clampZoom(6, 1, 3.5)).toBe(3.5);
  });

  it('clamps pan to zero at 1x and bounds pan proportionally when zoomed', () => {
    expect(clampPan({ x: 80, y: -90 }, 1, 175)).toEqual({ x: 0, y: 0 });
    expect(clampPan({ x: 400, y: -400 }, 2, 175)).toEqual({ x: 175, y: -175 });
    expect(clampPan({ x: 50, y: -40 }, 2, 175)).toEqual({ x: 50, y: -40 });
  });

  it('scales zoom proportionally to 2-finger distance and keeps off-center midpoint anchored', () => {
    const result = computePinchTransform({
      prevA: { x: 150, y: 200 },
      prevB: { x: 250, y: 200 },
      nextA: { x: 100, y: 200 },
      nextB: { x: 300, y: 200 },
      currentZoom: 1,
      currentPan: { x: 0, y: 0 },
      viewportCenter: { x: 200, y: 200 },
      minZoom: 1,
      maxZoom: 3.5,
      maxOffsetPerUnit: 175,
    });

    expect(result.zoom).toBeCloseTo(2, 3);
    expect(result.pan).toEqual({ x: 0, y: 0 });

    // Off-center spread: midpoint at (260, 200), 60px right of viewport center -> pan shifts left to keep focal spot under fingers
    const offCenter = computePinchTransform({
      prevA: { x: 230, y: 200 },
      prevB: { x: 290, y: 200 },
      nextA: { x: 200, y: 200 },
      nextB: { x: 320, y: 200 },
      currentZoom: 1,
      currentPan: { x: 0, y: 0 },
      viewportCenter: { x: 200, y: 200 },
      minZoom: 1,
      maxZoom: 3.5,
      maxOffsetPerUnit: 175,
    });

    expect(offCenter.zoom).toBeCloseTo(2, 3);
    expect(offCenter.pan.x).toBeCloseTo(-60, 2);
    expect(offCenter.pan.y).toBeCloseTo(0, 2);
  });

  it('translates pan smoothly when 2 fingers move together without changing distance', () => {
    const moved = computePinchTransform({
      prevA: { x: 150, y: 200 },
      prevB: { x: 250, y: 200 },
      nextA: { x: 180, y: 220 },
      nextB: { x: 280, y: 220 },
      currentZoom: 2,
      currentPan: { x: 0, y: 0 },
      viewportCenter: { x: 200, y: 200 },
      minZoom: 1,
      maxZoom: 3.5,
      maxOffsetPerUnit: 175,
    });

    expect(moved.zoom).toBeCloseTo(2, 3);
    expect(moved.pan.x).toBeCloseTo(30, 2);
    expect(moved.pan.y).toBeCloseTo(20, 2);
  });

  it('computes wheel zoom smoothly in both directions and resets pan at 1x', () => {
    const zoomedIn = computeWheelZoom(1.5, -100, 1, 3.5);
    expect(zoomedIn).toBeGreaterThan(1.5);
    const zoomedOut = computeWheelZoom(1.1, 200, 1, 3.5);
    expect(zoomedOut).toBe(1);
  });
});
