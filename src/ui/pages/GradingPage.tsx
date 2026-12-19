import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Coins, ShieldCheck, Sparkles } from 'lucide-react';
import type {
  GradingCompany,
  GradingServiceTier,
  OwnedCard,
} from '@domain/models/collection';
import { GRADING_SERVICE_COSTS } from '@domain/models/shop';
import { computeOwnedCardValueUsd } from '@domain/services/valuationEngine';
import { useGame } from '../context/GameContext';
import { PokemonCardView } from '../components/PokemonCardView';

const COMPANIES: readonly { id: GradingCompany; name: string; tagline: string }[] = [
  { id: 'PKA', name: 'PKA', tagline: 'PokéGrade Authority (Etiqueta Cósmica)' },
  { id: 'PSA', name: 'PSA', tagline: 'Clásica Roja Coleccionista' },
  { id: 'BGS', name: 'BGS', tagline: 'Dorada & Black Label 10 Pristine' },
];

export function GradingPage() {
  const {
    state,
    busy,
    gradeCard,
    notify,
    preselectedGradeCardId,
    clearPreselectedGradeCard,
    setActiveTab,
  } = useGame();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [company, setCompany] = useState<GradingCompany>('PSA');
  const [tier, setTier] = useState<GradingServiceTier>('standard');
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState('');
  const [gradedResult, setGradedResult] = useState<OwnedCard | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const ungradedCards = useMemo(() => {
    if (!state) return [];
    return state.collection
      .filter((c) => c.grade === null)
      .sort((a, b) => computeOwnedCardValueUsd(b) - computeOwnedCardValueUsd(a));
  }, [state]);

  useEffect(() => {
    if (preselectedGradeCardId) {
      setSelectedId(preselectedGradeCardId);
      setGradedResult(null);
      clearPreselectedGradeCard();
    }
  }, [preselectedGradeCardId, clearPreselectedGradeCard]);

  const selectedCard = useMemo(
    () => ungradedCards.find((c) => c.instanceId === selectedId) ?? ungradedCards[0] ?? null,
    [ungradedCards, selectedId],
  );

  if (!state) return null;
  const { freePlayMode } = state.profile;
  const cost = GRADING_SERVICE_COSTS[tier];

  const handleStartGrading = async () => {
    if (!selectedCard || scanning || busy) return;
    if (!freePlayMode && state.profile.coins < cost) {
      notify(
        `Necesitás ${cost} monedas para gradear (tenés ${state.profile.coins}). Probá vender repetidas o activar Modo Libre.`,
        'error',
      );
      return;
    }

    const targetInstanceId = selectedCard.instanceId;
    setGradedResult(null);
    setScanning(true);

    const steps = [
      'Midiendo centrado con láser...',
      'Revisando esquinas y bordes...',
      'Analizando brillo y superficie...',
      'Encapsulando en Slab acrílico...',
    ];

    for (const label of steps) {
      if (!mountedRef.current) return;
      setScanStep(label);
      await new Promise((r) => window.setTimeout(r, 420));
    }

    if (!mountedRef.current) return;
    const result = await gradeCard(targetInstanceId, company, tier);
    if (!mountedRef.current) return;
    setScanning(false);
    setScanStep('');
    if (result) {
      setGradedResult(result);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-cyan-400/25 bg-gradient-to-br from-slate-900 via-cyan-950/50 to-indigo-950 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cyan-300">
          <ShieldCheck className="h-4 w-4" />
          Laboratorio Oficial de Gradeo
        </div>
        <h1 className="mt-1 text-2xl font-black text-white">
          Encapsulá tus cartas en Slabs (Nota 1 a 10)
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300">
          Evaluamos Centrado, Esquinas, Bordes y Superficie. Una nota <strong>Gem Mint 10</strong>{' '}
          multiplica el valor por <strong>×4.5</strong>, y un rarísimo{' '}
          <strong>Pristine 10 Black Label</strong> lo multiplica por <strong>×8</strong>.
        </p>
      </section>

      {gradedResult ? (
        <section className="animate-card-pop flex flex-col items-center gap-5 rounded-3xl border border-amber-400/40 bg-gradient-to-b from-slate-900 to-indigo-950/90 p-6 text-center shadow-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-4 py-1 text-xs font-black text-amber-300">
            <Sparkles className="h-4 w-4" />
            ¡Evaluación Completada! {gradedResult.grade?.label}
          </div>

          <div className="w-64">
            <PokemonCardView card={gradedResult} size="lg" />
          </div>

          {gradedResult.grade ? (
            <div className="grid w-full max-w-md grid-cols-4 gap-2">
              {(
                [
                  ['Centrado', gradedResult.grade.subgrades.centering],
                  ['Esquinas', gradedResult.grade.subgrades.corners],
                  ['Bordes', gradedResult.grade.subgrades.edges],
                  ['Superficie', gradedResult.grade.subgrades.surface],
                ] as const
              ).map(([lbl, val]) => (
                <div key={lbl} className="rounded-xl bg-white/5 p-2.5">
                  <p className="text-[10px] text-slate-400">{lbl}</p>
                  <p className="text-base font-black text-cyan-300">{val.toFixed(1)}</p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setGradedResult(null)}
              className="rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-black text-slate-950"
            >
              Gradear otra carta
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('binder')}
              className="rounded-xl bg-white/10 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/20"
            >
              Ver en mi Álbum
            </button>
          </div>
        </section>
      ) : null}

      {ungradedCards.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-slate-900/50 p-10 text-center">
          <Award className="mx-auto h-12 w-12 text-slate-600" />
          <h2 className="mt-3 text-base font-black text-white">
            No tenés cartas sin gradear por ahora
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Abrí sobres o Mystery Boxes en la Tienda para conseguir nuevas cartas y traerlas al laboratorio.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className="mt-4 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950"
          >
            Ir a la Tienda
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* Selected Card Workbench */}
          <div className="space-y-4 rounded-3xl border border-white/10 bg-slate-900 p-5">
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-300">
              1. Carta seleccionada
            </h2>

            {selectedCard ? (
              <div className="relative mx-auto w-56">
                <PokemonCardView card={selectedCard} size="md" />
                {scanning ? (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl bg-cyan-950/50 backdrop-blur-[1px]">
                    <div className="animate-scan-beam h-1.5 w-full bg-cyan-300 shadow-[0_0_20px_#22d3ee]" />
                    <div className="absolute inset-x-2 bottom-3 rounded-lg bg-slate-950/90 px-2.5 py-1.5 text-center text-[11px] font-bold text-cyan-200">
                      {scanStep}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-300">2. Casa evaluadora (Slab)</p>
              <div className="grid grid-cols-3 gap-2">
                {COMPANIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={scanning}
                    onClick={() => setCompany(c.id)}
                    className={`rounded-xl border px-2 py-2.5 text-xs font-black transition ${
                      company === c.id
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/10 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">
                {COMPANIES.find((c) => c.id === company)?.tagline}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-300">3. Nivel de servicio</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => setTier('standard')}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    tier === 'standard'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-slate-950 text-slate-400'
                  }`}
                >
                  <p className="text-xs font-black">Estándar</p>
                  <p className="text-[10px] text-amber-300">
                    {freePlayMode ? 'GRATIS' : `${GRADING_SERVICE_COSTS.standard} monedas`}
                  </p>
                </button>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => setTier('prestige')}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    tier === 'prestige'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-slate-950 text-slate-400'
                  }`}
                >
                  <p className="text-xs font-black">Prestigio +Cuidado</p>
                  <p className="text-[10px] text-amber-300">
                    {freePlayMode ? 'GRATIS' : `${GRADING_SERVICE_COSTS.prestige} monedas`}
                  </p>
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedCard || scanning || busy}
              onClick={() => void handleStartGrading()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg transition active:scale-95 disabled:opacity-50"
            >
              <Award className="h-5 w-5" />
              {scanning ? (
                'Analizando carta...'
              ) : freePlayMode ? (
                'Gradear Carta (Gratis)'
              ) : (
                <>
                  Gradear por <Coins className="h-4 w-4" /> {cost}
                </>
              )}
            </button>
          </div>

          {/* Ungraded Card Picker */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-white">
                Elegí una carta de tu álbum ({ungradedCards.length} disponibles)
              </h2>
              <span className="text-[11px] text-slate-400">Ordenadas por valor</span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {ungradedCards.slice(0, 40).map((card) => {
                const isSelected = selectedCard?.instanceId === card.instanceId;
                return (
                  <div
                    key={card.instanceId}
                    className={`rounded-2xl p-1.5 transition ${
                      isSelected
                        ? 'bg-cyan-500/25 ring-2 ring-cyan-400'
                        : 'bg-slate-900/60 hover:bg-slate-900'
                    }`}
                  >
                    <PokemonCardView
                      card={card}
                      interactive={false}
                      onClick={() => {
                        setSelectedId(card.instanceId);
                        setGradedResult(null);
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
