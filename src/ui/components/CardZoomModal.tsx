import { useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Eye,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CardDefectSeverity, OwnedCard } from '@domain/models/collection';
import { usePinchZoom } from '../hooks/usePinchZoom';
import { PokemonCardView } from './PokemonCardView';

interface CardZoomModalProps {
  readonly card: OwnedCard;
  readonly onClose: () => void;
}

const ZOOM_STEPS = [1, 1.5, 2, 3] as const;

const SEVERITY_BADGES: Record<CardDefectSeverity, { text: string; style: string }> = {
  minor: { text: 'Leve', style: 'bg-amber-400/20 text-amber-200 ring-amber-400/40' },
  moderate: { text: 'Moderada', style: 'bg-orange-500/25 text-orange-200 ring-orange-400/50' },
  heavy: { text: 'Fuerte', style: 'bg-rose-500/30 text-rose-200 ring-rose-400/60' },
};

export function CardZoomModal({ card, onClose }: CardZoomModalProps) {
  const [showCenteringGrid, setShowCenteringGrid] = useState(false);
  const [highlightDefects, setHighlightDefects] = useState(true);

  const {
    viewportRef,
    zoom,
    pan,
    isInteracting,
    applyZoom,
    resetView,
    pointerHandlers,
  } = usePinchZoom({
    initialZoom: 1.5,
    minZoom: 1,
    maxZoom: 3.5,
    doubleTapZoom: 2.5,
    maxOffsetPerUnit: 175,
    resetKey: card.instanceId,
  });

  const defects = card.condition?.defects ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Inspección con zoom de ${card.snapshot.name}`}
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[60] flex flex-col bg-slate-950/95 backdrop-blur-lg"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/90 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40">
            <ZoomIn className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="font-game truncate text-base font-bold text-white">
              Lupa de Coleccionista — {card.snapshot.name}
            </h2>
            <p className="text-[11px] text-slate-400">
              Pellizcá con 2 dedos, usá la rueda, doble toque o arrastrá para inspeccionar
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/20"
          aria-label="Cerrar zoom"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Interactive Pinch-to-Zoom Viewport */}
      <div
        ref={viewportRef}
        {...pointerHandlers}
        className={`relative flex flex-1 items-center justify-center overflow-hidden p-4 select-none touch-none ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
      >
        <div
          className={`relative will-change-transform ${
            isInteracting ? '' : 'transition-transform duration-150 ease-out'
          }`}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          <div className="relative w-64 sm:w-80">
            <PokemonCardView
              card={card}
              size="lg"
              eager
              interactive={zoom <= 1.01}
              showMetaFooter={false}
              highlightDefects={highlightDefects}
            />

            {/* Optional Centering Alignment Grid */}
            {showCenteringGrid ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 rounded-xl border-2 border-cyan-300/80"
              >
                <div className="absolute inset-3 rounded-lg border border-dashed border-cyan-300/80" />
                <div className="absolute inset-y-0 left-1/2 w-[1px] bg-cyan-300/55" />
                <div className="absolute inset-x-0 top-1/2 h-[1px] bg-cyan-300/55" />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Bottom Controls & Inspection Summary */}
      <div className="border-t border-white/10 bg-slate-900/95 px-4 py-3.5">
        <div className="mx-auto max-w-3xl space-y-3">
          {/* Zoom & Tool toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyZoom(zoom - 0.5)}
                disabled={zoom <= 1}
                aria-label="Alejar"
                className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20 disabled:opacity-35"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              {ZOOM_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => applyZoom(step)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                    zoom === step
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {step}×
                </button>
              ))}
              <button
                type="button"
                onClick={() => applyZoom(zoom + 0.5)}
                disabled={zoom >= 3.5}
                aria-label="Acercar"
                className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20 disabled:opacity-35"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <span className="rounded-xl bg-slate-950/90 px-2.5 py-1.5 text-[11px] font-black text-cyan-200 ring-1 ring-cyan-400/30">
                {zoom.toFixed(1)}×
              </span>
              <button
                type="button"
                onClick={resetView}
                aria-label="Resetear zoom"
                className="rounded-xl bg-white/10 p-2 text-slate-300 hover:bg-white/20"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCenteringGrid((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  showCenteringGrid
                    ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/60'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
                Guía de centrado
              </button>

              <button
                type="button"
                onClick={() => setHighlightDefects((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  highlightDefects
                    ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/60'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Marcar fallas ({defects.length})
              </button>
            </div>
          </div>

          {/* Condition Report Banner */}
          {defects.length === 0 ? (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-extrabold text-emerald-200">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>
                ¡Sin fallas visibles! Estado Pack Fresh — excelente candidata para buscar Nota 10
                en el Laboratorio.
              </span>
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  Fallas detectadas con la lupa ({defects.length}) — pueden bajar la nota al
                  gradear:
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {defects.map((d, i) => {
                  const badge = SEVERITY_BADGES[d.severity];
                  return (
                    <span
                      key={`${d.kind}-${i}`}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${badge.style}`}
                    >
                      <span>{d.label}</span>
                      <span className="opacity-80">({badge.text})</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
