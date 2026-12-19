import type { RarityTier } from '@domain/models/card';

interface CardBackSvgProps {
  readonly hintRarity?: RarityTier;
  readonly hasSlab?: boolean;
  readonly className?: string;
}

function getHintGlowClass(rarity?: RarityTier, hasSlab?: boolean): string {
  if (hasSlab || rarity === 'secret_rare') {
    return 'ring-4 ring-amber-300/90 shadow-[0_0_45px_rgba(251,191,36,0.75)]';
  }
  if (rarity === 'ultra_rare') {
    return 'ring-4 ring-fuchsia-400/90 shadow-[0_0_38px_rgba(232,121,249,0.7)]';
  }
  if (rarity === 'holo_rare') {
    return 'ring-2 ring-cyan-300/80 shadow-[0_0_28px_rgba(56,189,248,0.55)]';
  }
  return 'ring-2 ring-indigo-400/40 shadow-2xl';
}

export function CardBackSvg({ hintRarity, hasSlab, className = '' }: CardBackSvgProps) {
  const glow = getHintGlowClass(hintRarity, hasSlab);

  return (
    <div
      className={`relative aspect-[2.5/3.5] w-full overflow-hidden rounded-2xl bg-indigo-950 select-none ${glow} ${className}`}
    >
      <svg
        viewBox="0 0 250 350"
        className="h-full w-full"
        aria-label="Dorso de carta Pokémon"
      >
        <defs>
          <radialGradient id="pk-back-bg" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="45%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#0b1338" />
          </radialGradient>
          <linearGradient id="pk-back-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#fde047" />
          </linearGradient>
          <radialGradient id="pk-back-vortex" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#2563eb" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer cosmic border */}
        <rect width="250" height="350" rx="18" fill="#172554" />
        <rect
          x="10"
          y="10"
          width="230"
          height="330"
          rx="14"
          fill="url(#pk-back-bg)"
          stroke="url(#pk-back-gold)"
          strokeWidth="4"
        />
        <rect
          x="19"
          y="19"
          width="212"
          height="312"
          rx="10"
          fill="none"
          stroke="#60a5fa"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />

        {/* Energy vortex & corner stars */}
        <circle cx="125" cy="175" r="98" fill="url(#pk-back-vortex)" />
        <ellipse
          cx="125"
          cy="175"
          rx="84"
          ry="116"
          fill="none"
          stroke="#93c5fd"
          strokeOpacity="0.32"
          strokeWidth="2.5"
          transform="rotate(-24 125 175)"
        />
        <ellipse
          cx="125"
          cy="175"
          rx="84"
          ry="116"
          fill="none"
          stroke="#fde047"
          strokeOpacity="0.28"
          strokeWidth="2"
          transform="rotate(24 125 175)"
        />

        {/* Corner gems */}
        {[
          [34, 34],
          [216, 34],
          [34, 316],
          [216, 316],
        ].map(([cx, cy]) => (
          <path
            key={`${cx}-${cy}`}
            d={`M${cx} ${cy - 8} L${cx + 3} ${cy - 3} L${cx + 8} ${cy} L${cx + 3} ${cy + 3} L${cx} ${cy + 8} L${cx - 3} ${cy + 3} L${cx - 8} ${cy} L${cx - 3} ${cy - 3} Z`}
            fill="#fde047"
            opacity="0.85"
          />
        ))}

        {/* Central Pokéball Crest */}
        <circle cx="125" cy="175" r="56" fill="#0f172a" stroke="url(#pk-back-gold)" strokeWidth="4" />
        <circle cx="125" cy="175" r="46" fill="#f8fafc" />
        <path d="M79 175 A46 46 0 0 1 171 175 Z" fill="#ef4444" />
        <rect x="77" y="168" width="96" height="14" fill="#0f172a" />
        <circle cx="125" cy="175" r="17" fill="#0f172a" />
        <circle cx="125" cy="175" r="10" fill="#fde047" />

        {/* Emblem banners */}
        <text
          x="125"
          y="74"
          textAnchor="middle"
          fill="url(#pk-back-gold)"
          fontSize="20"
          fontWeight="800"
          letterSpacing="3"
          fontFamily="Fredoka, ui-rounded, sans-serif"
        >
          POKÉVAULT
        </text>
        <text
          x="125"
          y="292"
          textAnchor="middle"
          fill="#bfdbfe"
          fontSize="11"
          fontWeight="700"
          letterSpacing="3"
          opacity="0.85"
          fontFamily="Nunito, sans-serif"
        >
          EDICIÓN COLECCIONISTA
        </text>
      </svg>

      {/* Glossy diagonal sheen */}
      <div className="pack-gloss pointer-events-none absolute inset-0" />
    </div>
  );
}
