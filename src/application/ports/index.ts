import type { CardDefinition, SetSummary } from '@domain/models/card';
import type { GameState } from '@domain/models/collection';

export interface CardCatalogPort {
  listSets(): Promise<readonly SetSummary[]>;
  getSetCards(setId: string): Promise<readonly CardDefinition[]>;
  hydrateCard?(card: CardDefinition): Promise<CardDefinition>;
}

export interface PriceLookupPort {
  fetchLivePriceUsd(cardId: string): Promise<number | null>;
}

export interface StoragePort {
  loadState(): Promise<GameState | null>;
  saveState(state: GameState): Promise<void>;
}

export interface RandomPort {
  next(): number;
}

export interface ClockPort {
  nowIso(): string;
  nowMs(): number;
}

export interface IdGeneratorPort {
  nextId(): string;
}
