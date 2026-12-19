export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface PinchTransformInput {
  readonly prevA: Point2D;
  readonly prevB: Point2D;
  readonly nextA: Point2D;
  readonly nextB: Point2D;
  readonly currentZoom: number;
  readonly currentPan: Point2D;
  readonly viewportCenter: Point2D;
  readonly minZoom: number;
  readonly maxZoom: number;
  readonly maxOffsetPerUnit: number;
}

export interface PinchTransformResult {
  readonly zoom: number;
  readonly pan: Point2D;
}

function distanceBetween(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function midpointBetween(a: Point2D, b: Point2D): Point2D {
  return {
    x: (a.x + b.x) * 0.5,
    y: (a.y + b.y) * 0.5,
  };
}

export function clampZoom(scale: number, minZoom = 1, maxZoom = 3.5): number {
  if (!Number.isFinite(scale)) return minZoom;
  return Math.max(minZoom, Math.min(maxZoom, scale));
}

export function clampPan(
  pan: Point2D,
  zoom: number,
  maxOffsetPerUnit = 175,
): Point2D {
  const maxOffset = Math.max(0, (zoom - 1) * maxOffsetPerUnit);
  if (maxOffset === 0) {
    return { x: 0, y: 0 };
  }
  return {
    x: Math.max(-maxOffset, Math.min(maxOffset, pan.x)),
    y: Math.max(-maxOffset, Math.min(maxOffset, pan.y)),
  };
}

/**
 * Computes the next zoom and pan from two consecutive two-finger positions,
 * keeping the focal point between the user's fingers anchored in place.
 */
export function computePinchTransform(input: PinchTransformInput): PinchTransformResult {
  const prevDist = distanceBetween(input.prevA, input.prevB);
  const nextDist = distanceBetween(input.nextA, input.nextB);
  const prevMid = midpointBetween(input.prevA, input.prevB);
  const nextMid = midpointBetween(input.nextA, input.nextB);

  const rawRatio = prevDist > 4 ? nextDist / prevDist : 1;
  const nextZoom = clampZoom(input.currentZoom * rawRatio, input.minZoom, input.maxZoom);
  const effectiveRatio = input.currentZoom > 0 ? nextZoom / input.currentZoom : 1;

  const prevOffsetX = prevMid.x - input.viewportCenter.x;
  const prevOffsetY = prevMid.y - input.viewportCenter.y;
  const nextOffsetX = nextMid.x - input.viewportCenter.x;
  const nextOffsetY = nextMid.y - input.viewportCenter.y;

  const rawPanX = nextOffsetX - (prevOffsetX - input.currentPan.x) * effectiveRatio;
  const rawPanY = nextOffsetY - (prevOffsetY - input.currentPan.y) * effectiveRatio;

  return {
    zoom: nextZoom,
    pan: clampPan({ x: rawPanX, y: rawPanY }, nextZoom, input.maxOffsetPerUnit),
  };
}

export function computeWheelZoom(
  currentZoom: number,
  deltaY: number,
  minZoom = 1,
  maxZoom = 3.5,
): number {
  if (!Number.isFinite(deltaY) || deltaY === 0) return currentZoom;
  const clampedDelta = Math.max(-240, Math.min(240, deltaY));
  const factor = Math.exp(-clampedDelta * 0.0022);
  const next = clampZoom(currentZoom * factor, minZoom, maxZoom);
  return Math.round(next * 100) / 100;
}
