import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  Award,
  Coins,
  Heart,
  Moon,
  RotateCcw,
  RotateCw,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { FINISH_LABELS_ES, RARITY_LABELS_ES } from '@domain/models/card';
import {
  computeOwnedCardValueUsd,
  computeSellPriceCoins,
  getFinishMultiplier,
} from '@domain/services/valuationEngine';
import { useGame } from '../context/GameContext';
import { AbsolRevealCinematic, isAbsolCard } from './AbsolRevealCinematic';
import { CardBackSvg } from './CardBackSvg';
import { CardShareModal } from './CardShareModal';
import { CardZoomModal } from './CardZoomModal';
import { CinematicCanvasVfx } from './CinematicCanvasVfx';
import { PokemonCardView } from './PokemonCardView';
import { getRevealTimings } from '../animation/choreography';
import { preloadCardImages } from '../animation/imagePreloader';
import { usePinchZoom } from '../hooks/usePinchZoom';

export function CardDetailModal() {
  const {
    state,
    selectedCard,
    setSelectedCard,
    toggleFavorite,
    sellCard,
    openGradingForCard,
    notify,
    sound,
    busy,
  } = useGame();

  const [showBack, setShowBack] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [absolReplayStage, setAbsolReplayStage] = useState<
    'idle' | 'charging' | 'climax' | 'revealed'
  >('idle');
  const replayTimersRef = useRef<number[]>([]);

  const {
    viewportRef: detailZoomViewportRef,
    zoom: detailZoom,
    pan: detailPan,
    isInteracting: isDetailZooming,
    resetView: resetDetailZoom,
    pointerHandlers: detailZoomHandlers,
  } = usePinchZoom({
    initialZoom: 1,
    minZoom: 1,
    maxZoom: 3,
    doubleTapZoom: 2,
    maxOffsetPerUnit: 130,
    resetKey: selectedCard?.instanceId ?? null,
  });

  const clearReplayTimers = () => {
    replayTimersRef.current.forEach((id) => window.clearTimeout(id));
    replayTimersRef.current = [];
  };

  useEffect(() => {
    clearReplayTimers();
    setShowBack(false);
    setZoomOpen(false);
    setShareOpen(false);
    setAbsolReplayStage('idle');
    return clearReplayTimers;
  }, [selectedCard?.instanceId]);

  if (!selectedCard) return null;

  const { snapshot, grade } = selectedCard;
  const defects = selectedCard.condition?.defects ?? [];
  const isAbsol = isAbsolCard(snapshot.name);
  const absolTimings = getRevealTimings('absol');

  const startAbsolReplay = () => {
    clearReplayTimers();
    if (state) sound.warmUp(state.profile.soundEnabled);
    preloadCardImages([snapshot.imageUrl]);
    setAbsolReplayStage('charging');
    if (state) sound.playAbsolEclipseCharge(state.profile.soundEnabled);
    const t1 = window.setTimeout(() => {
      setAbsolReplayStage('climax');
      if (state) sound.playAbsolEclipseBurst(state.profile.soundEnabled);
    }, absolTimings.chargeMs);
    const t2 = window.setTimeout(() => {
      setAbsolReplayStage('revealed');
    }, absolTimings.chargeMs + absolTimings.climaxPeakMs);
    replayTimersRef.current = [t1, t2];
  };
  const totalValueUsd = computeOwnedCardValueUsd(selectedCard);
  const sellCoins = computeSellPriceCoins(totalValueUsd);
  const finishMult = getFinishMultiplier(selectedCard.finish);

  const handleFlipToggle = () => {
    resetDetailZoom();
    setShowBack((prev) => !prev);
    if (state) {
      sound.playPageTurn(state.profile.soundEnabled);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={snapshot.name}
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
        onClick={() => setSelectedCard(null)}
      >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border-2 border-indigo-400/25 bg-slate-900/95 p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)] sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-300">
              {snapshot.setName} • #{snapshot.localId}
            </p>
            <h2 className="font-game truncate text-2xl font-bold text-white">
              {snapshot.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCard(null)}
            className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/20"
            aria-label="Cerrar detalle"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-[270px_1fr]">
          <div className="flex flex-col items-center">
            <div
              ref={detailZoomViewportRef}
              {...detailZoomHandlers}
              className={`relative w-full max-w-[260px] overflow-hidden rounded-2xl select-none touch-none ${
                detailZoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              <div
                className={`flip-scene w-full will-change-transform ${
                  isDetailZooming ? '' : 'transition-transform duration-150 ease-out'
                }`}
                style={{
                  transform: `translate3d(${detailPan.x}px, ${detailPan.y}px, 0) scale(${detailZoom})`,
                }}
              >
                <div className={`flip-card ${showBack ? 'is-flipped' : ''}`}>
                  <div
                    aria-hidden={showBack}
                    className={`flip-face ${showBack ? 'pointer-events-none' : ''}`}
                  >
                    <PokemonCardView
                      card={selectedCard}
                      size="lg"
                      eager
                      interactive={detailZoom <= 1.01}
                      showMetaFooter={false}
                    />
                  </div>
                  <div
                    aria-hidden={!showBack}
                    className={`flip-face flip-face-back absolute inset-0 flex items-center justify-center ${
                      showBack ? '' : 'pointer-events-none'
                    }`}
                  >
                    <CardBackSvg
                      hintRarity={snapshot.rarityTier}
                      hasSlab={grade !== null}
                    />
                  </div>
                </div>
              </div>

              {detailZoom > 1.02 ? (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={resetDetailZoom}
                  className="absolute right-2 bottom-2 z-20 inline-flex items-center gap-1 rounded-full bg-slate-950/90 px-2.5 py-1 text-[10px] font-black text-cyan-200 ring-1 ring-cyan-400/40 hover:bg-slate-900"
                >
                  <RotateCcw className="h-3 w-3" />
                  {detailZoom.toFixed(1)}×
                </button>
              ) : null}
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-slate-400">
              Pellizcá, rueda o doble toque para hacer zoom
            </p>

            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="game-btn inline-flex items-center gap-1.5 rounded-xl border-cyan-700 bg-gradient-to-b from-cyan-400 to-cyan-600 px-3.5 py-2 text-xs font-black text-slate-950"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                Zoom / Lupa
              </button>
              <button
                type="button"
                onClick={handleFlipToggle}
                className="game-btn inline-flex items-center gap-1.5 rounded-xl border-indigo-800 bg-indigo-600/85 px-3.5 py-2 text-xs font-black text-white"
              >
                <RotateCw className="h-3.5 w-3.5" />
                {showBack ? 'Ver frente' : 'Dar vuelta'}
              </button>
              {isAbsol ? (
                <button
                  type="button"
                  onClick={startAbsolReplay}
                  className="game-btn inline-flex items-center gap-1.5 rounded-xl border-rose-900 bg-gradient-to-b from-rose-500 to-violet-700 px-3.5 py-2 text-xs font-black text-white shadow-lg"
                >
                  <Moon className="h-3.5 w-3.5" />
                  Entrada de Absol
                </button>
              ) : null}
            </div>
          </div>

          <div className="space-y-4">
            {/* Value breakdown */}
            <div className="rounded-2xl border-2 border-amber-400/35 bg-gradient-to-br from-amber-500/15 to-orange-500/10 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200">
                  Valor Estimado de Mercado
                </span>
                <span className="font-game text-2xl font-bold text-amber-300">
                  ${totalValueUsd.toFixed(2)} USD
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-200">
                <span className="rounded-lg bg-slate-950/60 px-2.5 py-1 font-bold">
                  Base: ${snapshot.baseMarketValueUsd.toFixed(2)}
                </span>
                <span className="rounded-lg bg-slate-950/60 px-2.5 py-1 font-bold">
                  {FINISH_LABELS_ES[selectedCard.finish]} (×{finishMult})
                </span>
                {grade ? (
                  <span className="rounded-lg bg-cyan-500/25 px-2.5 py-1 font-black text-cyan-200">
                    Slab {grade.overallGrade} (×{grade.valueMultiplier})
                  </span>
                ) : null}
              </div>
            </div>

            {/* Physical condition summary */}
            {!grade ? (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${
                  defects.length === 0
                    ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                    : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold">
                  {defects.length === 0 ? (
                    <>
                      <Sparkles className="h-4 w-4 shrink-0 text-emerald-300" />
                      <span>Estado físico: Pack Fresh (sin fallas visibles)</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                      <span>
                        {defects.length === 1
                          ? `1 falla visible: ${defects[0].label}`
                          : `${defects.length} fallas visibles detectables con lupa`}
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-black text-white hover:bg-white/20"
                >
                  Inspeccionar
                </button>
              </div>
            ) : null}

            {/* Grading report */}
            {grade ? (
              <div className="rounded-2xl border-2 border-cyan-400/35 bg-cyan-950/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-black text-cyan-200">
                    <ShieldCheck className="h-4 w-4" />
                    Certificado {grade.company} • {grade.label}
                  </div>
                  <span className="font-mono text-xs text-slate-300">{grade.certNumber}</span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  {(
                    [
                      ['Centrado', grade.subgrades.centering],
                      ['Esquinas', grade.subgrades.corners],
                      ['Bordes', grade.subgrades.edges],
                      ['Superficie', grade.subgrades.surface],
                    ] as const
                  ).map(([label, score]) => (
                    <div key={label} className="rounded-xl bg-slate-950/65 p-2">
                      <p className="text-[10px] font-bold text-slate-400">{label}</p>
                      <p className="font-game text-base font-bold text-white">
                        {score.toFixed(1)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Card details */}
            <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/65 p-4 text-sm">
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-indigo-500/25 px-3 py-1 font-extrabold text-indigo-200">
                  {RARITY_LABELS_ES[snapshot.rarityTier]}
                </span>
                {snapshot.hp ? (
                  <span className="rounded-full bg-rose-500/25 px-3 py-1 font-extrabold text-rose-200">
                    {snapshot.hp} PS
                  </span>
                ) : null}
                {snapshot.types.map((type) => (
                  <span
                    key={type}
                    className="rounded-full bg-white/10 px-3 py-1 font-bold text-slate-200"
                  >
                    {type}
                  </span>
                ))}
                {snapshot.stage ? (
                  <span className="rounded-full bg-white/10 px-3 py-1 text-slate-300">
                    {snapshot.stage}
                  </span>
                ) : null}
              </div>

              {snapshot.description ? (
                <p className="text-xs leading-relaxed text-slate-300">
                  {snapshot.description}
                </p>
              ) : null}

              {snapshot.attacks.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    Ataques
                  </p>
                  {snapshot.attacks.map((atk) => (
                    <div
                      key={atk.name}
                      className="rounded-xl bg-white/5 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-extrabold text-white">
                        <span>{atk.name}</span>
                        {atk.damage ? (
                          <span className="text-amber-300">{atk.damage}</span>
                        ) : null}
                      </div>
                      {atk.effect ? (
                        <p className="mt-0.5 text-[11px] text-slate-400">{atk.effect}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-wrap justify-between gap-2 pt-2 text-[11px] text-slate-400">
                {snapshot.illustrator ? (
                  <span>Ilustrador: {snapshot.illustrator}</span>
                ) : null}
                {snapshot.weaknesses.length > 0 ? (
                  <span>Debilidad: {snapshot.weaknesses.join(', ')}</span>
                ) : null}
              </div>
            </div>

            {/* Juicy Game Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => void toggleFavorite(selectedCard.instanceId)}
                className={`game-btn flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-xs font-black ${
                  selectedCard.isFavorite
                    ? 'border-rose-700 bg-gradient-to-b from-rose-400 to-rose-600 text-white'
                    : 'border-slate-800 bg-slate-800 text-slate-100'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${selectedCard.isFavorite ? 'fill-white' : ''}`}
                />
                Favorita
              </button>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="game-btn flex items-center justify-center gap-1.5 rounded-2xl border-teal-700 bg-gradient-to-b from-emerald-400 to-teal-600 px-3 py-3 text-xs font-black text-slate-950"
              >
                <Share2 className="h-4 w-4" />
                Compartir
              </button>

              {!grade ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => openGradingForCard(selectedCard.instanceId)}
                  className="game-btn flex items-center justify-center gap-2 rounded-2xl border-indigo-700 bg-gradient-to-b from-cyan-400 to-indigo-600 px-4 py-3 text-xs font-black text-white shadow-lg"
                >
                  <Award className="h-4 w-4" />
                  Enviar a Gradear
                </button>
              ) : (
                <div className="flex items-center justify-center gap-1.5 rounded-2xl bg-cyan-500/15 px-3 py-3 text-xs font-black text-cyan-200 ring-1 ring-cyan-400/35">
                  <Sparkles className="h-4 w-4" />
                  Ya Encapsulada
                </div>
              )}

              <button
                type="button"
                disabled={busy || selectedCard.isFavorite}
                onClick={() => void sellCard(selectedCard.instanceId)}
                className="game-btn flex items-center justify-center gap-1.5 rounded-2xl border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-3 text-xs font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
                title={
                  selectedCard.isFavorite
                    ? 'Quitá de Favoritas para poder venderla'
                    : undefined
                }
              >
                <Coins className="h-4 w-4" />
                Vender (+{sellCoins})
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>

      {zoomOpen ? (
        <CardZoomModal card={selectedCard} onClose={() => setZoomOpen(false)} />
      ) : null}

      {shareOpen ? (
        <CardShareModal
          card={selectedCard}
          trainerName={state?.profile.trainerName ?? 'Entrenadora'}
          onClose={() => setShareOpen(false)}
          onNotify={notify}
        />
      ) : null}

      {absolReplayStage !== 'idle' ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Entrada especial de Absol"
          onClick={(e) => e.stopPropagation()}
          style={
            {
              '--charge-ms': `${absolTimings.chargeMs}ms`,
              '--climax-ms': `${absolTimings.climaxPeakMs}ms`,
            } as CSSProperties
          }
          className="animate-phase-enter fixed inset-0 z-[65] flex flex-col items-center justify-center overflow-hidden bg-slate-950/96 p-6"
        >
          <div
            aria-hidden="true"
            className="cinematic-bar-top pointer-events-none fixed inset-x-0 top-0 z-40 h-9 bg-black/95 sm:h-11"
          />
          <div
            aria-hidden="true"
            className="cinematic-bar-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 h-9 bg-black/95 sm:h-11"
          />

          <CinematicCanvasVfx
            key={`replay-canvas-${selectedCard.instanceId}`}
            mode="absol"
            element="darkness"
            rarity="secret_rare"
            stage={absolReplayStage}
            chargeDurationMs={absolTimings.chargeMs}
            climaxDecayMs={absolTimings.climaxDecayMs}
          />

          <button
            type="button"
            onClick={() => {
              clearReplayTimers();
              setAbsolReplayStage('idle');
            }}
            aria-label="Cerrar entrada especial"
            className="absolute top-12 right-4 z-50 rounded-xl bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          {absolReplayStage === 'charging' ? (
            <p className="animate-cutscene-title font-game pointer-events-none fixed inset-x-0 top-14 z-40 text-center text-sm font-bold tracking-[0.35em] text-rose-100 uppercase sm:text-lg">
              ECLIPSE LUNAR — TAJO UMBRÍO
            </p>
          ) : null}

          <div
            className={`relative z-20 flex flex-col items-center justify-center ${
              absolReplayStage === 'climax' ? 'animate-camera-shake-heavy' : ''
            }`}
          >
            <div className="relative z-20 mb-4">
              {absolReplayStage === 'revealed' ? (
                <div className="animate-card-pop rounded-full border border-rose-300/70 bg-gradient-to-r from-slate-900 via-rose-600 to-violet-700 px-5 py-1.5 text-xs font-black text-white shadow-[0_0_32px_rgba(244,63,94,0.85)]">
                  🌙👑 ¡ABSOL APARECIÓ! — POKÉMON FAVORITO 👑🌙
                </div>
              ) : (
                <div className="animate-pulse rounded-full border border-rose-300/70 bg-rose-950/85 px-4 py-1 text-xs font-black text-rose-100">
                  🌙✨ ¡PRESENCIA LEGENDARIA... UN ECLIPSE SE ACERCA! ✨🌙
                </div>
              )}
            </div>

            <div className="relative flex items-center justify-center">
              {absolReplayStage === 'charging' ? (
                <AbsolRevealCinematic stage="charging" />
              ) : absolReplayStage === 'revealed' ? (
                <AbsolRevealCinematic stage="revealed" />
              ) : null}

              <div
                className={`relative z-10 w-64 will-change-transform sm:w-72 ${
                  absolReplayStage === 'charging'
                    ? 'card-silhouette-base evolution-tease-epic animate-card-shake rounded-2xl ring-4 ring-rose-400 shadow-[0_0_64px_rgba(244,63,94,0.85)]'
                    : absolReplayStage === 'climax'
                      ? 'card-silhouette-base animate-climax-swell rounded-2xl'
                      : 'animate-absol-emerge'
                }`}
              >
                <PokemonCardView
                  card={selectedCard}
                  size="lg"
                  eager
                  interactive={absolReplayStage === 'revealed'}
                  showMetaFooter={false}
                />
              </div>

              {absolReplayStage === 'climax' || absolReplayStage === 'revealed' ? (
                <AbsolRevealCinematic stage="climax" />
              ) : null}
            </div>

            {absolReplayStage === 'revealed' ? (
              <button
                type="button"
                onClick={() => {
                  clearReplayTimers();
                  setAbsolReplayStage('idle');
                }}
                className="game-btn font-game relative z-50 mt-6 rounded-2xl border-rose-900 bg-gradient-to-b from-rose-500 to-violet-700 px-6 py-2.5 text-sm font-bold text-white"
              >
                Volver a la carta
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
