import { useEffect, useRef } from 'react';
import type { RarityTier } from '@domain/models/card';
import type { ElementKey } from './ElementalRevealFx';

export interface CinematicCanvasVfxProps {
  readonly mode: 'elemental' | 'absol';
  readonly element: ElementKey;
  readonly rarity: RarityTier;
  readonly stage: 'charging' | 'climax' | 'revealed';
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  angle: number;
  vAngle: number;
  life: number;
  maxLife: number;
  color: string;
  secondary: string;
  kind: 'ember' | 'bubble' | 'spark' | 'leaf' | 'orb' | 'feather' | 'crescent' | 'shard';
}

interface ElementPalette {
  readonly primary: string;
  readonly secondary: string;
  readonly glow: string;
  readonly particleKind: Particle3D['kind'];
}

const ELEMENT_PALETTES: Record<ElementKey, ElementPalette> = {
  fire: { primary: '#fb923c', secondary: '#fef08a', glow: '#ef4444', particleKind: 'ember' },
  water: { primary: '#38bdf8', secondary: '#e0f2fe', glow: '#0284c7', particleKind: 'bubble' },
  lightning: { primary: '#facc15', secondary: '#ffffff', glow: '#eab308', particleKind: 'spark' },
  grass: { primary: '#4ade80', secondary: '#bbf7d0', glow: '#16a34a', particleKind: 'leaf' },
  psychic: { primary: '#e879f9', secondary: '#fae8ff', glow: '#a855f7', particleKind: 'orb' },
  dragon: { primary: '#fbbf24', secondary: '#6ee7b7', glow: '#f59e0b', particleKind: 'ember' },
  fighting: { primary: '#f97316', secondary: '#fed7aa', glow: '#c2410c', particleKind: 'shard' },
  darkness: { primary: '#a78bfa', secondary: '#fda4af', glow: '#6d28d9', particleKind: 'orb' },
  metal: { primary: '#cbd5e1', secondary: '#ffffff', glow: '#64748b', particleKind: 'shard' },
  cosmic: { primary: '#818cf8', secondary: '#fef08a', glow: '#ec4899', particleKind: 'spark' },
};

function drawFractalBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  depth: number,
  color: string,
  width: number,
): void {
  if (depth <= 0 || displace < 4) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    return;
  }
  const midX = (x1 + x2) * 0.5 + (Math.random() - 0.5) * displace;
  const midY = (y1 + y2) * 0.5 + (Math.random() - 0.5) * displace;
  drawFractalBolt(ctx, x1, y1, midX, midY, displace * 0.55, depth - 1, color, width);
  drawFractalBolt(ctx, midX, midY, x2, y2, displace * 0.55, depth - 1, color, width);

  // Occasional crackling branch fork
  if (depth >= 2 && Math.random() < 0.38) {
    const branchX = midX + (Math.random() - 0.5) * displace * 1.4;
    const branchY = midY + (Math.random() - 0.5) * displace * 1.4;
    drawFractalBolt(ctx, midX, midY, branchX, branchY, displace * 0.4, depth - 2, color, width * 0.55);
  }
}

function drawCrescentSlash(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number,
  angle: number,
  progress: number,
  accentColor: string,
): void {
  if (progress <= 0 || progress >= 1) return;
  const alpha = progress < 0.25 ? progress / 0.25 : 1 - (progress - 0.25) / 0.75;
  const stretch = Math.min(1.2, progress * 3.4);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.globalCompositeOperation = 'lighter';

  const half = length * 0.5 * stretch;
  const curve = 48 * (1 - progress * 0.35);

  // Outer crimson/violet plasma trail
  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.quadraticCurveTo(0, -curve * 1.45, half, 0);
  ctx.quadraticCurveTo(0, -curve * 0.25, -half, 0);
  ctx.closePath();
  ctx.fillStyle = accentColor;
  ctx.shadowColor = accentColor;
  ctx.shadowBlur = 34;
  ctx.fill();

  // Razor-sharp pure white inner crescent core
  ctx.beginPath();
  ctx.moveTo(-half * 0.92, 0);
  ctx.quadraticCurveTo(0, -curve * 0.9, half * 0.92, 0);
  ctx.quadraticCurveTo(0, -curve * 0.45, -half * 0.92, 0);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 18;
  ctx.fill();

  ctx.restore();
}

function drawParticleShape(
  ctx: CanvasRenderingContext2D,
  p: Particle3D,
  sx: number,
  sy: number,
  radius: number,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(p.angle);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  if (p.kind === 'feather') {
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.secondary;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 2.4);
    ctx.quadraticCurveTo(radius * 1.05, -radius * 0.4, radius * 0.5, radius * 1.6);
    ctx.lineTo(0, radius * 2.4);
    ctx.lineTo(-radius * 0.5, radius * 1.6);
    ctx.quadraticCurveTo(-radius * 1.05, -radius * 0.4, 0, -radius * 2.4);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'crescent') {
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.secondary;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.4, 0.35, Math.PI * 1.65);
    ctx.arc(radius * 0.48, 0, radius * 1.15, Math.PI * 1.65, 0.35, true);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'bubble') {
    ctx.strokeStyle = p.secondary;
    ctx.lineWidth = Math.max(1.2, radius * 0.16);
    ctx.fillStyle = `${p.color}44`;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-radius * 0.35, -radius * 0.35, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'leaf') {
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.secondary;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 1.8);
    ctx.quadraticCurveTo(radius * 1.4, 0, 0, radius * 1.8);
    ctx.quadraticCurveTo(-radius * 1.4, 0, 0, -radius * 1.8);
    ctx.fill();
  } else if (p.kind === 'shard') {
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.secondary;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 1.8);
    ctx.lineTo(radius * 1.1, 0);
    ctx.lineTo(0, radius * 1.4);
    ctx.lineTo(-radius * 0.9, 0);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'spark') {
    ctx.fillStyle = p.secondary;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 2.2);
    ctx.lineTo(radius * 0.42, -radius * 0.42);
    ctx.lineTo(radius * 2.2, 0);
    ctx.lineTo(radius * 0.42, radius * 0.42);
    ctx.lineTo(0, radius * 2.2);
    ctx.lineTo(-radius * 0.42, radius * 0.42);
    ctx.lineTo(-radius * 2.2, 0);
    ctx.lineTo(-radius * 0.42, -radius * 0.42);
    ctx.closePath();
    ctx.fill();
  } else {
    // Glowing volumetric ember / energy orb
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.8);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, p.secondary);
    grad.addColorStop(0.7, p.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function CinematicCanvasVfx({
  mode,
  element,
  rarity,
  stage,
}: CinematicCanvasVfxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ELEMENT_PALETTES[element];
    const isHighRarity =
      mode === 'absol' ||
      rarity === 'secret_rare' ||
      rarity === 'ultra_rare' ||
      rarity === 'holo_rare';

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle3D[] = [];
    const spawnParticle = (burst: boolean): Particle3D => {
      const theta = Math.random() * Math.PI * 2;
      if (burst) {
        const speed = (mode === 'absol' ? 11 : isHighRarity ? 9.5 : 7.5) * (0.45 + Math.random());
        const kind: Particle3D['kind'] =
          mode === 'absol'
            ? Math.random() < 0.45
              ? 'feather'
              : Math.random() < 0.72
                ? 'crescent'
                : 'spark'
            : Math.random() < 0.65
              ? palette.particleKind
              : 'spark';
        return {
          x: (Math.random() - 0.5) * 40,
          y: (Math.random() - 0.5) * 40,
          z: 0.9 + Math.random() * 1.4,
          vx: Math.cos(theta) * speed,
          vy: Math.sin(theta) * speed,
          vz: -0.025 - Math.random() * 0.035,
          size: 5 + Math.random() * 8,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 0.16,
          life: 0,
          maxLife: 55 + Math.random() * 45,
          color: mode === 'absol' ? (kind === 'feather' ? '#f8fafc' : '#fb7185') : palette.primary,
          secondary: mode === 'absol' ? '#f43f5e' : palette.secondary,
          kind,
        };
      }

      // Charging / Ambient 3D vortex particles
      const radius = 150 + Math.random() * 280;
      const kind: Particle3D['kind'] =
        mode === 'absol'
          ? Math.random() < 0.6
            ? 'feather'
            : 'spark'
          : palette.particleKind;
      return {
        x: Math.cos(theta) * radius,
        y: Math.sin(theta) * radius,
        z: 0.7 + Math.random() * 2.5,
        vx: -Math.cos(theta) * (1.2 + Math.random() * 1.8),
        vy:
          element === 'fire' || element === 'water'
            ? -2.2 - Math.random() * 2.4
            : -Math.sin(theta) * (1.2 + Math.random() * 1.8),
        vz: -0.018 - Math.random() * 0.02,
        size: 3.5 + Math.random() * 6.5,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 0.09,
        life: 0,
        maxLife: 70 + Math.random() * 60,
        color: mode === 'absol' ? (kind === 'feather' ? '#f8fafc' : '#f43f5e') : palette.primary,
        secondary: mode === 'absol' ? '#e879f9' : palette.secondary,
        kind,
      };
    };

    const initialCount =
      stage === 'climax'
        ? mode === 'absol'
          ? 220
          : isHighRarity
            ? 170
            : 110
        : stage === 'charging'
          ? mode === 'absol'
            ? 120
            : isHighRarity
              ? 110
              : 75
          : mode === 'absol'
            ? 65
            : isHighRarity
              ? 50
              : 24;

    for (let i = 0; i < initialCount; i += 1) {
      particles.push(spawnParticle(stage === 'climax'));
    }

    const startTime = performance.now();
    let rafId = 0;
    let boltTimer = 0;

    const render = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const cx = width * 0.5;
      const cy = height * 0.47;

      ctx.clearRect(0, 0, width, height);

      // 1. VOLUMETRIC CINEMATIC BACKDROP & GOD-RAYS
      ctx.save();
      if (mode === 'absol' && stage === 'charging') {
        // Midnight eclipse vignette
        const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(width, height) * 0.72);
        bg.addColorStop(0, 'rgba(159, 18, 57, 0.42)');
        bg.addColorStop(0.45, 'rgba(30, 14, 58, 0.72)');
        bg.addColorStop(1, 'rgba(2, 6, 23, 0.94)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Rising Volumetric Blood-Moon Eclipse with animated plasma corona
        const moonScale = Math.min(1.12, 0.55 + elapsedSec * 0.24);
        const moonR = Math.min(width, height) * 0.22 * moonScale;
        const moonY = cy - 16 + Math.max(0, 52 - elapsedSec * 36);

        ctx.globalCompositeOperation = 'lighter';
        // Rotating crimson-silver corona rays
        const rayCount = 24;
        for (let i = 0; i < rayCount; i += 1) {
          const a = (i / rayCount) * Math.PI * 2 + elapsedSec * 0.32;
          const rayLen = moonR * (1.7 + 0.35 * Math.sin(elapsedSec * 4 + i * 1.7));
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a - 0.05) * moonR * 0.92, moonY + Math.sin(a - 0.05) * moonR * 0.92);
          ctx.lineTo(cx + Math.cos(a) * rayLen, moonY + Math.sin(a) * rayLen);
          ctx.lineTo(cx + Math.cos(a + 0.05) * moonR * 0.92, moonY + Math.sin(a + 0.05) * moonR * 0.92);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 63, 94, 0.22)' : 'rgba(248, 250, 252, 0.2)';
          ctx.fill();
        }

        // Corona glow ring
        const corona = ctx.createRadialGradient(cx, moonY, moonR * 0.85, cx, moonY, moonR * 1.75);
        corona.addColorStop(0, 'rgba(255,255,255,0.95)');
        corona.addColorStop(0.25, 'rgba(244,63,94,0.85)');
        corona.addColorStop(0.65, 'rgba(139,92,246,0.35)');
        corona.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(cx, moonY, moonR * 1.75, 0, Math.PI * 2);
        ctx.fill();

        // Dark eclipsed core
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#060814';
        ctx.beginPath();
        ctx.arc(cx, moonY, moonR * 0.94, 0, Math.PI * 2);
        ctx.fill();

        // Razor silver crescent rim
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.95)';
        ctx.lineWidth = 4.5;
        ctx.shadowColor = '#fb7185';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(cx, moonY, moonR * 0.95, -Math.PI * 0.72, Math.PI * 0.24);
        ctx.stroke();

        // Piercing crimson lens-flare eyes flare at 0.7s+
        if (elapsedSec > 0.65) {
          const eyeAlpha = Math.min(1, (elapsedSec - 0.65) * 1.6);
          const eyeY = cy - 42;
          ctx.globalAlpha = eyeAlpha;
          [-34, 34].forEach((offsetX) => {
            // Horizontal ruby anamorphic flare
            const flare = ctx.createLinearGradient(cx + offsetX - 65, eyeY, cx + offsetX + 65, eyeY);
            flare.addColorStop(0, 'rgba(244,63,94,0)');
            flare.addColorStop(0.5, 'rgba(255,241,242,0.95)');
            flare.addColorStop(1, 'rgba(244,63,94,0)');
            ctx.fillStyle = flare;
            ctx.fillRect(cx + offsetX - 65, eyeY - 2, 130, 4);

            // Slanted ruby eye core
            ctx.fillStyle = '#f43f5e';
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 24;
            ctx.beginPath();
            ctx.ellipse(cx + offsetX, eyeY, 15, 5, offsetX < 0 ? 0.25 : -0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cx + offsetX, eyeY, 3.5, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      } else if (stage === 'charging') {
        // 3D Volumetric Elemental Vortex + Inward Energy Streams
        ctx.globalCompositeOperation = 'lighter';
        const auraR = Math.min(width, height) * (0.34 + Math.min(0.18, elapsedSec * 0.08));
        const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, auraR);
        aura.addColorStop(0, '#ffffff');
        aura.addColorStop(0.28, `${palette.primary}aa`);
        aura.addColorStop(0.65, `${palette.glow}44`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
        ctx.fill();

        // Rotating 3D Perspective Energy Rings
        for (let r = 0; r < 3; r += 1) {
          const ringPhase = (elapsedSec * 1.15 + r * 0.33) % 1;
          const radius = (1 - ringPhase) * Math.min(width, height) * 0.44 + 36;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(elapsedSec * (r % 2 === 0 ? 1.4 : -1.1) + r);
          ctx.scale(1, 0.55 + r * 0.14);
          ctx.strokeStyle = r % 2 === 0 ? palette.primary : palette.secondary;
          ctx.globalAlpha = Math.sin(ringPhase * Math.PI) * 0.85;
          ctx.lineWidth = 3.5;
          ctx.shadowColor = palette.primary;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (stage === 'revealed') {
        // Persistent Majestic God-Rays Behind Revealed Card
        ctx.globalCompositeOperation = 'lighter';
        const rayCount = mode === 'absol' ? 18 : isHighRarity ? 14 : 8;
        const maxRay = Math.min(width, height) * (mode === 'absol' ? 0.52 : 0.42);
        for (let i = 0; i < rayCount; i += 1) {
          const a = (i / rayCount) * Math.PI * 2 + elapsedSec * 0.22;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a - 0.06) * maxRay, cy + Math.sin(a - 0.06) * maxRay);
          ctx.lineTo(cx + Math.cos(a + 0.06) * maxRay, cy + Math.sin(a + 0.06) * maxRay);
          ctx.closePath();
          ctx.fillStyle =
            mode === 'absol'
              ? i % 2 === 0
                ? 'rgba(248, 250, 252, 0.14)'
                : 'rgba(244, 63, 94, 0.16)'
              : `${palette.primary}1e`;
          ctx.fill();
        }
      }
      ctx.restore();

      // 2. PROCEDURAL FRACTAL LIGHTNING (for Lightning cards, High-Rarity Charging, or Climax!)
      boltTimer += 1;
      const shouldBolt =
        (stage === 'charging' && (element === 'lightning' || isHighRarity) && boltTimer % 7 === 0) ||
        (stage === 'climax' && elapsedSec < 0.55 && boltTimer % 3 === 0);
      if (shouldBolt) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.shadowColor = mode === 'absol' ? '#f43f5e' : palette.primary;
        ctx.shadowBlur = 22;
        const bolts = element === 'lightning' ? 3 : 2;
        for (let b = 0; b < bolts; b += 1) {
          const a = Math.random() * Math.PI * 2;
          const dist = Math.min(width, height) * (0.36 + Math.random() * 0.25);
          const x2 = cx + Math.cos(a) * dist;
          const y2 = cy + Math.sin(a) * dist;
          const boltColor = mode === 'absol' ? '#fda4af' : palette.secondary;
          drawFractalBolt(ctx, cx, cy, x2, y2, 72, 4, boltColor, 2.8);
        }
        ctx.restore();
      }

      // 3. CLIMAX EXPLOSION: TRIPLE ABSOL NIGHT SLASHES + SUPERNOVA FLASH + SHOCKWAVES
      if (stage === 'climax') {
        const diag = Math.hypot(width, height) * 0.92;
        if (mode === 'absol') {
          // Sequential Triple Night Slash: Slash 1 (0s) -> Slash 2 (0.18s) -> Giant X-Cross (0.36s)
          drawCrescentSlash(ctx, cx, cy, diag, -0.62, elapsedSec / 0.55, '#f43f5e');
          drawCrescentSlash(ctx, cx, cy, diag, 0.62, (elapsedSec - 0.18) / 0.55, '#c084fc');
          drawCrescentSlash(ctx, cx, cy, diag * 1.12, -0.18, (elapsedSec - 0.34) / 0.6, '#fb7185');
        }

        // Expanding luminous shockwave rings
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let s = 0; s < 3; s += 1) {
          const st = Math.max(0, elapsedSec - s * 0.11);
          if (st > 0 && st < 0.95) {
            const p = st / 0.95;
            const ringR = p * Math.max(width, height) * 0.62;
            ctx.globalAlpha = (1 - p) * 0.92;
            ctx.strokeStyle = s === 0 ? '#ffffff' : mode === 'absol' ? '#f43f5e' : palette.primary;
            ctx.lineWidth = (1 - p) * 14 + 2;
            ctx.shadowColor = mode === 'absol' ? '#f43f5e' : palette.primary;
            ctx.shadowBlur = 28;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Blinding Supernova Whiteout Flash (peaks strongly then clears smoothly)
        const flashPeak = mode === 'absol' ? 0.38 : 0.18;
        const flashEnd = mode === 'absol' ? 1.35 : 0.95;
        if (elapsedSec < flashEnd) {
          const flashAlpha =
            elapsedSec < flashPeak
              ? Math.min(1, elapsedSec / Math.max(0.08, flashPeak))
              : Math.max(0, 1 - (elapsedSec - flashPeak) / (flashEnd - flashPeak));
          const flashGrad = ctx.createRadialGradient(
            cx,
            cy,
            0,
            cx,
            cy,
            Math.max(width, height) * 0.85,
          );
          flashGrad.addColorStop(0, `rgba(255,255,255,${flashAlpha.toFixed(3)})`);
          flashGrad.addColorStop(
            0.42,
            mode === 'absol'
              ? `rgba(253,164,175,${(flashAlpha * 0.88).toFixed(3)})`
              : `${palette.primary}${Math.round(flashAlpha * 195)
                  .toString(16)
                  .padStart(2, '0')}`,
          );
          flashGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = flashGrad;
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
      }

      // 4. UPDATE & RENDER 3D PROJECTED PARTICLES
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.life += 1;

        if (stage === 'charging') {
          // Swirl tangentially while accelerating inward in 3D depth
          const swirl = mode === 'absol' ? 0.045 : 0.036;
          const nx = p.x * Math.cos(swirl) - p.y * Math.sin(swirl);
          const ny = p.x * Math.sin(swirl) + p.y * Math.cos(swirl);
          p.x = nx * 0.985 + p.vx * 0.4;
          p.y = ny * 0.985 + p.vy * 0.4;
          p.z += p.vz;
        } else if (stage === 'climax') {
          p.x += p.vx;
          p.y += p.vy;
          p.z += p.vz;
          p.vx *= 0.982;
          p.vy *= 0.982;
        } else {
          // Gentle celestial afterglow drift
          p.x += p.vx * 0.25;
          p.y -= 0.75;
          p.z += p.vz * 0.25;
        }

        p.angle += p.vAngle;

        const shouldRespawn =
          stage !== 'climax' && (p.life >= p.maxLife || p.z <= 0.22);
        if (shouldRespawn) {
          particles[i] = spawnParticle(false);
          continue;
        }

        if (p.z <= 0.15 || p.life >= p.maxLife) continue;

        const fov = 320;
        const scale = fov / (fov * p.z);
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;
        const radius = Math.max(1.5, Math.min(28, p.size * scale));
        const lifeFrac = p.life / p.maxLife;
        const alpha =
          lifeFrac < 0.18 ? lifeFrac / 0.18 : Math.max(0, 1 - (lifeFrac - 0.18) / 0.82);

        drawParticleShape(ctx, p, sx, sy, radius, alpha);
      }
      ctx.restore();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [mode, element, rarity, stage]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 ${
        stage === 'climax' ? 'z-30' : stage === 'charging' ? 'z-20' : 'z-0'
      }`}
    />
  );
}
