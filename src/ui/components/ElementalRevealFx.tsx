import type { CardCategory } from '@domain/models/card';

export type ElementKey =
  | 'fire'
  | 'water'
  | 'lightning'
  | 'grass'
  | 'psychic'
  | 'dragon'
  | 'fighting'
  | 'darkness'
  | 'metal'
  | 'cosmic';

export interface ElementTheme {
  readonly key: ElementKey;
  readonly hintText: string;
  readonly primary: string;
  readonly secondary: string;
  readonly glowRgba: string;
  readonly ringClass: string;
}

const ELEMENT_THEMES: Record<ElementKey, ElementTheme> = {
  fire: {
    key: 'fire',
    hintText: '🔥 ¡Llamas ardientes rodean la carta!',
    primary: '#f97316',
    secondary: '#fde047',
    glowRgba: 'rgba(249,115,22,0.88)',
    ringClass: 'ring-4 ring-orange-400 shadow-[0_0_54px_rgba(249,115,22,0.82)]',
  },
  water: {
    key: 'water',
    hintText: '💧 ¡Un remolino de agua envuelve la silueta!',
    primary: '#38bdf8',
    secondary: '#a5f3fc',
    glowRgba: 'rgba(56,189,248,0.88)',
    ringClass: 'ring-4 ring-sky-300 shadow-[0_0_54px_rgba(56,189,248,0.82)]',
  },
  lightning: {
    key: 'lightning',
    hintText: '⚡ ¡Rayos de alto voltaje chisporrotean!',
    primary: '#facc15',
    secondary: '#fef08a',
    glowRgba: 'rgba(250,204,21,0.95)',
    ringClass: 'ring-4 ring-yellow-300 shadow-[0_0_58px_rgba(250,204,21,0.85)]',
  },
  grass: {
    key: 'grass',
    hintText: '🌿 ¡Un torbellino de hojas y energía natural!',
    primary: '#22c55e',
    secondary: '#86efac',
    glowRgba: 'rgba(34,197,94,0.85)',
    ringClass: 'ring-4 ring-emerald-400 shadow-[0_0_50px_rgba(34,197,94,0.8)]',
  },
  psychic: {
    key: 'psychic',
    hintText: '🔮 ¡Ondas psíquicas vibran en el aire!',
    primary: '#d946ef',
    secondary: '#f0abfc',
    glowRgba: 'rgba(217,70,239,0.9)',
    ringClass: 'ring-4 ring-fuchsia-400 shadow-[0_0_54px_rgba(217,70,239,0.82)]',
  },
  dragon: {
    key: 'dragon',
    hintText: '🐉 ¡Energía ancestral de Dragón despertando!',
    primary: '#eab308',
    secondary: '#34d399',
    glowRgba: 'rgba(234,179,8,0.92)',
    ringClass: 'ring-4 ring-amber-300 shadow-[0_0_58px_rgba(234,179,8,0.85)]',
  },
  fighting: {
    key: 'fighting',
    hintText: '🥊 ¡Impacto sísmico sacudiendo la carta!',
    primary: '#ea580c',
    secondary: '#fdba74',
    glowRgba: 'rgba(234,88,12,0.88)',
    ringClass: 'ring-4 ring-orange-500 shadow-[0_0_52px_rgba(234,88,12,0.8)]',
  },
  darkness: {
    key: 'darkness',
    hintText: '🌑 ¡Sombras misteriosas giran a su alrededor!',
    primary: '#8b5cf6',
    secondary: '#f43f5e',
    glowRgba: 'rgba(139,92,246,0.9)',
    ringClass: 'ring-4 ring-violet-400 shadow-[0_0_54px_rgba(139,92,246,0.82)]',
  },
  metal: {
    key: 'metal',
    hintText: '⚙️ ¡Destellos metálicos reflejan la luz!',
    primary: '#94a3b8',
    secondary: '#e2e8f0',
    glowRgba: 'rgba(226,232,240,0.88)',
    ringClass: 'ring-4 ring-slate-200 shadow-[0_0_50px_rgba(226,232,240,0.8)]',
  },
  cosmic: {
    key: 'cosmic',
    hintText: '✨ ¡Energía estelar brillando intensamente!',
    primary: '#818cf8',
    secondary: '#fde047',
    glowRgba: 'rgba(129,140,248,0.88)',
    ringClass: 'ring-4 ring-indigo-300 shadow-[0_0_52px_rgba(129,140,248,0.82)]',
  },
};

export function resolveElementTheme(
  types: readonly string[],
  category?: CardCategory,
): ElementTheme {
  const joined = types.join(' ').toLowerCase();
  if (joined.includes('fuego') || joined.includes('fire')) return ELEMENT_THEMES.fire;
  if (joined.includes('agua') || joined.includes('water')) return ELEMENT_THEMES.water;
  if (
    joined.includes('rayo') ||
    joined.includes('lightning') ||
    joined.includes('eléctr') ||
    joined.includes('electr')
  ) {
    return ELEMENT_THEMES.lightning;
  }
  if (joined.includes('planta') || joined.includes('grass')) return ELEMENT_THEMES.grass;
  if (
    joined.includes('psíqu') ||
    joined.includes('psiqu') ||
    joined.includes('psychic') ||
    joined.includes('hada') ||
    joined.includes('fairy')
  ) {
    return ELEMENT_THEMES.psychic;
  }
  if (joined.includes('dragón') || joined.includes('dragon')) return ELEMENT_THEMES.dragon;
  if (joined.includes('lucha') || joined.includes('fighting')) return ELEMENT_THEMES.fighting;
  if (
    joined.includes('oscuro') ||
    joined.includes('siniestro') ||
    joined.includes('dark')
  ) {
    return ELEMENT_THEMES.darkness;
  }
  if (
    joined.includes('metál') ||
    joined.includes('metal') ||
    joined.includes('acero') ||
    joined.includes('steel')
  ) {
    return ELEMENT_THEMES.metal;
  }
  if (category === 'Energy') return ELEMENT_THEMES.lightning;
  return ELEMENT_THEMES.cosmic;
}

interface ElementalRevealFxProps {
  readonly element: ElementKey;
  readonly stage: 'charging' | 'burst';
}

/**
 * Lightweight GPU-composited elemental ring accents.
 * Particle bursts, vortex trails and lightning bolts are rendered exclusively
 * by CinematicCanvasVfx so DOM overlays never cause paint/drop-shadow jank.
 */
export function ElementalRevealFx({ element, stage }: ElementalRevealFxProps) {
  const theme = ELEMENT_THEMES[element];

  if (stage === 'burst') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
      >
        <div
          className="animate-shockwave absolute h-60 w-60 rounded-full border-4 will-change-transform"
          style={{ borderColor: theme.primary }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-12 z-0 flex items-center justify-center overflow-visible"
    >
      <div
        className="animate-energy-pulse h-80 w-80 rounded-full will-change-transform"
        style={{
          background: `radial-gradient(circle, ${theme.glowRgba} 0%, transparent 68%)`,
        }}
      />
    </div>
  );
}
