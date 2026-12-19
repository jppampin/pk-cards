import { describe, expect, it } from 'vitest';
import type { CardDefinition, RarityTier, SetSummary } from '@domain/models/card';
import type { GameState } from '@domain/models/collection';
import { INITIAL_COINS } from '@domain/models/shop';
import type {
  CardCatalogPort,
  ClockPort,
  IdGeneratorPort,
  RandomPort,
  StoragePort,
} from '../../ports';
import { createGameService } from '../gameUseCases';

function makeCard(id: string, rarityTier: RarityTier, value = 2): CardDefinition {
  return {
    id,
    localId: id,
    setId: 'kanto-151',
    setName: 'Clásicos de Kanto',
    name: `Card ${id}`,
    category: 'Pokemon',
    hp: 90,
    types: ['Fuego'],
    rarityTier,
    rawRarity: rarityTier,
    attacks: [],
    weaknesses: ['Agua'],
    baseMarketValueUsd: value,
  };
}

function buildTestHarness(initialNowMs = Date.parse('2026-12-19T12:00:00.000Z')) {
  let saved: GameState | null = null;
  let currentMs = initialNowMs;
  let idSeq = 0;
  let rngIdx = 0;
  const rngSeq = [0.15, 0.4, 0.72, 0.91, 0.97];

  const cards: CardDefinition[] = [
    makeCard('c1', 'common', 0.3),
    makeCard('c2', 'common', 0.3),
    makeCard('u1', 'uncommon', 0.8),
    makeCard('r1', 'rare', 2.5),
    makeCard('h1', 'holo_rare', 7),
    makeCard('ur1', 'ultra_rare', 24),
    makeCard('sr1', 'secret_rare', 75),
  ];

  const sets: SetSummary[] = [
    {
      id: 'kanto-151',
      name: 'Clásicos de Kanto',
      totalCards: cards.length,
      source: 'embedded',
      packPriceCoins: 120,
      accentColor: '#f59e0b',
    },
  ];

  const catalog: CardCatalogPort = {
    listSets: async () => sets,
    getSetCards: async () => cards,
  };
  const storage: StoragePort = {
    loadState: async () => saved,
    saveState: async (state) => {
      saved = state;
    },
  };
  const random: RandomPort = {
    next: () => rngSeq[rngIdx++ % rngSeq.length],
  };
  const clock: ClockPort = {
    nowMs: () => currentMs,
    nowIso: () => new Date(currentMs).toISOString(),
  };
  const ids: IdGeneratorPort = {
    nextId: () => `id-${++idSeq}`,
  };

  const priceLookup = {
    fetchLivePriceUsd: async (cardId: string) => (cardId === 'sr1' ? 120.5 : null),
  };

  return {
    service: createGameService({ catalog, storage, random, clock, ids, priceLookup }),
    advanceHours: (hours: number) => {
      currentMs += hours * 3600 * 1000;
    },
    getSaved: () => saved,
  };
}

describe('gameUseCases', () => {
  it('initializes a fresh profile with starter coins and missions', async () => {
    const { service } = buildTestHarness();
    const state = await service.loadOrInitializeGame();

    expect(state.profile.coins).toBe(INITIAL_COINS);
    expect(state.collection).toHaveLength(0);
    expect(state.missions.length).toBeGreaterThan(0);
  });

  it('opens a booster pack, deducts coins, adds 10 cards and updates missions', async () => {
    const { service } = buildTestHarness();
    let state = await service.loadOrInitializeGame();

    const outcome = await service.openBoosterPack(state, 'kanto-151');
    state = outcome.state;

    expect(outcome.pulledCards).toHaveLength(10);
    expect(state.collection).toHaveLength(10);
    expect(state.profile.coins).toBe(INITIAL_COINS - 120);
    expect(state.profile.stats.packsOpened).toBe(1);
    const firstPackMission = state.missions.find((m) => m.id === 'open_first_pack');
    expect(firstPackMission?.progress).toBe(1);
  });

  it('allows free openings when freePlayMode is active without deducting coins', async () => {
    const { service } = buildTestHarness();
    let state = await service.loadOrInitializeGame();
    state = await service.toggleFreePlayMode(state);

    const outcome = await service.openBoosterPack(state, 'kanto-151');
    expect(outcome.state.profile.coins).toBe(INITIAL_COINS);
    expect(outcome.pulledCards).toHaveLength(10);
  });

  it('grades an owned card and prevents double grading', async () => {
    const { service } = buildTestHarness();
    let state = await service.loadOrInitializeGame();
    const pack = await service.openBoosterPack(state, 'kanto-151');
    state = pack.state;
    const targetId = state.collection[0].instanceId;

    const graded = await service.gradeCard(state, targetId, 'PSA', 'standard');
    expect(graded.gradedCard.grade).not.toBeNull();
    expect(graded.state.profile.stats.cardsGraded).toBe(1);

    await expect(
      service.gradeCard(graded.state, targetId, 'PSA', 'standard'),
    ).rejects.toThrow();
  });

  it('sells duplicate cards while protecting favorites and graded slabs', async () => {
    const { service } = buildTestHarness();
    let state = await service.loadOrInitializeGame();
    state = (await service.openBoosterPack(state, 'kanto-151')).state;
    state = (await service.openBoosterPack(state, 'kanto-151')).state;

    // Favorite and grade first two cards
    state = await service.toggleFavorite(state, state.collection[0].instanceId);
    state = (await service.gradeCard(state, state.collection[1].instanceId, 'PKA', 'standard'))
      .state;

    const favId = state.collection[0].instanceId;
    const gradedId = state.collection[1].instanceId;

    const sold = await service.sellDuplicates(state);
    expect(sold.soldCount).toBeGreaterThan(0);
    expect(sold.coinsEarned).toBeGreaterThan(0);
    expect(sold.state.collection.some((c) => c.instanceId === favId)).toBe(true);
    expect(sold.state.collection.some((c) => c.instanceId === gradedId)).toBe(true);
  });

  it('enforces 24h cooldown on daily reward and exports/imports cleanly', async () => {
    const { service, advanceHours } = buildTestHarness();
    let state = await service.loadOrInitializeGame();

    const first = await service.claimDailyReward(state);
    expect(first.coinsEarned).toBeGreaterThan(0);
    await expect(service.claimDailyReward(first.state)).rejects.toThrow();

    advanceHours(25);
    const second = await service.claimDailyReward(first.state);
    expect(second.state.profile.stats.dailyStreak).toBe(2);

    const exported = service.exportSave(second.state);
    const imported = await service.importSave(exported);
    expect(imported.profile.coins).toBe(second.state.profile.coins);
  });

  it('refreshes live prices for non-embedded cards while preserving local prices when offline', async () => {
    const { service } = buildTestHarness();
    let state = await service.loadOrInitializeGame();
    state = (await service.openBoosterPack(state, 'kanto-151')).state;

    const refreshed = await service.refreshCollectionPrices(state);
    expect(refreshed.checkedCount).toBeGreaterThan(0);
    const srCards = refreshed.state.collection.filter((c) => c.cardId === 'sr1');
    for (const card of srCards) {
      expect(card.snapshot.baseMarketValueUsd).toBe(120.5);
    }
  });

  it('resets collection, stats, missions, and coins while preserving trainer name', async () => {
    const { service } = buildTestHarness();
    let state = await service.loadOrInitializeGame();
    state = await service.updateTrainerName(state, 'Sofi');
    state = (await service.openBoosterPack(state, 'kanto-151')).state;
    expect(state.collection).toHaveLength(10);

    const reset = await service.resetGame(state);
    expect(reset.collection).toHaveLength(0);
    expect(reset.profile.coins).toBe(INITIAL_COINS);
    expect(reset.profile.stats.packsOpened).toBe(0);
    expect(reset.profile.trainerName).toBe('Sofi');
    expect(reset.missions.every((m) => m.progress === 0 && !m.claimed)).toBe(true);
  });
});
