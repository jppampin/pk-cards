export function isAbsolCard(cardName: string): boolean {
  return /\babsol\b/i.test(cardName);
}

interface AbsolRevealCinematicProps {
  readonly stage: 'charging' | 'climax' | 'revealed';
}

/**
 * Lightweight GPU-composited (transform + opacity) atmospheric accent for Absol.
 * Heavy 3D moon, eyes, feathers, slashes and shockwaves live exclusively in
 * CinematicCanvasVfx to avoid double-rendering and CPU/GPU stutter.
 */
export function AbsolRevealCinematic({ stage }: AbsolRevealCinematicProps) {
  if (stage === 'charging') {
    return (
      <div
        aria-hidden="true"
        className="animate-phase-enter pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_50%_44%,rgba(159,18,57,0.34)_0%,rgba(24,14,48,0.88)_54%,rgba(2,6,23,0.96)_100%)]"
      />
    );
  }

  if (stage === 'climax') {
    return (
      <div
        aria-hidden="true"
        className="animate-absol-whiteout pointer-events-none fixed inset-0 z-30 will-change-[opacity]"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.92) 0%, rgba(255,241,242,0.72) 28%, rgba(244,63,94,0.48) 62%, transparent 100%)',
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="animate-phase-enter pointer-events-none absolute -inset-20 z-0 flex items-center justify-center overflow-visible"
    >
      <div
        className="h-80 w-80 rounded-full opacity-75"
        style={{
          background:
            'radial-gradient(circle, rgba(248,250,252,0.28) 0%, rgba(244,63,94,0.22) 45%, transparent 74%)',
        }}
      />
    </div>
  );
}
