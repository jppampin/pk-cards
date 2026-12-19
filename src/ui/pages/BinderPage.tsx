import { useMemo, useState } from 'react';
import { Award, BookOpen, Coins, Heart, Search, Sparkles } from 'lucide-react';
import {
  RARITY_LABELS_ES,
  RARITY_ORDER,
  type RarityTier,
} from '@domain/models/card';
import {
  computeCollectionTotalUsd,
  computeOwnedCardValueUsd,
} from '@domain/services/valuationEngine';
import { previewDuplicateSale } from '@application/use-cases/gameUseCases';
import { useGame } from '../context/GameContext';
import { PokemonCardView } from '../components/PokemonCardView';

type BinderSubTab = 'all' | 'sets' | 'slabs';
type SortOption = 'value_desc' | 'newest' | 'rarity_desc' | 'grade_desc';

export function BinderPage() {
  const { state, sets, setSelectedCard, sellDuplicates, setActiveTab, busy } = useGame();
  const [subTab, setSubTab] = useState<BinderSubTab>('all');
  const [query, setQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<RarityTier | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('value_desc');
  const [confirmSellDupes, setConfirmSellDupes] = useState(false);

  const collection = state?.collection ?? [];
  const dupesPreview = useMemo(
    () => (state ? previewDuplicateSale(state) : { sellableIds: [], totalCoins: 0 }),
    [state],
  );

  const uniqueCount = useMemo(
    () => new Set(collection.map((c) => c.cardId)).size,
    [collection],
  );
  const slabCount = useMemo(
    () => collection.filter((c) => c.grade !== null).length,
    [collection],
  );
  const totalValueUsd = useMemo(
    () => computeCollectionTotalUsd(collection),
    [collection],
  );

  const filteredCards = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return collection
      .filter((card) => {
        if (subTab === 'slabs' && !card.grade) return false;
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
        if (sortBy === 'newest') {
          return Date.parse(b.obtainedAt) - Date.parse(a.obtainedAt);
        }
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
  }, [collection, subTab, favoritesOnly, rarityFilter, query, sortBy]);

  if (!state) return null;

  return (
    <div className="space-y-6">
      {/* Stats Header */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-slate-900/90 p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Cartas Totales</p>
          <p className="mt-1 text-2xl font-black text-white">{collection.length}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-900/90 p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Cartas Únicas</p>
          <p className="mt-1 text-2xl font-black text-indigo-300">{uniqueCount}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-900/90 p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Slabs Gradeados</p>
          <p className="mt-1 text-2xl font-black text-cyan-300">{slabCount}</p>
        </div>
        <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4">
          <p className="text-[11px] font-bold uppercase text-amber-200">Valor del Álbum</p>
          <p className="mt-1 text-2xl font-black text-amber-300">
            ${totalValueUsd.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Sub-tabs & Sell Duplicates */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-white/10 bg-slate-900 p-1">
          {(
            [
              ['all', 'Mi Álbum', BookOpen],
              ['sets', 'Por Expansión', Sparkles],
              ['slabs', `Slabs (${slabCount})`, Award],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                subTab === id
                  ? 'bg-indigo-500 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {dupesPreview.sellableIds.length > 0 ? (
          confirmSellDupes ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3 py-2 text-xs">
              <span className="font-bold text-emerald-200">
                ¿Vender {dupesPreview.sellableIds.length} repetidas por +{dupesPreview.totalCoins}{' '}
                monedas?
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setConfirmSellDupes(false);
                  void sellDuplicates();
                }}
                className="rounded-lg bg-emerald-400 px-2.5 py-1 font-black text-slate-950"
              >
                Sí, vender
              </button>
              <button
                type="button"
                onClick={() => setConfirmSellDupes(false)}
                className="rounded-lg bg-white/10 px-2.5 py-1 font-bold text-white"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSellDupes(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-4 py-2.5 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/30"
            >
              <Coins className="h-4 w-4" />
              Vender {dupesPreview.sellableIds.length} repetidas (+{dupesPreview.totalCoins})
            </button>
          )
        ) : null}
      </div>

      {subTab === 'sets' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {sets.map((set) => {
            const ownedInSet = collection.filter((c) => c.snapshot.setId === set.id);
            const uniqueInSet = new Set(ownedInSet.map((c) => c.cardId)).size;
            const pct = Math.min(100, Math.round((uniqueInSet / set.totalCards) * 100));
            return (
              <div
                key={set.id}
                className="rounded-2xl border border-white/10 bg-slate-900 p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-black text-white">{set.name}</h3>
                  <span className="text-xs font-extrabold text-amber-300">{pct}%</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {uniqueInSet} de {set.totalCards} cartas únicas ({ownedInSet.length} en total)
                </p>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: set.accentColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {/* Filter bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar Pokémon, tipo o expansión..."
                className="w-full rounded-xl border border-white/10 bg-slate-900 py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as RarityTier | 'all')}
              className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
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
              className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="value_desc">Mayor valor ($)</option>
              <option value="newest">Más recientes</option>
              <option value="rarity_desc">Mayor rareza</option>
              <option value="grade_desc">Mejor nota Slab</option>
            </select>

            <button
              type="button"
              onClick={() => setFavoritesOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                favoritesOnly
                  ? 'bg-rose-500 text-white'
                  : 'border border-white/10 bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-white' : ''}`} />
              Favoritas
            </button>
          </div>

          {filteredCards.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-slate-900/50 px-6 py-14 text-center">
              <BookOpen className="h-12 w-12 text-slate-600" />
              <h3 className="mt-3 text-base font-black text-white">
                {collection.length === 0
                  ? 'Tu álbum todavía está vacío'
                  : 'Ninguna carta coincide con esos filtros'}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                {collection.length === 0
                  ? '¡Pasá por la Tienda y abrí tu primer sobre Pokémon para empezar tu colección!'
                  : 'Probá limpiar el buscador o cambiar el filtro de rareza.'}
              </p>
              {collection.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('shop')}
                  className="mt-4 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300"
                >
                  Ir a abrir sobres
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
        </>
      )}
    </div>
  );
}
