import { FINISH_LABELS_ES, RARITY_LABELS_ES, type RarityTier } from '@domain/models/card';
import type { OwnedCard } from '@domain/models/collection';
import { computeOwnedCardValueUsd } from '@domain/services/valuationEngine';
import { resolveCardImageSrc } from '../animation/imagePreloader';
import { buildShareFilename } from './cardShareFormatter';

export interface CardShareAsset {
  readonly blob: Blob;
  readonly file: File;
  readonly previewUrl: string;
  readonly filename: string;
}

const CANVAS_W = 900;
const CANVAS_H = 1260;

const RARITY_THEMES: Record<
  RarityTier,
  { bgTop: string; bgBottom: string; accent: string; badgeBg: string; badgeText: string }
> = {
  common: {
    bgTop: '#1e293b',
    bgBottom: '#020617',
    accent: '#94a3b8',
    badgeBg: '#334155',
    badgeText: '#f1f5f9',
  },
  uncommon: {
    bgTop: '#064e3b',
    bgBottom: '#020617',
    accent: '#34d399',
    badgeBg: '#047857',
    badgeText: '#ecfdf5',
  },
  rare: {
    bgTop: '#0c4a6e',
    bgBottom: '#020617',
    accent: '#38bdf8',
    badgeBg: '#0284c7',
    badgeText: '#f0f9ff',
  },
  holo_rare: {
    bgTop: '#3b0764',
    bgBottom: '#020617',
    accent: '#a78bfa',
    badgeBg: '#7c3aed',
    badgeText: '#f5f3ff',
  },
  ultra_rare: {
    bgTop: '#701a75',
    bgBottom: '#090d1f',
    accent: '#f472b6',
    badgeBg: '#c026d3',
    badgeText: '#fdf4ff',
  },
  secret_rare: {
    bgTop: '#78350f',
    bgBottom: '#090d1f',
    accent: '#fbbf24',
    badgeBg: '#f59e0b',
    badgeText: '#0f172a',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(radius, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}…`;
}

function loadImageForCanvas(rawUrl?: string): Promise<HTMLImageElement | null> {
  if (!rawUrl || typeof Image === 'undefined') return Promise.resolve(null);
  const src = resolveCardImageSrc(rawUrl);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    let settled = false;
    const finish = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(null), 4000);
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

function paintCardArtwork(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  card: OwnedCard,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
): void {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const dx = x + (w - drawW) * 0.5;
    const dy = y + (h - drawH) * 0.5;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  } else {
    const fallbackGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    fallbackGrad.addColorStop(0, '#312e81');
    fallbackGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fitText(ctx, card.snapshot.name, w - 48), x + w * 0.5, y + h * 0.48);

    ctx.fillStyle = accent;
    ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(fitText(ctx, card.snapshot.setName, w - 48), x + w * 0.5, y + h * 0.56);
    ctx.textAlign = 'left';
  }

  // Subtle diagonal holo sheen for non-normal finishes
  if (card.finish !== 'normal') {
    const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.42, 'rgba(255,255,255,0.16)');
    sheen.addColorStop(0.5, 'rgba(253,224,71,0.12)');
    sheen.addColorStop(0.58, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, w, h);
  }

  ctx.restore();
}

function drawPostcard(
  ctx: CanvasRenderingContext2D,
  card: OwnedCard,
  trainerName: string,
  img: HTMLImageElement | null,
): void {
  const theme = RARITY_THEMES[card.snapshot.rarityTier];
  const valueUsd = computeOwnedCardValueUsd(card);
  const cleanTrainer = trainerName.trim() || 'Entrenadora';

  // 1. Rich background gradient
  const bg = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(0.55, '#0f172a');
  bg.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Luminous radial glow behind card
  const aura = ctx.createRadialGradient(CANVAS_W * 0.5, 530, 60, CANVAS_W * 0.5, 530, 480);
  aura.addColorStop(0, `${theme.accent}55`);
  aura.addColorStop(0.6, `${theme.accent}18`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle decorative border frame
  drawRoundedRect(ctx, 26, 26, CANVAS_W - 52, CANVAS_H - 52, 40);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 2. Top Brand Header
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('✨ POKÉVAULT', 60, 88);

  const trainerPill = `Colección de ${cleanTrainer}`;
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  const pillText = fitText(ctx, trainerPill, 390);
  const pillW = ctx.measureText(pillText).width + 38;
  drawRoundedRect(ctx, CANVAS_W - 60 - pillW, 54, pillW, 44, 22);
  ctx.fillStyle = 'rgba(15,23,42,0.75)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(pillText, CANVAS_W - 60 - pillW + 19, 83);

  // 3. Center Card or Acrylic Graded Slab
  if (card.grade) {
    const slabW = 552;
    const slabH = 856;
    const slabX = (CANVAS_W - slabW) * 0.5;
    const slabY = 128;

    // Acrylic outer shell
    drawRoundedRect(ctx, slabX, slabY, slabW, slabH, 34);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fill();
    ctx.strokeStyle = card.grade.isPristine ? '#fbbf24' : 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Certification header bar
    const headerX = slabX + 20;
    const headerY = slabY + 20;
    const headerW = slabW - 40;
    const headerH = 112;
    drawRoundedRect(ctx, headerX, headerY, headerW, headerH, 20);
    const headerGrad = ctx.createLinearGradient(headerX, headerY, headerX + headerW, headerY);
    if (card.grade.isPristine) {
      headerGrad.addColorStop(0, '#09090b');
      headerGrad.addColorStop(0.5, '#78350f');
      headerGrad.addColorStop(1, '#09090b');
    } else if (card.grade.company === 'PSA') {
      headerGrad.addColorStop(0, '#b91c1c');
      headerGrad.addColorStop(1, '#e11d48');
    } else if (card.grade.company === 'BGS') {
      headerGrad.addColorStop(0, '#d97706');
      headerGrad.addColorStop(1, '#facc15');
    } else {
      headerGrad.addColorStop(0, '#4338ca');
      headerGrad.addColorStop(1, '#9333ea');
    }
    ctx.fillStyle = headerGrad;
    ctx.fill();

    const darkHeaderText = card.grade.company === 'BGS' && !card.grade.isPristine;
    ctx.fillStyle = darkHeaderText ? '#0f172a' : card.grade.isPristine ? '#fde047' : '#ffffff';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `${card.grade.company} • ${fitText(ctx, card.grade.label, 330)}`,
      headerX + 20,
      headerY + 44,
    );
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.globalAlpha = 0.88;
    ctx.fillText(`CERT #${card.grade.certNumber}`, headerX + 20, headerY + 76);
    ctx.fillText(
      `C ${card.grade.subgrades.centering.toFixed(1)} · Es ${card.grade.subgrades.corners.toFixed(1)} · B ${card.grade.subgrades.edges.toFixed(1)} · S ${card.grade.subgrades.surface.toFixed(1)}`,
      headerX + 20,
      headerY + 100,
    );
    ctx.globalAlpha = 1;

    // Big grade badge
    drawRoundedRect(ctx, headerX + headerW - 92, headerY + 16, 74, 80, 16);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fill();
    ctx.fillStyle = card.grade.isPristine ? '#fde047' : '#ffffff';
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(card.grade.overallGrade), headerX + headerW - 55, headerY + 72);
    ctx.textAlign = 'left';

    // Card inside slab
    const cardW = 486;
    const cardH = 680;
    const cardX = (CANVAS_W - cardW) * 0.5;
    const cardY = headerY + headerH + 22;
    paintCardArtwork(ctx, img, card, cardX, cardY, cardW, cardH, theme.accent);
  } else {
    const cardW = 556;
    const cardH = 778;
    const cardX = (CANVAS_W - cardW) * 0.5;
    const cardY = 152;

    drawRoundedRect(ctx, cardX - 8, cardY - 8, cardW + 16, cardH + 16, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    paintCardArtwork(ctx, img, card, cardX, cardY, cardW, cardH, theme.accent);
  }

  // 4. Bottom Collector Plaque
  const plaqueX = 60;
  const plaqueY = 1016;
  const plaqueW = CANVAS_W - 120;
  const plaqueH = 186;
  drawRoundedRect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 28);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Card Name & Set
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(fitText(ctx, card.snapshot.name, 495), plaqueX + 28, plaqueY + 62);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    fitText(ctx, `${card.snapshot.setName}  •  #${card.snapshot.localId}`, 495),
    plaqueX + 28,
    plaqueY + 100,
  );

  // Rarity + Finish Pills
  const rarityText = RARITY_LABELS_ES[card.snapshot.rarityTier].toUpperCase();
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  const rarW = ctx.measureText(rarityText).width + 28;
  drawRoundedRect(ctx, plaqueX + 28, plaqueY + 122, rarW, 38, 19);
  ctx.fillStyle = theme.badgeBg;
  ctx.fill();
  ctx.fillStyle = theme.badgeText;
  ctx.fillText(rarityText, plaqueX + 42, plaqueY + 147);

  const finishText = FINISH_LABELS_ES[card.finish];
  const finW = ctx.measureText(finishText).width + 28;
  drawRoundedRect(ctx, plaqueX + 28 + rarW + 12, plaqueY + 122, finW, 38, 19);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.fillText(finishText, plaqueX + 28 + rarW + 26, plaqueY + 147);

  // Value USD Box on Right
  const valW = 228;
  const valH = 122;
  const valX = plaqueX + plaqueW - valW - 24;
  const valY = plaqueY + 32;
  drawRoundedRect(ctx, valX, valY, valW, valH, 22);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#a7f3d0';
  ctx.font = '800 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('VALOR ESTIMADO', valX + valW * 0.5, valY + 38);

  ctx.fillStyle = '#34d399';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  ctx.fillText(fitText(ctx, `$${valueUsd.toFixed(2)}`, valW - 20), valX + valW * 0.5, valY + 86);

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('USD', valX + valW * 0.5, valY + 110);
  ctx.textAlign = 'left';
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo generar la imagen PNG de la carta.'));
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}

export async function renderCardSharePng(
  card: OwnedCard,
  trainerName: string,
): Promise<CardShareAsset> {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D no disponible en este navegador.');
  }

  const loadedImg = await loadImageForCanvas(card.snapshot.imageUrl);
  drawPostcard(ctx, card, trainerName, loadedImg);

  let blob: Blob;
  try {
    blob = await canvasToPngBlob(canvas);
  } catch {
    // HTML5 Canvas origin-clean flag cannot be reset via clearRect; create a fresh canvas for safe vector fallback.
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = CANVAS_W;
    fallbackCanvas.height = CANVAS_H;
    const fallbackCtx = fallbackCanvas.getContext('2d');
    if (!fallbackCtx) {
      throw new Error('Canvas 2D no disponible para generar respaldo de la postal.');
    }
    drawPostcard(fallbackCtx, card, trainerName, null);
    blob = await canvasToPngBlob(fallbackCanvas);
  }

  const filename = buildShareFilename(card);
  const file = new File([blob], filename, { type: 'image/png' });
  const previewUrl = URL.createObjectURL(blob);

  return {
    blob,
    file,
    previewUrl,
    filename,
  };
}
