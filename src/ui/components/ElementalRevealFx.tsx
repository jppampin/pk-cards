import type { CSSProperties } from 'react';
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
    ringClass: 'ring-4 ring-orange-400 shadow-[0_0_65px_rgba(249,115,22,0.92)]',
  },
  water: {
    key: 'water',
    hintText: '💧 ¡Un remolino de agua envuelve la silueta!',
    primary: '#38bdf8',
    secondary: '#a5f3fc',
    glowRgba: 'rgba(56,189,248,0.88)',
    ringClass: 'ring-4 ring-sky-300 shadow-[0_0_65px_rgba(56,189,248,0.9)]',
  },
  lightning: {
    key: 'lightning',
    hintText: '⚡ ¡Rayos de alto voltaje chisporrotean!',
    primary: '#facc15',
    secondary: '#fef08a',
    glowRgba: 'rgba(250,204,21,0.95)',
    ringClass: 'ring-4 ring-yellow-300 shadow-[0_0_70px_rgba(250,204,21,0.95)]',
  },
  grass: {
    key: 'grass',
    hintText: '🌿 ¡Un torbellino de hojas y energía natural!',
    primary: '#22c55e',
    secondary: '#86efac',
    glowRgba: 'rgba(34,197,94,0.85)',
    ringClass: 'ring-4 ring-emerald-400 shadow-[0_0_60px_rgba(34,197,94,0.88)]',
  },
  psychic: {
    key: 'psychic',
    hintText: '🔮 ¡Ondas psíquicas vibran en el aire!',
    primary: '#d946ef',
    secondary: '#f0abfc',
    glowRgba: 'rgba(217,70,239,0.9)',
    ringClass: 'ring-4 ring-fuchsia-400 shadow-[0_0_65px_rgba(217,70,239,0.9)]',
  },
  dragon: {
    key: 'dragon',
    hintText: '🐉 ¡Energía ancestral de Dragón despertando!',
    primary: '#eab308',
    secondary: '#34d399',
    glowRgba: 'rgba(234,179,8,0.92)',
    ringClass: 'ring-4 ring-amber-300 shadow-[0_0_70px_rgba(234,179,8,0.92)]',
  },
  fighting: {
    key: 'fighting',
    hintText: '🥊 ¡Impacto sísmico sacudiendo la carta!',
    primary: '#ea580c',
    secondary: '#fdba74',
    glowRgba: 'rgba(234,88,12,0.88)',
    ringClass: 'ring-4 ring-orange-500 shadow-[0_0_60px_rgba(234,88,12,0.88)]',
  },
  darkness: {
    key: 'darkness',
    hintText: '🌑 ¡Sombras misteriosas giran a su alrededor!',
    primary: '#8b5cf6',
    secondary: '#f43f5e',
    glowRgba: 'rgba(139,92,246,0.9)',
    ringClass: 'ring-4 ring-violet-400 shadow-[0_0_65px_rgba(139,92,246,0.9)]',
  },
  metal: {
    key: 'metal',
    hintText: '⚙️ ¡Destellos metálicos reflejan la luz!',
    primary: '#94a3b8',
    secondary: '#e2e8f0',
    glowRgba: 'rgba(226,232,240,0.88)',
    ringClass: 'ring-4 ring-slate-200 shadow-[0_0_60px_rgba(226,232,240,0.88)]',
  },
  cosmic: {
    key: 'cosmic',
    hintText: '✨ ¡Energía estelar brillando intensamente!',
    primary: '#818cf8',
    secondary: '#fde047',
    glowRgba: 'rgba(129,140,248,0.88)',
    ringClass: 'ring-4 ring-indigo-300 shadow-[0_0_60px_rgba(129,140,248,0.9)]',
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

const BURST_VECTORS: readonly { tx: string; ty: string; rot: string; delay: string }[] = [
  { tx: '-160px', ty: '-140px', rot: '-65deg', delay: '0ms' },
  { tx: '165px', ty: '-135px', rot: '75deg', delay: '25ms' },
  { tx: '-180px', ty: '0px', rot: '-110deg', delay: '45ms' },
  { tx: '180px', ty: '10px', rot: '115deg', delay: '20ms' },
  { tx: '-145px', ty: '150px', rot: '-140deg', delay: '60ms' },
  { tx: '150px', ty: '145px', rot: '140deg', delay: '40ms' },
  { tx: '0px', ty: '-185px', rot: '20deg', delay: '15ms' },
  { tx: '0px', ty: '180px', rot: '180deg', delay: '55ms' },
  { tx: '-95px', ty: '-175px', rot: '-35deg', delay: '75ms' },
  { tx: '100px', ty: '-170px', rot: '45deg', delay: '35ms' },
];

function ElementParticleSvg({ element }: { element: ElementKey }) {
  if (element === 'fire' || element === 'dragon') {
    return (
      <svg viewBox="0 0 36 48" className="h-9 w-7 drop-shadow-[0_0_12px_rgba(249,115,22,0.95)]">
        <path
          d="M18 2 C24 12, 34 20, 32 32 C31 41, 24 46, 18 46 C11 46, 4 41, 4 32 C3 22, 11 16, 12 9 C14 14, 17 14, 18 2 Z"
          fill="#f97316"
        />
        <path
          d="M18 16 C22 22, 26 27, 25 34 C24 40, 21 43, 18 43 C14 43, 11 39, 11 34 C11 28, 15 23, 18 16 Z"
          fill="#fde047"
        />
      </svg>
    );
  }
  if (element === 'lightning') {
    return (
      <svg viewBox="0 0 32 48" className="h-11 w-7 drop-shadow-[0_0_14px_rgba(250,204,21,1)]">
        <path
          d="M19 2 L4 26 L15 26 L11 46 L28 20 L17 20 Z"
          fill="#fef08a"
          stroke="#f59e0b"
          strokeWidth="2"
        />
      </svg>
    );
  }
  if (element === 'water') {
    return (
      <svg viewBox="0 0 36 44" className="h-8 w-7 drop-shadow-[0_0_12px_rgba(56,189,248,0.95)]">
        <path
          d="M18 3 C25 14, 32 22, 32 30 C32 38, 26 42, 18 42 C10 42, 4 38, 4 30 C4 22, 11 14, 18 3 Z"
          fill="#38bdf8"
          fillOpacity="0.9"
        />
        <ellipse cx="13" cy="28" rx="3" ry="6" fill="#e0f2fe" fillOpacity="0.85" />
      </svg>
    );
  }
  if (element === 'grass') {
    return (
      <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_0_10px_rgba(34,197,94,0.9)]">
        <path
          d="M6 34 C6 16, 18 6, 35 5 C34 22, 24 34, 6 34 Z"
          fill="#22c55e"
          stroke="#bbf7d0"
          strokeWidth="2"
        />
        <path d="M8 32 L28 12" stroke="#dcfce7" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (element === 'psychic' || element === 'darkness') {
    return (
      <svg viewBox="0 0 36 36" className="h-8 w-8 drop-shadow-[0_0_14px_rgba(217,70,239,0.95)]">
        <circle cx="18" cy="18" r="14" fill="none" stroke="#f0abfc" strokeWidth="2.5" />
        <circle cx="18" cy="18" r="7" fill={element === 'darkness' ? '#f43f5e' : '#d946ef'} />
      </svg>
    );
  }
  if (element === 'fighting' || element === 'metal') {
    return (
      <svg viewBox="0 0 36 36" className="h-8 w-8 drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]">
        <polygon
          points="18,2 32,12 27,32 9,32 4,12"
          fill={element === 'metal' ? '#cbd5e1' : '#ea580c'}
          stroke="#ffffff"
          strokeWidth="2"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className="h-7 w-7 drop-shadow-[0_0_12px_rgba(253,224,71,0.95)]">
      <path
        d="M14 1 L17.5 10.5 L27 14 L17.5 17.5 L14 27 L10.5 17.5 L1 14 L10.5 10.5 Z"
        fill="#fde047"
      />
    </svg>
  );
}

interface ElementalRevealFxProps {
  readonly element: ElementKey;
  readonly stage: 'charging' | 'burst';
}

export function ElementalRevealFx({ element, stage }: ElementalRevealFxProps) {
  const theme = ELEMENT_THEMES[element];

  if (stage === 'burst') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
      >
        {/* Elemental color shockwave */}
        <div
          className="animate-shockwave absolute h-60 w-60 rounded-full border-[5px]"
          style={{
            borderColor: theme.primary,
            boxShadow: `0 0 36px ${theme.glowRgba}`,
          }}
        />

        {/* 10 Elemental SVG Particles exploding outward */}
        {BURST_VECTORS.map((vec, idx) => {
          const style = {
            '--tx': vec.tx,
            '--ty': vec.ty,
            '--rot': vec.rot,
            '--delay': vec.delay,
          } as CSSProperties;
          return (
            <div
              key={idx}
              style={style}
              className="animate-elemental-burst absolute top-1/2 left-1/2"
            >
              <ElementParticleSvg element={element} />
            </div>
          );
        })}
      </div>
    );
  }

  // stage === 'charging' (visible swirling/crackling elemental buildup AROUND silhouette!)
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-12 z-20 flex items-center justify-center overflow-visible"
    >
      {/* Glowing ambient elemental field */}
      <div
        className="absolute h-80 w-80 rounded-full opacity-55 blur-3xl"
        style={{
          background: `radial-gradient(circle, ${theme.glowRgba} 0%, transparent 70%)`,
        }}
      />

      {/* FIRE / DRAGON: Roaring rising flames around the base and sides */}
      {element === 'fire' || element === 'dragon' ? (
        <>
          {[
            { left: '12%', bottom: '4%', delay: '0ms' },
            { left: '28%', bottom: '0%', delay: '220ms' },
            { left: '50%', bottom: '-2%', delay: '110ms' },
            { left: '72%', bottom: '2%', delay: '340ms' },
            { left: '86%', bottom: '8%', delay: '180ms' },
            { left: '18%', bottom: '24%', delay: '420ms' },
            { left: '80%', bottom: '26%', delay: '290ms' },
          ].map((pos, i) => (
            <div
              key={i}
              style={{
                left: pos.left,
                bottom: pos.bottom,
                '--delay': pos.delay,
              } as CSSProperties}
              className="animate-flame-rise absolute"
            >
              <ElementParticleSvg element={element} />
            </div>
          ))}
        </>
      ) : null}

      {/* LIGHTNING: Jagged high-voltage forked bolts striking around the silhouette */}
      {element === 'lightning' ? (
        <>
          {[
            { top: '-6%', left: '8%', rot: '-18deg', delay: '0ms' },
            { top: '4%', right: '6%', rot: '22deg', delay: '180ms' },
            { bottom: '12%', left: '4%', rot: '-35deg', delay: '360ms' },
            { bottom: '8%', right: '8%', rot: '28deg', delay: '520ms' },
            { top: '34%', left: '-2%', rot: '12deg', delay: '260ms' },
            { top: '30%', right: '-2%', rot: '-15deg', delay: '440ms' },
          ].map((b, i) => (
            <svg
              key={i}
              viewBox="0 0 60 120"
              style={{
                top: b.top,
                bottom: b.bottom,
                left: b.left,
                right: b.right,
                transform: `rotate(${b.rot})`,
                '--delay': b.delay,
              } as CSSProperties}
              className="animate-lightning-flicker absolute h-28 w-14 drop-shadow-[0_0_16px_rgba(250,204,21,1)]"
            >
              <polyline
                points="34,2 14,48 30,48 10,116 48,54 30,54 46,2"
                fill="#fef08a"
                stroke="#facc15"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </svg>
          ))}
        </>
      ) : null}

      {/* WATER: Swirling aqua vortex + rising glossy bubbles */}
      {element === 'water' ? (
        <>
          <div className="animate-spin-rays absolute h-80 w-80 rounded-full border-4 border-dashed border-sky-300/60 opacity-75" />
          {[
            { left: '14%', bottom: '8%', sway: '22px', delay: '0ms', size: 22 },
            { left: '30%', bottom: '2%', sway: '-18px', delay: '250ms', size: 16 },
            { left: '54%', bottom: '0%', sway: '24px', delay: '140ms', size: 26 },
            { left: '74%', bottom: '6%', sway: '-20px', delay: '380ms', size: 18 },
            { left: '84%', bottom: '18%', sway: '16px', delay: '500ms', size: 20 },
            { left: '20%', bottom: '26%', sway: '-14px', delay: '620ms', size: 15 },
          ].map((b, i) => (
            <div
              key={i}
              style={{
                left: b.left,
                bottom: b.bottom,
                width: `${b.size}px`,
                height: `${b.size}px`,
                '--sway': b.sway,
                '--delay': b.delay,
              } as CSSProperties}
              className="animate-bubble-rise absolute rounded-full border-2 border-sky-200 bg-sky-300/35 shadow-[inset_2px_2px_6px_rgba(255,255,255,0.85),0_0_14px_rgba(56,189,248,0.8)]"
            />
          ))}
        </>
      ) : null}

      {/* GRASS: Swirling leaves & nature energy */}
      {element === 'grass' ? (
        <>
          {[
            { lx0: '-130px', ly0: '80px', lx1: '130px', ly1: '-95px', delay: '0ms' },
            { lx0: '135px', ly0: '70px', lx1: '-125px', ly1: '-100px', delay: '220ms' },
            { lx0: '-115px', ly0: '-80px', lx1: '125px', ly1: '95px', delay: '440ms' },
            { lx0: '120px', ly0: '-70px', lx1: '-130px', ly1: '90px', delay: '660ms' },
            { lx0: '0px', ly0: '135px', lx1: '20px', ly1: '-140px', delay: '320ms' },
          ].map((lf, i) => (
            <div
              key={i}
              style={{
                '--lx0': lf.lx0,
                '--ly0': lf.ly0,
                '--lx1': lf.lx1,
                '--ly1': lf.ly1,
                '--delay': lf.delay,
              } as CSSProperties}
              className="animate-leaf-orbit absolute top-1/2 left-1/2"
            >
              <ElementParticleSvg element="grass" />
            </div>
          ))}
        </>
      ) : null}

      {/* PSYCHIC / DARKNESS / FIGHTING / METAL / COSMIC: Pulsing waves + orbiting elemental glyphs */}
      {element === 'psychic' ||
      element === 'darkness' ||
      element === 'fighting' ||
      element === 'metal' ||
      element === 'cosmic' ? (
        <>
          {[0, 360, 720].map((delay) => (
            <div
              key={delay}
              style={{
                borderColor: theme.primary,
                '--delay': `${delay}ms`,
              } as CSSProperties}
              className="animate-psychic-wave absolute h-64 w-64 rounded-full border-4 shadow-[0_0_24px_rgba(255,255,255,0.4)]"
            />
          ))}
          {[
            { lx0: '-120px', ly0: '90px', lx1: '120px', ly1: '-90px', delay: '0ms' },
            { lx0: '125px', ly0: '80px', lx1: '-120px', ly1: '-95px', delay: '300ms' },
            { lx0: '-110px', ly0: '-85px', lx1: '115px', ly1: '90px', delay: '600ms' },
          ].map((orb, i) => (
            <div
              key={i}
              style={{
                '--lx0': orb.lx0,
                '--ly0': orb.ly0,
                '--lx1': orb.lx1,
                '--ly1': orb.ly1,
                '--delay': orb.delay,
              } as CSSProperties}
              className="animate-leaf-orbit absolute top-1/2 left-1/2"
            >
              <ElementParticleSvg element={element} />
            </div>
          ))}
        </>
      ) : null}
    </div>
  );
}
