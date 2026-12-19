import {
  CURRENT_SCHEMA_VERSION,
  type GameState,
  type GradingCompany,
  type GradingServiceTier,
  type MissionId,
  type OwnedCard,
} from '@domain/models/collection';
import {
  DAILY_REWARD_BASE_COINS,
  DAILY_REWARD_STREAK_BONUS,
  DEFAULT_PACK_PRICE_COINS,
  GRADING_SERVICE_COSTS,
  INITIAL_COINS,
  MAX_DAILY_REWARD_COINS,
  findMysteryBoxTier,
  type MysteryBoxTierId,
} from '@domain/models/shop';
import { gradeCardWithRng } from '@domain/services/gradingEngine';
import { createInitialMissions, reconcileMissions } from '@domain/services/missionEngine';
import {
  openBoosterPack,
  openMysteryBox,
  type MysteryBoxOpeningResult,
} from '@domain/services/packOpeningEngine';
import { parseAndValidateGameState } from '@domain/services/saveValidator';
import {
  computeOwnedCardValueUsd,
  computeSellPriceCoins,
} from '@domain/services/valuationEngine';
import type {
  CardCatalogPort,
  ClockPort,
  IdGeneratorPort,
  PriceLookupPort,
  RandomPort,
  StoragePort,
} from '../ports';

export interface GameDependencies {
  readonly catalog: CardCatalogPort;
  readonly storage: StoragePort;
  readonly random: RandomPort;
  readonly clock: ClockPort;
  readonly ids: IdGeneratorPort;
  readonly priceLookup?: PriceLookupPort;
}

export interface RefreshPricesOutcome {
  readonly state: GameState;
  readonly updatedCount: number;
  readonly checkedCount: number;
}

export interface PackOpeningOutcome {
  readonly state: GameState;
  readonly pulledCards: readonly OwnedCard[];
}

export interface MysteryBoxOutcome {
  readonly state: GameState;
  readonly opening: MysteryBoxOpeningResult;
}

export interface GradeCardOutcome {
  readonly state: GameState;
  readonly gradedCard: OwnedCard;
}

export interface SellOutcome {
  readonly state: GameState;
  readonly soldCount: number;
  readonly coinsEarned: number;
}

export interface DailyRewardOutcome {
  readonly state: GameState;
  readonly coinsEarned: number;
  readonly streak: number;
}

export interface DuplicateSalePreview {
  readonly sellableIds: readonly string[];
  readonly totalCoins: number;
}

const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const STREAK_RESET_MS = 48 * 60 * 60 * 1000;
const HYDRATION_CONCURRENCY = 6;

async function hydrateOwnedCards(
  cards: readonly OwnedCard[],
  hydrateCard?: CardCatalogPort['hydrateCard'],
): Promise<OwnedCard[]> {
  if (!hydrateCard || cards.length === 0) return [...cards];

  const uniqueById = new Map<string, OwnedCard['snapshot']>();
  for (const owned of cards) {
    if (!uniqueById.has(owned.cardId)) {
      uniqueById.set(owned.cardId, owned.snapshot);
    }
  }

  const queue = Array.from(uniqueById.entries());
  const resolved = new Map<string, OwnedCard['snapshot']>();
  let cursor = 0;

  const worker = async () => {
    while (cursor < queue.length) {
      const idx = cursor;
      cursor += 1;
      const [id, snapshot] = queue[idx];
      resolved.set(id, await hydrateCard(snapshot));
    }
  };

  const workerCount = Math.min(HYDRATION_CONCURRENCY, queue.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return cards.map((owned) => ({
    ...owned,
    snapshot: resolved.get(owned.cardId) ?? owned.snapshot,
  }));
}

function createInitialGameState(): GameState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile: {
      trainerName: 'Entrenadora',
      coins: INITIAL_COINS,
      freePlayMode: false,
      soundEnabled: true,
      dailyRewardLastClaimed: null,
      stats: {
        packsOpened: 0,
        boxesOpened: 0,
        cardsGraded: 0,
        cardsSold: 0,
        highestPullValueUsd: 0,
        dailyStreak: 0,
      },
    },
    collection: [],
    missions: createInitialMissions(),
  };
}

function chargeCoinsIfRequired(state: GameState, cost: number): number {
  if (state.profile.freePlayMode) return state.profile.coins;
  if (state.profile.coins < cost) {
    throw new Error(
      `Necesitás ${cost} monedas (tenés ${state.profile.coins}). Probá vender repetidas, reclamar el regalo diario o activar Modo Libre.`,
    );
  }
  return state.profile.coins - cost;
}

function highestValueUsd(cards: readonly OwnedCard[], currentMax: number): number {
  return cards.reduce(
    (best, card) => Math.max(best, computeOwnedCardValueUsd(card)),
    currentMax,
  );
}

export function previewDuplicateSale(state: GameState): DuplicateSalePreview {
  const byCardId = new Map<string, OwnedCard[]>();
  for (const card of state.collection) {
    const group = byCardId.get(card.cardId);
    if (group) group.push(card);
    else byCardId.set(card.cardId, [card]);
  }

  const sellableIds: string[] = [];
  let totalCoins = 0;

  for (const group of byCardId.values()) {
    if (group.length <= 1) continue;
    const sortedBestFirst = [...group].sort((a, b) => {
      const aProtected = Number(a.isFavorite) * 2 + Number(a.grade !== null);
      const bProtected = Number(b.isFavorite) * 2 + Number(b.grade !== null);
      if (aProtected !== bProtected) return bProtected - aProtected;
      return computeOwnedCardValueUsd(b) - computeOwnedCardValueUsd(a);
    });

    // Keep index 0 (the single best copy) plus any other favorite or graded copy.
    for (let i = 1; i < sortedBestFirst.length; i += 1) {
      const candidate = sortedBestFirst[i];
      if (candidate.isFavorite || candidate.grade !== null) continue;
      sellableIds.push(candidate.instanceId);
      totalCoins += computeSellPriceCoins(computeOwnedCardValueUsd(candidate));
    }
  }

  return { sellableIds, totalCoins };
}

export function getDailyRewardCooldownMs(state: GameState, nowMs: number): number {
  const last = state.profile.dailyRewardLastClaimed;
  if (!last) return 0;
  const elapsed = nowMs - Date.parse(last);
  if (!Number.isFinite(elapsed) || elapsed >= DAILY_COOLDOWN_MS) return 0;
  return DAILY_COOLDOWN_MS - elapsed;
}

export function createGameService(deps: GameDependencies) {
  const persist = async (next: GameState): Promise<GameState> => {
    const withMissions: GameState = {
      ...next,
      missions: reconcileMissions(next.missions, next.profile.stats, next.collection),
    };
    await deps.storage.saveState(withMissions);
    return withMissions;
  };

  return {
    async loadOrInitializeGame(): Promise<GameState> {
      const loaded = await deps.storage.loadState();
      if (loaded) {
        return {
          ...loaded,
          missions: reconcileMissions(
            loaded.missions,
            loaded.profile.stats,
            loaded.collection,
          ),
        };
      }
      const fresh = createInitialGameState();
      await deps.storage.saveState(fresh);
      return fresh;
    },

    async openBoosterPack(state: GameState, setId: string): Promise<PackOpeningOutcome> {
      const sets = await deps.catalog.listSets();
      const chosenSet = sets.find((s) => s.id === setId);
      const price = chosenSet?.packPriceCoins ?? DEFAULT_PACK_PRICE_COINS;
      const nextCoins = chargeCoinsIfRequired(state, price);

      const pool = await deps.catalog.getSetCards(setId);
      const rawPulled = openBoosterPack(
        pool,
        () => deps.random.next(),
        deps.clock.nowIso(),
        () => deps.ids.nextId(),
      );
      const pulledCards = await hydrateOwnedCards(rawPulled, deps.catalog.hydrateCard);

      const nextCollection = [...pulledCards, ...state.collection];
      const nextState = await persist({
        ...state,
        profile: {
          ...state.profile,
          coins: nextCoins,
          stats: {
            ...state.profile.stats,
            packsOpened: state.profile.stats.packsOpened + 1,
            highestPullValueUsd: highestValueUsd(
              pulledCards,
              state.profile.stats.highestPullValueUsd,
            ),
          },
        },
        collection: nextCollection,
      });

      return { state: nextState, pulledCards };
    },

    async openMysteryBox(
      state: GameState,
      tierId: MysteryBoxTierId,
      setId: string,
    ): Promise<MysteryBoxOutcome> {
      const tier = findMysteryBoxTier(tierId);
      const coinsAfterPurchase = chargeCoinsIfRequired(state, tier.priceCoins);
      const pool = await deps.catalog.getSetCards(setId);

      const rawOpening = openMysteryBox(
        tier,
        pool,
        () => deps.random.next(),
        deps.clock.nowIso(),
        () => deps.ids.nextId(),
      );
      const hydratedCards = await hydrateOwnedCards(
        rawOpening.cards,
        deps.catalog.hydrateCard,
      );
      const featuredCard =
        hydratedCards.find((c) => c.instanceId === rawOpening.featuredCard.instanceId) ??
        rawOpening.featuredCard;
      const opening: MysteryBoxOpeningResult = {
        ...rawOpening,
        cards: hydratedCards,
        featuredCard,
      };

      const nextCollection = [...opening.cards, ...state.collection];
      const nextState = await persist({
        ...state,
        profile: {
          ...state.profile,
          coins: coinsAfterPurchase + opening.bonusCoins,
          stats: {
            ...state.profile.stats,
            boxesOpened: state.profile.stats.boxesOpened + 1,
            packsOpened: state.profile.stats.packsOpened + tier.packCount,
            highestPullValueUsd: highestValueUsd(
              opening.cards,
              state.profile.stats.highestPullValueUsd,
            ),
          },
        },
        collection: nextCollection,
      });

      return { state: nextState, opening };
    },

    async gradeCard(
      state: GameState,
      instanceId: string,
      company: GradingCompany,
      serviceTier: GradingServiceTier,
    ): Promise<GradeCardOutcome> {
      const target = state.collection.find((c) => c.instanceId === instanceId);
      if (!target) throw new Error('No encontramos esa carta en tu álbum.');
      if (target.grade !== null) {
        throw new Error('Esta carta ya está encapsulada y gradeada.');
      }

      const cost = GRADING_SERVICE_COSTS[serviceTier];
      const nextCoins = chargeCoinsIfRequired(state, cost);

      const report = gradeCardWithRng(
        company,
        serviceTier,
        () => deps.random.next(),
        deps.clock.nowIso(),
        undefined,
        target.condition,
      );
      const gradedCard: OwnedCard = { ...target, grade: report };
      const nextCollection = state.collection.map((card) =>
        card.instanceId === instanceId ? gradedCard : card,
      );

      const nextState = await persist({
        ...state,
        profile: {
          ...state.profile,
          coins: nextCoins,
          stats: {
            ...state.profile.stats,
            cardsGraded: state.profile.stats.cardsGraded + 1,
            highestPullValueUsd: highestValueUsd(
              [gradedCard],
              state.profile.stats.highestPullValueUsd,
            ),
          },
        },
        collection: nextCollection,
      });

      return { state: nextState, gradedCard };
    },

    async sellCard(state: GameState, instanceId: string): Promise<SellOutcome> {
      const target = state.collection.find((c) => c.instanceId === instanceId);
      if (!target) throw new Error('No encontramos esa carta en tu álbum.');
      if (target.isFavorite) {
        throw new Error('Quitá la carta de Favoritas antes de venderla.');
      }

      const coinsEarned = computeSellPriceCoins(computeOwnedCardValueUsd(target));
      const nextCollection = state.collection.filter((c) => c.instanceId !== instanceId);

      const nextState = await persist({
        ...state,
        profile: {
          ...state.profile,
          coins: state.profile.coins + coinsEarned,
          stats: {
            ...state.profile.stats,
            cardsSold: state.profile.stats.cardsSold + 1,
          },
        },
        collection: nextCollection,
      });

      return { state: nextState, soldCount: 1, coinsEarned };
    },

    async sellDuplicates(state: GameState): Promise<SellOutcome> {
      const preview = previewDuplicateSale(state);
      if (preview.sellableIds.length === 0) {
        return { state, soldCount: 0, coinsEarned: 0 };
      }

      const sellSet = new Set(preview.sellableIds);
      const nextCollection = state.collection.filter((c) => !sellSet.has(c.instanceId));

      const nextState = await persist({
        ...state,
        profile: {
          ...state.profile,
          coins: state.profile.coins + preview.totalCoins,
          stats: {
            ...state.profile.stats,
            cardsSold: state.profile.stats.cardsSold + preview.sellableIds.length,
          },
        },
        collection: nextCollection,
      });

      return {
        state: nextState,
        soldCount: preview.sellableIds.length,
        coinsEarned: preview.totalCoins,
      };
    },

    async toggleFavorite(state: GameState, instanceId: string): Promise<GameState> {
      const nextCollection = state.collection.map((card) =>
        card.instanceId === instanceId
          ? { ...card, isFavorite: !card.isFavorite }
          : card,
      );
      return persist({ ...state, collection: nextCollection });
    },

    async claimDailyReward(state: GameState): Promise<DailyRewardOutcome> {
      const nowMs = deps.clock.nowMs();
      const cooldown = getDailyRewardCooldownMs(state, nowMs);
      if (cooldown > 0) {
        throw new Error('Ya reclamaste tu regalo diario. ¡Volvé mañana!');
      }

      const lastMs = state.profile.dailyRewardLastClaimed
        ? Date.parse(state.profile.dailyRewardLastClaimed)
        : null;
      const keepsStreak =
        lastMs !== null && Number.isFinite(lastMs) && nowMs - lastMs <= STREAK_RESET_MS;
      const streak = keepsStreak ? state.profile.stats.dailyStreak + 1 : 1;
      const coinsEarned = Math.min(
        MAX_DAILY_REWARD_COINS,
        DAILY_REWARD_BASE_COINS + (streak - 1) * DAILY_REWARD_STREAK_BONUS,
      );

      const nextState = await persist({
        ...state,
        profile: {
          ...state.profile,
          coins: state.profile.coins + coinsEarned,
          dailyRewardLastClaimed: deps.clock.nowIso(),
          stats: {
            ...state.profile.stats,
            dailyStreak: streak,
          },
        },
      });

      return { state: nextState, coinsEarned, streak };
    },

    async claimMissionReward(
      state: GameState,
      missionId: MissionId,
    ): Promise<{ state: GameState; coinsEarned: number }> {
      const target = state.missions.find((m) => m.id === missionId);
      if (!target) throw new Error('Misión no encontrada.');
      if (target.claimed) throw new Error('Esta misión ya fue reclamada.');
      if (target.progress < target.target) {
        throw new Error('Todavía te falta completar esta misión.');
      }

      const nextMissions = state.missions.map((m) =>
        m.id === missionId ? { ...m, claimed: true } : m,
      );

      const nextState = await persist({
        ...state,
        profile: {
          ...state.profile,
          coins: state.profile.coins + target.rewardCoins,
        },
        missions: nextMissions,
      });

      return { state: nextState, coinsEarned: target.rewardCoins };
    },

    async toggleFreePlayMode(state: GameState): Promise<GameState> {
      return persist({
        ...state,
        profile: {
          ...state.profile,
          freePlayMode: !state.profile.freePlayMode,
        },
      });
    },

    async toggleSound(state: GameState): Promise<GameState> {
      return persist({
        ...state,
        profile: {
          ...state.profile,
          soundEnabled: !state.profile.soundEnabled,
        },
      });
    },

    async updateTrainerName(state: GameState, trainerName: string): Promise<GameState> {
      const cleaned = trainerName.trim().slice(0, 32) || 'Entrenadora';
      return persist({
        ...state,
        profile: {
          ...state.profile,
          trainerName: cleaned,
        },
      });
    },

    exportSave(state: GameState): string {
      return JSON.stringify(state, null, 2);
    },

    async importSave(rawJson: string): Promise<GameState> {
      const validated = parseAndValidateGameState(rawJson);
      return persist(validated);
    },

    async resetGame(state: GameState): Promise<GameState> {
      const fresh = createInitialGameState();
      const resetState: GameState = {
        ...fresh,
        profile: {
          ...fresh.profile,
          trainerName: state.profile.trainerName,
          soundEnabled: state.profile.soundEnabled,
        },
      };
      return persist(resetState);
    },

    async refreshCollectionPrices(state: GameState): Promise<RefreshPricesOutcome> {
      if (!deps.priceLookup || state.collection.length === 0) {
        return { state, updatedCount: 0, checkedCount: 0 };
      }

      const uniqueIds = Array.from(
        new Set(
          state.collection
            .map((c) => c.cardId)
            .filter((id) => !id.startsWith('kanto-')),
        ),
      );

      if (uniqueIds.length === 0) {
        return { state, updatedCount: 0, checkedCount: 0 };
      }

      const priceMap = new Map<string, number>();
      let cursor = 0;
      const worker = async () => {
        while (cursor < uniqueIds.length) {
          const idx = cursor;
          cursor += 1;
          const cardId = uniqueIds[idx];
          const livePrice = await deps.priceLookup!.fetchLivePriceUsd(cardId);
          if (typeof livePrice === 'number' && Number.isFinite(livePrice) && livePrice > 0) {
            priceMap.set(cardId, Math.round(livePrice * 100) / 100);
          }
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(HYDRATION_CONCURRENCY, uniqueIds.length) }, () => worker()),
      );

      if (priceMap.size === 0) {
        return { state, updatedCount: 0, checkedCount: uniqueIds.length };
      }

      let updatedCount = 0;
      const nextCollection = state.collection.map((card) => {
        const freshPrice = priceMap.get(card.cardId);
        if (freshPrice === undefined || freshPrice === card.snapshot.baseMarketValueUsd) {
          return card;
        }
        updatedCount += 1;
        return {
          ...card,
          snapshot: {
            ...card.snapshot,
            baseMarketValueUsd: freshPrice,
          },
        };
      });

      if (updatedCount === 0) {
        return { state, updatedCount: 0, checkedCount: uniqueIds.length };
      }

      const nextState = await persist({
        ...state,
        collection: nextCollection,
      });

      return { state: nextState, updatedCount, checkedCount: uniqueIds.length };
    },
  };
}

export type GameService = ReturnType<typeof createGameService>;
