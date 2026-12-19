import { useEffect, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Coins,
  Copy,
  Download,
  RotateCcw,
  Smartphone,
  Trophy,
  Upload,
  User,
} from 'lucide-react';
import { computeCollectionTotalUsd } from '@domain/services/valuationEngine';
import { useGame } from '../context/GameContext';
import { usePwaInstall } from '../hooks/usePwaInstall';

export function ProfilePage() {
  const {
    state,
    busy,
    claimMission,
    updateTrainerName,
    exportSaveJson,
    importSaveJson,
    resetGame,
    notify,
  } = useGame();

  const [nameInput, setNameInput] = useState(state?.profile.trainerName ?? '');
  const [importText, setImportText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();

  useEffect(() => {
    if (state?.profile.trainerName !== undefined) {
      setNameInput(state.profile.trainerName);
    }
  }, [state?.profile.trainerName]);

  if (!state) return null;
  const { profile, missions, collection } = state;
  const totalValueUsd = computeCollectionTotalUsd(collection);

  const handleDownloadJson = () => {
    const json = exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pokevault-${profile.trainerName.toLowerCase().replace(/\s+/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Archivo de partida descargado.', 'success');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportSaveJson());
      notify('Código de partida copiado al portapapeles.', 'success');
    } catch {
      notify('No se pudo copiar automáticamente. Usá el botón Descargar archivo.', 'info');
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importSaveJson(text);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Trainer Card */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-indigo-950/70 to-slate-900 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-pink-500 text-slate-950 shadow-lg">
              <User className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Carnet de Coleccionista
              </p>
              <h1 className="font-game text-2xl font-bold text-white">{profile.trainerName}</h1>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void updateTrainerName(nameInput);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={nameInput}
              maxLength={32}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Tu nombre..."
              className="w-40 rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              className="game-btn rounded-2xl border-amber-600 bg-amber-400 px-4 py-2 text-xs font-black text-slate-950"
            >
              Guardar
            </button>
          </form>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ['Sobres abiertos', String(profile.stats.packsOpened)],
            ['Cajas abiertas', String(profile.stats.boxesOpened)],
            ['Cartas gradeadas', String(profile.stats.cardsGraded)],
            ['Mejor pull', `$${profile.stats.highestPullValueUsd.toFixed(2)}`],
            ['Valor total', `$${totalValueUsd.toFixed(2)}`],
          ].map(([label, val]) => (
            <div key={label} className="rounded-2xl bg-slate-950/60 p-3">
              <p className="text-[10px] font-bold uppercase text-slate-400">{label}</p>
              <p className="mt-0.5 text-lg font-black text-white">{val}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Missions */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <Trophy className="h-5 w-5 text-amber-400" />
          Misiones & Recompensas
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {missions.map((mission) => {
            const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
            const readyToClaim = mission.progress >= mission.target && !mission.claimed;
            return (
              <div
                key={mission.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 ${
                  readyToClaim
                    ? 'border-amber-400/50 bg-amber-500/10'
                    : 'border-white/10 bg-slate-900'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-white">{mission.title}</h3>
                      <p className="text-xs text-slate-400">{mission.description}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-extrabold text-amber-300">
                      <Coins className="h-3.5 w-3.5" />+{mission.rewardCoins}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-amber-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-300">
                      {mission.progress}/{mission.target}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  {mission.claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Reclamada
                    </span>
                  ) : readyToClaim ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void claimMission(mission.id)}
                      className="game-btn rounded-2xl border-amber-600 bg-amber-400 px-4 py-1.5 text-xs font-black text-slate-950 shadow"
                    >
                      Reclamar +{mission.rewardCoins}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500">
                      En progreso
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Export / Import */}
      <section className="rounded-3xl border border-white/10 bg-slate-900 p-5 sm:p-6">
        <h2 className="text-base font-black text-white">
          Guardar o pasar tu colección entre PC y Android
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Tu colección se guarda automáticamente en este dispositivo. Podés descargar un
          respaldo JSON o cargarlo en otro equipo sin crear cuentas.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-400"
          >
            <Download className="h-4 w-4" />
            Descargar respaldo (.json)
          </button>

          <button
            type="button"
            onClick={() => void handleCopyJson()}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/20"
          >
            <Copy className="h-4 w-4" />
            Copiar código JSON
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500/20 px-4 py-2.5 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/30">
            <Upload className="h-4 w-4" />
            Cargar archivo .json
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-4 space-y-2">
          <textarea
            rows={3}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="O pegá acá un código JSON de partida exportado..."
            className="w-full rounded-xl border border-white/10 bg-slate-950 p-3 font-mono text-[11px] text-slate-200 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
          />
          {importText.trim().length > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const ok = await importSaveJson(importText);
                if (ok) setImportText('');
              }}
              className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-slate-950"
            >
              Importar partida pegada
            </button>
          ) : null}
        </div>
      </section>

      {/* Reset Collection Zone */}
      <section className="rounded-3xl border border-rose-500/25 bg-rose-950/20 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-rose-200">
              Reiniciar colección desde cero
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Borra tus cartas actuales, estadísticas y misiones, y te devuelve 1.000 monedas
              iniciales (conserva tu nombre de entrenadora). Tip: podés descargar un respaldo{' '}
              <code className="text-slate-300">.json</code> arriba antes.
            </p>
          </div>

          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-rose-200">
                ¿Seguro? Se borrarán {collection.length} cartas:
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setConfirmReset(false);
                  await resetGame();
                }}
                className="game-btn rounded-xl border-rose-900 bg-rose-600 px-4 py-2 text-xs font-black text-white disabled:opacity-50"
              >
                Sí, empezar de cero
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="game-btn inline-flex items-center gap-1.5 rounded-2xl border-rose-900 bg-rose-600/80 px-4 py-2.5 text-xs font-black text-white"
            >
              <RotateCcw className="h-4 w-4" />
              Reiniciar colección
            </button>
          )}
        </div>
      </section>

      {/* Install PWA tip */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-400/25 bg-indigo-950/45 p-4 text-xs text-slate-300">
        <div className="flex items-start gap-3">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-indigo-300" />
          <div>
            <p className="font-extrabold text-white">Instalar como App en Android / PC</p>
            {isInstalled ? (
              <p className="mt-0.5 font-bold text-emerald-300">
                ¡Ya estás usando PokéVault instalada como aplicación!
              </p>
            ) : (
              <p className="mt-0.5 text-slate-400">
                Tocá <strong>Instalar App</strong> (o en Chrome el menú <strong>⋮</strong> →{' '}
                <strong>&ldquo;Instalar aplicación&rdquo;</strong>) para jugar a pantalla
                completa e incluso sin internet.
              </p>
            )}
          </div>
        </div>

        {canInstall ? (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="game-btn inline-flex items-center gap-1.5 rounded-2xl border-indigo-800 bg-gradient-to-b from-indigo-400 to-violet-600 px-4 py-2.5 text-xs font-black text-white shadow-lg"
          >
            <Download className="h-4 w-4" />
            Instalar App ahora
          </button>
        ) : null}
      </section>
    </div>
  );
}
