import { useMemo } from 'react';
import {
  Award,
  BookOpen,
  Coins,
  Download,
  Gift,
  Infinity as InfinityIcon,
  Library,
  Sparkles,
  Store,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getDailyRewardCooldownMs } from '@application/use-cases/gameUseCases';
import { computeCollectionTotalUsd } from '@domain/services/valuationEngine';
import { CardDetailModal } from './components/CardDetailModal';
import { PackOpeningModal } from './components/PackOpeningModal';
import { useGame, type ActiveTab } from './context/GameContext';
import { usePwaInstall } from './hooks/usePwaInstall';
import { BinderPage } from './pages/BinderPage';
import { CatalogPage } from './pages/CatalogPage';
import { GradingPage } from './pages/GradingPage';
import { ProfilePage } from './pages/ProfilePage';
import { ShopPage } from './pages/ShopPage';

const NAV_ITEMS: readonly { id: ActiveTab; label: string; icon: typeof Store }[] = [
  { id: 'shop', label: 'Tienda', icon: Store },
  { id: 'catalog', label: 'Catálogo', icon: Library },
  { id: 'binder', label: 'Álbum', icon: BookOpen },
  { id: 'grading', label: 'Gradeo', icon: Award },
  { id: 'profile', label: 'Perfil', icon: User },
];

function getTrainerRank(uniqueCards: number): string {
  if (uniqueCards >= 50) return 'Maestra Leyenda';
  if (uniqueCards >= 30) return 'Cazadora Élite';
  if (uniqueCards >= 15) return 'Coleccionista Pro';
  if (uniqueCards >= 5) return 'Exploradora';
  return 'Entrenadora Novata';
}

export function App() {
  const {
    state,
    loading,
    busy,
    activeTab,
    setActiveTab,
    claimDailyReward,
    toggleFreePlay,
    toggleSound,
    toast,
  } = useGame();
  const { canInstall, promptInstall } = usePwaInstall();

  const dailyReady = useMemo(() => {
    if (!state) return false;
    return getDailyRewardCooldownMs(state, Date.now()) === 0;
  }, [state]);

  const unclaimedMissions = useMemo(() => {
    if (!state) return 0;
    return state.missions.filter((m) => m.progress >= m.target && !m.claimed).length;
  }, [state]);

  const portfolioUsd = useMemo(
    () => (state ? computeCollectionTotalUsd(state.collection) : 0),
    [state],
  );

  const uniqueCardsCount = useMemo(
    () => (state ? new Set(state.collection.map((c) => c.cardId)).size : 0),
    [state],
  );

  if (loading || !state) {
    return (
      <div className="game-arena-bg flex min-h-screen items-center justify-center text-slate-200">
        <div className="text-center">
          <div className="mx-auto h-14 w-14 animate-spin rounded-full border-4 border-amber-400 border-t-transparent" />
          <p className="font-game mt-3 text-lg font-bold text-amber-200">
            Cargando PokéVault...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="game-arena-bg min-h-screen pb-28 text-slate-100 md:pb-12">
      {/* Game HUD Top Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-indigo-400/20 bg-slate-950/85 shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          {/* Brand & Trainer Rank Pill */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={`${import.meta.env.BASE_URL}icon.svg`}
                alt="PokéVault"
                className="h-10 w-10 rounded-2xl shadow-[0_0_20px_rgba(251,191,36,0.35)] ring-2 ring-amber-400/60"
              />
              <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
                <Sparkles className="h-2.5 w-2.5" />
              </span>
            </div>
            <div>
              <span className="font-game block text-lg leading-none font-bold tracking-tight text-white">
                PokéVault
              </span>
              <span className="mt-0.5 hidden items-center gap-1.5 text-[11px] font-extrabold text-amber-300 sm:flex">
                <span>{getTrainerRank(uniqueCardsCount)}</span>
                <span className="text-slate-500">•</span>
                <span className="text-emerald-300">${portfolioUsd.toFixed(2)}</span>
              </span>
            </div>
          </div>

          {/* Desktop Game Dock */}
          <nav className="hidden items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-900/90 p-1.5 shadow-inner md:flex">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
                  activeTab === id
                    ? 'bg-gradient-to-b from-indigo-400 to-violet-600 text-white shadow-[0_4px_14px_rgba(99,102,241,0.5)]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {id === 'profile' && unclaimedMissions > 0 ? (
                  <span className="ml-0.5 flex h-4 w-4 animate-bounce items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-slate-950">
                    {unclaimedMissions}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          {/* Coin Capsule & Quick Controls */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-400/60 bg-gradient-to-b from-amber-500/25 to-amber-700/25 px-3.5 py-1.5 text-xs font-black text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.25)]">
              <Coins className="h-4 w-4 text-amber-300" />
              <span>{state.profile.coins.toLocaleString('es-AR')}</span>
            </div>

            {dailyReady ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void claimDailyReward()}
                className="game-btn inline-flex animate-pulse items-center gap-1 rounded-full border-emerald-700 bg-gradient-to-b from-emerald-300 to-teal-500 px-3.5 py-1.5 text-xs font-black text-slate-950 shadow-lg"
              >
                <Gift className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Regalo Diario</span>
              </button>
            ) : null}

            {canInstall ? (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="game-btn inline-flex items-center gap-1 rounded-full border-indigo-700 bg-gradient-to-b from-indigo-400 to-violet-600 px-3 py-1.5 text-xs font-black text-white shadow-lg"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Instalar App</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => void toggleFreePlay()}
              title="Activar o desactivar Modo Libre (sobres y gradeo gratis)"
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-black transition ${
                state.profile.freePlayMode
                  ? 'bg-emerald-500/25 text-emerald-200 ring-2 ring-emerald-400/60'
                  : 'bg-white/10 text-slate-300 hover:bg-white/15'
              }`}
            >
              <InfinityIcon className="h-4 w-4" />
              <span className="hidden sm:inline">
                {state.profile.freePlayMode ? 'Modo Libre' : 'Libre'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void toggleSound()}
              aria-label={state.profile.soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
              className="rounded-full bg-white/10 p-2 text-slate-200 hover:bg-white/20"
            >
              {state.profile.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-amber-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Arena Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {activeTab === 'shop' ? <ShopPage /> : null}
        {activeTab === 'catalog' ? <CatalogPage /> : null}
        {activeTab === 'binder' ? <BinderPage /> : null}
        {activeTab === 'grading' ? <GradingPage /> : null}
        {activeTab === 'profile' ? <ProfilePage /> : null}
      </main>

      {/* Mobile Floating Game Dock */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-indigo-400/25 bg-slate-950/95 px-2 pt-2 shadow-[0_-10px_30px_rgba(0,0,0,0.65)] backdrop-blur-lg md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-black transition ${
                  active
                    ? '-translate-y-1 bg-gradient-to-b from-indigo-400 to-violet-600 text-white shadow-[0_6px_16px_rgba(99,102,241,0.55)]'
                    : 'text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
                {id === 'profile' && unclaimedMissions > 0 ? (
                  <span className="absolute top-1 right-3 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-slate-950">
                    {unclaimedMissions}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toast ? (
        <div
          role="status"
          className={`animate-card-pop fixed top-20 right-4 left-4 z-50 mx-auto max-w-md rounded-2xl border-2 px-4 py-3 text-center text-xs font-black shadow-2xl sm:left-auto ${
            toast.tone === 'error'
              ? 'border-rose-400/60 bg-rose-950/95 text-rose-100'
              : toast.tone === 'success'
                ? 'border-emerald-400/60 bg-emerald-950/95 text-emerald-100'
                : 'border-indigo-400/60 bg-slate-900/95 text-slate-100'
          }`}
        >
          {toast.message}
        </div>
      ) : null}

      <PackOpeningModal />
      <CardDetailModal />
    </div>
  );
}
