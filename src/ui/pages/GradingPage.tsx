import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Coins, Share2, ShieldCheck, Sparkles, ZoomIn } from 'lucide-react';
import type {
  GradingCompany,
  GradingServiceTier,
  OwnedCard,
} from '@domain/models/collection';
import { GRADING_SERVICE_COSTS } from '@domain/models/shop';
import { computeOwnedCardValueUsd } from '@domain/services/valuationEngine';
import { CardShareModal } from '../components/CardShareModal';
import { CardZoomModal } from '../components/CardZoomModal';
import { GradingValueEstimator } from '../components/GradingValueEstimator';
import { PokemonCardView } from '../components/PokemonCardView';
import { RevealEffects } from '../components/RevealEffects';
import { useGame } from '../context/GameContext';

const COMPANIES: readonly { id: GradingCompany; name: string; tagline: string }[] = [
  { id: 'PKA', name: 'PKA', tagline: 'PokéGrade Authority (Etiqueta Cósmica)' },
  { id: 'PSA', name: 'PSA', tagline: 'Clásica Roja Coleccionista' },
  { id: 'BGS', name: 'BGS', tagline: 'Dorada & Black Label 10 Pristine' },
];

const SCAN_STAGES = [
  { key: 'Centrado', text: 'Midiendo centrado con láser...' },
  { key: 'Esquinas', text: 'Revisando las 4 esquinas...' },
  { key: 'Bordes', text: 'Analizando bordes y corte...' },
  { key: 'Superficie', text: 'Sellando Slab acrílico...' },
] as const;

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
  const [scanStageIdx, setScanStageIdx] = useState(0);
  const [gradedResult, setGradedResult] = useState<OwnedCard | null>(null);
  const [inspectingCard, setInspectingCard] = useState<OwnedCard | null>(null);
  const [sharingCard, setSharingCard] = useState<OwnedCard | null>(null);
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

    for (let i = 0; i < SCAN_STAGES.length; i += 1) {
      if (!mountedRef.current) return;
      setScanStageIdx(i);
      await new Promise((r) => window.setTimeout(r, 420));
    }

    if (!mountedRef.current) return;
    const result = await gradeCard(targetInstanceId, company, tier);
    if (!mountedRef.current) return;
    setScanning(false);
    if (result) {
      setGradedResult(result);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border-2 border-cyan-400/30 bg-gradient-to-br from-slate-900 via-cyan-950/60 to-indigo-950 p-5 shadow-xl sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/20 px-3 py-1 text-xs font-black uppercase tracking-wider text-cyan-200 ring-1 ring-cyan-400/40">
          <ShieldCheck className="h-4 w-4" />
          PokéLab — Máquina de Gradeo
        </div>
        <h1 className="font-game mt-2 text-2xl font-bold text-white">
          Encapsulá tus cartas en Slabs (Nota 1 a 10)
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300">
          Nuestro escáner evalúa Centrado, Esquinas, Bordes y Superficie. Una nota{' '}
          <strong>Gem Mint 10</strong> multiplica el valor por <strong>×4.5</strong>, y un{' '}
          <strong>Pristine 10 Black Label</strong> lo multiplica por <strong>×8</strong>.
        </p>
      </section>

      {gradedResult ? (
        <section className="animate-card-pop relative flex flex-col items-center gap-5 overflow-hidden rounded-[28px] border-2 border-amber-400/50 bg-gradient-to-b from-slate-900 to-indigo-950 p-6 text-center shadow-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/25 px-4 py-1 text-xs font-black text-amber-300 ring-1 ring-amber-400/50">
            <Sparkles className="h-4 w-4" />
            ¡Slab Certificado! {gradedResult.grade?.label}
          </div>

          <div className="relative flex items-center justify-center py-2">
            <RevealEffects
              key={`slab-back-${gradedResult.instanceId}`}
              rarity={gradedResult.snapshot.rarityTier}
              isSlab
              layer="back"
            />
            <div className="animate-card-reveal-pop relative z-10 w-64">
              <PokemonCardView card={gradedResult} size="lg" />
            </div>
            <RevealEffects
              key={`slab-front-${gradedResult.instanceId}`}
              rarity={gradedResult.snapshot.rarityTier}
              isSlab
              layer="front"
            />
          </div>

          {gradedResult.grade ? (
            <div className="relative z-10 grid w-full max-w-md grid-cols-4 gap-2">
              {(
                [
                  ['Centrado', gradedResult.grade.subgrades.centering],
                  ['Esquinas', gradedResult.grade.subgrades.corners],
                  ['Bordes', gradedResult.grade.subgrades.edges],
                  ['Superficie', gradedResult.grade.subgrades.surface],
                ] as const
              ).map(([lbl, val]) => (
                <div key={lbl} className="rounded-2xl bg-white/10 p-2.5 ring-1 ring-white/10">
                  <p className="text-[10px] font-bold text-slate-300">{lbl}</p>
                  <p className="font-game text-lg font-bold text-cyan-300">
                    {val.toFixed(1)}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="relative z-10 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setSharingCard(gradedResult)}
              className="game-btn inline-flex items-center gap-1.5 rounded-2xl border-emerald-700 bg-gradient-to-b from-emerald-400 to-teal-600 px-5 py-2.5 text-xs font-black text-slate-950"
            >
              <Share2 className="h-4 w-4" />
              Compartir Slab
            </button>
            <button
              type="button"
              onClick={() => setGradedResult(null)}
              className="game-btn rounded-2xl border-cyan-700 bg-gradient-to-b from-cyan-300 to-cyan-500 px-5 py-2.5 text-xs font-black text-slate-950"
            >
              Gradear otra carta
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('binder')}
              className="game-btn rounded-2xl border-indigo-800 bg-indigo-600 px-5 py-2.5 text-xs font-black text-white"
            >
              Ver en mi Álbum
            </button>
          </div>
        </section>
      ) : null}

      {ungradedCards.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-white/15 bg-slate-900/55 p-10 text-center">
          <Award className="mx-auto h-12 w-12 text-slate-500" />
          <h2 className="font-game mt-3 text-lg font-bold text-white">
            No tenés cartas sin gradear por ahora
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Abrí sobres o Mystery Boxes en la Tienda para conseguir nuevas cartas y traerlas al laboratorio.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className="game-btn mt-4 rounded-2xl border-amber-600 bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950"
          >
            Ir a la Tienda
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          {/* PokéLab Scanner Chamber */}
          <div className="space-y-4 rounded-[26px] border-2 border-cyan-400/25 bg-slate-900/90 p-5 shadow-xl">
            <h2 className="font-game text-base font-bold text-cyan-200">
              1. Cabina de Escaneo
            </h2>

            {selectedCard ? (
              <div className="flex flex-col items-center gap-2.5">
                <div className="relative mx-auto w-56">
                  <PokemonCardView
                    card={selectedCard}
                    size="md"
                    onClick={() => !scanning && setInspectingCard(selectedCard)}
                  />
                  {scanning ? (
                    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl border-2 border-cyan-300 bg-cyan-950/60 backdrop-blur-[1px]">
                      <div className="animate-scan-beam h-1.5 w-full bg-cyan-300 shadow-[0_0_24px_#22d3ee]" />
                      <div className="absolute inset-x-2 bottom-2.5 space-y-1.5 rounded-xl bg-slate-950/90 p-2.5 text-center">
                        <p className="text-[11px] font-black text-cyan-200">
                          {SCAN_STAGES[scanStageIdx]?.text}
                        </p>
                        <div className="grid grid-cols-4 gap-1">
                          {SCAN_STAGES.map((stage, idx) => (
                            <div key={stage.key} className="space-y-0.5">
                              <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    idx <= scanStageIdx ? 'w-full bg-cyan-400' : 'w-0'
                                  }`}
                                />
                              </div>
                              <span className="block text-[8px] font-bold text-slate-400">
                                {stage.key}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => setInspectingCard(selectedCard)}
                  className="game-btn inline-flex items-center gap-1.5 rounded-xl border-slate-950 bg-slate-800 px-3.5 py-2 text-xs font-black text-cyan-200 disabled:opacity-40"
                >
                  <ZoomIn className="h-4 w-4" />
                  Inspeccionar con Lupa antes de gradear
                </button>
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-slate-300">2. Casa evaluadora (Slab)</p>
              <div className="grid grid-cols-3 gap-2">
                {COMPANIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={scanning}
                    onClick={() => setCompany(c.id)}
                    className={`rounded-2xl border-2 px-2 py-2.5 text-xs font-black transition ${
                      company === c.id
                        ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200 shadow'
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
              <p className="text-xs font-extrabold text-slate-300">3. Nivel de servicio</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => setTier('standard')}
                  className={`rounded-2xl border-2 p-2.5 text-left transition ${
                    tier === 'standard'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-slate-950 text-slate-400'
                  }`}
                >
                  <p className="text-xs font-black">Estándar</p>
                  <p className="text-[10px] font-bold text-amber-300">
                    {freePlayMode ? 'GRATIS' : `${GRADING_SERVICE_COSTS.standard} monedas`}
                  </p>
                </button>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => setTier('prestige')}
                  className={`rounded-2xl border-2 p-2.5 text-left transition ${
                    tier === 'prestige'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-slate-950 text-slate-400'
                  }`}
                >
                  <p className="text-xs font-black">Prestigio +Cuidado</p>
                  <p className="text-[10px] font-bold text-amber-300">
                    {freePlayMode ? 'GRATIS' : `${GRADING_SERVICE_COSTS.prestige} monedas`}
                  </p>
                </button>
              </div>
            </div>

            {selectedCard ? (
              <GradingValueEstimator
                card={selectedCard}
                serviceTier={tier}
                freePlayMode={freePlayMode}
              />
            ) : null}

            <button
              type="button"
              disabled={!selectedCard || scanning || busy}
              onClick={() => void handleStartGrading()}
              className="game-btn font-game flex w-full items-center justify-center gap-2 rounded-2xl border-indigo-700 bg-gradient-to-b from-cyan-300 to-indigo-500 px-5 py-3.5 text-base font-bold text-slate-950 shadow-xl disabled:opacity-50"
            >
              <Award className="h-5 w-5" />
              {scanning ? (
                'Escaneando...'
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
              <h2 className="font-game text-base font-bold text-white">
                Elegí una carta ({ungradedCards.length} disponibles)
              </h2>
              <span className="text-[11px] font-bold text-slate-400">
                Ordenadas por mayor valor
              </span>
            </div>

            <div
              className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 ${
                scanning ? 'pointer-events-none opacity-55' : ''
              }`}
            >
              {ungradedCards.slice(0, 40).map((card) => {
                const isSelected = selectedCard?.instanceId === card.instanceId;
                return (
                  <div
                    key={card.instanceId}
                    className={`rounded-2xl p-1.5 transition ${
                      isSelected
                        ? 'bg-cyan-500/25 ring-2 ring-cyan-400'
                        : 'bg-slate-900/65 hover:bg-slate-900'
                    }`}
                  >
                    <PokemonCardView
                      card={card}
                      interactive={false}
                      onClick={() => {
                        if (scanning) return;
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

      {inspectingCard ? (
        <CardZoomModal card={inspectingCard} onClose={() => setInspectingCard(null)} />
      ) : null}

      {sharingCard ? (
        <CardShareModal
          card={sharingCard}
          trainerName={state.profile.trainerName}
          onClose={() => setSharingCard(null)}
          onNotify={notify}
        />
      ) : null}
    </div>
  );
}
