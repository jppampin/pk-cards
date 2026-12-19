import { useMemo } from 'react';
import { AlertTriangle, Coins, Lock, TrendingUp } from 'lucide-react';
import type { GradingServiceTier, OwnedCard } from '@domain/models/collection';
import { buildGradingValueProjection } from '@domain/services/gradingEngine';

interface GradingValueEstimatorProps {
  readonly card: OwnedCard;
  readonly serviceTier: GradingServiceTier;
  readonly freePlayMode: boolean;
}

function formatGradeShort(overallGrade: number, isPristine: boolean): string {
  if (overallGrade === 10 && isPristine) return '10 Pristine';
  if (overallGrade === 10) return '10 Gem Mint';
  return `Nota ${overallGrade}`;
}

export function GradingValueEstimator({
  card,
  serviceTier,
  freePlayMode,
}: GradingValueEstimatorProps) {
  const projection = useMemo(
    () => buildGradingValueProjection(card, serviceTier, freePlayMode),
    [card, serviceTier, freePlayMode],
  );

  const defectCount = card.condition?.defects.length ?? 0;

  return (
    <div className="space-y-3 rounded-2xl border border-indigo-400/25 bg-slate-950/80 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-cyan-200">
          <TrendingUp className="h-3.5 w-3.5 text-cyan-300" />
          4. Estimador de valor por calificación
        </p>
        <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-black text-indigo-200 ring-1 ring-indigo-400/35">
          Rango: {projection.minPossibleGrade}–{projection.maxPossibleGrade}
          {projection.canBePristine ? ' (Pristine posible)' : ''}
        </span>
      </div>

      {/* Key metrics summary */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
          <p className="text-[9px] font-bold text-slate-400 uppercase">Sin gradear</p>
          <p className="text-xs font-black text-white">${projection.currentValueUsd.toFixed(2)}</p>
          <p className="text-[10px] font-bold text-slate-400">
            {projection.currentSellCoins} mon.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
          <p className="text-[9px] font-bold text-slate-400 uppercase">Valor esperado</p>
          <p className="text-xs font-black text-emerald-300">
            ${projection.expectedValueUsd.toFixed(2)}
          </p>
          <p
            className={`text-[10px] font-black ${
              projection.expectedNetCoins >= 0 ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {projection.expectedNetCoins >= 0 ? '+' : ''}
            {projection.expectedNetCoins} netas
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
          <p className="text-[9px] font-bold text-slate-400 uppercase">Equilibrio</p>
          <p className="text-xs font-black text-amber-300">
            {projection.breakEvenGrade !== null ? `Nota ≥ ${projection.breakEvenGrade}` : 'No cubre'}
          </p>
          <p className="text-[10px] font-bold text-slate-400">
            Costo: {projection.gradingCostCoins === 0 ? 'Gratis' : `${projection.gradingCostCoins}`}
          </p>
        </div>
      </div>

      {!projection.canBePristine && defectCount > 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>
            Detectadas {defectCount} falla(s): <strong>Pristine 10</strong> queda bloqueado y el
            techo estimado es <strong>Nota {projection.maxPossibleGrade}</strong>.
          </span>
        </div>
      ) : null}

      {/* Grade-by-grade projection table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[11px]">
          <thead>
            <tr className="border-b border-white/10 text-[9px] font-black text-slate-400 uppercase">
              <th className="py-1.5 pr-2">Nota</th>
              <th className="py-1.5 pr-2 text-right">Prob.</th>
              <th className="py-1.5 pr-2 text-right">USD</th>
              <th className="py-1.5 pr-2 text-right">Venta</th>
              <th className="py-1.5 text-right">Neto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {projection.rows.map((row) => {
              const rowKey = `${row.overallGrade}-${row.isPristine ? 'p' : 's'}`;
              const netPositive = row.netGainCoins >= 0;
              return (
                <tr
                  key={rowKey}
                  className={row.achievable ? 'text-slate-100' : 'text-slate-500 opacity-55'}
                >
                  <td className="py-1.5 pr-2 font-bold whitespace-nowrap">
                    <span
                      className={
                        row.isPristine
                          ? 'text-amber-300'
                          : row.overallGrade === 10
                            ? 'text-cyan-200'
                            : ''
                      }
                    >
                      {formatGradeShort(row.overallGrade, row.isPristine)}
                    </span>
                    <span className="ml-1 text-[10px] font-semibold text-slate-400">
                      ×{row.multiplier}
                    </span>
                  </td>
                  <td className="py-1.5 pr-2 text-right font-bold whitespace-nowrap">
                    {row.achievable ? (
                      `${row.probabilityPct.toFixed(1)}%`
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500">
                        <Lock className="h-2.5 w-2.5" />
                        Bloq.
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 pr-2 text-right font-extrabold whitespace-nowrap text-emerald-300">
                    ${row.estimatedValueUsd.toFixed(2)}
                  </td>
                  <td className="py-1.5 pr-2 text-right font-bold whitespace-nowrap text-amber-200">
                    <span className="inline-flex items-center justify-end gap-0.5">
                      <Coins className="h-2.5 w-2.5 text-amber-300" />
                      {row.estimatedSellCoins}
                    </span>
                  </td>
                  <td
                    className={`py-1.5 text-right font-black whitespace-nowrap ${
                      !row.achievable
                        ? 'text-slate-500'
                        : netPositive
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {row.netGainCoins >= 0 ? `+${row.netGainCoins}` : row.netGainCoins}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
