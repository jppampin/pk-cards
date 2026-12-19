import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION, type GameState, type OwnedCard } from '../../models/collection';
import { createInitialMissions } from '../missionEngine';
import { parseAndValidateGameState } from '../saveValidator';

const sampleOwned: OwnedCard = {
  instanceId: 'inst-1',
  cardId: 'kanto-025',
  obtainedAt: '2026-12-19T12:00:00.000Z',
  source: 'pack',
  finish: 'holo',
  isFavorite: false,
  grade: {
    company: 'PSA',
    overallGrade: 9,
    isPristine: false,
    label: 'MINT 9',
    subgrades: { centering: 9, corners: 9, edges: 9, surface: 9 },
    certNumber: 'PSA-123456',
    gradedAt: '2026-12-19T12:05:00.000Z',
    valueMultiplier: 9999, // intentionally tampered
  },
  snapshot: {
    id: 'kanto-025',
    localId: '025',
    setId: 'kanto-151',
    setName: 'Clásicos de Kanto',
    name: 'Pikachu',
    category: 'Pokemon',
    hp: 60,
    types: ['Rayo'],
    rarityTier: 'common',
    rawRarity: 'Común',
    attacks: [],
    weaknesses: ['Lucha'],
    baseMarketValueUsd: 2,
  },
};

const validState: GameState = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  profile: {
    trainerName: 'Sofi',
    coins: 1200,
    freePlayMode: false,
    soundEnabled: true,
    dailyRewardLastClaimed: null,
    stats: {
      packsOpened: 2,
      boxesOpened: 0,
      cardsGraded: 1,
      cardsSold: 0,
      highestPullValueUsd: 12.5,
      dailyStreak: 1,
    },
  },
  collection: [sampleOwned],
  missions: createInitialMissions(),
};

describe('saveValidator', () => {
  it('accepts a valid save and recalculates grade multiplier deterministically', () => {
    const parsed = parseAndValidateGameState(JSON.stringify(validState));
    expect(parsed.profile.trainerName).toBe('Sofi');
    expect(parsed.profile.coins).toBe(1200);
    expect(parsed.collection[0].grade?.valueMultiplier).toBe(2);
  });

  it('rejects negative coins, overflow numbers, invalid schemaVersion, or unsafe keys', () => {
    expect(() =>
      parseAndValidateGameState(
        JSON.stringify({ ...validState, profile: { ...validState.profile, coins: -50 } }),
      ),
    ).toThrow();

    expect(() =>
      parseAndValidateGameState(
        JSON.stringify({ ...validState, profile: { ...validState.profile, coins: 1e308 } }),
      ),
    ).toThrow();

    expect(() =>
      parseAndValidateGameState(JSON.stringify({ ...validState, schemaVersion: 99 })),
    ).toThrow();

    expect(() => parseAndValidateGameState('{"__proto__":{"polluted":true}}')).toThrow();
  });

  it('rejects duplicate instanceIds, out-of-range subgrades, or invalid card condition', () => {
    const dupState = { ...validState, collection: [sampleOwned, sampleOwned] };
    expect(() => parseAndValidateGameState(JSON.stringify(dupState))).toThrow();

    const badSubgrade = {
      ...validState,
      collection: [
        {
          ...sampleOwned,
          grade: {
            ...sampleOwned.grade!,
            subgrades: { centering: 12, corners: 9, edges: 9, surface: 9 },
          },
        },
      ],
    };
    expect(() => parseAndValidateGameState(JSON.stringify(badSubgrade))).toThrow();

    const validWithCondition = {
      ...validState,
      collection: [
        {
          ...sampleOwned,
          condition: {
            centeringOffsetX: 6,
            centeringOffsetY: -4,
            defects: [
              {
                kind: 'whitened_corners',
                severity: 'minor',
                label: 'Puntito blanco en esquina',
                impactArea: 'corners',
                position: { xPct: 92, yPct: 8 },
              },
            ],
          },
        },
      ],
    };
    const parsedCond = parseAndValidateGameState(JSON.stringify(validWithCondition));
    expect(parsedCond.collection[0].condition?.defects).toHaveLength(1);

    const badCondition = {
      ...validState,
      collection: [
        {
          ...sampleOwned,
          condition: {
            centeringOffsetX: 99,
            centeringOffsetY: 0,
            defects: [],
          },
        },
      ],
    };
    expect(() => parseAndValidateGameState(JSON.stringify(badCondition))).toThrow();
  });
});
