import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import {
  FINISH_LABELS_ES,
  RARITY_LABELS_ES,
  type CardDefinition,
  type RarityTier,
} from '@domain/models/card';
import type { CardCondition, CardDefect, OwnedCard } from '@domain/models/collection';
import { computeOwnedCardValueUsd } from '@domain/services/valuationEngine';

interface PokemonCardViewProps {
  readonly card: OwnedCard;
  readonly interactive?: boolean;
  readonly showMetaFooter?: boolean;
  readonly highlightDefects?: boolean;
  readonly size?: 'sm' | 'md' | 'lg';
  readonly onClick?: () => void;
}

const TYPE_GRADIENTS: Record<string, string> = {
  Fuego: 'from-orange-500 via-red-600 to-amber-700',
  Fire: 'from-orange-500 via-red-600 to-amber-700',
  Agua: 'from-sky-500 via-blue-600 to-indigo-800',
  Water: 'from-sky-500 via-blue-600 to-indigo-800',
  Planta: 'from-emerald-500 via-green-600 to-teal-800',
  Grass: 'from-emerald-500 via-green-600 to-teal-800',
  Rayo: 'from-yellow-400 via-amber-500 to-orange-600',
  Lightning: 'from-yellow-400 via-amber-500 to-orange-600',
  Psíquico: 'from-fuchsia-500 via-purple-600 to-indigo-900',
  Psychic: 'from-fuchsia-500 via-purple-600 to-indigo-900',
  Dragón: 'from-amber-500 via-yellow-600 to-emerald-800',
  Dragon: 'from-amber-500 via-yellow-600 to-emerald-800',
  Oscuro: 'from-slate-700 via-slate-800 to-zinc-950',
  Darkness: 'from-slate-700 via-slate-800 to-zinc-950',
  Lucha: 'from-amber-700 via-orange-800 to-stone-900',
  Fighting: 'from-amber-700 via-orange-800 to-stone-900',
  Metálico: 'from-slate-400 via-zinc-600 to-slate-800',
  Metal: 'from-slate-400 via-zinc-600 to-slate-800',
};

const RARITY_BADGE_STYLES: Record<RarityTier, string> = {
  common: 'bg-slate-700/90 text-slate-200',
  uncommon: 'bg-emerald-700/90 text-emerald-100',
  rare: 'bg-sky-600/90 text-sky-50',
  holo_rare: 'bg-indigo-600/90 text-indigo-50',
  ultra_rare: 'bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white',
  secret_rare: 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-bold',
};

function resolveCardImageSrc(url: string): string {
  if (!url.startsWith('/cards/')) return url;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${url.slice(1)}`;
}

function FallbackArtwork({ snapshot }: { snapshot: CardDefinition }) {
  const mainType = snapshot.types[0] ?? 'Incolora';
  const gradient = TYPE_GRADIENTS[mainType] ?? 'from-indigo-600 via-slate-700 to-slate-900';

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between bg-gradient-to-br ${gradient} p-3 text-white select-none`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="truncate text-xs font-extrabold drop-shadow">
          {snapshot.name}
        </span>
        {snapshot.hp ? (
          <span className="shrink-0 rounded-full bg-black/35 px-1.5 py-0.5 text-[10px] font-bold">
            {snapshot.hp} PS
          </span>
        ) : null}
      </div>

      <div className="my-auto flex flex-col items-center justify-center rounded-xl border border-white/25 bg-black/20 p-3 backdrop-blur-[2px]">
        <svg viewBox="0 0 100 100" className="h-16 w-16 drop-shadow-md" aria-hidden="true">
          <circle cx="50" cy="50" r="42" fill="#f8fafc" fillOpacity="0.92" />
          <path d="M8 50 A42 42 0 0 1 92 50 Z" fill="#ef4444" fillOpacity="0.9" />
          <rect x="7" y="45" width="86" height="10" fill="#0f172a" />
          <circle cx="50" cy="50" r="14" fill="#0f172a" />
          <circle cx="50" cy="50" r="7" fill="#fde047" />
        </svg>
        <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/85">
          {mainType}
        </span>
      </div>

      <div className="space-y-1 text-[10px]">
        {snapshot.attacks.slice(0, 2).map((atk) => (
          <div
            key={atk.name}
            className="flex items-center justify-between rounded bg-black/25 px-1.5 py-0.5"
          >
            <span className="truncate font-semibold">{atk.name}</span>
            {atk.damage ? <span className="font-bold text-amber-200">{atk.damage}</span> : null}
          </div>
        ))}
        <div className="flex items-center justify-between pt-0.5 text-[9px] text-white/75">
          <span>#{snapshot.localId}</span>
          <span>{RARITY_LABELS_ES[snapshot.rarityTier]}</span>
        </div>
      </div>
    </div>
  );
}

function DefectOverlays({
  condition,
  highlightDefects,
}: {
  condition?: CardCondition;
  highlightDefects: boolean;
}) {
  if (!condition || condition.defects.length === 0) return null;

  const opacityFor = (severity: CardDefect['severity'], base: number) =>
    severity === 'heavy' ? Math.min(1, base * 1.45) : severity === 'moderate' ? base : base * 0.65;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {condition.defects.map((defect, idx) => {
        const key = `${defect.kind}-${idx}`;

        if (defect.kind === 'whitened_corners') {
          const isLeft = defect.position.xPct < 50;
          const isTop = defect.position.yPct < 50;
          const size = defect.severity === 'heavy' ? 28 : defect.severity === 'moderate' ? 20 : 14;
          return (
            <div
              key={key}
              className="absolute"
              style={{
                left: isLeft ? 0 : undefined,
                right: isLeft ? undefined : 0,
                top: isTop ? 0 : undefined,
                bottom: isTop ? undefined : 0,
                width: `${size}px`,
                height: `${size}px`,
                opacity: opacityFor(defect.severity, 0.72),
                background: `radial-gradient(circle at ${isLeft ? '0%' : '100%'} ${isTop ? '0%' : '100%'}, rgba(248,250,252,0.95) 0%, rgba(226,232,240,0.55) 45%, transparent 72%)`,
              }}
            />
          );
        }

        if (defect.kind === 'edge_wear') {
          const isLeft = defect.position.xPct < 50;
          const h = defect.severity === 'heavy' ? 42 : defect.severity === 'moderate' ? 28 : 18;
          return (
            <div
              key={key}
              className="absolute"
              style={{
                left: isLeft ? 0 : undefined,
                right: isLeft ? undefined : 0,
                top: `${Math.max(10, Math.min(72, defect.position.yPct))}%`,
                width: defect.severity === 'heavy' ? '6px' : '4px',
                height: `${h}%`,
                opacity: opacityFor(defect.severity, 0.7),
                background:
                  'linear-gradient(180deg, transparent 0%, rgba(241,245,249,0.95) 25%, rgba(203,213,225,0.85) 75%, transparent 100%)',
              }}
            />
          );
        }

        if (defect.kind === 'surface_scratch') {
          const len = defect.severity === 'heavy' ? 54 : defect.severity === 'moderate' ? 38 : 26;
          return (
            <div
              key={key}
              className="absolute origin-center"
              style={{
                left: `${defect.position.xPct}%`,
                top: `${defect.position.yPct}%`,
                width: `${len}%`,
                height: defect.severity === 'heavy' ? '2px' : '1.25px',
                transform: 'translate(-50%, -50%) rotate(-32deg)',
                opacity: opacityFor(defect.severity, 0.65),
                background:
                  'linear-gradient(90deg, transparent, rgba(255,255,255,0.95), rgba(226,232,240,0.4), transparent)',
                boxShadow: '0 0 3px rgba(15,23,42,0.75)',
              }}
            />
          );
        }

        if (defect.kind === 'print_line') {
          return (
            <div
              key={key}
              className="absolute inset-x-0"
              style={{
                top: `${defect.position.yPct}%`,
                height: defect.severity === 'heavy' ? '2px' : '1px',
                opacity: opacityFor(defect.severity, 0.52),
                background:
                  'linear-gradient(90deg, rgba(255,255,255,0.15), rgba(255,255,255,0.85), rgba(148,163,184,0.45), rgba(255,255,255,0.15))',
              }}
            />
          );
        }

        return null;
      })}

      {highlightDefects
        ? condition.defects.map((defect, idx) => (
            <div
              key={`pin-${defect.kind}-${idx}`}
              className="absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-rose-400 bg-rose-500/20 shadow-[0_0_12px_rgba(251,113,133,0.9)]"
              style={{
                left: `${Math.max(9, Math.min(91, defect.position.xPct))}%`,
                top: `${Math.max(9, Math.min(91, defect.position.yPct))}%`,
              }}
            />
          ))
        : null}
    </div>
  );
}

export function PokemonCardView({
  card,
  interactive = true,
  showMetaFooter = true,
  highlightDefects = false,
  size = 'md',
  onClick,
}: PokemonCardViewProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [card.snapshot.imageUrl]);

  const valueUsd = computeOwnedCardValueUsd(card);
  const isHolo = card.finish !== 'normal';

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - y) * 20;
    const ry = (x - 0.5) * 20;
    cardRef.current.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    cardRef.current.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    cardRef.current.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--opacity', '1');
  };

  const handlePointerLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty('--rx', '0deg');
    cardRef.current.style.setProperty('--ry', '0deg');
    cardRef.current.style.setProperty('--opacity', '0');
  };

  const foilClass =
    card.finish === 'full_art'
      ? 'holo-foil-fullart'
      : card.finish === 'holo'
        ? 'holo-foil'
        : card.finish === 'reverse_holo'
          ? 'holo-foil-reverse'
          : '';

  const slabHeaderStyle = card.grade?.isPristine
    ? 'bg-gradient-to-r from-zinc-950 via-amber-500/30 to-zinc-950 border-amber-400 text-amber-300'
    : card.grade?.company === 'PSA'
      ? 'bg-gradient-to-r from-red-700 to-rose-600 border-red-300/70 text-white'
      : card.grade?.company === 'BGS'
        ? 'bg-gradient-to-r from-amber-500 to-yellow-300 border-yellow-100 text-slate-950'
        : 'bg-gradient-to-r from-indigo-700 via-violet-600 to-fuchsia-600 border-indigo-300/70 text-white';

  const offsetX = card.condition?.centeringOffsetX ?? 0;
  const offsetY = card.condition?.centeringOffsetY ?? 0;
  const hasOffCenter = offsetX !== 0 || offsetY !== 0;

  const cardInner = (
    <div
      className={`relative aspect-[2.5/3.5] w-full overflow-hidden rounded-xl border ${
        card.snapshot.rarityTier === 'secret_rare'
          ? 'border-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.35)]'
          : card.snapshot.rarityTier === 'ultra_rare'
            ? 'border-fuchsia-400/70 shadow-[0_0_20px_rgba(217,70,239,0.28)]'
            : 'border-white/15 shadow-lg'
      } ${hasOffCenter ? 'bg-amber-300/85' : 'bg-slate-900'}`}
    >
      <div
        className="h-full w-full"
        style={
          hasOffCenter
            ? {
                transform: `translate(${(offsetX * 0.45).toFixed(2)}%, ${(offsetY * 0.45).toFixed(2)}%) scale(0.975)`,
              }
            : undefined
        }
      >
        {card.snapshot.imageUrl && !imgFailed ? (
          <img
            src={resolveCardImageSrc(card.snapshot.imageUrl)}
            alt={card.snapshot.name}
            loading="lazy"
            draggable={false}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover select-none"
          />
        ) : (
          <FallbackArtwork snapshot={card.snapshot} />
        )}
      </div>

      {isHolo ? (
        <div className={`pointer-events-none absolute inset-0 ${foilClass}`} />
      ) : null}

      <DefectOverlays condition={card.condition} highlightDefects={highlightDefects} />

      {card.isFavorite ? (
        <span
          aria-label="Favorita"
          className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-rose-400 backdrop-blur"
        >
          <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
        </span>
      ) : null}

      {isHolo ? (
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur">
          <Sparkles className="h-3 w-3" />
          {FINISH_LABELS_ES[card.finish]}
        </span>
      ) : null}
    </div>
  );

  return (
    <div
      className={`holo-perspective group flex flex-col ${
        size === 'lg' ? 'w-full max-w-[300px]' : 'w-full'
      }`}
    >
      <div
        ref={cardRef}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`holo-card relative w-full ${onClick ? 'cursor-pointer' : ''}`}
      >
        {card.grade ? (
          <div className="rounded-2xl border-2 border-slate-300/45 bg-gradient-to-b from-slate-200/20 via-slate-800/45 to-slate-200/15 p-2 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-sm">
            <div
              className={`mb-2 flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${slabHeaderStyle}`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[9px] font-black tracking-wider uppercase opacity-90">
                  <span>{card.grade.company}</span>
                  <span>•</span>
                  <span className="truncate">{card.grade.certNumber}</span>
                </div>
                <div className="truncate text-[10px] font-bold leading-tight">
                  {card.snapshot.name}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-center rounded bg-black/30 px-1.5 py-0.5 leading-none">
                <span className="text-[8px] font-bold uppercase opacity-80">
                  {card.grade.isPristine ? 'PRISTINE' : 'NOTA'}
                </span>
                <span className="text-base font-black">{card.grade.overallGrade}</span>
              </div>
            </div>
            {cardInner}
          </div>
        ) : (
          cardInner
        )}
      </div>

      {showMetaFooter ? (
        <div className="mt-2 flex items-center justify-between gap-1 px-0.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-100">
              {card.snapshot.name}
            </p>
            <span
              className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] ${RARITY_BADGE_STYLES[card.snapshot.rarityTier]}`}
            >
              {RARITY_LABELS_ES[card.snapshot.rarityTier]}
            </span>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-extrabold text-amber-300">
              ${valueUsd.toFixed(2)}
            </p>
            {card.grade ? (
              <p className="text-[10px] font-semibold text-cyan-300">
                ×{card.grade.valueMultiplier} Slab
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
