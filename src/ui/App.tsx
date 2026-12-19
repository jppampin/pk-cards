import { useMemo } from 'react';
import {
  Award,
  BookOpen,
  Coins,
  Gift,
  Infinity as InfinityIcon,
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
import { BinderPage } from './pages/BinderPage';
import { GradingPage } from './pages/GradingPage';
import { ProfilePage } from './pages/ProfilePage';
import { ShopPage } from './pages/ShopPage';

const NAV_ITEMS: readonly { id: ActiveTab; label: string; icon: typeof Store }[] = [
  { id: 'shop', label: 'Tienda', icon: Store },
  { id: 'binder', label: 'Álbum', icon: BookOpen },
  { id: 'grading', label: 'Gradeo', icon: Award },
  { id: 'profile', label: 'Perfil', icon: User },
];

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

  if (loading || !state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-amber-400 border-t-transparent" />
          <p className="mt-3 text-sm font-bold">Cargando PokéVault...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.22),_transparent_55%),#020617] pb-24 text-slate-100 md:pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <img
              src="/icon.svg"
              alt="PokéVault"
              className="h-9 w-9 rounded-xl shadow-md"
            />
            <div>
              <span className="block text-base font-black tracking-tight text-white">
                PokéVault
              </span>
              <span className="hidden text-[10px] font-semibold text-amber-300 sm:block">
                Colección: ${portfolioUsd.toFixed(2)} USD
              </span>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 rounded-2xl border border-white/10 bg-slate-900 p-1 md:flex">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                  activeTab === id
                    ? 'bg-indigo-500 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {id === 'profile' && unclaimedMissions > 0 ? (
                  <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-slate-950">
                    {unclaimedMissions}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          {/* Economy & Controls */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/15 px-3 py-1.5 text-xs font-black text-amber-300">
              <Coins className="h-4 w-4" />
              <span>{state.profile.coins.toLocaleString('es-AR')}</span>
            </div>

            {dailyReady ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void claimDailyReward()}
                className="inline-flex animate-pulse items-center gap-1 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-3 py-1.5 text-xs font-black text-slate-950 shadow"
              >
                <Gift className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Regalo Diario</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => void toggleFreePlay()}
              title="Activar o desactivar Modo Libre (sobres y gradeo gratis)"
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                state.profile.freePlayMode
                  ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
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
              className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/15"
            >
              {state.profile.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {activeTab === 'shop' ? <ShopPage /> : null}
        {activeTab === 'binder' ? <BinderPage /> : null}
        {activeTab === 'grading' ? <GradingPage /> : null}
        {activeTab === 'profile' ? <ProfilePage /> : null}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-slate-950/95 px-2 pt-2 backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`relative flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                activeTab === id ? 'bg-indigo-500/25 text-amber-300' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
              {id === 'profile' && unclaimedMissions > 0 ? (
                <span className="absolute top-1.5 right-4 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-slate-950">
                  {unclaimedMissions}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </nav>

      {/* Toast Notification */}
      {toast ? (
        <div
          role="status"
          className={`fixed top-18 right-4 left-4 z-50 mx-auto max-w-md rounded-2xl border px-4 py-3 text-center text-xs font-extrabold shadow-2xl sm:left-auto ${
            toast.tone === 'error'
              ? 'border-rose-400/50 bg-rose-950/95 text-rose-100'
              : toast.tone === 'success'
                ? 'border-emerald-400/50 bg-emerald-950/95 text-emerald-100'
                : 'border-indigo-400/50 bg-slate-900/95 text-slate-100'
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
