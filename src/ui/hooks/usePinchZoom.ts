import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  clampPan,
  clampZoom,
  computePinchTransform,
  computeWheelZoom,
  type Point2D,
} from './pinchZoomMath';

export interface UsePinchZoomOptions {
  readonly initialZoom?: number;
  readonly minZoom?: number;
  readonly maxZoom?: number;
  readonly doubleTapZoom?: number;
  readonly maxOffsetPerUnit?: number;
  readonly resetKey?: string | number | null;
}

const DOUBLE_TAP_WINDOW_MS = 280;
const TOUCH_DBLCLICK_SUPPRESS_MS = 500;

export function usePinchZoom({
  initialZoom = 1,
  minZoom = 1,
  maxZoom = 3.5,
  doubleTapZoom = 2.2,
  maxOffsetPerUnit = 175,
  resetKey,
}: UsePinchZoomOptions = {}) {
  const [zoom, setZoom] = useState<number>(initialZoom);
  const [pan, setPan] = useState<Point2D>({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const [viewportEl, setViewportEl] = useState<HTMLDivElement | null>(null);

  const viewportNodeRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef(initialZoom);
  const panRef = useRef<Point2D>({ x: 0, y: 0 });
  const pointersRef = useRef<Map<number, Point2D>>(new Map());
  const panDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const lastTapTimeRef = useRef(0);
  const suppressDoubleClickUntilRef = useRef(0);

  /**
   * Callback ref ensures the non-passive wheel listener attaches and detaches cleanly
   * even inside conditionally rendered modal bodies (e.g. CardDetailModal).
   */
  const viewportRef = useCallback((node: HTMLDivElement | null) => {
    viewportNodeRef.current = node;
    setViewportEl(node);
  }, []);

  const commitTransform = useCallback((nextZoom: number, nextPan: Point2D) => {
    zoomRef.current = nextZoom;
    panRef.current = nextPan;
    setZoom(nextZoom);
    setPan(nextPan);
  }, []);

  const applyZoom = useCallback(
    (nextZoom: number) => {
      const clamped = Math.round(clampZoom(nextZoom, minZoom, maxZoom) * 100) / 100;
      const nextPan = clampPan(panRef.current, clamped, maxOffsetPerUnit);
      commitTransform(clamped, nextPan);
    },
    [commitTransform, maxOffsetPerUnit, maxZoom, minZoom],
  );

  const resetView = useCallback(() => {
    pointersRef.current.clear();
    panDragRef.current = null;
    setIsInteracting(false);
    commitTransform(minZoom, { x: 0, y: 0 });
  }, [commitTransform, minZoom]);

  const toggleDoubleTapZoom = useCallback(() => {
    const target = zoomRef.current > minZoom + 0.15 ? minZoom : doubleTapZoom;
    const nextPan =
      target <= minZoom ? { x: 0, y: 0 } : clampPan(panRef.current, target, maxOffsetPerUnit);
    commitTransform(target, nextPan);
  }, [commitTransform, doubleTapZoom, maxOffsetPerUnit, minZoom]);

  useEffect(() => {
    pointersRef.current.clear();
    panDragRef.current = null;
    lastTapTimeRef.current = 0;
    setIsInteracting(false);
    commitTransform(initialZoom, { x: 0, y: 0 });
  }, [commitTransform, initialZoom, resetKey]);

  // Attach non-passive wheel listener so mouse wheel / trackpad pinch zooms the card without scrolling the page.
  useEffect(() => {
    if (!viewportEl) return;

    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      event.preventDefault();
      const nextZoom = computeWheelZoom(zoomRef.current, event.deltaY, minZoom, maxZoom);
      const nextPan = clampPan(panRef.current, nextZoom, maxOffsetPerUnit);
      commitTransform(nextZoom, nextPan);
    };

    viewportEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewportEl.removeEventListener('wheel', handleWheel);
    };
  }, [viewportEl, commitTransform, maxOffsetPerUnit, maxZoom, minZoom]);

  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      e.currentTarget.setPointerCapture(e.pointerId);
      const point: Point2D = { x: e.clientX, y: e.clientY };
      pointersRef.current.set(e.pointerId, point);

      if (pointersRef.current.size >= 2) {
        panDragRef.current = null;
        lastTapTimeRef.current = 0;
        setIsInteracting(true);
        return;
      }

      if (pointersRef.current.size === 1) {
        if (e.pointerType === 'touch') {
          const now = Date.now();
          suppressDoubleClickUntilRef.current = now + TOUCH_DBLCLICK_SUPPRESS_MS;
          if (now - lastTapTimeRef.current < DOUBLE_TAP_WINDOW_MS) {
            lastTapTimeRef.current = 0;
            toggleDoubleTapZoom();
            return;
          }
          lastTapTimeRef.current = now;
        }

        if (zoomRef.current > minZoom) {
          setIsInteracting(true);
          panDragRef.current = {
            pointerId: e.pointerId,
            startX: point.x,
            startY: point.y,
            origX: panRef.current.x,
            origY: panRef.current.y,
          };
        }
      }
    },
    [minZoom, toggleDoubleTapZoom],
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const pointers = pointersRef.current;
      if (!pointers.has(e.pointerId)) return;

      const nextPoint: Point2D = { x: e.clientX, y: e.clientY };

      if (pointers.size >= 2) {
        const entries = Array.from(pointers.entries());
        const [firstId, firstPt] = entries[0];
        const [secondId, secondPt] = entries[1];

        const prevA = firstPt;
        const prevB = secondPt;
        const nextA = e.pointerId === firstId ? nextPoint : firstPt;
        const nextB = e.pointerId === secondId ? nextPoint : secondPt;

        pointers.set(e.pointerId, nextPoint);

        const rect = viewportNodeRef.current?.getBoundingClientRect();
        const viewportCenter: Point2D = rect
          ? { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 }
          : { x: 0, y: 0 };

        const result = computePinchTransform({
          prevA,
          prevB,
          nextA,
          nextB,
          currentZoom: zoomRef.current,
          currentPan: panRef.current,
          viewportCenter,
          minZoom,
          maxZoom,
          maxOffsetPerUnit,
        });
        commitTransform(result.zoom, result.pan);
        return;
      }

      pointers.set(e.pointerId, nextPoint);

      const drag = panDragRef.current;
      if (drag && drag.pointerId === e.pointerId && zoomRef.current > minZoom) {
        const dx = nextPoint.x - drag.startX;
        const dy = nextPoint.y - drag.startY;
        const nextPan = clampPan(
          { x: drag.origX + dx, y: drag.origY + dy },
          zoomRef.current,
          maxOffsetPerUnit,
        );
        commitTransform(zoomRef.current, nextPan);
      }
    },
    [commitTransform, maxOffsetPerUnit, maxZoom, minZoom],
  );

  const handlePointerEnd = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const pointers = pointersRef.current;
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);

      if (pointers.size === 1 && zoomRef.current > minZoom) {
        // Seamlessly transition from 2-finger pinch to 1-finger pan without jumping.
        const [remainingId, remainingPt] = Array.from(pointers.entries())[0];
        panDragRef.current = {
          pointerId: remainingId,
          startX: remainingPt.x,
          startY: remainingPt.y,
          origX: panRef.current.x,
          origY: panRef.current.y,
        };
        return;
      }

      if (pointers.size === 0) {
        panDragRef.current = null;
        setIsInteracting(false);
      }
    },
    [minZoom],
  );

  const handleDoubleClick = useCallback(() => {
    if (Date.now() < suppressDoubleClickUntilRef.current) return;
    toggleDoubleTapZoom();
  }, [toggleDoubleTapZoom]);

  return {
    viewportRef,
    zoom,
    pan,
    isInteracting,
    applyZoom,
    resetView,
    toggleDoubleTapZoom,
    pointerHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onLostPointerCapture: handlePointerEnd,
      onDoubleClick: handleDoubleClick,
    },
  };
}
