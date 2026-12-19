import type { StoragePort } from '@application/ports';
import type { CardDefinition } from '@domain/models/card';
import type { GameState } from '@domain/models/collection';
import { parseAndValidateGameState } from '@domain/services/saveValidator';

const DB_NAME = 'pokevault-db';
const DB_VERSION = 1;
const STORE_GAME = 'game_state';
const STORE_SETS = 'catalog_sets';
const STORE_CARDS = 'catalog_cards';
const GAME_KEY = 'current_save';
const LOCAL_STORAGE_KEY = 'pokevault_save_v1';

export interface CatalogCacheStore {
  getCachedSetCards(setId: string): Promise<readonly CardDefinition[] | null>;
  setCachedSetCards(setId: string, cards: readonly CardDefinition[]): Promise<void>;
  getCachedCard(cardId: string): Promise<CardDefinition | null>;
  setCachedCard(card: CardDefinition): Promise<void>;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);

  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_GAME)) db.createObjectStore(STORE_GAME);
        if (!db.objectStoreNames.contains(STORE_SETS)) db.createObjectStore(STORE_SETS);
        if (!db.objectStoreNames.contains(STORE_CARDS)) db.createObjectStore(STORE_CARDS);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function idbGet<T>(db: IDBDatabase, storeName: string, key: string): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function idbPut(
  db: IDBDatabase,
  storeName: string,
  key: string,
  value: unknown,
): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function createIndexedDbStorageAdapter(): StoragePort & CatalogCacheStore {
  let dbPromise: Promise<IDBDatabase | null> | null = null;
  const getDb = () => {
    if (!dbPromise) dbPromise = openDatabase();
    return dbPromise;
  };

  return {
    async loadState(): Promise<GameState | null> {
      const db = await getDb();
      let raw: string | null = null;

      if (db) {
        raw = await idbGet<string>(db, STORE_GAME, GAME_KEY);
      }
      if (!raw && typeof localStorage !== 'undefined') {
        raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      }
      if (!raw) return null;

      try {
        return parseAndValidateGameState(raw);
      } catch {
        return null;
      }
    },

    async saveState(state: GameState): Promise<void> {
      const serialized = JSON.stringify(state);
      const db = await getDb();
      if (db) {
        await idbPut(db, STORE_GAME, GAME_KEY, serialized);
      }
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, serialized);
        } catch {
          // Ignore quota exceeded on secondary fallback store.
        }
      }
    },

    async getCachedSetCards(setId: string): Promise<readonly CardDefinition[] | null> {
      const db = await getDb();
      if (!db) return null;
      return idbGet<readonly CardDefinition[]>(db, STORE_SETS, setId);
    },

    async setCachedSetCards(setId: string, cards: readonly CardDefinition[]): Promise<void> {
      const db = await getDb();
      if (!db) return;
      await idbPut(db, STORE_SETS, setId, cards);
    },

    async getCachedCard(cardId: string): Promise<CardDefinition | null> {
      const db = await getDb();
      if (!db) return null;
      return idbGet<CardDefinition>(db, STORE_CARDS, cardId);
    },

    async setCachedCard(card: CardDefinition): Promise<void> {
      const db = await getDb();
      if (!db) return;
      await idbPut(db, STORE_CARDS, card.id, card);
    },
  };
}
