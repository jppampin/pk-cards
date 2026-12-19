import { useEffect, useRef } from 'react';
import type { RarityTier } from '@domain/models/card';
import type { ElementKey } from './ElementalRevealFx';
import {
  advanceSimulationClock,
  easeInAnticipate,
  easeOutSmooth,
} from '../animation/choreography';
import {
  colorWithAlpha,
  getParticleSprite,
  getSoftGlowSprite,
  type ParticleShape,
} from '../animation/canvasSprites';

export interface CinematicCanvasVfxProps {
  readonly mode: 'elemental' | 'absol';
  readonly element: ElementKey;
  readonly rarity: RarityTier;
  readonly stage: 'charging' | 'climax' | 'revealed';
  readonly chargeDurationMs?: number;
  readonly climaxDecayMs?: number;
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
  lifeSec: number;
  maxLifeSec: number;
  color: string;
  secondary: string;
  kind: ParticleShape;
  isBurst: boolean;
}

interface ElementPalette {
  readonly primary: string;
  readonly secondary: string;
  readonly glow: string;
  readonly particleKind: ParticleShape;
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

const MAX_DPR = 1.5;

function collectFractalSegments(
  segments: number[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  depth: number,
): void {
  if (depth <= 0 || displace < 5) {
    segments.push(x1, y1, x2, y2);
    return;
  }
  const midX = (x1 + x2) * 0.5 + (Math.random() - 0.5) * displace;
  const midY = (y1 + y2) * 0.5 + (Math.random() - 0.5) * displace;
  collectFractalSegments(segments, x1, y1, midX, midY, displace * 0.55, depth - 1);
  collectFractalSegments(segments, midX, midY, x2, y2, displace * 0.55, depth - 1);

  if (depth >= 2 && Math.random() < 0.32) {
    const branchX = midX + (Math.random() - 0.5) * displace * 1.3;
    const branchY = midY + (Math.random() - 0.5) * displace * 1.3;
    collectFractalSegments(segments, midX, midY, branchX, branchY, displace * 0.4, depth - 2);
  }
}

function drawBatchedFractalBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  outerColor: string,
  coreColor: string,
): void {
  const segments: number[] = [];
  collectFractalSegments(segments, x1, y1, x2, y2, 68, 4);
  if (segments.length === 0) return;

  ctx.beginPath();
  for (let i = 0; i < segments.length; i += 4) {
    ctx.moveTo(segments[i], segments[i + 1]);
    ctx.lineTo(segments[i + 2], segments[i + 3]);
  }

  // Two-pass additive glow avoids CPU Gaussian blur while staying luminous.
  ctx.lineCap = 'round';
  ctx.strokeStyle = colorWithAlpha(outerColor, 0.38);
  ctx.lineWidth = 7.5;
  ctx.stroke();

  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

function drawCrescentSlash(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number,
  angle: number,
  rawProgress: number,
  accentColor: string,
): void {
  if (rawProgress <= 0 || rawProgress >= 1) return;
  const progress = easeOutSmooth(rawProgress);
  const alpha = rawProgress < 0.22 ? rawProgress / 0.22 : 1 - (rawProgress - 0.22) / 0.78;
  const stretch = Math.min(1.18, 0.35 + progress * 0.85);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';

  const half = length * 0.5 * stretch;
  const curve = 48 * (1 - progress * 0.32);

  // Soft wide outer plasma halo
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.36));
  ctx.beginPath();
  ctx.moveTo(-half * 1.04, 0);
  ctx.quadraticCurveTo(0, -curve * 1.95, half * 1.04, 0);
  ctx.quadraticCurveTo(0, -curve * 0.05, -half * 1.04, 0);
  ctx.closePath();
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Mid plasma blade
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.86));
  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.quadraticCurveTo(0, -curve * 1.45, half, 0);
  ctx.quadraticCurveTo(0, -curve * 0.25, -half, 0);
  ctx.closePath();
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Razor-sharp white crescent core
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.beginPath();
  ctx.moveTo(-half * 0.92, 0);
  ctx.quadraticCurveTo(0, -curve * 0.9, half * 0.92, 0);
  ctx.quadraticCurveTo(0, -curve * 0.45, -half * 0.92, 0);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.restore();
}

function drawParticleSprite(
  ctx: CanvasRenderingContext2D,
  p: Particle3D,
  sx: number,
  sy: number,
  radius: number,
  alpha: number,
): void {
  const sprite = getParticleSprite(p.kind, p.color);
  const drawSize = radius * 4.4;
  ctx.save();
  ctx.translate(sx, sy);
  if (p.kind !== 'orb' && p.kind !== 'ember' && p.kind !== 'bubble') {
    ctx.rotate(p.angle);
  }
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
  ctx.restore();
}

export function CinematicCanvasVfx({
  mode,
  element,
  rarity,
  stage,
  chargeDurationMs = 2400,
  climaxDecayMs = 900,
}: CinematicCanvasVfxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef(stage);
  const chargeDurationSecRef = useRef(Math.max(0.4, chargeDurationMs / 1000));
  const climaxDecaySecRef = useRef(Math.max(0.5, climaxDecayMs / 1000));

  stageRef.current = stage;
  chargeDurationSecRef.current = Math.max(0.4, chargeDurationMs / 1000);
  climaxDecaySecRef.current = Math.max(0.5, climaxDecayMs / 1000);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const palette = ELEMENT_PALETTES[element];
    const isHighRarity =
      mode === 'absol' ||
      rarity === 'secret_rare' ||
      rarity === 'ultra_rare' ||
      rarity === 'holo_rare';
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isCompactScreen = width < 640;

    const resize = () => {
      const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      isCompactScreen = width < 640;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const densityScale = prefersReducedMotion ? 0.35 : isCompactScreen ? 0.7 : 1;

    const spawnParticle = (burst: boolean): Particle3D => {
      const theta = Math.random() * Math.PI * 2;
      if (burst) {
        const speed = (mode === 'absol' ? 540 : isHighRarity ? 460 : 360) * (0.42 + Math.random() * 0.9);
        const kind: ParticleShape =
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
          x: (Math.random() - 0.5) * 34,
          y: (Math.random() - 0.5) * 34,
          z: 0.9 + Math.random() * 1.4,
          vx: Math.cos(theta) * speed,
          vy: Math.sin(theta) * speed,
          vz: -1.1 - Math.random() * 1.4,
          size: 4.5 + Math.random() * 7.5,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 7.5,
          lifeSec: 0,
          maxLifeSec: 0.95 + Math.random() * 0.75,
          color: mode === 'absol' ? (kind === 'feather' ? '#f8fafc' : '#fb7185') : palette.primary,
          secondary: mode === 'absol' ? '#f43f5e' : palette.secondary,
          kind,
          isBurst: true,
        };
      }

      const radius = 150 + Math.random() * 270;
      const kind: ParticleShape =
        mode === 'absol'
          ? Math.random() < 0.6
            ? 'feather'
            : 'spark'
          : palette.particleKind;
      return {
        x: Math.cos(theta) * radius,
        y: Math.sin(theta) * radius,
        z: 0.75 + Math.random() * 2.4,
        vx: -Math.cos(theta) * (58 + Math.random() * 88),
        vy:
          element === 'fire' || element === 'water'
            ? -100 - Math.random() * 115
            : -Math.sin(theta) * (58 + Math.random() * 88),
        vz: -0.85 - Math.random() * 0.95,
        size: 3.4 + Math.random() * 6,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 4.2,
        lifeSec: Math.random() * 0.45,
        maxLifeSec: 1.25 + Math.random() * 1.1,
        color: mode === 'absol' ? (kind === 'feather' ? '#f8fafc' : '#f43f5e') : palette.primary,
        secondary: mode === 'absol' ? '#e879f9' : palette.secondary,
        kind,
        isBurst: false,
      };
    };

    const getTargetCount = (targetStage: CinematicCanvasVfxProps['stage']): number => {
      if (targetStage === 'climax') {
        const base = mode === 'absol' ? 165 : isHighRarity ? 130 : 88;
        return Math.round(base * densityScale);
      }
      if (targetStage === 'charging') {
        const base = mode === 'absol' ? 96 : isHighRarity ? 86 : 62;
        return Math.round(base * densityScale);
      }
      const base = mode === 'absol' ? 52 : isHighRarity ? 40 : 22;
      return Math.round(base * densityScale);
    };

    const particles: Particle3D[] = [];
    let currentStage = stageRef.current;
    let simTimeSec = 0;
    let stageTimeSec = 0;
    let climaxElapsedSec = currentStage === 'climax' ? 0 : Number.POSITIVE_INFINITY;
    let boltAccumSec = 0;
    let ringRotation = 0;
    let moonRayRotation = 0;

    const initialCount = getTargetCount(currentStage);
    for (let i = 0; i < initialCount; i += 1) {
      particles.push(spawnParticle(currentStage === 'climax'));
    }

    const handleStageTransition = (nextStage: CinematicCanvasVfxProps['stage']) => {
      if (nextStage === currentStage) return;
      currentStage = nextStage;
      stageTimeSec = 0;

      if (nextStage === 'climax') {
        climaxElapsedSec = 0;
        const burstCount = getTargetCount('climax');
        // Keep a subset of energized charging particles and propel them outward seamlessly.
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          const angle = Math.atan2(p.y, p.x);
          const kick = mode === 'absol' ? 480 : 380;
          p.vx = Math.cos(angle) * kick;
          p.vy = Math.sin(angle) * kick;
          p.vz = -1.2;
          p.lifeSec = 0;
          p.maxLifeSec = 0.85 + Math.random() * 0.55;
          p.isBurst = true;
        }
        while (particles.length < burstCount) {
          particles.push(spawnParticle(true));
        }
      } else if (nextStage === 'charging') {
        const target = getTargetCount('charging');
        while (particles.length < target) {
          particles.push(spawnParticle(false));
        }
      }
    };

    const moonGlowSprite = getSoftGlowSprite('#f43f5e');
    const eyeGlowSprite = getSoftGlowSprite('#fb7185');
    const primaryGlowSprite = getSoftGlowSprite(palette.primary);

    let lastTimestamp = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const rawDeltaMs = now - lastTimestamp;
      lastTimestamp = now;

      const step = advanceSimulationClock(simTimeSec, rawDeltaMs);
      simTimeSec = step.nextSec;
      const dt = step.dt;

      handleStageTransition(stageRef.current);
      stageTimeSec += dt;
      if (Number.isFinite(climaxElapsedSec)) {
        climaxElapsedSec += dt;
      }

      const cx = width * 0.5;
      const cy = height * 0.47;
      const chargeDurSec = chargeDurationSecRef.current;
      const chargeProgress = currentStage === 'charging' ? Math.min(1, stageTimeSec / chargeDurSec) : 1;
      const accel = easeInAnticipate(chargeProgress);
      const climaxDecaySec = climaxDecaySecRef.current;
      const climaxActive =
        currentStage === 'climax' ||
        (Number.isFinite(climaxElapsedSec) && climaxElapsedSec < climaxDecaySec + 0.55);

      ctx.clearRect(0, 0, width, height);

      // 1. VOLUMETRIC CINEMATIC BACKDROP & ACCELERATING ENERGY AURA
      ctx.save();
      if (mode === 'absol' && currentStage === 'charging') {
        const moonEnter = easeOutSmooth(Math.min(1, stageTimeSec / Math.max(0.8, chargeDurSec * 0.52)));
        const moonScale = 0.62 + moonEnter * 0.36 + accel * 0.18;
        const moonR = Math.min(width, height) * 0.21 * moonScale;
        const moonY = cy - 16 + (1 - moonEnter) * 46;

        moonRayRotation += dt * (0.18 + accel * 0.95);
        ctx.globalCompositeOperation = 'lighter';

        // Baked soft crimson corona glow (drawImage instead of per-frame shadowBlur)
        const coronaSize = moonR * 3.8;
        ctx.globalAlpha = 0.55 + accel * 0.4;
        ctx.drawImage(moonGlowSprite, cx - coronaSize * 0.5, moonY - coronaSize * 0.5, coronaSize, coronaSize);

        // Rotating crimson-silver corona rays accelerating into climax
        const rayCount = 20;
        ctx.globalAlpha = 1;
        for (let i = 0; i < rayCount; i += 1) {
          const a = (i / rayCount) * Math.PI * 2 + moonRayRotation;
          const rayLen = moonR * (1.55 + accel * 0.48 + 0.22 * Math.sin(simTimeSec * (2.6 + accel * 4) + i * 1.7));
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a - 0.05) * moonR * 0.92, moonY + Math.sin(a - 0.05) * moonR * 0.92);
          ctx.lineTo(cx + Math.cos(a) * rayLen, moonY + Math.sin(a) * rayLen);
          ctx.lineTo(cx + Math.cos(a + 0.05) * moonR * 0.92, moonY + Math.sin(a + 0.05) * moonR * 0.92);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 63, 94, 0.22)' : 'rgba(248, 250, 252, 0.18)';
          ctx.fill();
        }

        // Dark eclipsed moon core
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#060814';
        ctx.beginPath();
        ctx.arc(cx, moonY, moonR * 0.94, 0, Math.PI * 2);
        ctx.fill();

        // Two-pass razor silver crescent rim (no shadowBlur)
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.42)';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(cx, moonY, moonR * 0.95, -Math.PI * 0.72, Math.PI * 0.24);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(248, 250, 252, 0.96)';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(cx, moonY, moonR * 0.95, -Math.PI * 0.72, Math.PI * 0.24);
        ctx.stroke();

        // Piercing crimson eyes appear gently then intensify toward climax
        const eyeTriggerSec = chargeDurSec * 0.22;
        if (stageTimeSec > eyeTriggerSec) {
          const eyeAlpha = easeOutSmooth(Math.min(1, (stageTimeSec - eyeTriggerSec) / 0.85));
          const eyeY = cy - 42;
          const eyeGlowSize = 56 + accel * 28;
          for (const offsetX of [-34, 34]) {
            ctx.globalAlpha = eyeAlpha * (0.65 + accel * 0.35);
            ctx.drawImage(
              eyeGlowSprite,
              cx + offsetX - eyeGlowSize * 0.5,
              eyeY - eyeGlowSize * 0.5,
              eyeGlowSize,
              eyeGlowSize,
            );

            // Anamorphic horizontal crimson flare
            const flareHalf = 48 + accel * 34;
            ctx.globalAlpha = eyeAlpha * 0.72;
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(cx + offsetX - flareHalf, eyeY - 1.5, flareHalf * 2, 3);

            ctx.globalAlpha = eyeAlpha;
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.ellipse(cx + offsetX, eyeY, 14, 4.8, offsetX < 0 ? 0.25 : -0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cx + offsetX, eyeY, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (currentStage === 'charging') {
        ctx.globalCompositeOperation = 'lighter';
        const auraSize = Math.min(width, height) * (0.66 + accel * 0.42);
        ctx.globalAlpha = 0.48 + accel * 0.45;
        ctx.drawImage(primaryGlowSprite, cx - auraSize * 0.5, cy - auraSize * 0.5, auraSize, auraSize);

        // Perspective energy rings accelerating inward as charge nears climax
        ringRotation += dt * (0.65 + accel * 3.1);
        for (let r = 0; r < 3; r += 1) {
          const ringSpeed = 0.65 + accel * 1.1;
          const ringPhase = (simTimeSec * ringSpeed + r * 0.33) % 1;
          const radius = (1 - easeInAnticipate(ringPhase)) * Math.min(width, height) * 0.44 + 34;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((r % 2 === 0 ? 1 : -0.82) * ringRotation + r);
          ctx.scale(1, 0.55 + r * 0.14);
          const alpha = Math.sin(ringPhase * Math.PI) * (0.55 + accel * 0.4);
          ctx.globalAlpha = alpha * 0.35;
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = alpha;
          ctx.strokeStyle = r % 2 === 0 ? palette.primary : palette.secondary;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (currentStage === 'revealed') {
        // Gentle majestic god-rays behind revealed card
        const revealFadeIn = easeOutSmooth(Math.min(1, stageTimeSec / 0.55));
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = revealFadeIn;
        const rayCount = mode === 'absol' ? 16 : isHighRarity ? 12 : 8;
        const maxRay = Math.min(width, height) * (mode === 'absol' ? 0.5 : 0.4);
        for (let i = 0; i < rayCount; i += 1) {
          const a = (i / rayCount) * Math.PI * 2 + simTimeSec * 0.18;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a - 0.06) * maxRay, cy + Math.sin(a - 0.06) * maxRay);
          ctx.lineTo(cx + Math.cos(a + 0.06) * maxRay, cy + Math.sin(a + 0.06) * maxRay);
          ctx.closePath();
          ctx.fillStyle =
            mode === 'absol'
              ? i % 2 === 0
                ? 'rgba(248, 250, 252, 0.13)'
                : 'rgba(244, 63, 94, 0.15)'
              : colorWithAlpha(palette.primary, 0.13);
          ctx.fill();
        }
      }
      ctx.restore();

      // 2. DELTA-TIME FRACTAL LIGHTNING (ramps frequency smoothly with charge acceleration)
      boltAccumSec += dt;
      const boltInterval =
        currentStage === 'climax'
          ? 0.065
          : Math.max(0.085, 0.26 - accel * 0.17);
      const canBolt =
        !prefersReducedMotion &&
        ((currentStage === 'charging' && (element === 'lightning' || isHighRarity)) ||
          (climaxActive && climaxElapsedSec < 0.58));

      if (canBolt && boltAccumSec >= boltInterval) {
        boltAccumSec = 0;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const bolts = element === 'lightning' ? 2 : 1;
        const outerColor = mode === 'absol' ? '#f43f5e' : palette.primary;
        const coreColor = mode === 'absol' ? '#ffe4e6' : palette.secondary;
        for (let b = 0; b < bolts; b += 1) {
          const a = Math.random() * Math.PI * 2;
          const dist = Math.min(width, height) * (0.34 + Math.random() * 0.24);
          drawBatchedFractalBolt(
            ctx,
            cx,
            cy,
            cx + Math.cos(a) * dist,
            cy + Math.sin(a) * dist,
            outerColor,
            coreColor,
          );
        }
        ctx.restore();
      }

      // 3. CONTINUOUS CLIMAX EXPLOSION (runs smoothly across climax -> revealed without hard cut)
      if (climaxActive) {
        const t = climaxElapsedSec;
        const diag = Math.hypot(width, height) * 0.92;
        if (mode === 'absol') {
          drawCrescentSlash(ctx, cx, cy, diag, -0.62, t / 0.62, '#f43f5e');
          drawCrescentSlash(ctx, cx, cy, diag, 0.62, (t - 0.19) / 0.62, '#c084fc');
          drawCrescentSlash(ctx, cx, cy, diag * 1.12, -0.18, (t - 0.36) / 0.68, '#fb7185');
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let s = 0; s < 3; s += 1) {
          const st = t - s * 0.12;
          const ringDuration = climaxDecaySec;
          if (st > 0 && st < ringDuration) {
            const p = easeOutSmooth(st / ringDuration);
            const ringR = p * Math.max(width, height) * 0.64;
            const ringAlpha = (1 - st / ringDuration) * 0.88;
            const ringColor = s === 0 ? '#ffffff' : mode === 'absol' ? '#f43f5e' : palette.primary;

            // Soft additive outer glow ring
            ctx.globalAlpha = ringAlpha * 0.35;
            ctx.strokeStyle = ringColor;
            ctx.lineWidth = (1 - p) * 24 + 6;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
            ctx.stroke();

            // Crisp core ring
            ctx.globalAlpha = ringAlpha;
            ctx.lineWidth = (1 - p) * 10 + 2;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Smooth flash envelope using pre-baked glow sprite (zero per-frame gradient alloc)
        const flashPeak = mode === 'absol' ? 0.34 : 0.16;
        const flashEnd = mode === 'absol' ? 1.15 : 0.82;
        if (t < flashEnd) {
          const flashAlpha =
            t < flashPeak
              ? easeInAnticipate(t / Math.max(0.08, flashPeak))
              : 1 - easeOutSmooth((t - flashPeak) / (flashEnd - flashPeak));
          const flashSize = Math.max(width, height) * 1.8;
          ctx.globalAlpha = Math.max(0, Math.min(0.92, flashAlpha));
          ctx.drawImage(
            mode === 'absol' ? eyeGlowSprite : primaryGlowSprite,
            cx - flashSize * 0.5,
            cy - flashSize * 0.5,
            flashSize,
            flashSize,
          );
        }
        ctx.restore();
      }

      // 4. UPDATE & RENDER DELTA-TIME 3D PARTICLES VIA OFFSCREEN SPRITES
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const targetAmbient = getTargetCount('revealed');
      const swirlRate = (mode === 'absol' ? 1.15 : 0.9) + accel * (mode === 'absol' ? 3.2 : 2.5);
      const inwardDecay = Math.pow(0.988 - accel * 0.022, dt * 60);
      const burstDrag = Math.pow(0.976, dt * 60);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.lifeSec += dt;

        if (currentStage === 'charging') {
          const angleStep = swirlRate * dt;
          const cosA = Math.cos(angleStep);
          const sinA = Math.sin(angleStep);
          const nx = p.x * cosA - p.y * sinA;
          const ny = p.x * sinA + p.y * cosA;
          const speedBoost = 0.65 + accel * 1.55;
          p.x = nx * inwardDecay + p.vx * dt * 0.45 * speedBoost;
          p.y = ny * inwardDecay + p.vy * dt * 0.45 * speedBoost;
          p.z += p.vz * dt * speedBoost;
        } else if (p.isBurst) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.vx *= burstDrag;
          p.vy *= burstDrag;
        } else {
          p.x += p.vx * dt * 0.24;
          p.y -= 44 * dt;
          p.z += p.vz * dt * 0.25;
        }

        p.angle += p.vAngle * dt;

        if (p.lifeSec >= p.maxLifeSec || p.z <= 0.18) {
          if (currentStage === 'charging') {
            particles[i] = spawnParticle(false);
          } else if (currentStage === 'revealed') {
            if (particles.length > targetAmbient) {
              particles.splice(i, 1);
            } else {
              particles[i] = spawnParticle(false);
            }
          } else {
            particles.splice(i, 1);
          }
          continue;
        }

        const fov = 320;
        const scale = fov / (fov * p.z);
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;
        if (sx < -64 || sx > width + 64 || sy < -64 || sy > height + 64) {
          continue;
        }

        const radius = Math.max(1.5, Math.min(26, p.size * scale));
        const lifeFrac = p.lifeSec / p.maxLifeSec;
        const alpha =
          lifeFrac < 0.16 ? lifeFrac / 0.16 : Math.max(0, 1 - (lifeFrac - 0.16) / 0.84);

        drawParticleSprite(ctx, p, sx, sy, radius, alpha);
      }
      ctx.restore();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [mode, element, rarity]);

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
