import type { CSSProperties } from 'react';

export function isAbsolCard(cardName: string): boolean {
  return /\babsol\b/i.test(cardName);
}

interface AbsolRevealCinematicProps {
  readonly stage: 'charging' | 'climax' | 'revealed';
}

const FEATHER_PATHS: readonly {
  fx0: string;
  fy0: string;
  fx1: string;
  fy1: string;
  delay: string;
}[] = [
  { fx0: '-155px', fy0: '120px', fx1: '130px', fy1: '-160px', delay: '0ms' },
  { fx0: '165px', fy0: '110px', fx1: '-140px', fy1: '-155px', delay: '320ms' },
  { fx0: '-130px', fy0: '-40px', fx1: '160px', fy1: '-175px', delay: '640ms' },
  { fx0: '145px', fy0: '-30px', fx1: '-155px', fy1: '-170px', delay: '960ms' },
  { fx0: '-60px', fy0: '150px', fx1: '80px', fy1: '-185px', delay: '480ms' },
  { fx0: '70px', fy0: '145px', fx1: '-75px', fy1: '-180px', delay: '820ms' },
];

const BURST_SPECS: readonly {
  tx: string;
  ty: string;
  rot: string;
  delay: string;
  kind: 'feather' | 'crescent' | 'star';
}[] = [
  { tx: '-180px', ty: '-155px', rot: '-85deg', delay: '0ms', kind: 'feather' },
  { tx: '185px', ty: '-150px', rot: '85deg', delay: '30ms', kind: 'feather' },
  { tx: '-195px', ty: '15px', rot: '-120deg', delay: '50ms', kind: 'crescent' },
  { tx: '195px', ty: '20px', rot: '120deg', delay: '25ms', kind: 'crescent' },
  { tx: '-160px', ty: '165px', rot: '-150deg', delay: '70ms', kind: 'feather' },
  { tx: '165px', ty: '160px', rot: '150deg', delay: '45ms', kind: 'feather' },
  { tx: '0px', ty: '-195px', rot: '15deg', delay: '15ms', kind: 'crescent' },
  { tx: '0px', ty: '190px', rot: '180deg', delay: '65ms', kind: 'star' },
  { tx: '-110px', ty: '-185px', rot: '-45deg', delay: '85ms', kind: 'star' },
  { tx: '115px', ty: '-180px', rot: '45deg', delay: '40ms', kind: 'star' },
  { tx: '-115px', ty: '175px', rot: '-135deg', delay: '95ms', kind: 'star' },
  { tx: '120px', ty: '170px', rot: '135deg', delay: '75ms', kind: 'crescent' },
  { tx: '-190px', ty: '-80px', rot: '-60deg', delay: '55ms', kind: 'star' },
  { tx: '190px', ty: '-80px', rot: '60deg', delay: '60ms', kind: 'star' },
];

function SilverFeatherSvg({ className = 'h-10 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 64"
      className={`${className} drop-shadow-[0_0_12px_rgba(248,250,252,0.95)]`}
    >
      <path
        d="M16 2 C25 14, 28 32, 20 52 L16 62 L12 52 C4 32, 7 14, 16 2 Z"
        fill="#f8fafc"
      />
      <path
        d="M16 6 C20 18, 21 34, 16 56 C11 34, 12 18, 16 6 Z"
        fill="#e2e8f0"
      />
      <line x1="16" y1="6" x2="16" y2="60" stroke="#94a3b8" strokeWidth="1.4" />
    </svg>
  );
}

function CrescentMoonSvg({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={`${className} drop-shadow-[0_0_14px_rgba(244,63,94,0.95)]`}
    >
      <path
        d="M27 5 C15 6, 8 15, 10 26 C12 34, 21 38, 30 34 C22 33, 17 27, 17 19 C17 12, 21 7, 27 5 Z"
        fill="#fda4af"
        stroke="#ffffff"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function AbsolRevealCinematic({ stage }: AbsolRevealCinematicProps) {
  if (stage === 'charging') {
    return (
      <>
        {/* Midnight Blood-Moon Eclipse Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_50%_42%,rgba(136,19,55,0.42)_0%,rgba(15,23,42,0.92)_52%,#020617_100%)] transition-opacity duration-500"
        />

        {/* Giant Rising Lunar Eclipse behind silhouette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-24 z-0 flex items-center justify-center overflow-visible"
        >
          <svg
            viewBox="0 0 320 320"
            className="animate-absol-moon h-[380px] w-[380px] sm:h-[430px] sm:w-[430px]"
          >
            <defs>
              <radialGradient id="absol-corona" cx="50%" cy="50%" r="50%">
                <stop offset="56%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="66%" stopColor="#f43f5e" stopOpacity="0.82" />
                <stop offset="82%" stopColor="#7c3aed" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Glowing eclipse corona */}
            <circle cx="160" cy="160" r="154" fill="url(#absol-corona)" />
            {/* Dark eclipsed moon core */}
            <circle cx="160" cy="160" r="96" fill="#090d1f" stroke="#fda4af" strokeWidth="2.5" />
            {/* Silver crescent blade rim */}
            <path
              d="M112 76 A98 98 0 0 1 246 196 A84 84 0 0 0 112 76 Z"
              fill="#f8fafc"
              opacity="0.95"
            />
          </svg>
        </div>

        {/* Swirling Mega-Absol Silver Feathers & Twin Glowing Ruby Eyes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-16 z-20 flex items-center justify-center overflow-visible"
        >
          {FEATHER_PATHS.map((fp, i) => (
            <div
              key={i}
              style={
                {
                  '--fx0': fp.fx0,
                  '--fy0': fp.fy0,
                  '--fx1': fp.fx1,
                  '--fy1': fp.fy1,
                  '--delay': fp.delay,
                } as CSSProperties
              }
              className="animate-absol-feather absolute top-1/2 left-1/2"
            >
              <SilverFeatherSvg />
            </div>
          ))}

          {/* Piercing Crimson Absol Eyes gleaming over the silhouette */}
          <div className="animate-absol-eyes absolute top-[34%] flex items-center gap-8">
            <svg viewBox="0 0 44 20" className="h-5 w-11 drop-shadow-[0_0_18px_#fb7185]">
              <path d="M2 6 Q22 0 42 14 Q22 18 2 6 Z" fill="#f43f5e" />
              <ellipse cx="24" cy="10" rx="5" ry="3.5" fill="#fff1f2" />
            </svg>
            <svg viewBox="0 0 44 20" className="h-5 w-11 drop-shadow-[0_0_18px_#fb7185]">
              <path d="M42 6 Q22 0 2 14 Q22 18 42 6 Z" fill="#f43f5e" />
              <ellipse cx="20" cy="10" rx="5" ry="3.5" fill="#fff1f2" />
            </svg>
          </div>
        </div>
      </>
    );
  }

  if (stage === 'climax') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden"
      >
        {/* Blinding Silver-Crimson Moonlight Supernova */}
        <div
          className="animate-absol-whiteout fixed inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, #ffffff 0%, #fff1f2 24%, rgba(244,63,94,0.85) 58%, rgba(88,28,135,0.45) 100%)',
          }}
        />

        {/* TWIN CRESCENT MOON BLADE SLASHES (Night Slash "X"!) */}
        <svg
          viewBox="0 0 500 120"
          className="animate-absol-slash-a absolute w-[125vw] max-w-[780px] drop-shadow-[0_0_32px_rgba(244,63,94,1)]"
        >
          <path
            d="M10 60 Q250 4 490 60 Q250 38 10 60 Z"
            fill="#ffffff"
          />
          <path
            d="M30 62 Q250 22 470 62 Q250 50 30 62 Z"
            fill="#fb7185"
          />
        </svg>

        <svg
          viewBox="0 0 500 120"
          className="animate-absol-slash-b absolute w-[125vw] max-w-[780px] drop-shadow-[0_0_32px_rgba(248,250,252,1)]"
        >
          <path
            d="M10 60 Q250 4 490 60 Q250 38 10 60 Z"
            fill="#ffffff"
          />
          <path
            d="M30 62 Q250 22 470 62 Q250 50 30 62 Z"
            fill="#c084fc"
          />
        </svg>

        {/* Triple Eclipse Shockwave Rings */}
        <div className="animate-shockwave absolute h-56 w-56 rounded-full border-[6px] border-white shadow-[0_0_36px_#ffffff]" />
        <div
          className="animate-shockwave absolute h-72 w-72 rounded-full border-4 border-rose-400"
          style={{ animationDelay: '80ms' }}
        />
        <div
          className="animate-shockwave absolute h-80 w-80 rounded-full border-2 border-violet-300"
          style={{ animationDelay: '160ms' }}
        />

        {/* Bursting Silver Feathers, Crescent Moons & Crimson Stars */}
        {BURST_SPECS.map((spec, idx) => (
          <div
            key={idx}
            style={
              {
                '--tx': spec.tx,
                '--ty': spec.ty,
                '--rot': spec.rot,
                '--delay': spec.delay,
              } as CSSProperties
            }
            className="animate-elemental-burst absolute top-1/2 left-1/2"
          >
            {spec.kind === 'feather' ? (
              <SilverFeatherSvg className="h-11 w-6" />
            ) : spec.kind === 'crescent' ? (
              <CrescentMoonSvg />
            ) : (
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6 drop-shadow-[0_0_12px_rgba(255,255,255,1)]"
              >
                <path
                  d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                  fill={idx % 2 === 0 ? '#ffffff' : '#fda4af'}
                />
              </svg>
            )}
          </div>
        ))}
      </div>
    );
  }

  // stage === 'revealed' — Celestial Silver-Crimson Eclipse Afterglow behind Absol!
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-24 z-0 flex items-center justify-center overflow-visible"
    >
      {/* Celestial spinning silver-crimson halo */}
      <div
        className="animate-spin-rays absolute h-[430px] w-[430px] rounded-full opacity-95"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(248,250,252,0.45) 0deg 10deg, rgba(244,63,94,0.35) 10deg 18deg, transparent 18deg 32deg)',
          maskImage: 'radial-gradient(circle, black 20%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 72%)',
        }}
      />
      {/* Soft lunar angel-wing glow */}
      <div className="absolute h-80 w-96 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(248,250,252,0.38)_0%,rgba(244,63,94,0.28)_45%,transparent_75%)] blur-2xl" />
      {/* Gentle drifting silver feathers */}
      {FEATHER_PATHS.slice(0, 4).map((fp, i) => (
        <div
          key={i}
          style={
            {
              '--fx0': fp.fx0,
              '--fy0': fp.fy0,
              '--fx1': fp.fx1,
              '--fy1': fp.fy1,
              '--delay': fp.delay,
            } as CSSProperties
          }
          className="animate-absol-feather absolute top-1/2 left-1/2 opacity-80"
        >
          <SilverFeatherSvg className="h-8 w-5" />
        </div>
      ))}
    </div>
  );
}
