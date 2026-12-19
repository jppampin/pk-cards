import { Award, Coins, Heart, ShieldCheck, Sparkles, X } from 'lucide-react';
import { FINISH_LABELS_ES, RARITY_LABELS_ES } from '@domain/models/card';
import {
  computeOwnedCardValueUsd,
  computeSellPriceCoins,
  getFinishMultiplier,
} from '@domain/services/valuationEngine';
import { useGame } from '../context/GameContext';
import { PokemonCardView } from './PokemonCardView';

export function CardDetailModal() {
  const {
    selectedCard,
    setSelectedCard,
    toggleFavorite,
    sellCard,
    openGradingForCard,
    busy,
  } = useGame();

  if (!selectedCard) return null;

  const { snapshot, grade } = selectedCard;
  const totalValueUsd = computeOwnedCardValueUsd(selectedCard);
  const sellCoins = computeSellPriceCoins(totalValueUsd);
  const finishMult = getFinishMultiplier(selectedCard.finish);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={snapshot.name}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => setSelectedCard(null)}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-white/15 bg-slate-900 p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-amber-300">
              {snapshot.setName} • #{snapshot.localId}
            </p>
            <h2 className="truncate text-xl font-black text-white">{snapshot.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCard(null)}
            className="rounded-full bg-white/10 p-2 text-slate-200 hover:bg-white/20"
            aria-label="Cerrar detalle"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-[260px_1fr]">
          <div className="flex flex-col items-center">
            <PokemonCardView card={selectedCard} size="lg" showMetaFooter={false} />
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Mové el cursor o el dedo sobre la carta para inclinarla en 3D
            </p>
          </div>

          <div className="space-y-4">
            {/* Value breakdown */}
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-200">
                  Valor Estimado de Mercado
                </span>
                <span className="text-2xl font-black text-amber-300">
                  ${totalValueUsd.toFixed(2)} USD
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-300">
                <span className="rounded-lg bg-slate-950/60 px-2 py-1">
                  Base: ${snapshot.baseMarketValueUsd.toFixed(2)}
                </span>
                <span className="rounded-lg bg-slate-950/60 px-2 py-1">
                  {FINISH_LABELS_ES[selectedCard.finish]} (×{finishMult})
                </span>
                {grade ? (
                  <span className="rounded-lg bg-cyan-500/20 px-2 py-1 font-bold text-cyan-200">
                    Slab {grade.overallGrade} (×{grade.valueMultiplier})
                  </span>
                ) : null}
              </div>
            </div>

            {/* Grading report */}
            {grade ? (
              <div className="rounded-2xl border border-cyan-400/30 bg-cyan-950/35 p-4">
                <div className="flex items-center justify-between">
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
                    <div key={label} className="rounded-xl bg-slate-950/60 p-2">
                      <p className="text-[10px] text-slate-400">{label}</p>
                      <p className="text-sm font-black text-white">{score.toFixed(1)}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Card details */}
            <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm">
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-indigo-500/25 px-2.5 py-1 font-bold text-indigo-200">
                  {RARITY_LABELS_ES[snapshot.rarityTier]}
                </span>
                {snapshot.hp ? (
                  <span className="rounded-full bg-rose-500/20 px-2.5 py-1 font-bold text-rose-200">
                    {snapshot.hp} PS
                  </span>
                ) : null}
                {snapshot.types.map((type) => (
                  <span
                    key={type}
                    className="rounded-full bg-white/10 px-2.5 py-1 font-semibold text-slate-200"
                  >
                    {type}
                  </span>
                ))}
                {snapshot.stage ? (
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-slate-300">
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
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Ataques
                  </p>
                  {snapshot.attacks.map((atk) => (
                    <div
                      key={atk.name}
                      className="rounded-xl bg-white/5 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-white">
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

            {/* Action buttons */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void toggleFavorite(selectedCard.instanceId)}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold transition ${
                  selectedCard.isFavorite
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/10 text-slate-100 hover:bg-white/20'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${selectedCard.isFavorite ? 'fill-white' : ''}`}
                />
                {selectedCard.isFavorite ? 'Favorita' : 'Marcar Favorita'}
              </button>

              {!grade ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => openGradingForCard(selectedCard.instanceId)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-3 text-xs font-extrabold text-white shadow-md hover:brightness-110"
                >
                  <Award className="h-4 w-4" />
                  Enviar a Gradear
                </button>
              ) : (
                <div className="flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500/15 px-3 py-3 text-xs font-bold text-cyan-200">
                  <Sparkles className="h-4 w-4" />
                  Ya Encapsulada
                </div>
              )}

              <button
                type="button"
                disabled={busy || selectedCard.isFavorite}
                onClick={() => void sellCard(selectedCard.instanceId)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 px-4 py-3 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-40"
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
  );
}
