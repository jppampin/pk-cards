import type { CSSProperties } from 'react';
import type { RarityTier } from '@domain/models/card';

interface RevealEffectsProps {
  readonly rarity: RarityTier;
  readonly isSlab?: boolean;
  readonly layer?: 'back' | 'front';
}

interface SparkSpec {
  readonly tx: string;
  readonly ty: string;
  readonly delay: string;
  readonly size: number;
}

const SPARKS: readonly SparkSpec[] = [
  { tx: '-150px', ty: '-145px', delay: '0ms', size: 22 },
  { tx: '155px', ty: '-140px', delay: '30ms', size: 24 },
  { tx: '-175px', ty: '12px', delay: '50ms', size: 18 },
  { tx: '175px', ty: '18px', delay: '20ms', size: 20 },
  { tx: '-140px', ty: '155px', delay: '70ms', size: 22 },
  { tx: '145px', ty: '150px', delay: '45ms', size: 21 },
  { tx: '0px', ty: '-185px', delay: '15ms', size: 26 },
  { tx: '0px', ty: '185px', delay: '65ms', size: 20 },
  { tx: '-100px', ty: '-175px', delay: '85ms', size: 16 },
  { tx: '100px', ty: '-175px', delay: '40ms', size: 16 },
  { tx: '-105px', ty: '170px', delay: '95ms', size: 16 },
  { tx: '110px', ty: '165px', delay: '75ms', size: 18 },
  { tx: '-190px', ty: '-70px', delay: '55ms', size: 15 },
  { tx: '190px', ty: '-70px', delay: '60ms', size: 15 },
  { tx: '-180px', ty: '85px', delay: '80ms', size: 16 },
  { tx: '180px', ty: '85px', delay: '35ms', size: 16 },
];

const PALETTES: Record<
  RarityTier,
  {
    flash: string;
    screenTint: string;
    ring: string;
    ray: string;
    star: string;
    sparkCount: number;
    showRays: boolean;
  }
> = {
  common: {
    flash: 'rgba(224,242,254,0.9)',
    screenTint: 'rgba(255,255,255,0.45)',
    ring: 'rgba(186,230,253,0.9)',
    ray: 'rgba(226,232,240,0.22)',
    star: '#e0f2fe',
    sparkCount: 10,
    showRays: false,
  },
  uncommon: {
    flash: 'rgba(110,231,183,0.95)',
    screenTint: 'rgba(167,243,208,0.5)',
    ring: 'rgba(52,211,153,0.95)',
    ray: 'rgba(52,211,153,0.28)',
    star: '#6ee7b7',
    sparkCount: 12,
    showRays: true,
  },
  rare: {
    flash: 'rgba(56,189,248,0.98)',
    screenTint: 'rgba(125,211,252,0.58)',
    ring: 'rgba(56,189,248,1)',
    ray: 'rgba(56,189,248,0.36)',
    star: '#7dd3fc',
    sparkCount: 14,
    showRays: true,
  },
  holo_rare: {
    flash: 'rgba(167,139,250,1)',
    screenTint: 'rgba(196,181,253,0.68)',
    ring: 'rgba(192,132,252,1)',
    ray: 'rgba(129,140,248,0.45)',
    star: '#ddd6fe',
    sparkCount: 16,
    showRays: true,
  },
  ultra_rare: {
    flash: 'rgba(244,114,182,1)',
    screenTint: 'rgba(249,168,212,0.78)',
    ring: 'rgba(232,121,249,1)',
    ray: 'rgba(244,114,182,0.52)',
    star: '#f472b6',
    sparkCount: 16,
    showRays: true,
  },
  secret_rare: {
    flash: 'rgba(253,224,71,1)',
    screenTint: 'rgba(254,240,138,0.88)',
    ring: 'rgba(251,191,36,1)',
    ray: 'rgba(253,224,71,0.58)',
    star: '#fde047',
    sparkCount: 16,
    showRays: true,
  },
};

export function RevealEffects({
  rarity,
  isSlab = false,
  layer = 'front',
}: RevealEffectsProps) {
  const effectiveRarity: RarityTier = isSlab ? 'secret_rare' : rarity;
  const palette = PALETTES[effectiveRarity];
  const activeSparks = SPARKS.slice(0, palette.sparkCount);

  if (layer === 'back') {
    if (!palette.showRays) return null;
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-visible"
      >
        <div
          className="animate-spin-rays absolute h-[420px] w-[420px] rounded-full opacity-90"
          style={{
            background: `repeating-conic-gradient(from 0deg, ${palette.ray} 0deg 14deg, transparent 14deg 30deg)`,
            maskImage: 'radial-gradient(circle, black 18%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(circle, black 18%, transparent 72%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
    >
      {/* Blinding full-viewport climax whiteout BEFORE & AS the Pokémon emerges */}
      <div
        className="animate-screen-flash fixed inset-0 z-30"
        style={{
          background: `radial-gradient(circle at 50% 48%, #ffffff 0%, #ffffff 22%, ${palette.screenTint} 58%, rgba(255,255,255,0.28) 100%)`,
        }}
      />

      {/* Intense central explosion core */}
      <div
        className="animate-reveal-flash absolute h-96 w-96 rounded-full blur-2xl"
        style={{
          background: `radial-gradient(circle, #ffffff 0%, #ffffff 30%, ${palette.flash} 56%, transparent 78%)`,
        }}
      />

      {/* Triple shockwave rings */}
      <div
        className="animate-shockwave absolute h-52 w-52 rounded-full border-[6px] shadow-[0_0_30px_rgba(255,255,255,0.95)]"
        style={{ borderColor: '#ffffff' }}
      />
      <div
        className="animate-shockwave absolute h-64 w-64 rounded-full border-4"
        style={{ borderColor: palette.ring, animationDelay: '75ms' }}
      />
      <div
        className="animate-shockwave absolute h-72 w-72 rounded-full border-2"
        style={{ borderColor: '#ffffff', animationDelay: '150ms' }}
      />

      {/* Bursting bright 4-point stars */}
      {activeSparks.map((spark, idx) => {
        const style = {
          '--tx': spark.tx,
          '--ty': spark.ty,
          '--delay': spark.delay,
          width: `${spark.size}px`,
          height: `${spark.size}px`,
        } as CSSProperties;

        return (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            style={style}
            className="animate-star-burst absolute top-1/2 left-1/2 drop-shadow-[0_0_12px_rgba(255,255,255,0.95)]"
          >
            <path
              d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
              fill={idx % 2 === 0 ? '#ffffff' : palette.star}
            />
          </svg>
        );
      })}
    </div>
  );
}
