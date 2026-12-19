export type ParticleShape =
  | 'orb'
  | 'spark'
  | 'feather'
  | 'shard'
  | 'leaf'
  | 'ember'
  | 'crescent'
  | 'bubble';

const SPRITE_SIZE = 64;
const HALF = SPRITE_SIZE / 2;
const MAX_CACHE_ENTRIES = 160;

const spriteCache = new Map<string, HTMLCanvasElement>();

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(255, 255, 255, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function createOffscreenCanvas(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function paintHalo(
  ctx: CanvasRenderingContext2D,
  color: string,
  outerRadius: number,
  peakAlpha: number,
): void {
  const halo = ctx.createRadialGradient(HALF, HALF, 1, HALF, HALF, outerRadius);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(0.26, hexToRgba(color, peakAlpha));
  halo.addColorStop(0.62, hexToRgba(color, peakAlpha * 0.35));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(HALF, HALF, outerRadius, 0, Math.PI * 2);
  ctx.fill();
}

function renderSprite(shape: ParticleShape, color: string): HTMLCanvasElement {
  const canvas = createOffscreenCanvas(SPRITE_SIZE);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const r = 13;

  if (shape === 'orb' || shape === 'ember') {
    paintHalo(ctx, color, HALF - 2, shape === 'ember' ? 0.95 : 0.85);
    return canvas;
  }

  if (shape === 'bubble') {
    paintHalo(ctx, color, HALF - 4, 0.35);
    ctx.save();
    ctx.translate(HALF, HALF);
    ctx.fillStyle = hexToRgba(color, 0.28);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.36, -r * 0.36, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return canvas;
  }

  // Bake soft luminous aura into the offscreen sprite once so the runtime
  // draw loop never pays for per-frame Gaussian shadowBlur.
  paintHalo(ctx, color, HALF - 4, 0.42);

  ctx.save();
  ctx.translate(HALF, HALF);
  ctx.fillStyle = color;

  if (shape === 'feather') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.9);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.4, 0, r * 1.9);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.4, 0, -r * 1.9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.55);
    ctx.lineTo(0, r * 1.55);
    ctx.stroke();
  } else if (shape === 'crescent') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, -Math.PI * 0.72, Math.PI * 0.72, false);
    ctx.arc(r * 0.48, 0, r * 0.88, Math.PI * 0.56, -Math.PI * 0.56, true);
    ctx.closePath();
    ctx.fill();
  } else if (shape === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.45);
    ctx.bezierCurveTo(r * 1.15, -r * 0.55, r * 0.95, r * 0.75, 0, r * 1.45);
    ctx.bezierCurveTo(-r * 0.95, r * 0.75, -r * 1.15, -r * 0.55, 0, -r * 1.45);
    ctx.fill();
  } else if (shape === 'shard') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.65);
    ctx.lineTo(r * 0.75, 0);
    ctx.lineTo(0, r * 1.65);
    ctx.lineTo(-r * 0.75, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 0.32, 0);
    ctx.lineTo(0, r * 1.15);
    ctx.lineTo(-r * 0.32, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // spark (4-point star)
    const outer = r * 1.7;
    const inner = r * 0.38;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? outer : inner;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, inner * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return canvas;
}

/**
 * Returns a pre-rendered offscreen canvas sprite for fast GPU-backed drawImage calls.
 */
export function getParticleSprite(shape: ParticleShape, color: string): HTMLCanvasElement {
  const key = `${shape}:${color}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  if (spriteCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = spriteCache.keys().next().value;
    if (oldestKey !== undefined) {
      spriteCache.delete(oldestKey);
    }
  }

  const sprite = renderSprite(shape, color);
  spriteCache.set(key, sprite);
  return sprite;
}

export function getSoftGlowSprite(color: string): HTMLCanvasElement {
  return getParticleSprite('orb', color);
}

export function colorWithAlpha(hex: string, alpha: number): string {
  return hexToRgba(hex, alpha);
}
