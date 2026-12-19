import type { CSSProperties } from 'react';
import { Gift, Scissors, Sparkles } from 'lucide-react';

interface BoosterPackArtProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly accentColor: string;
  readonly badgeText?: string;
  /** True while user/rAF is actively peeling (progress driven via --rip / --rip-pct CSS vars). */
  readonly isActivelyPeeling?: boolean;
  readonly isTearing?: boolean;
  readonly size?: 'sm' | 'lg';
}

export function BoosterPackArt({
  title,
  subtitle = '10 CARTAS',
  accentColor,
  badgeText,
  isActivelyPeeling = false,
  isTearing = false,
  size = 'sm',
}: BoosterPackArtProps) {
  const heightClass = size === 'lg' ? 'h-[372px] w-68 sm:w-72' : 'h-60 w-44';
  const showPeelLayers = isActivelyPeeling || isTearing;

  return (
    <div
      className={`relative mx-auto flex flex-col justify-between select-none ${heightClass}`}
    >
      {/* TOP TEAR STRIP: GPU-composited peeling driven by --rip / --rip-pct without layout thrashing */}
      <div className="relative z-30 h-10 w-full">
        {/* Glowing golden light pouring OUT from inside the torn gap (stays anchored to pack lip) */}
        {showPeelLayers ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 left-0 z-10 h-5 w-full origin-left rounded-full will-change-transform"
            style={{
              transform: 'scaleX(var(--rip, 0))',
              opacity: 'min(1, calc(var(--rip, 0) * 1.4))',
              background:
                'linear-gradient(90deg, rgba(254,240,138,0.95), #ffffff, rgba(251,191,36,0.95))',
              boxShadow: '0 0 24px rgba(253,224,71,0.9)',
            }}
          />
        ) : null}

        {/* Intact right half of the foil crimp */}
        {!isTearing ? (
          <div
            className="foil-crimp absolute inset-0 flex items-center justify-center rounded-t-xl border-x border-t border-white/45 shadow-md"
            style={{
              backgroundColor: accentColor,
              clipPath: 'inset(0 0 0 var(--rip-pct, 0%))',
            }}
          >
            <div className="h-[2px] w-[92%] border-b-2 border-dashed border-white/85" />
          </div>
        ) : null}

        {/* Left torn flap curls upward while dragging, then flies off continuously from the exact same pose */}
        {showPeelLayers ? (
          <div
            className={`foil-crimp absolute inset-0 rounded-t-xl border-x border-t border-white/60 shadow-2xl will-change-transform ${
              isTearing ? 'animate-pack-tear' : ''
            }`}
            style={{
              backgroundColor: accentColor,
              clipPath: isTearing ? undefined : 'inset(0 calc(100% - var(--rip-pct, 0%)) 0 0)',
              transformOrigin: isTearing ? '100% 100%' : 'var(--rip-pct, 0%) 100%',
              transform: isTearing
                ? undefined
                : 'translate3d(0, calc(var(--rip, 0) * -24px), 0) rotate(calc(var(--rip, 0) * -22deg))',
            }}
          >
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/80" />
          </div>
        ) : null}

        {/* Interactive glowing Scissors Handle riding smoothly along the cut line via GPU transform */}
        {size === 'lg' && !isTearing ? (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-40 -translate-y-1/2">
            <div
              className="w-full will-change-transform"
              style={{
                transform: 'translate3d(calc(var(--rip, 0) * 86% + 7%), 0, 0)',
              }}
            >
              <div className="relative inline-flex -translate-x-1/2">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_22px_rgba(253,224,71,0.95)] transition-transform duration-150 ${
                    isActivelyPeeling ? 'scale-110' : 'animate-pulse'
                  }`}
                >
                  <Scissors className="h-4 w-4" />
                </div>

                {/* Flying metallic sparks right at the tear point while dragging */}
                {isActivelyPeeling ? (
                  <>
                    <span
                      style={{ '--sx': '-20px', '--sy': '-26px' } as CSSProperties}
                      className="animate-tear-spark absolute top-1 left-2 h-2 w-2 rounded-full bg-amber-200 shadow-[0_0_8px_#fde047]"
                    />
                    <span
                      style={{ '--sx': '-10px', '--sy': '-34px' } as CSSProperties}
                      className="animate-tear-spark absolute top-0 left-3 h-1.5 w-1.5 rounded-full bg-white"
                    />
                    <span
                      style={{ '--sx': '14px', '--sy': '-24px' } as CSSProperties}
                      className="animate-tear-spark absolute top-1 right-1 h-2 w-2 rounded-full bg-yellow-300"
                    />
                  </>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Main metallic foil pouch body */}
      <div
        className="relative -mt-0.5 flex flex-1 flex-col items-center justify-between overflow-hidden border-x-2 border-white/30 px-3 py-4 shadow-[0_18px_36px_rgba(0,0,0,0.55)]"
        style={{
          background: `radial-gradient(circle at 30% 25%, ${accentColor}, #1e1b4b 72%, #090d1f 100%)`,
        }}
      >
        {/* Bright light spilling down inside the pack via scaleY (zero height reflow) */}
        {showPeelLayers ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 origin-top will-change-transform"
            style={{
              transform: 'scaleY(var(--rip, 0))',
              opacity: 'min(0.95, calc(var(--rip, 0) * 1.15))',
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(253,224,71,0.45) 45%, transparent 100%)',
            }}
          />
        ) : null}

        {/* Diagonal foil gloss */}
        <div className="pack-gloss pointer-events-none absolute inset-0" />

        {badgeText ? (
          <span className="relative z-20 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[9px] font-black tracking-wider text-amber-300 uppercase ring-1 ring-amber-300/40">
            {badgeText}
          </span>
        ) : (
          <span className="relative z-20 text-[10px] font-black tracking-widest text-amber-200/90 uppercase">
            POKÉVAULT TCG
          </span>
        )}

        {/* Center glowing Pokéball medallion */}
        <div className="relative z-20 my-auto flex flex-col items-center">
          <div
            className="flex items-center justify-center rounded-full border-4 border-amber-300/90 bg-slate-950/70 shadow-[0_0_28px_rgba(251,191,36,0.45)]"
            style={{ width: size === 'lg' ? 104 : 68, height: size === 'lg' ? 104 : 68 }}
          >
            <svg viewBox="0 0 100 100" className="h-[78%] w-[78%]" aria-hidden="true">
              <circle cx="50" cy="50" r="44" fill="#f8fafc" />
              <path d="M6 50 A44 44 0 0 1 94 50 Z" fill="#ef4444" />
              <rect x="5" y="45" width="90" height="10" fill="#0f172a" />
              <circle cx="50" cy="50" r="15" fill="#0f172a" />
              <circle cx="50" cy="50" r="8" fill="#fde047" />
            </svg>
          </div>
          <p
            className={`font-game mt-2.5 text-center leading-tight font-bold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] ${
              size === 'lg' ? 'text-lg' : 'line-clamp-2 text-sm'
            }`}
          >
            {title}
          </p>
        </div>

        <div className="relative z-20 flex items-center gap-1 rounded-full bg-black/45 px-3 py-0.5 text-[10px] font-black tracking-wider text-amber-200 ring-1 ring-white/20">
          <Sparkles className="h-3 w-3 text-amber-300" />
          {subtitle}
        </div>
      </div>

      {/* Bottom crimped seal */}
      <div
        className="foil-crimp h-6 w-full rounded-b-xl border-x border-b border-white/35 shadow-inner"
        style={{ backgroundColor: accentColor }}
      />
    </div>
  );
}

interface MysteryChestArtProps {
  readonly title: string;
  readonly badge: string;
  readonly accentFrom: string;
  readonly accentTo: string;
  readonly isActivelyUnlocking?: boolean;
  readonly isOpening?: boolean;
  readonly size?: 'sm' | 'lg';
}

export function MysteryChestArt({
  title,
  badge,
  accentFrom,
  accentTo,
  isActivelyUnlocking = false,
  isOpening = false,
  size = 'sm',
}: MysteryChestArtProps) {
  // Compact card showcase variant for Shop shelf
  if (size === 'sm') {
    return (
      <div
        className="relative mx-auto flex h-36 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-white/30 shadow-[0_14px_34px_rgba(0,0,0,0.5)] select-none"
        style={{
          background: `radial-gradient(circle at 50% 25%, ${accentTo}, ${accentFrom} 58%, #0f172a 100%)`,
        }}
      >
        <div className="absolute inset-x-0 top-0 h-[34%] border-b-2 border-black/35 bg-white/15" />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-white/15" />
        <div className="relative z-10 flex flex-col items-center gap-1.5 px-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white/50 bg-slate-950/60 shadow-[0_0_24px_rgba(255,255,255,0.4)]">
            <Gift className="h-8 w-8 text-amber-200" />
          </div>
          <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-amber-200 uppercase ring-1 ring-white/25">
            {badge}
          </span>
        </div>
      </div>
    );
  }

  // Full 3D Isometric Hinged Treasure Box for PackOpeningModal
  const isRumbling = isActivelyUnlocking && !isOpening;

  return (
    <div className="chest-3d-scene relative mx-auto flex h-72 w-72 items-center justify-center select-none sm:h-80 sm:w-80">
      {/* Ground ambient luminous halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 h-12 w-56 rounded-full opacity-80"
        style={{
          background: `radial-gradient(ellipse, ${accentTo}bb 0%, transparent 72%)`,
        }}
      />

      {/* Volumetric Pillar of Light erupting smoothly UPWARD as lid opens */}
      {isOpening || isActivelyUnlocking ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-28 left-1/2 z-20 h-80 w-44 origin-bottom rounded-t-full will-change-transform ${
            isOpening ? 'animate-chest-pillar' : ''
          }`}
          style={{
            opacity: isOpening ? 1 : 'calc(var(--rip, 0) * 0.82)',
            transform: isOpening
              ? undefined
              : 'translateX(-50%) scaleY(calc(0.2 + var(--rip, 0) * 0.8))',
            background: `linear-gradient(180deg, transparent 0%, ${accentTo}99 35%, rgba(255,255,255,0.94) 80%, #ffffff 100%)`,
          }}
        />
      ) : null}

      {/* True 3D Isometric Cube Rig (preserve-3d) */}
      <div
        className={`chest-3d-rig relative h-44 w-48 will-change-transform ${
          isOpening
            ? 'animate-chest-open-settle'
            : isRumbling
              ? 'animate-chest-3d-rumble'
              : 'animate-chest-3d-float'
        }`}
      >
        {/* Glowing Interior Core */}
        <div
          aria-hidden="true"
          className="absolute inset-x-2 top-0 h-16 rounded-xl"
          style={{
            transform: 'rotateX(90deg) translateZ(12px)',
            background: `radial-gradient(circle, #ffffff 0%, ${accentTo} 55%, ${accentFrom} 100%)`,
            boxShadow: `0 0 36px ${accentTo}`,
          }}
        />

        {/* LEFT 3D SIDE WALL */}
        <div
          className="absolute inset-y-0 left-0 w-44 rounded-2xl border-2 border-white/25"
          style={{
            transform: 'rotateY(-90deg) translateZ(88px)',
            background: `linear-gradient(180deg, ${accentFrom}, #0f172a)`,
          }}
        >
          <div className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-white/15" />
        </div>

        {/* RIGHT 3D SIDE WALL */}
        <div
          className="absolute inset-y-0 right-0 w-44 rounded-2xl border-2 border-white/25"
          style={{
            transform: 'rotateY(90deg) translateZ(88px)',
            background: `linear-gradient(180deg, ${accentFrom}, #090d1f)`,
          }}
        >
          <div className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-white/15" />
        </div>

        {/* BACK WALL */}
        <div
          className="absolute inset-0 rounded-2xl border-2 border-white/20"
          style={{
            transform: 'translateZ(-88px)',
            background: `linear-gradient(180deg, ${accentFrom}, #090d1f)`,
          }}
        />

        {/* FRONT FACE OF CHEST BASE */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-end overflow-hidden rounded-2xl border-2 border-white/40 pb-4 shadow-[inset_0_0_24px_rgba(0,0,0,0.45)]"
          style={{
            transform: 'translateZ(88px)',
            background: `linear-gradient(165deg, ${accentTo} 0%, ${accentFrom} 55%, #0f172a 100%)`,
          }}
        >
          <span className="absolute bottom-2 left-2 h-4 w-4 rounded-bl border-b-4 border-l-4 border-amber-200/80" />
          <span className="absolute right-2 bottom-2 h-4 w-4 rounded-br border-r-4 border-b-4 border-amber-200/80" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-white/20" />
          <div className="pack-gloss pointer-events-none absolute inset-0" />

          <p className="font-game relative z-10 px-2 text-center text-base font-bold text-white drop-shadow">
            {title}
          </p>
          <span className="relative z-10 mt-1 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-black text-amber-200 uppercase ring-1 ring-white/30">
            {badge}
          </span>
        </div>

        {/* TOP HINGED 3D LID: continues seamlessly from --chest-lid-deg into -134deg without snapping to 0deg */}
        <div
          className={`absolute inset-x-[-4px] top-[-12px] h-16 rounded-t-2xl border-2 border-white/55 shadow-2xl will-change-transform ${
            isOpening ? 'animate-chest-lid-open' : ''
          }`}
          style={{
            transformOrigin: 'center top',
            transform: isOpening
              ? undefined
              : 'translateZ(92px) rotateX(var(--chest-lid-deg, 0deg))',
            background: `linear-gradient(180deg, #ffffff55 0%, ${accentTo} 30%, ${accentFrom} 100%)`,
          }}
        >
          <div className="mx-auto mt-2 h-1.5 w-24 rounded-full bg-white/55" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-white/25" />
        </div>

        {/* CENTRAL GLOWING LOCK MEDALLION */}
        <div
          className={`absolute top-[42px] left-1/2 z-30 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl border-2 border-amber-200 bg-slate-950/90 shadow-[0_0_28px_rgba(253,224,71,0.9)] will-change-transform ${
            isOpening ? 'animate-chest-lock-pop' : ''
          }`}
          style={{ transform: isOpening ? undefined : 'translate(-50%, -50%) translateZ(96px)' }}
        >
          <Gift className="h-7 w-7 text-amber-300" />
        </div>
      </div>
    </div>
  );
}
