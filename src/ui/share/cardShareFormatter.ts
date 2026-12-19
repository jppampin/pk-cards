import { FINISH_LABELS_ES, RARITY_LABELS_ES } from '@domain/models/card';
import type { OwnedCard } from '@domain/models/collection';
import { computeOwnedCardValueUsd } from '@domain/services/valuationEngine';

export type ShareMessagePreset = 'hype' | 'value' | 'short';

export interface ShareCapabilities {
  readonly canShareFiles: boolean;
  readonly canShareText: boolean;
  readonly canCopyText: boolean;
}

export interface NavigatorLike {
  readonly share?: (data?: ShareData) => Promise<void>;
  readonly canShare?: (data?: ShareData) => boolean;
  readonly clipboard?: {
    readonly writeText?: (text: string) => Promise<void>;
  };
}

const MAX_WHATSAPP_MESSAGE_LENGTH = 900;
const MAX_SLUG_LENGTH = 42;

function toSafeSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, '');
}

export function buildCardShareMessage(
  card: OwnedCard,
  trainerName: string,
  preset: ShareMessagePreset = 'hype',
): string {
  const { snapshot, finish, grade } = card;
  const valueUsd = computeOwnedCardValueUsd(card).toFixed(2);
  const finishLabel = FINISH_LABELS_ES[finish];
  const rarityLabel = RARITY_LABELS_ES[snapshot.rarityTier];
  const cleanTrainer = trainerName.trim() || 'Entrenadora';

  if (preset === 'short') {
    if (grade) {
      return `✨ Mirá mi ${snapshot.name} (${grade.company} ${grade.overallGrade}) en PokéVault — $${valueUsd} USD!`;
    }
    return `✨ Mirá mi ${snapshot.name} (${finishLabel}) de ${snapshot.setName} en PokéVault!`;
  }

  if (preset === 'value') {
    const gradeLine = grade
      ? `🏆 Slab: ${grade.company} ${grade.label} (#${grade.certNumber})`
      : `🎨 Acabado: ${finishLabel} • ${rarityLabel}`;
    return [
      `💎 ${snapshot.name} (${snapshot.setName} #${snapshot.localId})`,
      gradeLine,
      `💵 Valor estimado: $${valueUsd} USD`,
      `📦 Colección de ${cleanTrainer} en PokéVault`,
    ].join('\n');
  }

  // preset === 'hype'
  if (grade) {
    const intro = grade.isPristine
      ? `👑🔥 ¡LOCURA TOTAL! Saqué ${grade.company} ${grade.label} en mi ${snapshot.name}!`
      : `🏆✨ ¡Mirá este Slab ${grade.company} ${grade.label} de mi ${snapshot.name}!`;
    return [
      intro,
      `📚 ${snapshot.setName} (#${snapshot.localId}) • ${finishLabel}`,
      `💵 Valuada en $${valueUsd} USD • Colección de ${cleanTrainer} en PokéVault`,
    ].join('\n');
  }

  return [
    `✨🔥 ¡Mirá la carta que tengo en mi colección de PokéVault!`,
    `🃏 ${snapshot.name} (${rarityLabel} • ${finishLabel})`,
    `📚 ${snapshot.setName} (#${snapshot.localId}) • Valuada en $${valueUsd} USD`,
  ].join('\n');
}

export function buildShareFilename(card: OwnedCard): string {
  const nameSlug = toSafeSlug(card.snapshot.name) || 'carta';
  if (card.grade) {
    const companySlug = toSafeSlug(card.grade.company);
    const gradeNum = Math.round(card.grade.overallGrade);
    return `pokevault-${nameSlug}-${companySlug}-${gradeNum}.png`;
  }
  return `pokevault-${nameSlug}.png`;
}

export function buildWhatsAppShareUrl(message: string): string {
  const trimmed = message.trim().slice(0, MAX_WHATSAPP_MESSAGE_LENGTH);
  return `https://wa.me/?text=${encodeURIComponent(trimmed)}`;
}

export function detectShareCapabilities(nav: NavigatorLike | undefined): ShareCapabilities {
  if (!nav) {
    return {
      canShareFiles: false,
      canShareText: false,
      canCopyText: false,
    };
  }

  const canShareText = typeof nav.share === 'function';
  let canShareFiles = false;
  if (canShareText && typeof nav.canShare === 'function') {
    try {
      const probe =
        typeof File === 'function'
          ? new File([''], 'probe.png', { type: 'image/png' })
          : ({ name: 'probe.png', type: 'image/png' } as unknown as File);
      canShareFiles = nav.canShare({ files: [probe] });
    } catch {
      canShareFiles = false;
    }
  }

  const canCopyText = typeof nav.clipboard?.writeText === 'function';
  return {
    canShareFiles,
    canShareText,
    canCopyText,
  };
}
