import type { CardCatalogPort, PriceLookupPort } from '@application/ports';
import type { CardDefinition, RarityTier, SetSummary } from '@domain/models/card';
import type { CatalogCacheStore } from '../storage/indexedDbStorageAdapter';
import {
  EMBEDDED_KANTO_CARDS,
  EMBEDDED_SET_ID,
  EMBEDDED_SET_SUMMARY,
} from './embeddedStarterCatalog';

const TCGDEX_BASE_ES = 'https://api.tcgdex.net/v2/es';
const TCGDEX_BASE_EN = 'https://api.tcgdex.net/v2/en';
const ALLOWED_ASSET_PREFIX = 'https://assets.tcgdex.net/';
const LOCAL_CARD_IMAGE_RE = /^\/cards\/[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+\.webp$/;
const FETCH_TIMEOUT_MS = 8000;

const DEFAULT_OFFLINE_SETS: readonly SetSummary[] = [
  {
    id: 'sv03.5',
    name: 'Escarlata y Púrpura — 151',
    releaseDate: '2023-09-22',
    totalCards: 207,
    source: 'offline',
    packPriceCoins: 150,
    accentColor: '#ec4899',
  },
  {
    id: 'sv03',
    name: 'Llamas Obsidianas',
    releaseDate: '2023-08-11',
    totalCards: 230,
    source: 'offline',
    packPriceCoins: 140,
    accentColor: '#f97316',
  },
  {
    id: 'sv02',
    name: 'Evoluciones en Paldea',
    releaseDate: '2023-06-09',
    totalCards: 279,
    source: 'offline',
    packPriceCoins: 130,
    accentColor: '#10b981',
  },
  {
    id: 'sv01',
    name: 'Escarlata y Púrpura',
    releaseDate: '2023-03-31',
    totalCards: 258,
    source: 'offline',
    packPriceCoins: 120,
    accentColor: '#6366f1',
  },
  {
    id: 'swsh7',
    name: 'Cielos Evolutivos',
    releaseDate: '2021-08-27',
    totalCards: 237,
    source: 'offline',
    packPriceCoins: 180,
    accentColor: '#06b6d4',
  },
  {
    id: 'base1',
    name: 'Set Base (1999)',
    releaseDate: '1999-01-09',
    totalCards: 69,
    source: 'offline',
    packPriceCoins: 220,
    accentColor: '#eab308',
  },
  {
    id: 'me01',
    name: 'Megaevolución',
    releaseDate: '2025-09-26',
    totalCards: 188,
    source: 'offline',
    packPriceCoins: 170,
    accentColor: '#e11d48',
  },
  {
    id: 'xyp',
    name: 'XY Cartas de promoción',
    releaseDate: '2013-10-12',
    totalCards: 211,
    source: 'offline',
    packPriceCoins: 190,
    accentColor: '#8b5cf6',
  },
  {
    id: 'B1',
    name: 'Mega Rising',
    releaseDate: '2025-10-30',
    totalCards: 331,
    source: 'offline',
    packPriceCoins: 180,
    accentColor: '#be123c',
  },
];

interface OfflineCatalogIndex {
  syncedAt?: string;
  sets?: SetSummary[];
}

interface TcgdexPriceDetail {
  pricing?: {
    tcgplayer?: Record<string, { marketPrice?: number; midPrice?: number } | unknown>;
    cardmarket?: { trend?: number; avg?: number; 'avg-holo'?: number };
  };
}

export function sanitizeCardImageUrl(rawUrl?: string): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  if (LOCAL_CARD_IMAGE_RE.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith(ALLOWED_ASSET_PREFIX)) return rawUrl;
  return undefined;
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

function getBaseUrl(): string {
  const base =
    typeof import.meta !== 'undefined' &&
    typeof import.meta.env?.BASE_URL === 'string' &&
    import.meta.env.BASE_URL.length > 0
      ? import.meta.env.BASE_URL
      : '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

async function fetchJsonWithTimeout<T>(url: string, allowOfflineLocal = false): Promise<T | null> {
  if (!allowOfflineLocal && isOffline()) return null;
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

function extractLiveMarketPriceUsd(detail: TcgdexPriceDetail): number | null {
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
  return null;
}

/**
 * Local-first offline catalog adapter: reads pre-downloaded Spanish JSON sets
 * and local `/cards/*.webp` artwork without depending on external APIs.
 */
export function createTcgdexCatalogAdapter(cache: CatalogCacheStore): CardCatalogPort {
  const memorySets = new Map<string, readonly CardDefinition[]>([
    [EMBEDDED_SET_ID, EMBEDDED_KANTO_CARDS],
  ]);
  let cachedSetList: readonly SetSummary[] | null = null;

  return {
    async listSets(): Promise<readonly SetSummary[]> {
      if (cachedSetList) return cachedSetList;

      const localIndex = await fetchJsonWithTimeout<OfflineCatalogIndex>(
        `${getBaseUrl()}catalog/index.json`,
        true,
      );
      const localSets =
        localIndex?.sets && localIndex.sets.length > 0
          ? localIndex.sets
          : DEFAULT_OFFLINE_SETS;

      cachedSetList = [EMBEDDED_SET_SUMMARY, ...localSets];
      return cachedSetList;
    },

    async getSetCards(setId: string): Promise<readonly CardDefinition[]> {
      const inMemory = memorySets.get(setId);
      if (inMemory) return inMemory;

      const safeSetId = setId.replace(/[^a-zA-Z0-9._-]/g, '');
      const localCards = await fetchJsonWithTimeout<CardDefinition[]>(
        `${getBaseUrl()}catalog/${safeSetId}.json`,
        true,
      );

      if (Array.isArray(localCards) && localCards.length > 0) {
        const sanitized = localCards.map((card) => ({
          ...card,
          imageUrl: sanitizeCardImageUrl(card.imageUrl),
        }));
        memorySets.set(setId, sanitized);
        await cache.setCachedSetCards(setId, sanitized);
        return sanitized;
      }

      const fromDb = await cache.getCachedSetCards(setId);
      if (fromDb && fromDb.length > 0) {
        memorySets.set(setId, fromDb);
        return fromDb;
      }

      return EMBEDDED_KANTO_CARDS;
    },
  };
}

/**
 * Optional online-only market price verifier: queries TCGdex ONLY when the
 * user requests a live price check and network is available.
 */
export function createTcgdexPriceLookupAdapter(): PriceLookupPort {
  const inFlight = new Map<string, Promise<number | null>>();

  return {
    fetchLivePriceUsd(cardId: string): Promise<number | null> {
      if (isOffline()) return Promise.resolve(null);
      const existing = inFlight.get(cardId);
      if (existing) return existing;

      const task = (async (): Promise<number | null> => {
        const detailEs = await fetchJsonWithTimeout<TcgdexPriceDetail>(
          `${TCGDEX_BASE_ES}/cards/${encodeURIComponent(cardId)}`,
        );
        const priceEs = detailEs ? extractLiveMarketPriceUsd(detailEs) : null;
        if (priceEs !== null) return priceEs;

        const detailEn = await fetchJsonWithTimeout<TcgdexPriceDetail>(
          `${TCGDEX_BASE_EN}/cards/${encodeURIComponent(cardId)}`,
        );
        return detailEn ? extractLiveMarketPriceUsd(detailEn) : null;
      })().finally(() => {
        inFlight.delete(cardId);
      });

      inFlight.set(cardId, task);
      return task;
    },
  };
}
