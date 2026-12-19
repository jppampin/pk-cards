import { useState } from 'react';
import {
  Coins,
  Gift,
  Infinity as InfinityIcon,
  Library,
  Moon,
  PackageOpen,
  Sparkles,
} from 'lucide-react';
import { MYSTERY_BOX_TIERS } from '@domain/models/shop';
import { BoosterPackArt, MysteryChestArt } from '../components/BoosterPackArt';
import { useGame } from '../context/GameContext';

export function ShopPage() {
  const {
    state,
    sets,
    busy,
    openPack,
    openMysteryBox,
    openCatalogForSet,
    launchAbsolDemo,
  } = useGame();
  const [chosenBoxSetId, setChosenBoxSetId] = useState<string>('');
  const selectedBoxSetId = chosenBoxSetId || sets[0]?.id || '';

  if (!state) return null;
  const { freePlayMode } = state.profile;

  return (
    <div className="space-y-9">
      {/* Playful Welcome Stage */}
      <section className="relative overflow-hidden rounded-[28px] border-2 border-amber-400/35 bg-gradient-to-br from-indigo-900/85 via-slate-900/95 to-fuchsia-950/90 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.55)] sm:p-7">
        <div className="pointer-events-none absolute -top-10 -right-10 h-44 w-44 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3.5 py-1 text-xs font-black text-amber-300 ring-1 ring-amber-400/40">
              <Sparkles className="h-3.5 w-3.5" />
              ¡Hola {state.profile.trainerName}!
            </div>
            <h1 className="font-game mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Elegí un sobre para rasgar o una Mystery Box
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-300">
              Cada sobre trae 10 cartas boca abajo para dar vuelta una por una con destellos
              mágicos. ¡Llená las hojas de tu álbum!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {import.meta.env.DEV ? (
              <button
                type="button"
                onClick={() => void launchAbsolDemo()}
                className="game-btn inline-flex items-center gap-2 rounded-2xl border-rose-900 bg-gradient-to-b from-rose-500 via-fuchsia-600 to-violet-700 px-4 py-2.5 text-xs font-black text-white shadow-[0_0_24px_rgba(244,63,94,0.45)]"
              >
                <Moon className="h-4 w-4 text-rose-100" />
                Demo: Eclipse de Absol
              </button>
            ) : null}
            {freePlayMode ? (
              <div className="inline-flex shrink-0 items-center gap-2 rounded-2xl border-2 border-emerald-400/50 bg-emerald-500/20 px-4 py-2.5 text-xs font-black text-emerald-200 shadow-lg">
                <InfinityIcon className="h-5 w-5" />
                Modo Libre: ¡Todo Gratis!
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 3D Foil Booster Packs Shelf */}
      <section className="space-y-4">
        <div>
          <h2 className="font-game flex items-center gap-2 text-xl font-bold text-white">
            <PackageOpen className="h-6 w-6 text-amber-400" />
            Estantería de Sobres Pokémon
          </h2>
          <p className="text-xs font-semibold text-slate-400">
            Tocá cualquier sobre metalizado para abrirlo y revelar tus cartas en 3D.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sets.map((set) => (
            <div
              key={set.id}
              className="group relative flex flex-col items-center justify-between rounded-[26px] border-2 border-white/10 bg-slate-900/80 px-4 pt-5 pb-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)] transition hover:-translate-y-1 hover:border-amber-300/45"
            >
              <div
                className="pointer-events-none absolute top-10 h-32 w-32 rounded-full opacity-25 blur-3xl transition group-hover:opacity-50"
                style={{ backgroundColor: set.accentColor }}
              />

              {/* Physical 3D Foil Booster Pack */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => !busy && void openPack(set.id)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !busy) {
                    e.preventDefault();
                    void openPack(set.id);
                  }
                }}
                className="cursor-pointer transition duration-300 group-hover:scale-105 group-hover:-rotate-1"
              >
                <BoosterPackArt
                  title={set.name}
                  subtitle={`${set.totalCards} CARTAS`}
                  accentColor={set.accentColor}
                  badgeText={set.source === 'embedded' ? 'EMBEBIDA' : 'OFFLINE LOCAL'}
                />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void openPack(set.id)}
                className="game-btn font-game mt-4 flex w-full items-center justify-between rounded-2xl border-amber-700 bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg disabled:opacity-50"
              >
                <span>{busy ? 'Abriendo...' : 'Abrir Sobre'}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/20 px-2.5 py-0.5 text-xs font-black text-slate-950">
                  {freePlayMode ? (
                    'GRATIS'
                  ) : (
                    <>
                      <Coins className="h-3.5 w-3.5" />
                      {set.packPriceCoins}
                    </>
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openCatalogForSet(set.id)}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-extrabold text-slate-300 transition hover:border-indigo-400/40 hover:bg-indigo-500/15 hover:text-white"
              >
                <Library className="h-3.5 w-3.5 text-indigo-300" />
                Ver cartas del set
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Mystery Box Treasure Showcase */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-game flex items-center gap-2 text-xl font-bold text-white">
              <Gift className="h-6 w-6 text-fuchsia-400" />
              Cofres Mystery Box
            </h2>
            <p className="text-xs font-semibold text-slate-400">
              Sobres múltiples + monedas bonus + carta estrella garantizada (¡con chance de Slab!).
            </p>
          </div>

          <label className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/90 px-3 py-2 text-xs text-slate-300">
            <span className="font-extrabold">Expansión:</span>
            <select
              value={selectedBoxSetId}
              onChange={(e) => setChosenBoxSetId(e.target.value)}
              className="rounded-lg bg-slate-950 px-2.5 py-1 text-xs font-black text-amber-300 focus:outline-none"
            >
              {sets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MYSTERY_BOX_TIERS.map((tier) => (
            <div
              key={tier.id}
              className="group relative flex flex-col justify-between rounded-[26px] border-2 border-white/15 bg-slate-900/85 p-4 shadow-xl transition hover:-translate-y-1 hover:border-white/35"
            >
              <div>
                <div className="transition duration-300 group-hover:scale-[1.03]">
                  <MysteryChestArt
                    title={tier.name}
                    badge={tier.badge}
                    accentFrom={tier.accentFrom}
                    accentTo={tier.accentTo}
                  />
                </div>

                <h3 className="font-game mt-3 text-lg font-bold text-white">{tier.name}</h3>
                <p className="mt-0.5 text-xs text-slate-300">{tier.subtitle}</p>

                <ul className="mt-2.5 space-y-1 rounded-xl bg-slate-950/60 p-2.5 text-[11px] font-semibold text-slate-300">
                  <li>✨ {tier.packCount} sobres + 1 carta estrella</li>
                  <li>
                    🏆 {Math.round(tier.preGradedChance * 100)}% chance de Slab ({tier.preGradedMinGrade}–10)
                  </li>
                  <li>
                    🪙 +{tier.bonusCoinsRange[0]}–{tier.bonusCoinsRange[1]} monedas bonus
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void openMysteryBox(tier.id, selectedBoxSetId)}
                className="game-btn font-game mt-4 flex w-full items-center justify-between rounded-2xl border-black/40 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg disabled:opacity-50"
                style={{
                  background: `linear-gradient(180deg, ${tier.accentTo}, ${tier.accentFrom})`,
                }}
              >
                <span>{busy ? 'Abriendo...' : 'Abrir Cofre'}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-black text-white">
                  {freePlayMode ? (
                    'GRATIS'
                  ) : (
                    <>
                      <Coins className="h-3.5 w-3.5" />
                      {tier.priceCoins}
                    </>
                  )}
                </span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
