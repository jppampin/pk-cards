import { createGameService, type GameService } from '@application/use-cases/gameUseCases';
import type { CardCatalogPort } from '@application/ports';
import {
  createTcgdexCatalogAdapter,
  createTcgdexPriceLookupAdapter,
} from '@infrastructure/catalog/tcgdexCatalogAdapter';
import { createIndexedDbStorageAdapter } from '@infrastructure/storage/indexedDbStorageAdapter';
import {
  SoundEffectsEngine,
  createSystemClockAdapter,
  createUuidGeneratorAdapter,
  createWebCryptoRandomAdapter,
} from '@infrastructure/system/browserAdapters';

export interface AppContainer {
  readonly gameService: GameService;
  readonly catalog: CardCatalogPort;
  readonly sound: SoundEffectsEngine;
}

export function createAppContainer(): AppContainer {
  const storage = createIndexedDbStorageAdapter();
  const catalog = createTcgdexCatalogAdapter(storage);
  const priceLookup = createTcgdexPriceLookupAdapter();
  const random = createWebCryptoRandomAdapter();
  const clock = createSystemClockAdapter();
  const ids = createUuidGeneratorAdapter();
  const sound = new SoundEffectsEngine();

  const gameService = createGameService({
    catalog,
    storage,
    random,
    clock,
    ids,
    priceLookup,
  });

  return { gameService, catalog, sound };
}
