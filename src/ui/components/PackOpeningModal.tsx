import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Award, ChevronRight, Coins, RotateCw, Sparkles, X } from 'lucide-react';
import { RARITY_LABELS_ES } from '@domain/models/card';
import { computeOwnedCardValueUsd } from '@domain/services/valuationEngine';
import { useGame } from '../context/GameContext';
import { AbsolRevealCinematic, isAbsolCard } from './AbsolRevealCinematic';
import { BoosterPackArt, MysteryChestArt } from './BoosterPackArt';
import { CardBackSvg } from './CardBackSvg';
import { CinematicCanvasVfx } from './CinematicCanvasVfx';
import { ElementalRevealFx, resolveElementTheme } from './ElementalRevealFx';
import { PokemonCardView } from './PokemonCardView';
import { RevealEffects } from './RevealEffects';

type OpeningPhase = 'sealed' | 'revealing' | 'summary';
// Suspense choreography:
// 1) back -> 2) silhouette_charging (flip + escalating tremble + elemental buildup + color teases)
// -> 3) climax_flash (blinding whiteout + elemental burst BEFORE reveal!) -> 4) revealed
type CardRevealStep = 'back' | 'silhouette_charging' | 'climax_flash' | 'revealed';

const CLIMAX_WHITEOUT_MS = 280;
const AUTO_RIP_DURATION_MS = 740;

export function PackOpeningModal() {
  const { openingSession } = useGame();
  if (!openingSession) return null;
  const sessionKey = openingSession.cards[0]?.instanceId ?? openingSession.title;
  return <PackOpeningModalContent key={sessionKey} />;
}

function PackOpeningModalContent() {
  const {
    state,
    busy,
    openingSession,
    closeOpeningSession,
    openPack,
    openMysteryBox,
    openGradingForCard,
    setActiveTab,
    setSelectedCard,
    sound,
  } = useGame();

  const [phase, setPhase] = useState<OpeningPhase>(
    openingSession?.isDemo ? 'revealing' : 'sealed',
  );
  const [isTearing, setIsTearing] = useState(false);
  const [isAutoRipping, setIsAutoRipping] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealStep, setRevealStep] = useState<CardRevealStep>('back');
  const [ripProgress, setRipProgress] = useState(0);

  const packSurfaceRef = useRef<HTMLDivElement | null>(null);
  const isDraggingPackRef = useRef(false);
  const dragOriginXRef = useRef(0);
  const dragOriginPctRef = useRef(0);
  const lastTickBucketRef = useRef(0);
  const autoRipRafRef = useRef<number | null>(null);
  const tearTimerRef = useRef<number | null>(null);
  const chargeTimerRef = useRef<number | null>(null);
  const climaxTimerRef = useRef<number | null>(null);

  const clearAllTimers = () => {
    if (autoRipRafRef.current !== null) {
      window.cancelAnimationFrame(autoRipRafRef.current);
      autoRipRafRef.current = null;
    }
    if (tearTimerRef.current !== null) {
      window.clearTimeout(tearTimerRef.current);
      tearTimerRef.current = null;
    }
    if (chargeTimerRef.current !== null) {
      window.clearTimeout(chargeTimerRef.current);
      chargeTimerRef.current = null;
    }
    if (climaxTimerRef.current !== null) {
      window.clearTimeout(climaxTimerRef.current);
      climaxTimerRef.current = null;
    }
  };

  const clearRevealTimers = () => {
    if (chargeTimerRef.current !== null) {
      window.clearTimeout(chargeTimerRef.current);
      chargeTimerRef.current = null;
    }
    if (climaxTimerRef.current !== null) {
      window.clearTimeout(climaxTimerRef.current);
      climaxTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, []);

  if (!openingSession || !state) return null;

  const cards = openingSession.cards;
  const currentCard = cards[currentIndex];
  const remainingBehind = Math.min(3, Math.max(0, cards.length - currentIndex - 1));
  const totalValueUsd = cards.reduce(
    (sum, c) => sum + computeOwnedCardValueUsd(c),
    0,
  );
  const bestCard = [...cards].sort(
    (a, b) => computeOwnedCardValueUsd(b) - computeOwnedCardValueUsd(a),
  )[0];

  const isAbsol = Boolean(currentCard && isAbsolCard(currentCard.snapshot.name));

  const isEpicReveal =
    isAbsol ||
    (currentCard &&
      (currentCard.snapshot.rarityTier === 'secret_rare' ||
        currentCard.snapshot.rarityTier === 'ultra_rare' ||
        currentCard.snapshot.rarityTier === 'holo_rare' ||
        currentCard.snapshot.rarityTier === 'rare' ||
        currentCard.grade !== null));

  const isBigHit =
    isAbsol ||
    (currentCard &&
      (currentCard.snapshot.rarityTier === 'secret_rare' ||
        currentCard.snapshot.rarityTier === 'ultra_rare' ||
        currentCard.snapshot.rarityTier === 'holo_rare' ||
        currentCard.grade !== null));

  const elementTheme = currentCard
    ? resolveElementTheme(currentCard.snapshot.types, currentCard.snapshot.category)
    : resolveElementTheme([]);

  const chargeDurationMs = isAbsol ? 3450 : isEpicReveal ? 2350 : 1550;
  const climaxDurationMs = isAbsol ? 720 : isBigHit ? 380 : CLIMAX_WHITEOUT_MS;

  const emitProgressTick = (pct: number) => {
    const bucket = Math.floor(pct / 12);
    if (bucket > lastTickBucketRef.current) {
      lastTickBucketRef.current = bucket;
      sound.playTearTick(state.profile.soundEnabled, pct);
    }
  };

  const isMysteryBox = openingSession.kind === 'mystery_box';

  const completeTearOpen = () => {
    if (isTearing || phase !== 'sealed') return;
    isDraggingPackRef.current = false;
    setIsAutoRipping(false);
    setRipProgress(100);
    setIsTearing(true);
    if (isMysteryBox) {
      sound.playMysteryBoxUnlock(state.profile.soundEnabled);
    } else {
      sound.playRip(state.profile.soundEnabled);
    }

    tearTimerRef.current = window.setTimeout(
      () => {
        setIsTearing(false);
        setPhase('revealing');
        setCurrentIndex(0);
        setRevealStep('back');
      },
      isMysteryBox ? 1150 : 520,
    );
  };

  const startProgressiveAutoRip = () => {
    if (isTearing || isAutoRipping || phase !== 'sealed') return;
    setIsAutoRipping(true);
    const startPct = ripProgress;
    const startTime = performance.now();
    const duration = Math.max(240, AUTO_RIP_DURATION_MS * ((100 - startPct) / 100));

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-in-out progressive human tear feel
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const nextPct = Math.round(startPct + (100 - startPct) * eased);
      setRipProgress(nextPct);
      emitProgressTick(nextPct);

      if (t < 1) {
        autoRipRafRef.current = window.requestAnimationFrame(step);
      } else {
        autoRipRafRef.current = null;
        completeTearOpen();
      }
    };

    autoRipRafRef.current = window.requestAnimationFrame(step);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (isTearing || isAutoRipping) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingPackRef.current = true;
    dragOriginXRef.current = e.clientX;
    dragOriginPctRef.current = ripProgress;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingPackRef.current || isTearing || isAutoRipping) return;
    const width = packSurfaceRef.current?.getBoundingClientRect().width ?? 260;
    const deltaX = e.clientX - dragOriginXRef.current;
    // Allow left-to-right (natural tear) or right-to-left drag smoothly
    const progressDelta = (Math.abs(deltaX) / (width * 0.85)) * 100;
    const nextPct = Math.min(100, Math.max(0, Math.round(dragOriginPctRef.current + progressDelta)));
    setRipProgress(nextPct);
    emitProgressTick(nextPct);

    if (nextPct >= 90) {
      completeTearOpen();
    }
  };

  const handlePointerUp = () => {
    if (!isDraggingPackRef.current) return;
    isDraggingPackRef.current = false;
    if (isTearing || isAutoRipping) return;

    if (ripProgress >= 80) {
      startProgressiveAutoRip();
    }
  };

  const triggerClimaxFlashAndReveal = () => {
    if (!currentCard) return;
    clearRevealTimers();
    setRevealStep('climax_flash');
    if (isAbsol) {
      sound.playAbsolEclipseBurst(state.profile.soundEnabled);
    } else {
      sound.playCardRevealBurst(
        state.profile.soundEnabled,
        currentCard.grade ? 'secret_rare' : currentCard.snapshot.rarityTier,
      );
    }

    climaxTimerRef.current = window.setTimeout(() => {
      setRevealStep('revealed');
    }, climaxDurationMs);
  };

  const startSilhouetteReveal = () => {
    if (!currentCard || revealStep !== 'back') return;
    setRevealStep('silhouette_charging');
    if (isAbsol) {
      sound.playAbsolEclipseCharge(state.profile.soundEnabled);
    } else {
      sound.playChargeShake(
        state.profile.soundEnabled,
        currentCard.grade ? 'secret_rare' : currentCard.snapshot.rarityTier,
      );
      sound.playElementalCue(state.profile.soundEnabled, elementTheme.key);
    }

    clearRevealTimers();
    chargeTimerRef.current = window.setTimeout(() => {
      triggerClimaxFlashAndReveal();
    }, chargeDurationMs);
  };

  const handleAdvanceCard = () => {
    if (revealStep === 'back') {
      startSilhouetteReveal();
      return;
    }
    if (revealStep === 'silhouette_charging') {
      triggerClimaxFlashAndReveal();
      return;
    }
    if (revealStep === 'climax_flash') return;

    clearRevealTimers();
    if (openingSession.isDemo) {
      setRevealStep('back');
      return;
    }
    const nextIdx = currentIndex + 1;
    if (nextIdx >= cards.length) {
      setPhase('summary');
      return;
    }
    setRevealStep('back');
    setCurrentIndex(nextIdx);
  };

  const handleOpenAnother = async () => {
    if (busy) return;
    clearAllTimers();
    const { kind, setId, tier } = openingSession;
    if (kind === 'pack') {
      await openPack(setId);
    } else if (tier) {
      await openMysteryBox(tier.id, setId);
    }
  };

  const isCardFlipped = revealStep !== 'back';
  const isCharging = revealStep === 'silhouette_charging';
  const isClimax = revealStep === 'climax_flash';
  const isClimaxOrRevealed = isClimax || revealStep === 'revealed';
  const isRevealed = revealStep === 'revealed';
  const showLetterbox =
    phase === 'revealing' &&
    (isAbsol ||
      currentCard?.snapshot.rarityTier === 'secret_rare' ||
      currentCard?.snapshot.rarityTier === 'ultra_rare' ||
      currentCard?.grade !== null) &&
    isCardFlipped;

  const chargeStyle = {
    '--charge-ms': `${chargeDurationMs}ms`,
  } as CSSProperties;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={openingSession.title}
      className={`game-arena-bg fixed inset-0 z-50 flex flex-col backdrop-blur-lg ${
        isClimax
          ? isAbsol
            ? 'animate-camera-shake-heavy'
            : 'animate-camera-shake'
          : isTearing && isMysteryBox
            ? 'animate-camera-shake'
            : ''
      }`}
    >
      {/* Widescreen Cinematic Letterbox Bars for Absol / Ultra / Secret / Slab cutscenes */}
      {showLetterbox ? (
        <>
          <div
            aria-hidden="true"
            className="cinematic-bar-top pointer-events-none fixed inset-x-0 top-0 z-40 h-9 bg-black/90 sm:h-11"
          />
          <div
            aria-hidden="true"
            className="cinematic-bar-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 h-9 bg-black/90 sm:h-11"
          />
        </>
      ) : null}

      {/* Fullscreen 60fps 3D Canvas VFX Engine (Particles, Fractal Lightning, Blood Moon, Triple Night Slash) */}
      {phase === 'revealing' && currentCard && isCardFlipped ? (
        <CinematicCanvasVfx
          key={`canvas-${currentCard.instanceId}-${revealStep}`}
          mode={isAbsol ? 'absol' : 'elemental'}
          element={elementTheme.key}
          rarity={currentCard.grade ? 'secret_rare' : currentCard.snapshot.rarityTier}
          stage={isCharging ? 'charging' : isClimax ? 'climax' : 'revealed'}
        />
      ) : null}

      {/* Dramatic Anime Cutscene Title Card during Absol / Secret Rare charging */}
      {phase === 'revealing' && isCharging && (isAbsol || currentCard?.snapshot.rarityTier === 'secret_rare') ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-14 z-40 flex justify-center px-4 sm:top-16"
        >
          <p className="animate-cutscene-title font-game text-center text-sm font-bold tracking-[0.35em] text-rose-100 uppercase drop-shadow-[0_0_24px_rgba(244,63,94,0.95)] sm:text-lg">
            {isAbsol ? 'ECLIPSE LUNAR — TAJO UMBRÍO' : 'ENERGÍA MÍTICA DETECTADA'}
          </p>
        </div>
      ) : null}
      {/* Top Arena Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/70 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40">
            <Sparkles className="h-4 w-4" />
          </span>
          <h2 className="font-game truncate text-base font-bold text-white">
            {openingSession.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            clearAllTimers();
            closeOpeningSession();
          }}
          className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/20"
          aria-label="Cerrar apertura"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* PHASE 1: PROGRESSIVE PHYSICAL PACK TEAR / 3D HINGED MYSTERY CHEST */}
      {phase === 'sealed' ? (
        <div className="relative flex flex-1 flex-col items-center justify-center gap-5 overflow-hidden p-6 text-center">
          {isTearing && isMysteryBox ? (
            <CinematicCanvasVfx
              key="mystery-box-burst"
              mode="elemental"
              element={openingSession.tier?.id === 'mythic' ? 'psychic' : 'dragon'}
              rarity="secret_rare"
              stage="climax"
            />
          ) : isTearing ? (
            <div className="animate-screen-flash pointer-events-none fixed inset-0 z-30 bg-[radial-gradient(circle_at_50%_42%,#ffffff_0%,rgba(253,224,71,0.72)_40%,transparent_75%)]" />
          ) : null}

          <p className="relative z-20 rounded-full bg-white/10 px-4 py-1 text-xs font-extrabold text-amber-200 ring-1 ring-amber-300/35">
            {isMysteryBox
              ? ripProgress === 0
                ? '🎁 Arrastrá sobre el cofre o tocá el botón para abrirlo en 3D'
                : ripProgress < 100
                  ? `Destrabando cofre 3D... ${ripProgress}%`
                  : '✨ ¡Cofre abierto! ¡Mirá el botín!'
              : ripProgress === 0
                ? '✂️ Arrastrá de izquierda a derecha sobre el sobre para rasgarlo'
                : ripProgress < 100
                  ? `Rasgando sobre... ${ripProgress}% (¡seguí arrastrando!)`
                  : '✨ ¡Sobre abierto!'}
          </p>

          <div
            ref={packSurfaceRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative z-20 cursor-grab touch-none select-none active:cursor-grabbing ${
              !isMysteryBox && ripProgress === 0 && !isTearing ? 'animate-float-pack' : ''
            }`}
          >
            {openingSession.kind === 'mystery_box' && openingSession.tier ? (
              <MysteryChestArt
                title={openingSession.tier.name}
                badge={openingSession.tier.badge}
                accentFrom={openingSession.tier.accentFrom}
                accentTo={openingSession.tier.accentTo}
                ripProgress={ripProgress}
                isOpening={isTearing}
                size="lg"
              />
            ) : (
              <BoosterPackArt
                title={openingSession.title}
                subtitle={`${cards.length} CARTAS`}
                accentColor={openingSession.accentColor}
                badgeText={ripProgress > 0 ? `RASGADO ${ripProgress}%` : 'DESLIZÁ ✂️'}
                ripProgress={ripProgress}
                isTearing={isTearing}
                size="lg"
              />
            )}
          </div>

          <div className="w-full max-w-xs space-y-3">
            <div className="h-3 w-full overflow-hidden rounded-full border border-white/20 bg-slate-900/90 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 transition-all duration-75"
                style={{ width: `${Math.max(6, ripProgress)}%` }}
              />
            </div>

            <button
              type="button"
              disabled={isTearing || isAutoRipping}
              onClick={startProgressiveAutoRip}
              className="game-btn font-game w-full rounded-2xl border-amber-600 bg-gradient-to-b from-amber-300 to-amber-500 px-8 py-3.5 text-lg font-bold text-slate-950 shadow-[0_10px_30px_rgba(245,158,11,0.35)] disabled:opacity-70"
            >
              {isTearing || isAutoRipping
                ? isMysteryBox
                  ? '✨ Abriendo cofre 3D...'
                  : '✂️ Rasgando sobre...'
                : isMysteryBox
                  ? '🎁 ¡Abrir Cofre 3D!'
                  : '✂️ ¡Rasgar Sobre!'}
            </button>
          </div>
        </div>
      ) : null}

      {/* PHASE 2: BACK -> ELEMENTAL SILHOUETTE CHARGE -> CLIMAX BURST -> FULL REVEAL */}
      {phase === 'revealing' && currentCard ? (
        <div className="flex flex-1 flex-col items-center justify-between gap-4 overflow-x-hidden overflow-y-auto px-4 py-5">
          {/* Progress & Quick Skip */}
          <div className="flex w-full max-w-md items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-black text-amber-300">
                {currentIndex + 1} / {cards.length}
              </span>
              <span className="text-xs font-bold text-slate-300">
                {isRevealed
                  ? '¡Atrapada!'
                  : isCharging || revealStep === 'climax_flash'
                    ? '¿Quién es ese Pokémon...?'
                    : 'Tocá la carta para revelarla'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                clearRevealTimers();
                if (openingSession.isDemo) {
                  closeOpeningSession();
                } else {
                  setPhase('summary');
                }
              }}
              className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-extrabold text-amber-200 hover:bg-white/20"
            >
              {openingSession.isDemo ? 'Salir de demo' : 'Ver todas'}
            </button>
          </div>

          {/* Center 3D Card Stage */}
          <div className="relative flex flex-col items-center justify-center py-2">
            {/* Elemental Hint / Absol Special / Big Hit Banner */}
            <div className="relative z-20 mb-3 min-h-[28px]">
              {isRevealed && isAbsol ? (
                <div className="animate-card-pop rounded-full border border-rose-300/70 bg-gradient-to-r from-slate-900 via-rose-600 to-violet-700 px-5 py-1.5 text-xs font-black tracking-wide text-white shadow-[0_0_32px_rgba(244,63,94,0.85)]">
                  🌙👑 ¡ABSOL APARECIÓ! — POKÉMON FAVORITO 👑🌙
                </div>
              ) : isRevealed && isBigHit ? (
                <div className="animate-card-pop rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-violet-500 px-4 py-1 text-xs font-black tracking-wide text-white shadow-[0_0_24px_rgba(244,114,182,0.75)]">
                  ✨ ¡{RARITY_LABELS_ES[currentCard.snapshot.rarityTier].toUpperCase()}!
                  {currentCard.grade ? ` • SLAB ${currentCard.grade.overallGrade}` : ''} ✨
                </div>
              ) : isCharging && isAbsol ? (
                <div className="animate-pulse rounded-full border border-rose-300/70 bg-rose-950/85 px-4 py-1 text-xs font-black tracking-wide text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.75)]">
                  🌙✨ ¡PRESENCIA LEGENDARIA... UN ECLIPSE LUNAR SE ACERCA! ✨🌙
                </div>
              ) : isCharging ? (
                <div
                  className="animate-pulse rounded-full px-4 py-1 text-xs font-black tracking-wide text-white shadow-lg ring-1 ring-white/35"
                  style={{ backgroundColor: `${elementTheme.primary}55` }}
                >
                  {elementTheme.hintText}
                </div>
              ) : !isCardFlipped && isAbsol ? (
                <div className="animate-pulse rounded-full border border-rose-300/60 bg-rose-500/20 px-4 py-1 text-[11px] font-black text-rose-200">
                  🌙 ¡Una luz plateada y misteriosa brilla bajo la luna...! 🌙
                </div>
              ) : !isCardFlipped && isBigHit ? (
                <div className="animate-pulse rounded-full bg-amber-400/20 px-3.5 py-1 text-[11px] font-extrabold text-amber-300 ring-1 ring-amber-400/40">
                  ✨ ¡Un destello oculto late en esta carta...! ✨
                </div>
              ) : null}
            </div>

            {/* Stage with Back Rays + Elemental/Absol Charging FX + Card + Foreground Climax Burst */}
            <div className="relative flex items-center justify-center">
              {/* Absol Eclipse OR Standard Elemental buildup while charging */}
              {isCharging ? (
                isAbsol ? (
                  <AbsolRevealCinematic
                    key={`absol-charge-${currentCard.instanceId}`}
                    stage="charging"
                  />
                ) : (
                  <ElementalRevealFx
                    key={`el-charge-${currentCard.instanceId}`}
                    element={elementTheme.key}
                    stage="charging"
                  />
                )
              ) : null}

              {/* Persistent celestial rays behind card once revealed */}
              {isRevealed ? (
                isAbsol ? (
                  <AbsolRevealCinematic
                    key={`absol-after-${currentCard.instanceId}`}
                    stage="revealed"
                  />
                ) : (
                  <RevealEffects
                    key={`fx-back-${currentCard.instanceId}`}
                    rarity={currentCard.snapshot.rarityTier}
                    isSlab={currentCard.grade !== null}
                    layer="back"
                  />
                )
              ) : null}

              {/* Stacked cards peeking behind */}
              {Array.from({ length: remainingBehind }).map((_, idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-indigo-400/30 bg-indigo-950/90 shadow-lg"
                  style={{
                    transform: `translate(${(idx + 1) * 6}px, ${(idx + 1) * 5}px) rotate(${(idx + 1) * 1.4}deg)`,
                    zIndex: 1,
                  }}
                />
              ))}

              {/* 3D Flip + Escalating Shake / Evolution Tease / Majestic Emergence */}
              <div
                key={currentCard.instanceId}
                className={`flip-scene relative z-10 w-64 sm:w-72 ${
                  currentCard.grade ? 'mb-14' : ''
                }`}
              >
                <div className={`flip-card ${isCardFlipped ? 'is-flipped' : ''}`}>
                  {/* FRONT OF FLIP = Face-down Card Back */}
                  <div
                    role="button"
                    tabIndex={isCardFlipped ? -1 : 0}
                    aria-hidden={isCardFlipped}
                    onClick={startSilhouetteReveal}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        startSilhouetteReveal();
                      }
                    }}
                    className={`flip-face ${
                      isCardFlipped ? 'pointer-events-none' : 'cursor-pointer'
                    }`}
                  >
                    <CardBackSvg
                      hintRarity={currentCard.snapshot.rarityTier}
                      hasSlab={currentCard.grade !== null}
                    />
                    {!isCardFlipped ? (
                      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 px-3.5 py-1.5 text-xs font-black text-amber-300 shadow-lg ring-1 ring-amber-300/50">
                          <RotateCw className="h-3.5 w-3.5" />
                          Tocar para dar vuelta
                        </span>
                      </div>
                    ) : null}
                  </div>

                  {/* BACK OF FLIP (180deg) = Teasing Elemental Silhouette -> Whiteout -> Full Color */}
                  <div
                    aria-hidden={!isCardFlipped}
                    className={`flip-face flip-face-back absolute inset-0 ${
                      isCardFlipped ? '' : 'pointer-events-none'
                    }`}
                  >
                    <div
                      style={chargeStyle}
                      onClick={isCharging ? triggerClimaxFlashAndReveal : undefined}
                      className={`relative rounded-2xl ${
                        isCharging
                          ? `card-silhouette-base animate-card-shake cursor-pointer ${
                              isEpicReveal ? 'evolution-tease-epic' : 'evolution-tease-normal'
                            } ${
                              isAbsol
                                ? 'ring-4 ring-rose-400 shadow-[0_0_75px_rgba(244,63,94,0.95)]'
                                : elementTheme.ringClass
                            }`
                          : revealStep === 'climax_flash'
                            ? 'card-silhouette-base scale-115 brightness-200'
                            : isRevealed
                              ? 'animate-heroic-3d-emerge'
                              : ''
                      }`}
                    >
                      <PokemonCardView
                        card={currentCard}
                        size="lg"
                        interactive={isRevealed}
                        showMetaFooter={false}
                        onClick={isRevealed ? handleAdvanceCard : undefined}
                      />

                      {/* Chromatic transformation color wash + mystery "?" during suspense */}
                      {isCharging ? (
                        <>
                          <div
                            style={chargeStyle}
                            className="animate-prism-wash pointer-events-none absolute inset-0 z-20 rounded-xl"
                          />
                          {!isAbsol ? (
                            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl">
                              <span className="font-game text-7xl font-bold text-white/95 drop-shadow-[0_0_28px_rgba(253,224,71,1)]">
                                ?
                              </span>
                              <span className="mt-2 rounded-full bg-black/70 px-3 py-0.5 text-[10px] font-black tracking-widest text-amber-200 uppercase">
                                ¡Casi aparece...!
                              </span>
                            </div>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              {/* FOREGROUND CLIMAX WHITEOUT + ABSOL NIGHT SLASH / ELEMENTAL EXPLOSION */}
              {isClimaxOrRevealed ? (
                isAbsol ? (
                  <AbsolRevealCinematic
                    key={`absol-climax-${currentCard.instanceId}`}
                    stage="climax"
                  />
                ) : (
                  <>
                    <RevealEffects
                      key={`fx-front-${currentCard.instanceId}`}
                      rarity={currentCard.snapshot.rarityTier}
                      isSlab={currentCard.grade !== null}
                      layer="front"
                    />
                    <ElementalRevealFx
                      key={`el-burst-${currentCard.instanceId}`}
                      element={elementTheme.key}
                      stage="burst"
                    />
                  </>
                )
              ) : null}
            </div>

            {/* Revealed card caption cleanly below 3D stage */}
            <div className="mt-4 min-h-[46px] text-center">
              {isRevealed ? (
                <div className="animate-card-pop">
                  <p className="font-game text-lg font-bold text-white">
                    {currentCard.snapshot.name}
                  </p>
                  <p className="text-xs font-extrabold text-amber-300">
                    {RARITY_LABELS_ES[currentCard.snapshot.rarityTier]} • $
                    {computeOwnedCardValueUsd(currentCard).toFixed(2)} USD
                  </p>
                </div>
              ) : isCharging ? (
                <p className="font-game animate-pulse text-base font-bold text-amber-200">
                  ¡Ahí viene...!
                </p>
              ) : null}
            </div>
          </div>

          {/* Bottom Action Button */}
          <div className="w-full max-w-xs space-y-2 pt-2">
            <button
              type="button"
              disabled={revealStep === 'climax_flash'}
              onClick={handleAdvanceCard}
              className={`game-btn font-game flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base font-bold shadow-xl disabled:opacity-70 ${
                isRevealed
                  ? 'border-indigo-700 bg-gradient-to-b from-indigo-400 to-violet-600 text-white'
                  : isCharging
                    ? 'border-pink-700 bg-gradient-to-b from-pink-400 to-fuchsia-600 text-white'
                    : 'border-amber-600 bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950'
              }`}
            >
              {revealStep === 'back' ? (
                <>
                  <RotateCw className="h-5 w-5" />
                  ¡Dar vuelta la carta!
                </>
              ) : isCharging || revealStep === 'climax_flash' ? (
                <>
                  <Sparkles className="h-5 w-5" />
                  ¡Revelar ahora!
                </>
              ) : openingSession.isDemo ? (
                <>
                  <RotateCw className="h-5 w-5" />
                  Repetir Eclipse de Absol
                </>
              ) : currentIndex + 1 < cards.length ? (
                <>
                  Siguiente carta ({cards.length - currentIndex - 1})
                  <ChevronRight className="h-5 w-5" />
                </>
              ) : (
                'Ver resumen del botín'
              )}
            </button>
          </div>
        </div>
      ) : null}

      {/* PHASE 3: SUMMARY SHOWCASE */}
      {phase === 'summary' ? (
        <div className="flex flex-1 flex-col overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto w-full max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-amber-400/40 bg-gradient-to-r from-indigo-950 via-slate-900 to-fuchsia-950 p-5 shadow-2xl">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-amber-300">
                  🎉 Botín conseguido
                </p>
                <h3 className="font-game text-2xl font-bold text-white">
                  ¡{cards.length} cartas nuevas para tu álbum!
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm">
                  <span className="rounded-full bg-emerald-500/20 px-3 py-0.5 font-black text-emerald-300 ring-1 ring-emerald-400/40">
                    Valor total: ${totalValueUsd.toFixed(2)} USD
                  </span>
                  {openingSession.bonusCoins ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-0.5 font-black text-amber-300 ring-1 ring-amber-400/40">
                      <Coins className="h-4 w-4" />+{openingSession.bonusCoins} monedas bonus
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {bestCard && !bestCard.grade ? (
                  <button
                    type="button"
                    onClick={() => openGradingForCard(bestCard.instanceId)}
                    className="game-btn inline-flex items-center gap-1.5 rounded-2xl border-cyan-700 bg-gradient-to-b from-cyan-400 to-cyan-600 px-4 py-2.5 text-xs font-black text-slate-950"
                  >
                    <Award className="h-4 w-4" />
                    Gradear {bestCard.snapshot.name}
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleOpenAnother()}
                  className="game-btn rounded-2xl border-amber-600 bg-gradient-to-b from-amber-300 to-amber-500 px-5 py-2.5 text-xs font-black text-slate-950 disabled:opacity-50"
                >
                  {busy ? 'Abriendo...' : 'Abrir otro'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAllTimers();
                    closeOpeningSession();
                    setActiveTab('binder');
                  }}
                  className="game-btn rounded-2xl border-indigo-800 bg-gradient-to-b from-indigo-500 to-indigo-700 px-5 py-2.5 text-xs font-black text-white"
                >
                  Ir al Álbum
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
              {cards.map((card) => (
                <PokemonCardView
                  key={card.instanceId}
                  card={card}
                  onClick={() => setSelectedCard(card)}
                />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
