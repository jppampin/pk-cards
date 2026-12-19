import { useState } from 'react';
import { Coins, Gift, Infinity as InfinityIcon, PackageOpen, Sparkles, Wifi, WifiOff } from 'lucide-react';
import { MYSTERY_BOX_TIERS } from '@domain/models/shop';
import { useGame } from '../context/GameContext';

export function ShopPage() {
  const { state, sets, busy, openPack, openMysteryBox } = useGame();
  const [chosenBoxSetId, setChosenBoxSetId] = useState<string>('');
  const selectedBoxSetId = chosenBoxSetId || sets[0]?.id || '';

  if (!state) return null;
  const { freePlayMode } = state.profile;

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-400/25 bg-gradient-to-br from-indigo-950 via-slate-900 to-fuchsia-950 p-5 sm:p-7">
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              ¡Hola {state.profile.trainerName}!
            </div>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Tienda de Sobres & Mystery Boxes
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-300">
              Elegí una expansión de Pokémon para abrir sobres con 10 cartas o probá tu suerte
              con una Mystery Box cargada de hits y Slabs gradeados.
            </p>
          </div>
          {freePlayMode ? (
            <div className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-extrabold text-emerald-200">
              <InfinityIcon className="h-5 w-5" />
              Modo Libre Activo: ¡Todo Gratis!
            </div>
          ) : null}
        </div>
      </section>

      {/* Booster Packs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-white">
              <PackageOpen className="h-5 w-5 text-amber-400" />
              Sobres de Expansión (10 cartas)
            </h2>
            <p className="text-xs text-slate-400">
              Cada sobre incluye 1 Reverse Holo y 1 carta Rara, Holo, Ultra Rara o Secreta.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((set) => (
            <div
              key={set.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-slate-900/90 p-5 shadow-lg transition hover:border-white/25"
            >
              <div
                className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-25 blur-2xl transition group-hover:opacity-45"
                style={{ backgroundColor: set.accentColor }}
              />

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: `${set.accentColor}40`, border: `1px solid ${set.accentColor}80` }}
                  >
                    {set.source === 'embedded' ? (
                      <>
                        <WifiOff className="h-3 w-3" />
                        Offline Listo
                      </>
                    ) : (
                      <>
                        <Wifi className="h-3 w-3" />
                        TCGdex ES
                      </>
                    )}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    {set.totalCards} cartas
                  </span>
                </div>

                <h3 className="mt-3 text-base font-black text-white">{set.name}</h3>
                {set.releaseDate ? (
                  <p className="mt-0.5 text-xs text-slate-400">
                    Lanzamiento: {set.releaseDate.slice(0, 4)}
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void openPack(set.id)}
                className="mt-5 flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-black text-slate-950 shadow-md transition active:scale-95 disabled:opacity-50"
                style={{
                  background: `linear-gradient(135deg, ${set.accentColor}, #fde047)`,
                }}
              >
                <span>{busy ? 'Abriendo...' : 'Abrir Sobre'}</span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-950/20 px-2.5 py-0.5 text-xs font-extrabold text-slate-950">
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
            </div>
          ))}
        </div>
      </section>

      {/* Mystery Boxes */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-white">
              <Gift className="h-5 w-5 text-fuchsia-400" />
              Cajas Mystery Box
            </h2>
            <p className="text-xs text-slate-400">
              Traen múltiples sobres, monedas sorpresa y una carta destacada garantizada (¡con chance de Slab!).
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-semibold">Expansión de la caja:</span>
            <select
              value={selectedBoxSetId}
              onChange={(e) => setChosenBoxSetId(e.target.value)}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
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
              className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-slate-900 p-5 shadow-xl"
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
                style={{
                  background: `linear-gradient(90deg, ${tier.accentFrom}, ${tier.accentTo})`,
                }}
              />

              <div>
                <span
                  className="inline-block rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-950"
                  style={{
                    background: `linear-gradient(135deg, ${tier.accentFrom}, ${tier.accentTo})`,
                  }}
                >
                  {tier.badge}
                </span>
                <h3 className="mt-3 text-base font-black text-white">{tier.name}</h3>
                <p className="mt-1 text-xs text-slate-300">{tier.subtitle}</p>

                <ul className="mt-3 space-y-1 text-[11px] text-slate-400">
                  <li>• {tier.packCount} sobres ({tier.packCount * 10} cartas) + 1 carta estrella</li>
                  <li>
                    • Chance de Slab gradeado: {Math.round(tier.preGradedChance * 100)}% (nota{' '}
                    {tier.preGradedMinGrade}–10)
                  </li>
                  <li>
                    • Bonus: +{tier.bonusCoinsRange[0]} a +{tier.bonusCoinsRange[1]} monedas
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void openMysteryBox(tier.id, selectedBoxSetId)}
                className="mt-5 flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-black text-slate-950 shadow-md transition active:scale-95 disabled:opacity-50"
                style={{
                  background: `linear-gradient(135deg, ${tier.accentFrom}, ${tier.accentTo})`,
                }}
              >
                <span>{busy ? 'Abriendo...' : 'Abrir Caja'}</span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-black/20 px-2.5 py-0.5 text-xs font-extrabold text-white">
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
