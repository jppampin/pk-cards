import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Eye,
  Library,
  PackageOpen,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  FINISH_LABELS_ES,
  RARITY_LABELS_ES,
  RARITY_ORDER,
  type CardDefinition,
  type CardFinish,
  type RarityTier,
} from '@domain/models/card';
import type { OwnedCard } from '@domain/models/collection';
import {
  computeCardValueUsd,
  computeOwnedCardValueUsd,
  computeSellPriceCoins,
} from '@domain/services/valuationEngine';
import { resolveCardImageSrc } from '../animation/imagePreloader';
import { useGame } from '../context/GameContext';
import { usePinchZoom } from '../hooks/usePinchZoom';

type OwnershipFilter = 'all' | 'owned' | 'missing';
type CatalogSort = 'number' | 'value_desc' | 'rarity_desc';

const PAGE_SIZE = 36;
const FINISHES: readonly CardFinish[] = ['normal', 'reverse_holo', 'holo', 'full_art'];

const RARITY_BADGE_STYLES: Record<RarityTier, string> = {
  common: 'bg-slate-700/90 text-slate-200',
  uncommon: 'bg-emerald-700/90 text-emerald-100',
  rare: 'bg-sky-600/90 text-sky-50',
  holo_rare: 'bg-violet-600/90 text-violet-50',
  ultra_rare: 'bg-fuchsia-600/90 text-fuchsia-50',
  secret_rare: 'bg-amber-400 text-slate-950',
};

function compareLocalId(a: string, b: string): number {
  const numA = Number.parseInt(a.replace(/\D/g, ''), 10);
  const numB = Number.parseInt(b.replace(/\D/g, ''), 10);
  if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
    return numA - numB;
  }
  return a.localeCompare(b);
}

function CatalogCardTile({
  card,
  ownedCount,
  onSelect,
}: {
  readonly card: CardDefinition;
  readonly ownedCount: number;
  readonly onSelect: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const baseUsd = computeCardValueUsd(card, 'normal', null);
  const isOwned = ownedCount > 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition hover:-translate-y-1 ${
        isOwned
          ? 'border-emerald-400/35 bg-slate-900/90 shadow-[0_10px_24px_rgba(16,185,129,0.12)] hover:border-emerald-300/70'
          : 'border-white/10 bg-slate-900/65 hover:border-indigo-400/50'
      }`}
    >
      <div className="relative aspect-[2.5/3.5] w-full overflow-hidden bg-slate-950">
        {card.imageUrl && !imgFailed ? (
          <img
            src={resolveCardImageSrc(card.imageUrl)}
            alt={card.name}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${
              isOwned ? '' : 'opacity-80 saturate-[0.7] group-hover:opacity-100 group-hover:saturate-100'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 p-3 text-center">
            <Sparkles className="h-7 w-7 text-indigo-300/70" />
            <p className="mt-2 line-clamp-2 text-xs font-bold text-slate-200">{card.name}</p>
          </div>
        )}

        <span className="absolute top-2 left-2 rounded-full bg-slate-950/85 px-2 py-0.5 text-[10px] font-black text-slate-200 ring-1 ring-white/15">
          #{card.localId}
        </span>

        {isOwned ? (
          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
            <CheckCircle2 className="h-3 w-3" />×{ownedCount}
          </span>
        ) : (
          <span className="absolute top-2 right-2 rounded-full bg-slate-950/85 px-2 py-0.5 text-[10px] font-extrabold text-slate-400 ring-1 ring-white/10">
            Falta
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-1.5 p-2.5">
        <p className="truncate text-xs font-extrabold text-white">{card.name}</p>
        <div className="flex items-center justify-between gap-1">
          <span
            className={`truncate rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${RARITY_BADGE_STYLES[card.rarityTier]}`}
          >
            {RARITY_LABELS_ES[card.rarityTier]}
          </span>
          <span className="shrink-0 text-[11px] font-black text-emerald-300">
            ${baseUsd.toFixed(2)}
          </span>
        </div>
      </div>
    </button>
  );
}

function CatalogCardPreviewModal({
  card,
  ownedCopies,
  onClose,
  onInspectOwned,
  onGradeOwned,
}: {
  readonly card: CardDefinition;
  readonly ownedCopies: readonly OwnedCard[];
  readonly onClose: () => void;
  readonly onInspectOwned: (owned: OwnedCard) => void;
  readonly onGradeOwned: (instanceId: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const {
    viewportRef,
    zoom,
    pan,
    isInteracting,
    applyZoom,
    resetView,
    pointerHandlers,
  } = usePinchZoom({
    initialZoom: 1,
    minZoom: 1,
    maxZoom: 3.5,
    doubleTapZoom: 2.2,
    resetKey: card.id,
  });

  const bestOwned = useMemo(() => {
    if (ownedCopies.length === 0) return null;
    return [...ownedCopies].sort(
      (a, b) => computeOwnedCardValueUsd(b) - computeOwnedCardValueUsd(a),
    )[0];
  }, [ownedCopies]);

  const ungradedCopy = useMemo(
    () => ownedCopies.find((c) => c.grade === null) ?? null,
    [ownedCopies],
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de ${card.name}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border-2 border-indigo-400/25 bg-slate-900/95 p-5 shadow-[0_24px_64px_rgba(0,0,0,0.85)] sm:rounded-3xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-300">
              {card.setName} • #{card.localId}
            </p>
            <h2 className="font-game truncate text-2xl font-bold text-white">{card.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[290px_1fr]">
          {/* Pinch-to-Zoom Interactive Card Viewport */}
          <div className="flex flex-col items-center gap-2.5">
            <div
              ref={viewportRef}
              {...pointerHandlers}
              className={`relative flex aspect-[2.5/3.5] w-full max-w-[290px] items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-slate-950 select-none touch-none ${
                zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
              }`}
            >
              <div
                className={`h-full w-full will-change-transform ${
                  isInteracting ? '' : 'transition-transform duration-150 ease-out'
                }`}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                }}
              >
                {card.imageUrl && !imgFailed ? (
                  <img
                    src={resolveCardImageSrc(card.imageUrl)}
                    alt={card.name}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover select-none"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-indigo-900 to-slate-950 p-4 text-center">
                    <Sparkles className="h-10 w-10 text-amber-300" />
                    <p className="font-game mt-2 text-lg font-bold text-white">{card.name}</p>
                  </div>
                )}
              </div>

              <span className="pointer-events-none absolute right-2 bottom-2 rounded-full bg-slate-950/85 px-2.5 py-0.5 text-[10px] font-black text-cyan-200 ring-1 ring-cyan-400/35">
                {zoom.toFixed(1)}×
              </span>
            </div>

            <div className="flex w-full max-w-[290px] items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyZoom(zoom - 0.5)}
                  disabled={zoom <= 1}
                  aria-label="Alejar"
                  className="rounded-xl bg-white/10 p-1.5 text-slate-200 hover:bg-white/20 disabled:opacity-40"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + 0.5)}
                  disabled={zoom >= 3.5}
                  aria-label="Acercar"
                  className="rounded-xl bg-white/10 p-1.5 text-slate-200 hover:bg-white/20 disabled:opacity-40"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={resetView}
                  disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
                  aria-label="Restablecer zoom"
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-white/20 disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  1×
                </button>
              </div>
              <span className="text-[10px] font-semibold text-slate-400">
                Pellizcá, rueda o doble toque
              </span>
            </div>
          </div>

          {/* Card Details & Estimated Value by Finish */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-black uppercase ${RARITY_BADGE_STYLES[card.rarityTier]}`}
              >
                {RARITY_LABELS_ES[card.rarityTier]}
              </span>
              {card.hp ? (
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-200">
                  {card.hp} PS
                </span>
              ) : null}
              {card.types.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-200 ring-1 ring-indigo-400/30"
                >
                  {t}
                </span>
              ))}
              {ownedCopies.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-black text-emerald-300 ring-1 ring-emerald-400/40">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Tenés {ownedCopies.length}
                </span>
              ) : (
                <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-400 ring-1 ring-white/10">
                  Todavía no la tenés
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-3.5">
              <p className="mb-2 text-[11px] font-black tracking-wider text-slate-400 uppercase">
                Valor estimado sin gradear según acabado
              </p>
              <div className="grid grid-cols-2 gap-2">
                {FINISHES.map((finish) => {
                  const usd = computeCardValueUsd(card, finish, null);
                  const coins = computeSellPriceCoins(usd);
                  return (
                    <div
                      key={finish}
                      className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                    >
                      <p className="text-[11px] font-bold text-slate-300">
                        {FINISH_LABELS_ES[finish]}
                      </p>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <span className="text-sm font-black text-emerald-300">
                          ${usd.toFixed(2)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-300">
                          <Coins className="h-3 w-3" />
                          {coins}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {card.attacks.length > 0 ? (
              <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-3.5">
                <p className="mb-1.5 text-[11px] font-black tracking-wider text-slate-400 uppercase">
                  Ataques
                </p>
                <div className="space-y-1.5">
                  {card.attacks.slice(0, 3).map((atk) => (
                    <div key={atk.name} className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{atk.name}</span>
                      {atk.damage ? (
                        <span className="font-black text-amber-300">{atk.damage}</span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {bestOwned ? (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onInspectOwned(bestOwned);
                  }}
                  className="game-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-indigo-700 bg-gradient-to-b from-indigo-400 to-violet-600 px-4 py-2.5 text-xs font-black text-white"
                >
                  <Eye className="h-4 w-4" />
                  Ver en mi colección
                </button>
                {ungradedCopy ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGradeOwned(ungradedCopy.instanceId);
                    }}
                    className="game-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-cyan-700 bg-gradient-to-b from-cyan-400 to-cyan-600 px-4 py-2.5 text-xs font-black text-slate-950"
                  >
                    <Award className="h-4 w-4" />
                    Ir a gradear
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CatalogPage() {
  const {
    state,
    sets,
    busy,
    loadSetCards,
    selectedCatalogSetId,
    setSelectedCatalogSetId,
    openPack,
    setSelectedCard,
    openGradingForCard,
  } = useGame();

  const [setCards, setSetCards] = useState<readonly CardDefinition[]>([]);
  const [loadingSet, setLoadingSet] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'all'>('all');
  const [sortBy, setSortBy] = useState<CatalogSort>('number');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [previewCard, setPreviewCard] = useState<CardDefinition | null>(null);

  const activeSetId = selectedCatalogSetId ?? sets[0]?.id ?? '';
  const activeSet = useMemo(
    () => sets.find((s) => s.id === activeSetId) ?? sets[0] ?? null,
    [sets, activeSetId],
  );

  useEffect(() => {
    if (!activeSet) return;
    let cancelled = false;
    setLoadingSet(true);
    setVisibleCount(PAGE_SIZE);
    void loadSetCards(activeSet.id)
      .then((cards) => {
        if (!cancelled) {
          setSetCards(cards);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSetCards([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingSet(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeSet, loadSetCards]);

  const ownedByCardId = useMemo(() => {
    const map = new Map<string, OwnedCard[]>();
    if (!state) return map;
    for (const owned of state.collection) {
      const list = map.get(owned.cardId);
      if (list) list.push(owned);
      else map.set(owned.cardId, [owned]);
    }
    return map;
  }, [state]);

  const ownedUniqueBySetId = useMemo(() => {
    const setsMap = new Map<string, Set<string>>();
    if (!state) return setsMap;
    for (const owned of state.collection) {
      const sid = owned.snapshot.setId;
      let ids = setsMap.get(sid);
      if (!ids) {
        ids = new Set<string>();
        setsMap.set(sid, ids);
      }
      ids.add(owned.cardId);
    }
    return setsMap;
  }, [state]);

  const setStats = useMemo(() => {
    let ownedUnique = 0;
    let chaseCard: CardDefinition | null = null;
    let chaseUsd = -1;

    for (const card of setCards) {
      if (ownedByCardId.has(card.id)) ownedUnique += 1;
      const val = computeCardValueUsd(card, 'normal', null);
      if (val > chaseUsd) {
        chaseUsd = val;
        chaseCard = card;
      }
    }

    const total = setCards.length || activeSet?.totalCards || 0;
    const pct = total > 0 ? Math.round((ownedUnique / total) * 100) : 0;
    return {
      ownedUnique,
      missingCount: Math.max(0, total - ownedUnique),
      total,
      pct,
      chaseCard,
      chaseUsd: Math.max(0, chaseUsd),
    };
  }, [setCards, ownedByCardId, activeSet]);

  const filteredCards = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = setCards.filter((card) => {
      const owned = ownedByCardId.has(card.id);
      if (ownershipFilter === 'owned' && !owned) return false;
      if (ownershipFilter === 'missing' && owned) return false;
      if (rarityFilter !== 'all' && card.rarityTier !== rarityFilter) return false;
      if (
        query &&
        !card.name.toLowerCase().includes(query) &&
        !card.localId.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'value_desc') {
      sorted.sort(
        (a, b) =>
          computeCardValueUsd(b, 'normal', null) - computeCardValueUsd(a, 'normal', null),
      );
    } else if (sortBy === 'rarity_desc') {
      sorted.sort((a, b) => {
        const diff = RARITY_ORDER.indexOf(b.rarityTier) - RARITY_ORDER.indexOf(a.rarityTier);
        return diff !== 0 ? diff : compareLocalId(a.localId, b.localId);
      });
    } else {
      sorted.sort((a, b) => compareLocalId(a.localId, b.localId));
    }

    return sorted;
  }, [setCards, ownedByCardId, ownershipFilter, rarityFilter, searchQuery, sortBy]);

  if (!state) return null;

  const visibleCards = filteredCards.slice(0, visibleCount);
  const remainingToLoad = Math.max(0, filteredCards.length - visibleCards.length);

  return (
    <div className="space-y-6">
      {/* Header & Collection Picker */}
      <section className="rounded-[28px] border-2 border-indigo-400/25 bg-slate-900/85 p-5 shadow-[0_18px_46px_rgba(0,0,0,0.45)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-game flex items-center gap-2 text-2xl font-bold text-white">
              <Library className="h-6 w-6 text-indigo-300" />
              Catálogo por Colección
            </h1>
            <p className="text-xs text-slate-300">
              Explorá todas las cartas disponibles en cada expansión, sus valores base y cuáles te faltan.
            </p>
          </div>
          {activeSet ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void openPack(activeSet.id)}
              className="game-btn font-game inline-flex items-center gap-2 rounded-2xl border-amber-700 bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg disabled:opacity-50"
            >
              <PackageOpen className="h-4 w-4" />
              Abrir sobre ({state.profile.freePlayMode ? 'GRATIS' : `${activeSet.packPriceCoins} monedas`})
            </button>
          ) : null}
        </div>

        {/* Horizontal Collection Selector */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {sets.map((set) => {
            const selected = set.id === activeSet?.id;
            const ownedInSet = ownedUniqueBySetId.get(set.id)?.size ?? 0;
            const pct = set.totalCards > 0 ? Math.min(100, Math.round((ownedInSet / set.totalCards) * 100)) : 0;
            return (
              <button
                key={set.id}
                type="button"
                onClick={() => setSelectedCatalogSetId(set.id)}
                className={`rounded-2xl border p-3 text-left transition ${
                  selected
                    ? 'border-amber-300/70 bg-indigo-950/90 shadow-[0_0_24px_rgba(99,102,241,0.3)]'
                    : 'border-white/10 bg-slate-950/60 hover:border-white/25 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: set.accentColor }}
                  />
                  <span className="truncate text-xs font-black text-white">{set.name}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold text-slate-300">
                  <span>
                    {ownedInSet} / {set.totalCards}
                  </span>
                  <span className="text-amber-300">{pct}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: set.accentColor }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Set Stats + Filter Toolbar */}
      {activeSet ? (
        <section className="space-y-4 rounded-[26px] border border-white/10 bg-slate-900/80 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Completado</p>
              <p className="font-game mt-0.5 text-xl font-bold text-white">
                {setStats.pct}%
              </p>
              <p className="text-[11px] text-slate-400">
                {setStats.ownedUnique} de {setStats.total} cartas
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-3">
              <p className="text-[10px] font-bold text-emerald-300 uppercase">Obtenidas</p>
              <p className="font-game mt-0.5 text-xl font-bold text-emerald-200">
                {setStats.ownedUnique}
              </p>
              <p className="text-[11px] text-emerald-200/70">Únicas en tu álbum</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Faltantes</p>
              <p className="font-game mt-0.5 text-xl font-bold text-amber-200">
                {setStats.missingCount}
              </p>
              <p className="text-[11px] text-slate-400">Disponibles en sobres</p>
            </div>
            <div className="rounded-2xl border border-amber-400/25 bg-amber-500/5 p-3">
              <p className="text-[10px] font-bold text-amber-300 uppercase">Carta más buscada</p>
              {setStats.chaseCard ? (
                <button
                  type="button"
                  onClick={() => setPreviewCard(setStats.chaseCard)}
                  className="mt-0.5 block w-full truncate text-left text-sm font-black text-white hover:text-amber-200"
                >
                  {setStats.chaseCard.name}
                </button>
              ) : (
                <p className="mt-0.5 text-sm font-bold text-slate-400">—</p>
              )}
              <p className="text-[11px] font-bold text-emerald-300">
                Base ${setStats.chaseUsd.toFixed(2)} USD
              </p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Buscar carta por nombre o #..."
                className="w-full rounded-xl border border-white/15 bg-slate-950/85 py-2 pr-3 pl-9 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div className="flex rounded-xl border border-white/10 bg-slate-950/80 p-1">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'owned', label: 'Obtenidas' },
                  { id: 'missing', label: 'Faltantes' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setOwnershipFilter(tab.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                    ownershipFilter === tab.id
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filtrar por rareza"
              value={rarityFilter}
              onChange={(e) => {
                setRarityFilter(e.target.value as RarityTier | 'all');
                setVisibleCount(PAGE_SIZE);
              }}
              className="rounded-xl border border-white/15 bg-slate-950/85 px-3 py-2 text-xs font-bold text-slate-200 focus:border-indigo-400 focus:outline-none"
            >
              <option value="all">Todas las rarezas</option>
              {[...RARITY_ORDER].reverse().map((r) => (
                <option key={r} value={r}>
                  {RARITY_LABELS_ES[r]}
                </option>
              ))}
            </select>

            <select
              aria-label="Ordenar catálogo"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CatalogSort)}
              className="rounded-xl border border-white/15 bg-slate-950/85 px-3 py-2 text-xs font-bold text-slate-200 focus:border-indigo-400 focus:outline-none"
            >
              <option value="number">Orden: Número #</option>
              <option value="value_desc">Orden: Mayor valor USD</option>
              <option value="rarity_desc">Orden: Mayor rareza</option>
            </select>
          </div>

          <p className="text-[11px] font-bold text-slate-400">
            Mostrando {visibleCards.length} de {filteredCards.length} cartas en{' '}
            <span className="text-white">{activeSet.name}</span> — tocá cualquier carta para verla con zoom.
          </p>

          {loadingSet ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-400 border-t-transparent" />
            </div>
          ) : visibleCards.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 py-12 text-center">
              <p className="text-sm font-bold text-slate-300">
                No hay cartas que coincidan con esos filtros.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {visibleCards.map((card) => (
                  <CatalogCardTile
                    key={card.id}
                    card={card}
                    ownedCount={ownedByCardId.get(card.id)?.length ?? 0}
                    onSelect={() => setPreviewCard(card)}
                  />
                ))}
              </div>

              {remainingToLoad > 0 ? (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="rounded-2xl border border-indigo-400/35 bg-indigo-500/15 px-5 py-2.5 text-xs font-black text-indigo-200 transition hover:bg-indigo-500/25"
                  >
                    Mostrar más cartas ({remainingToLoad} restantes)
                  </button>
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {previewCard ? (
        <CatalogCardPreviewModal
          card={previewCard}
          ownedCopies={ownedByCardId.get(previewCard.id) ?? []}
          onClose={() => setPreviewCard(null)}
          onInspectOwned={(owned) => setSelectedCard(owned)}
          onGradeOwned={(instanceId) => openGradingForCard(instanceId)}
        />
      ) : null}
    </div>
  );
}
