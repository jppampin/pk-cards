import type { CardCatalogPort } from '@application/ports';
import type { CardAttack, CardCategory, CardDefinition, RarityTier, SetSummary } from '@domain/models/card';
import { getFallbackBaseValueUsd } from '@domain/services/valuationEngine';
import type { CatalogCacheStore } from '../storage/indexedDbStorageAdapter';
import {
  EMBEDDED_KANTO_CARDS,
  EMBEDDED_SET_ID,
  EMBEDDED_SET_SUMMARY,
} from './embeddedStarterCatalog';

const TCGDEX_BASE_ES = 'https://api.tcgdex.net/v2/es';
const TCGDEX_BASE_EN = 'https://api.tcgdex.net/v2/en';
const ALLOWED_ASSET_PREFIX = 'https://assets.tcgdex.net/';
const FETCH_TIMEOUT_MS = 8000;

const FEATURED_TCGDEX_SETS: readonly SetSummary[] = [
  {
    id: 'sv03.5',
    name: 'Escarlata y Púrpura — 151',
    releaseDate: '2023-09-22',
    totalCards: 207,
    source: 'tcgdex',
    packPriceCoins: 150,
    accentColor: '#ec4899',
  },
  {
    id: 'sv03',
    name: 'Llamas Obsidianas',
    releaseDate: '2023-08-11',
    totalCards: 230,
    source: 'tcgdex',
    packPriceCoins: 140,
    accentColor: '#f97316',
  },
  {
    id: 'sv02',
    name: 'Evoluciones en Paldea',
    releaseDate: '2023-06-09',
    totalCards: 279,
    source: 'tcgdex',
    packPriceCoins: 130,
    accentColor: '#10b981',
  },
  {
    id: 'sv01',
    name: 'Escarlata y Púrpura',
    releaseDate: '2023-03-31',
    totalCards: 258,
    source: 'tcgdex',
    packPriceCoins: 120,
    accentColor: '#6366f1',
  },
  {
    id: 'swsh7',
    name: 'Cielos Evolutivos',
    releaseDate: '2021-08-27',
    totalCards: 237,
    source: 'tcgdex',
    packPriceCoins: 180,
    accentColor: '#06b6d4',
  },
  {
    id: 'base1',
    name: 'Set Base (1999)',
    releaseDate: '1999-01-09',
    totalCards: 102,
    source: 'tcgdex',
    packPriceCoins: 220,
    accentColor: '#eab308',
  },
];

interface TcgdexCardBrief {
  id?: string;
  localId?: string;
  name?: string;
  image?: string;
}

interface TcgdexSetResponse {
  id?: string;
  name?: string;
  cardCount?: { official?: number; total?: number };
  cards?: TcgdexCardBrief[];
}

interface TcgdexCardDetail {
  id?: string;
  localId?: string;
  name?: string;
  image?: string;
  category?: string;
  hp?: number;
  types?: string[];
  stage?: string;
  illustrator?: string;
  rarity?: string;
  description?: string;
  attacks?: Array<{ name?: string; damage?: string | number; cost?: string[]; effect?: string }>;
  weaknesses?: Array<{ type?: string }>;
  pricing?: {
    tcgplayer?: Record<string, { marketPrice?: number; midPrice?: number } | unknown>;
    cardmarket?: { trend?: number; avg?: number; 'avg-holo'?: number };
  };
}

function sanitizeImage(rawUrl?: string): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const normalized = rawUrl.endsWith('.webp') || rawUrl.endsWith('.png')
    ? rawUrl
    : `${rawUrl}/high.webp`;
  if (!normalized.startsWith(ALLOWED_ASSET_PREFIX)) return undefined;
  return normalized;
}

export function normalizeTcgdexRarity(rawRarity?: string): RarityTier {
  const lower = (rawRarity ?? '').toLowerCase();
  if (
    lower.includes('hyper') ||
    lower.includes('hiper') ||
    lower.includes('secret') ||
    lower.includes('special illustration') ||
    lower.includes('ilustración rara especial') ||
    lower.includes('gold') ||
    lower.includes('rainbow')
  ) {
    return 'secret_rare';
  }
  if (
    lower.includes('ultra') ||
    lower.includes('double rare') ||
    lower.includes('doble rara') ||
    lower.includes('illustration rare') ||
    lower.includes('ilustración rara') ||
    lower.includes('shiny') ||
    lower.includes('vmax') ||
    lower.includes('vstar') ||
    lower.includes(' ex') ||
    lower.includes('gx')
  ) {
    return 'ultra_rare';
  }
  if (lower.includes('holo') || lower.includes('radiant')) {
    return 'holo_rare';
  }
  if (lower.includes('rare') || lower.includes('rara')) {
    return 'rare';
  }
  if (lower.includes('uncommon') || lower.includes('infrecuente')) {
    return 'uncommon';
  }
  return 'common';
}

function estimateRarityFromSetPosition(localId: string, officialCount: number): RarityTier {
  const num = Number.parseInt(localId, 10);
  if (!Number.isFinite(num) || officialCount <= 0) return 'common';
  if (num > officialCount) {
    return num > officialCount + Math.max(8, Math.floor(officialCount * 0.14))
      ? 'secret_rare'
      : 'ultra_rare';
  }
  const ratio = num / officialCount;
  if (ratio > 0.88) return 'holo_rare';
  if (ratio > 0.72) return 'rare';
  if (ratio > 0.42) return 'uncommon';
  return 'common';
}

function extractMarketPriceUsd(detail: TcgdexCardDetail, rarity: RarityTier): number {
  const tcg = detail.pricing?.tcgplayer;
  if (tcg && typeof tcg === 'object') {
    for (const variantKey of ['holofoil', 'reverse-holofoil', 'normal', '1st-edition-holofoil']) {
      const variant = tcg[variantKey] as { marketPrice?: number; midPrice?: number } | undefined;
      if (variant && typeof variant.marketPrice === 'number' && variant.marketPrice > 0) {
        return Math.round(variant.marketPrice * 100) / 100;
      }
      if (variant && typeof variant.midPrice === 'number' && variant.midPrice > 0) {
        return Math.round(variant.midPrice * 100) / 100;
      }
    }
  }
  const cm = detail.pricing?.cardmarket;
  if (cm) {
    const eur = cm['avg-holo'] ?? cm.trend ?? cm.avg;
    if (typeof eur === 'number' && eur > 0) {
      return Math.round(eur * 1.08 * 100) / 100;
    }
  }
  return getFallbackBaseValueUsd(rarity);
}

function normalizeCategory(raw?: string): CardCategory {
  const lower = (raw ?? '').toLowerCase();
  if (lower.includes('trainer') || lower.includes('entrenador')) return 'Trainer';
  if (lower.includes('energy') || lower.includes('energ')) return 'Energy';
  return 'Pokemon';
}

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  if (isOffline()) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function createTcgdexCatalogAdapter(cache: CatalogCacheStore): CardCatalogPort {
  const memorySets = new Map<string, readonly CardDefinition[]>([
    [EMBEDDED_SET_ID, EMBEDDED_KANTO_CARDS],
  ]);
  const inFlightHydrations = new Map<string, Promise<CardDefinition>>();

  const hydrateCard = (card: CardDefinition): Promise<CardDefinition> => {
    if (card.setId === EMBEDDED_SET_ID) return Promise.resolve(card);

    const existing = inFlightHydrations.get(card.id);
    if (existing) return existing;

    const task = (async (): Promise<CardDefinition> => {
      const cached = await cache.getCachedCard(card.id);
      if (cached) return cached;
      if (isOffline()) return card;

      const detail =
        (await fetchJsonWithTimeout<TcgdexCardDetail>(
          `${TCGDEX_BASE_ES}/cards/${encodeURIComponent(card.id)}`,
        )) ??
        (await fetchJsonWithTimeout<TcgdexCardDetail>(
          `${TCGDEX_BASE_EN}/cards/${encodeURIComponent(card.id)}`,
        ));

      if (!detail || !detail.name) return card;

      const rarityTier = detail.rarity
        ? normalizeTcgdexRarity(detail.rarity)
        : card.rarityTier;

      const attacks: CardAttack[] = (detail.attacks ?? [])
        .filter((a) => typeof a.name === 'string')
        .slice(0, 4)
        .map((a) => ({
          name: a.name!,
          damage: a.damage !== undefined ? String(a.damage) : undefined,
          cost: Array.isArray(a.cost) ? a.cost : undefined,
          effect: typeof a.effect === 'string' ? a.effect : undefined,
        }));

      const hydrated: CardDefinition = {
        ...card,
        name: detail.name,
        category: normalizeCategory(detail.category),
        hp: typeof detail.hp === 'number' ? detail.hp : card.hp,
        types: Array.isArray(detail.types) && detail.types.length > 0 ? detail.types : card.types,
        stage: detail.stage ?? card.stage,
        illustrator: detail.illustrator ?? card.illustrator,
        rarityTier,
        rawRarity: detail.rarity ?? card.rawRarity,
        attacks,
        weaknesses: (detail.weaknesses ?? [])
          .map((w) => w.type)
          .filter((t): t is string => Boolean(t)),
        description: detail.description ?? card.description,
        imageUrl: sanitizeImage(detail.image) ?? card.imageUrl,
        baseMarketValueUsd: extractMarketPriceUsd(detail, rarityTier),
      };

      await cache.setCachedCard(hydrated);
      return hydrated;
    })().finally(() => {
      inFlightHydrations.delete(card.id);
    });

    inFlightHydrations.set(card.id, task);
    return task;
  };

  return {
    async listSets(): Promise<readonly SetSummary[]> {
      return [EMBEDDED_SET_SUMMARY, ...FEATURED_TCGDEX_SETS];
    },

    async getSetCards(setId: string): Promise<readonly CardDefinition[]> {
      const inMemory = memorySets.get(setId);
      if (inMemory) return inMemory;

      const fromDb = await cache.getCachedSetCards(setId);
      if (fromDb && fromDb.length > 0) {
        memorySets.set(setId, fromDb);
        return fromDb;
      }

      const setMeta = FEATURED_TCGDEX_SETS.find((s) => s.id === setId);
      const data =
        (await fetchJsonWithTimeout<TcgdexSetResponse>(`${TCGDEX_BASE_ES}/sets/${encodeURIComponent(setId)}`)) ??
        (await fetchJsonWithTimeout<TcgdexSetResponse>(`${TCGDEX_BASE_EN}/sets/${encodeURIComponent(setId)}`));

      if (!data?.cards || data.cards.length === 0) {
        // Offline or network error: gracefully fall back to the embedded Kanto starter pool.
        return EMBEDDED_KANTO_CARDS;
      }

      const officialCount = data.cardCount?.official ?? data.cards.length;
      const setName = data.name ?? setMeta?.name ?? setId;

      const mapped: CardDefinition[] = data.cards
        .filter((brief): brief is Required<Pick<TcgdexCardBrief, 'id' | 'localId' | 'name'>> & TcgdexCardBrief =>
          Boolean(brief.id && brief.localId && brief.name),
        )
        .map((brief) => {
          const rarityTier = estimateRarityFromSetPosition(brief.localId, officialCount);
          return {
            id: brief.id,
            localId: brief.localId,
            setId,
            setName,
            name: brief.name,
            category: 'Pokemon',
            types: ['Pokémon'],
            rarityTier,
            rawRarity: rarityTier,
            attacks: [],
            weaknesses: [],
            imageUrl: sanitizeImage(brief.image),
            baseMarketValueUsd: getFallbackBaseValueUsd(rarityTier),
          };
        });

      if (mapped.length === 0) return EMBEDDED_KANTO_CARDS;

      memorySets.set(setId, mapped);
      await cache.setCachedSetCards(setId, mapped);
      return mapped;
    },

    hydrateCard,
  };
}
