import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Coins,
  Heart,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  RARITY_LABELS_ES,
  RARITY_ORDER,
  type CardDefinition,
  type RarityTier,
} from '@domain/models/card';
import type { OwnedCard } from '@domain/models/collection';
import {
  computeCollectionTotalUsd,
  computeOwnedCardValueUsd,
} from '@domain/services/valuationEngine';
import { previewDuplicateSale } from '@application/use-cases/gameUseCases';
import { useGame } from '../context/GameContext';
import { PokemonCardView } from '../components/PokemonCardView';

type BinderSubTab = 'album' | 'slabs' | 'all';
type SortOption = 'value_desc' | 'newest' | 'rarity_desc' | 'grade_desc';
type CoverThemeId = 'red' | 'pink' | 'blue' | 'gold';

const POCKETS_PER_PAGE = 9;

const BINDER_COVERS: Record<
  CoverThemeId,
  { name: string; outer: string; stitch: string; swatch: string }
> = {
  red: {
    name: 'Rojo Pokéball',
    outer: 'from-red-800 via-rose-900 to-red-950 border-red-400/50',
    stitch: 'border-red-300/35',
    swatch: 'bg-red-500',
  },
  pink: {
    name: 'Rosa Mágico',
    outer: 'from-pink-600 via-fuchsia-800 to-purple-950 border-pink-300/55',
    stitch: 'border-pink-200/40',
    swatch: 'bg-pink-400',
  },
  blue: {
    name: 'Azul Galaxia',
    outer: 'from-blue-800 via-indigo-900 to-slate-950 border-sky-400/50',
    stitch: 'border-sky-300/35',
    swatch: 'bg-sky-500',
  },
  gold: {
    name: 'Dorado Pikachu',
    outer: 'from-amber-600 via-yellow-700 to-amber-950 border-yellow-300/60',
    stitch: 'border-yellow-200/40',
    swatch: 'bg-amber-400',
  },
};

function useIsDesktopSpread(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

interface BinderPocketSlot {
  readonly slotIndex: number;
  readonly definition: CardDefinition | null;
  readonly bestOwned: OwnedCard | null;
  readonly copyCount: number;
}

function BinderSheet({
  pageNumber,
  slots,
  onSelectCard,
}: {
  pageNumber: number;
  slots: readonly BinderPocketSlot[];
  onSelectCard: (card: OwnedCard) => void;
}) {
  return (
    <div className="relative flex flex-col rounded-2xl border border-slate-700/80 bg-slate-950/90 p-2.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.8)] sm:p-3.5">
      <div className="mb-2 flex items-center justify-between px-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
        <span>Hoja {pageNumber}</span>
        <span>
          {slots.filter((s) => s.bestOwned !== null).length} /{' '}
          {slots.filter((s) => s.definition !== null).length} llenos
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {slots.map((slot) => {
          if (!slot.definition) {
            return (
              <div
                key={`pad-${slot.slotIndex}`}
                className="pocket-sheen aspect-[2.5/3.5] rounded-xl border border-dashed border-slate-800/80 bg-slate-900/35"
              />
            );
          }

          if (slot.bestOwned) {
            return (
              <div
                key={slot.definition.id}
                className="pocket-sheen relative rounded-xl border border-white/15 bg-slate-900/75 p-1 shadow-inner transition hover:scale-[1.03] hover:border-amber-300/60"
              >
                <PokemonCardView
                  card={slot.bestOwned}
                  interactive={false}
                  showMetaFooter={false}
                  onClick={() => onSelectCard(slot.bestOwned!)}
                />

                {/* Pocket corner number & copy count */}
                <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] font-black text-slate-200">
                  #{slot.definition.localId}
                </span>
                {slot.copyCount > 1 ? (
                  <span className="pointer-events-none absolute right-1.5 bottom-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950 shadow">
                    ×{slot.copyCount}
                  </span>
                ) : null}
                {/* Plastic sleeve gloss overlay */}
                <div className="pocket-sheen pointer-events-none absolute inset-0 rounded-xl" />
              </div>
            );
          }

          return (
            <div
              key={slot.definition.id}
              className="pocket-sheen relative flex aspect-[2.5/3.5] flex-col items-center justify-between overflow-hidden rounded-xl border-2 border-dashed border-slate-700/80 bg-slate-900/60 p-2 text-center select-none"
            >
              <span className="self-start rounded bg-slate-800/90 px-1.5 py-0.5 text-[9px] font-black text-slate-400">
                #{slot.definition.localId}
              </span>

              <svg
                viewBox="0 0 100 100"
                className="h-9 w-9 opacity-20 sm:h-11 sm:w-11"
                aria-hidden="true"
              >
                <circle cx="50" cy="50" r="42" fill="none" stroke="#94a3b8" strokeWidth="7" />
                <line x1="8" y1="50" x2="92" y2="50" stroke="#94a3b8" strokeWidth="7" />
                <circle cx="50" cy="50" r="13" fill="#0f172a" stroke="#94a3b8" strokeWidth="7" />
              </svg>

              <div className="w-full">
                <p className="truncate text-[9px] font-bold text-slate-400 sm:text-[10px]">
                  {slot.definition.name}
                </p>
                <p className="text-[8px] font-bold text-slate-600 uppercase">Vacío</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BinderPage() {
  const {
    state,
    sets,
    loadSetCards,
    setSelectedCard,
    sellDuplicates,
    refreshPrices,
    setActiveTab,
    sound,
    busy,
  } = useGame();

  const [subTab, setSubTab] = useState<BinderSubTab>('album');
  const [coverTheme, setCoverTheme] = useState<CoverThemeId>('pink');
  const [chosenSetId, setChosenSetId] = useState<string>('');
  const [catalogCards, setCatalogCards] = useState<readonly CardDefinition[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [turnDirection, setTurnDirection] = useState<'next' | 'prev'>('next');

  // Filter state for "Todas / Buscar" subtab
  const [query, setQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('value_desc');
  const [confirmSellDupes, setConfirmSellDupes] = useState(false);

  const isDesktopSpread = useIsDesktopSpread();
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeSetId = chosenSetId || sets[0]?.id || '';
  const activeSet = sets.find((s) => s.id === activeSetId);
  const collection = state?.collection ?? [];

  useEffect(() => {
    if (!activeSetId) return;
    let active = true;
    setLoadingCatalog(true);
    loadSetCards(activeSetId)
      .then((cards) => {
        if (!active) return;
        const sorted = [...cards].sort((a, b) => {
          const na = Number.parseInt(a.localId, 10);
          const nb = Number.parseInt(b.localId, 10);
          if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
          return a.localId.localeCompare(b.localId);
        });
        setCatalogCards(sorted);
        setPageIndex(0);
      })
      .catch(() => {
        if (active) setCatalogCards([]);
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, [activeSetId, loadSetCards]);

  const ownedByCardId = useMemo(() => {
    const map = new Map<string, { best: OwnedCard; count: number }>();
    for (const card of collection) {
      const existing = map.get(card.cardId);
      if (!existing) {
        map.set(card.cardId, { best: card, count: 1 });
      } else {
        const better =
          computeOwnedCardValueUsd(card) > computeOwnedCardValueUsd(existing.best)
            ? card
            : existing.best;
        map.set(card.cardId, { best: better, count: existing.count + 1 });
      }
    }
    return map;
  }, [collection]);

  const pages = useMemo(() => {
    const totalSheets = Math.max(1, Math.ceil(catalogCards.length / POCKETS_PER_PAGE));
    return Array.from({ length: totalSheets }, (_, sheetIdx) => {
      const slice = catalogCards.slice(
        sheetIdx * POCKETS_PER_PAGE,
        (sheetIdx + 1) * POCKETS_PER_PAGE,
      );
      const slots: BinderPocketSlot[] = Array.from({ length: POCKETS_PER_PAGE }, (_, i) => {
        const def = slice[i] ?? null;
        const owned = def ? ownedByCardId.get(def.id) : undefined;
        return {
          slotIndex: sheetIdx * POCKETS_PER_PAGE + i,
          definition: def,
          bestOwned: owned?.best ?? null,
          copyCount: owned?.count ?? 0,
        };
      });
      return slots;
    });
  }, [catalogCards, ownedByCardId]);

  const pageStep = isDesktopSpread ? 2 : 1;
  const clampedPageIndex = Math.min(
    Math.max(0, pageIndex),
    Math.max(0, pages.length - 1),
  );
  const spreadStart = isDesktopSpread
    ? clampedPageIndex - (clampedPageIndex % 2)
    : clampedPageIndex;

  const canGoPrev = spreadStart > 0;
  const canGoNext = spreadStart + pageStep < pages.length;

  const turnPage = (dir: 'next' | 'prev') => {
    if (dir === 'prev' && !canGoPrev) return;
    if (dir === 'next' && !canGoNext) return;
    setTurnDirection(dir);
    setPageIndex(
      dir === 'next'
        ? Math.min(pages.length - 1, spreadStart + pageStep)
        : Math.max(0, spreadStart - pageStep),
    );
    if (state) sound.playPageTurn(state.profile.soundEnabled);
  };

  const handleBinderPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleBinderPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < 65 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
    if (dx < 0) turnPage('next');
    else turnPage('prev');
  };

  const handleBinderPointerCancel = () => {
    swipeStartRef.current = null;
  };

  const dupesPreview = useMemo(
    () => (state ? previewDuplicateSale(state) : { sellableIds: [], totalCoins: 0 }),
    [state],
  );
  const uniqueCount = ownedByCardId.size;
  const slabCards = useMemo(() => collection.filter((c) => c.grade !== null), [collection]);
  const totalValueUsd = useMemo(
    () => computeCollectionTotalUsd(collection),
    [collection],
  );

  const uniqueInActiveSet = useMemo(
    () => catalogCards.filter((c) => ownedByCardId.has(c.id)).length,
    [catalogCards, ownedByCardId],
  );
  const setProgressPct =
    catalogCards.length > 0
      ? Math.round((uniqueInActiveSet / catalogCards.length) * 100)
      : 0;

  const filteredCards = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return collection
      .filter((card) => {
        if (favoritesOnly && !card.isFavorite) return false;
        if (rarityFilter !== 'all' && card.snapshot.rarityTier !== rarityFilter) {
          return false;
        }
        if (normalizedQuery) {
          const haystack = `${card.snapshot.name} ${card.snapshot.setName} ${card.snapshot.types.join(' ')}`.toLowerCase();
          if (!haystack.includes(normalizedQuery)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return Date.parse(b.obtainedAt) - Date.parse(a.obtainedAt);
        if (sortBy === 'rarity_desc') {
          return (
            RARITY_ORDER.indexOf(b.snapshot.rarityTier) -
            RARITY_ORDER.indexOf(a.snapshot.rarityTier)
          );
        }
        if (sortBy === 'grade_desc') {
          return (b.grade?.overallGrade ?? 0) - (a.grade?.overallGrade ?? 0);
        }
        return computeOwnedCardValueUsd(b) - computeOwnedCardValueUsd(a);
      });
  }, [collection, favoritesOnly, rarityFilter, query, sortBy]);

  if (!state) return null;
  const cover = BINDER_COVERS[coverTheme];

  return (
    <div className="space-y-5">
      {/* Compact Game Stats Ribbon */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl border-2 border-indigo-400/20 bg-slate-900/85 px-4 py-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Cartas
          </p>
          <p className="font-game text-2xl font-bold text-white">{collection.length}</p>
        </div>
        <div className="rounded-2xl border-2 border-fuchsia-400/20 bg-slate-900/85 px-4 py-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Únicas
          </p>
          <p className="font-game text-2xl font-bold text-fuchsia-300">{uniqueCount}</p>
        </div>
        <div className="rounded-2xl border-2 border-cyan-400/25 bg-slate-900/85 px-4 py-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Slabs
          </p>
          <p className="font-game text-2xl font-bold text-cyan-300">{slabCards.length}</p>
        </div>
        <div className="rounded-2xl border-2 border-amber-400/35 bg-amber-500/10 px-4 py-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
            Valor Álbum
          </p>
          <p className="font-game text-2xl font-bold text-amber-300">
            ${totalValueUsd.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Mode Switcher + Sell Duplicates */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-white/15 bg-slate-900/90 p-1 shadow-lg">
          {(
            [
              ['album', 'Álbum (Hojas)', BookOpen],
              ['slabs', `Mis Slabs (${slabCards.length})`, Award],
              ['all', 'Todas / Buscar', Search],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                subTab === id
                  ? 'bg-gradient-to-b from-indigo-400 to-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {collection.length > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void refreshPrices()}
              title="Consulta TCGdex solo si hay internet para actualizar valores de mercado"
              className="game-btn inline-flex items-center gap-1.5 rounded-2xl border-slate-950 bg-slate-800 px-3.5 py-2 text-xs font-black text-cyan-200 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              Actualizar precios
            </button>
          ) : null}

          {dupesPreview.sellableIds.length > 0 ? (
          confirmSellDupes ? (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-emerald-400/40 bg-emerald-950/80 px-3.5 py-2 text-xs">
              <span className="font-extrabold text-emerald-200">
                ¿Vender {dupesPreview.sellableIds.length} repetidas por +{dupesPreview.totalCoins}?
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setConfirmSellDupes(false);
                  void sellDuplicates();
                }}
                className="game-btn rounded-xl border-emerald-700 bg-emerald-400 px-3 py-1 font-black text-slate-950"
              >
                Sí, vender
              </button>
              <button
                type="button"
                onClick={() => setConfirmSellDupes(false)}
                className="rounded-xl bg-white/10 px-2.5 py-1 font-bold text-white"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSellDupes(true)}
              className="game-btn inline-flex items-center gap-1.5 rounded-2xl border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2 text-xs font-black text-slate-950"
            >
              <Coins className="h-4 w-4" />
              Vender {dupesPreview.sellableIds.length} repetidas (+{dupesPreview.totalCoins})
            </button>
          )
        ) : null}
        </div>
      </div>

      {/* TAB 1: REAL COLLECTOR BINDER WITH PAGES & NUMBERED EMPTY SLOTS */}
      {subTab === 'album' ? (
        <section className="space-y-4">
          {/* Set Picker + Cover Color Picker */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/80 p-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <span>Expansión:</span>
                <select
                  value={activeSetId}
                  onChange={(e) => setChosenSetId(e.target.value)}
                  className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-black text-white focus:border-amber-400 focus:outline-none"
                >
                  {sets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-2">
                <div className="h-2.5 w-24 overflow-hidden rounded-full bg-slate-800 sm:w-32">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pink-400 transition-all"
                    style={{ width: `${setProgressPct}%` }}
                  />
                </div>
                <span className="text-xs font-black text-amber-300">
                  {uniqueInActiveSet}/{catalogCards.length} ({setProgressPct}%)
                </span>
              </div>
            </div>

            {/* Cover color selector */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400">Color de carpeta:</span>
              {(Object.keys(BINDER_COVERS) as CoverThemeId[]).map((themeId) => (
                <button
                  key={themeId}
                  type="button"
                  onClick={() => setCoverTheme(themeId)}
                  aria-label={BINDER_COVERS[themeId].name}
                  title={BINDER_COVERS[themeId].name}
                  className={`h-6 w-6 rounded-full ${BINDER_COVERS[themeId].swatch} transition ${
                    coverTheme === themeId
                      ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Physical Leather Ringed Binder */}
          <div
            onPointerDown={handleBinderPointerDown}
            onPointerUp={handleBinderPointerUp}
            onPointerCancel={handleBinderPointerCancel}
            className={`binder-leather relative touch-pan-y rounded-[28px] border-2 bg-gradient-to-br p-3 shadow-[0_24px_60px_rgba(0,0,0,0.75)] sm:p-5 ${cover.outer}`}
          >
            {/* Stitched inner rim */}
            <div
              className={`rounded-[22px] border-2 border-dashed p-2.5 sm:p-4 ${cover.stitch}`}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <h2 className="font-game text-base font-bold text-white drop-shadow sm:text-lg">
                    Álbum — {activeSet?.name ?? 'Pokémon'}
                  </h2>
                </div>
                <span className="rounded-full bg-black/35 px-3 py-1 text-[11px] font-black text-amber-200">
                  {isDesktopSpread && spreadStart + 1 < pages.length
                    ? `Hojas ${spreadStart + 1}–${spreadStart + 2} de ${pages.length}`
                    : `Hoja ${spreadStart + 1} de ${pages.length}`}
                </span>
              </div>

              {loadingCatalog ? (
                <div className="flex h-80 items-center justify-center rounded-2xl bg-slate-950/80 text-sm font-bold text-slate-300">
                  Preparando las hojas del álbum...
                </div>
              ) : (
                <div
                  key={`${activeSetId}-${spreadStart}`}
                  className={`relative grid grid-cols-1 gap-4 lg:grid-cols-[1fr_28px_1fr] lg:items-stretch ${
                    turnDirection === 'next' ? 'animate-page-next' : 'animate-page-prev'
                  }`}
                >
                  {/* Left / Mobile Single Sheet */}
                  <BinderSheet
                    pageNumber={spreadStart + 1}
                    slots={pages[spreadStart] ?? []}
                    onSelectCard={(card) => setSelectedCard(card)}
                  />

                  {/* Metallic 3-Ring Spine (Desktop Spread) */}
                  <div
                    aria-hidden="true"
                    className="hidden flex-col items-center justify-around rounded-full bg-black/45 py-10 shadow-inner lg:flex"
                  >
                    {[0, 1, 2].map((ring) => (
                      <div key={ring} className="relative flex flex-col items-center">
                        <div className="h-4 w-8 rounded-full border-2 border-slate-200 bg-gradient-to-b from-slate-100 via-slate-400 to-slate-600 shadow-[0_3px_8px_rgba(0,0,0,0.8)]" />
                        <div className="mt-1 h-1.5 w-3 rounded-full bg-black/70" />
                      </div>
                    ))}
                  </div>

                  {/* Right Sheet (Desktop Spread) */}
                  {isDesktopSpread ? (
                    pages[spreadStart + 1] ? (
                      <BinderSheet
                        pageNumber={spreadStart + 2}
                        slots={pages[spreadStart + 1]}
                        onSelectCard={(card) => setSelectedCard(card)}
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-700/60 bg-slate-950/60 p-6 text-center">
                        <Sparkles className="h-10 w-10 text-amber-300/70" />
                        <p className="font-game mt-2 text-lg font-bold text-white">
                          ¡Fin del Álbum!
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-slate-400">
                          Abrí más sobres de {activeSet?.name} para llenar cada bolsillo vacío.
                        </p>
                      </div>
                    )
                  ) : null}
                </div>
              )}

              {/* Page Navigation Bar */}
              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={!canGoPrev}
                  onClick={() => turnPage('prev')}
                  className="game-btn inline-flex items-center gap-1.5 rounded-2xl border-slate-950 bg-slate-900/90 px-4 py-2.5 text-xs font-black text-white disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Hoja anterior
                </button>

                <p className="hidden text-center text-[11px] font-bold text-white/75 sm:block">
                  Tocá una carta para ver sus datos y girarla en 3D • Deslizá para pasar de hoja
                </p>

                <button
                  type="button"
                  disabled={!canGoNext}
                  onClick={() => turnPage('next')}
                  className="game-btn inline-flex items-center gap-1.5 rounded-2xl border-amber-700 bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-2.5 text-xs font-black text-slate-950 disabled:opacity-35"
                >
                  Hoja siguiente
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* TAB 2: GRADED SLABS SHOWCASE */}
      {subTab === 'slabs' ? (
        slabCards.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-cyan-400/25 bg-slate-900/60 px-6 py-14 text-center">
            <Award className="h-12 w-12 text-cyan-400/60" />
            <h3 className="font-game mt-3 text-lg font-bold text-white">
              Tu vitrina de Slabs está esperando su primera joya
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              Llevá tus mejores cartas al Laboratorio de Gradeo para encapsularlas con nota 1 a 10.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('grading')}
              className="game-btn mt-4 rounded-2xl border-cyan-700 bg-gradient-to-b from-cyan-400 to-cyan-600 px-5 py-2.5 text-xs font-black text-slate-950"
            >
              Ir al Laboratorio de Gradeo
            </button>
          </div>
        ) : (
          <div className="rounded-3xl border-2 border-cyan-400/25 bg-gradient-to-b from-cyan-950/30 to-slate-950/90 p-5">
            <h2 className="font-game mb-4 flex items-center gap-2 text-lg font-bold text-cyan-200">
              <Award className="h-5 w-5 text-cyan-400" />
              Vitrina de Slabs Certificados
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {slabCards
                .slice()
                .sort((a, b) => computeOwnedCardValueUsd(b) - computeOwnedCardValueUsd(a))
                .map((card) => (
                  <PokemonCardView
                    key={card.instanceId}
                    card={card}
                    onClick={() => setSelectedCard(card)}
                  />
                ))}
            </div>
          </div>
        )
      ) : null}

      {/* TAB 3: SEARCHABLE FULL COLLECTION */}
      {subTab === 'all' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar Pokémon, tipo o expansión..."
                className="w-full rounded-2xl border border-white/15 bg-slate-900 py-2.5 pr-3 pl-9 text-xs font-bold text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as RarityTier | 'all')}
              className="rounded-2xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="all">Todas las rarezas</option>
              {RARITY_ORDER.map((r) => (
                <option key={r} value={r}>
                  {RARITY_LABELS_ES[r]}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-2xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="value_desc">Mayor valor ($)</option>
              <option value="newest">Más recientes</option>
              <option value="rarity_desc">Mayor rareza</option>
              <option value="grade_desc">Mejor nota Slab</option>
            </select>

            <button
              type="button"
              onClick={() => setFavoritesOnly((prev) => !prev)}
              className={`game-btn inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-black ${
                favoritesOnly
                  ? 'border-rose-700 bg-rose-500 text-white'
                  : 'border-slate-950 bg-slate-900 text-slate-300'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-white' : ''}`} />
              Favoritas
            </button>
          </div>

          {filteredCards.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-white/15 bg-slate-900/50 px-6 py-14 text-center">
              <BookOpen className="h-12 w-12 text-slate-600" />
              <h3 className="font-game mt-3 text-lg font-bold text-white">
                {collection.length === 0
                  ? 'Todavía no tenés cartas'
                  : 'Ninguna carta coincide con esos filtros'}
              </h3>
              {collection.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('shop')}
                  className="game-btn mt-4 rounded-2xl border-amber-600 bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950"
                >
                  ¡Ir a abrir mi primer sobre!
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filteredCards.map((card) => (
                <PokemonCardView
                  key={card.instanceId}
                  card={card}
                  onClick={() => setSelectedCard(card)}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
