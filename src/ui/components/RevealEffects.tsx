import type { RarityTier } from '@domain/models/card';

interface RevealEffectsProps {
  readonly rarity: RarityTier;
  readonly isSlab?: boolean;
  readonly layer?: 'back' | 'front';
}

const PALETTES: Record<
  RarityTier,
  {
    screenTint: string;
    aura: string;
    showAura: boolean;
  }
> = {
  common: {
    screenTint: 'rgba(255,255,255,0.42)',
    aura: 'rgba(226,232,240,0.2)',
    showAura: false,
  },
  uncommon: {
    screenTint: 'rgba(167,243,208,0.46)',
    aura: 'rgba(52,211,153,0.24)',
    showAura: true,
  },
  rare: {
    screenTint: 'rgba(125,211,252,0.52)',
    aura: 'rgba(56,189,248,0.28)',
    showAura: true,
  },
  holo_rare: {
    screenTint: 'rgba(196,181,253,0.6)',
    aura: 'rgba(129,140,248,0.34)',
    showAura: true,
  },
  ultra_rare: {
    screenTint: 'rgba(249,168,212,0.68)',
    aura: 'rgba(244,114,182,0.38)',
    showAura: true,
  },
  secret_rare: {
    screenTint: 'rgba(254,240,138,0.78)',
    aura: 'rgba(253,224,71,0.42)',
    showAura: true,
  },
};

/**
 * Lightweight GPU-composited rarity aura & climax flash veil.
 * Particle bursts and god-rays are owned by CinematicCanvasVfx.
 */
export function RevealEffects({
  rarity,
  isSlab = false,
  layer = 'front',
}: RevealEffectsProps) {
  const effectiveRarity: RarityTier = isSlab ? 'secret_rare' : rarity;
  const palette = PALETTES[effectiveRarity];

  if (layer === 'back') {
    if (!palette.showAura) return null;
    return (
      <div
        aria-hidden="true"
        className="animate-phase-enter pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-visible"
      >
        <div
          className="h-80 w-80 rounded-full opacity-80"
          style={{
            background: `radial-gradient(circle, ${palette.aura} 0%, transparent 72%)`,
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="animate-screen-flash pointer-events-none fixed inset-0 z-30 will-change-[opacity]"
      style={{
        background: `radial-gradient(circle at 50% 48%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.72) 24%, ${palette.screenTint} 60%, transparent 100%)`,
      }}
    />
  );
}
