import { useRef, useState, type PointerEvent } from 'react';
import { Award, ChevronRight, Coins, Gift, Sparkles, X } from 'lucide-react';
import { RARITY_LABELS_ES } from '@domain/models/card';
import { computeOwnedCardValueUsd } from '@domain/services/valuationEngine';
import { useGame } from '../context/GameContext';
import { PokemonCardView } from './PokemonCardView';

type OpeningPhase = 'sealed' | 'revealing' | 'summary';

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

  const [phase, setPhase] = useState<OpeningPhase>('sealed');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [ripProgress, setRipProgress] = useState(0);
  const swipeStartX = useRef<number | null>(null);

  if (!openingSession || !state) return null;

  const cards = openingSession.cards;
  const currentCard = cards[currentIndex];
  const totalValueUsd = cards.reduce(
    (sum, c) => sum + computeOwnedCardValueUsd(c),
    0,
  );
  const bestCard = [...cards].sort(
    (a, b) => computeOwnedCardValueUsd(b) - computeOwnedCardValueUsd(a),
  )[0];

  const triggerOpen = () => {
    sound.playRip(state.profile.soundEnabled);
    setPhase('revealing');
    setCurrentIndex(0);
    if (cards[0]) {
      sound.playCardFlip(state.profile.soundEnabled, cards[0].snapshot.rarityTier);
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swipeStartX.current = e.clientX;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (swipeStartX.current === null) return;
    const delta = Math.abs(e.clientX - swipeStartX.current);
    const pct = Math.min(100, Math.round((delta / 130) * 100));
    setRipProgress(pct);
    if (pct >= 100) {
      swipeStartX.current = null;
      triggerOpen();
    }
  };

  const handlePointerUp = () => {
    swipeStartX.current = null;
    if (ripProgress < 100) setRipProgress(0);
  };

  const handleNextCard = () => {
    const nextIdx = currentIndex + 1;
    if (nextIdx >= cards.length) {
      setPhase('summary');
      return;
    }
    setCurrentIndex(nextIdx);
    sound.playCardFlip(state.profile.soundEnabled, cards[nextIdx].snapshot.rarityTier);
  };

  const handleOpenAnother = async () => {
    if (busy) return;
    const { kind, setId, tier } = openingSession;
    if (kind === 'pack') {
      await openPack(setId);
    } else if (tier) {
      await openMysteryBox(tier.id, setId);
    }
  };

  const isBigHit =
    currentCard &&
    (currentCard.snapshot.rarityTier === 'secret_rare' ||
      currentCard.snapshot.rarityTier === 'ultra_rare' ||
      currentCard.snapshot.rarityTier === 'holo_rare' ||
      currentCard.grade !== null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={openingSession.title}
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-5 w-5 shrink-0 text-amber-400" />
          <h2 className="truncate text-base font-extrabold text-white">
            {openingSession.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={closeOpeningSession}
          className="rounded-full bg-white/10 p-2 text-slate-200 hover:bg-white/20"
          aria-label="Cerrar apertura"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {phase === 'sealed' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onClick={triggerOpen}
            className="animate-float-pack relative flex w-64 cursor-pointer flex-col items-center justify-between overflow-hidden rounded-3xl border-2 border-white/30 p-6 shadow-[0_0_60px_rgba(251,191,36,0.28)] select-none touch-none"
            style={{
              height: openingSession.kind === 'mystery_box' ? '280px' : '360px',
              background: `linear-gradient(145deg, ${openingSession.accentColor}, #1e1b4b 70%, #0f172a)`,
            }}
          >
            {/* Tear strip */}
            <div className="w-full rounded-full border border-dashed border-white/60 bg-black/25 px-3 py-1.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
              {openingSession.kind === 'mystery_box'
                ? '✨ Tocá o deslizá para abrir ✨'
                : '✂️ Deslizá para rasgar el sobre'}
            </div>

            <div className="flex flex-col items-center gap-3">
              {openingSession.kind === 'mystery_box' ? (
                <Gift className="h-20 w-20 text-amber-300 drop-shadow-[0_0_20px_rgba(251,191,36,0.7)]" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-300/80 bg-slate-950/60 shadow-inner">
                  <span className="text-4xl font-black text-amber-300">PK</span>
                </div>
              )}
              <p className="text-lg font-black text-white drop-shadow">
                {openingSession.title}
              </p>
              <p className="rounded-full bg-black/35 px-3 py-1 text-xs font-bold text-amber-200">
                {cards.length} cartas adentro
              </p>
            </div>

            <div className="w-full">
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/40">
                <div
                  className="h-full bg-amber-300 transition-all"
                  style={{ width: `${ripProgress}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={triggerOpen}
            className="rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 px-8 py-3.5 text-base font-black text-slate-950 shadow-lg shadow-amber-500/25 active:scale-95"
          >
            {openingSession.kind === 'mystery_box' ? '¡Abrir Mystery Box!' : '¡Rasgar Sobre!'}
          </button>
        </div>
      ) : null}

      {phase === 'revealing' && currentCard ? (
        <div className="flex flex-1 flex-col items-center justify-between gap-4 overflow-y-auto p-5">
          <div className="flex w-full max-w-md items-center justify-between text-xs font-bold text-slate-300">
            <span>
              Carta {currentIndex + 1} de {cards.length}
            </span>
            <button
              type="button"
              onClick={() => setPhase('summary')}
              className="rounded-lg bg-white/10 px-3 py-1.5 text-amber-300 hover:bg-white/20"
            >
              Ver resumen ({cards.length})
            </button>
          </div>

          <div
            key={currentCard.instanceId}
            className="animate-card-pop relative flex flex-col items-center gap-3"
          >
            {isBigHit ? (
              <div className="rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-violet-500 px-4 py-1 text-xs font-black tracking-wide text-white shadow-lg">
                ✨ ¡HIT ESPECIAL! {RARITY_LABELS_ES[currentCard.snapshot.rarityTier]}
                {currentCard.grade ? ` • SLAB ${currentCard.grade.overallGrade}` : ''} ✨
              </div>
            ) : null}

            <div className="w-64 sm:w-72">
              <PokemonCardView
                card={currentCard}
                size="lg"
                onClick={handleNextCard}
              />
            </div>

            <p className="text-xs text-slate-400">
              Incliná o mové el dedo sobre la carta para ver el brillo holográfico
            </p>
          </div>

          <button
            type="button"
            onClick={handleNextCard}
            className="flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 px-6 py-3.5 text-base font-extrabold text-white shadow-lg active:scale-95"
          >
            {currentIndex + 1 < cards.length ? (
              <>
                Siguiente carta
                <ChevronRight className="h-5 w-5" />
              </>
            ) : (
              'Ver resumen del botín'
            )}
          </button>
        </div>
      ) : null}

      {phase === 'summary' ? (
        <div className="flex flex-1 flex-col overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto w-full max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-indigo-950 via-slate-900 to-violet-950 p-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Resumen de apertura
                </p>
                <h3 className="text-xl font-black text-white">
                  ¡Conseguiste {cards.length} cartas!
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-bold text-emerald-300">
                    Valor total: ${totalValueUsd.toFixed(2)} USD
                  </span>
                  {openingSession.bonusCoins ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 font-bold text-amber-300">
                      <Coins className="h-4 w-4" />+{openingSession.bonusCoins} monedas bonus
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {bestCard && !bestCard.grade ? (
                  <button
                    type="button"
                    onClick={() => openGradingForCard(bestCard.instanceId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/20 px-3.5 py-2 text-xs font-bold text-cyan-200 ring-1 ring-cyan-400/40 hover:bg-cyan-500/30"
                  >
                    <Award className="h-4 w-4" />
                    Gradear {bestCard.snapshot.name}
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleOpenAnother()}
                  className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                >
                  {busy ? 'Abriendo...' : 'Abrir otro'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeOpeningSession();
                    setActiveTab('binder');
                  }}
                  className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                >
                  Ir al Álbum
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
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
