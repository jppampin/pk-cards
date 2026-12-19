# Referencia de Persistencia y Configuración

Especificación exacta de almacenamiento local, esquema de guardado, catálogo offline, caché PWA y controles de seguridad de entrada.

---

## 1. Almacenamiento local (`src/infrastructure/storage/indexedDbStorageAdapter.ts`)

| Constante | Valor | Propósito |
|---|---|---|
| `DB_NAME` | `pokevault-db` | Base IndexedDB principal en el navegador |
| `DB_VERSION` | `1` | Versión de esquema de IndexedDB |
| `STORE_GAME` | `game_state` | Object store que almacena la partida serializada |
| `GAME_KEY` | `current_save` | Clave única de la partida activa dentro de `game_state` |
| `STORE_SETS` | `catalog_sets` | Caché local de arreglos `CardDefinition[]` por `setId` |
| `STORE_CARDS` | `catalog_cards` | Caché local por `card.id` |
| `LOCAL_STORAGE_KEY` | `pokevault_save_v1` | Espejo y fallback automático en `localStorage` |

Al guardar (`saveState`), el adaptador escribe primero en IndexedDB y luego replica en `localStorage` (ignorando `QuotaExceededError` en el respaldo secundario). Al cargar (`loadState`), intenta IndexedDB, luego `localStorage`, y pasa siempre por `parseAndValidateGameState`.

---

## 2. Esquema de partida (`GameState` — `schemaVersion: 1`)

Definido en `src/domain/models/collection.ts` (`CURRENT_SCHEMA_VERSION = 1`) y validado estrictamente en `src/domain/services/saveValidator.ts`:

| Campo / Límite | Restricción verificada |
|---|---|
| Tamaño máximo de archivo JSON | `2 MB` (`MAX_SAVE_BYTES = 2 * 1024 * 1024`) |
| Claves prohibidas (reviver `JSON.parse`) | Rechaza `__proto__`, `constructor`, `prototype` |
| `schemaVersion` | Debe ser exactamente `1` |
| `profile.coins` | Número finito en `[0, 1_000_000_000]` |
| `collection.length` | Máximo `5.000` instancias (`instanceId` único obligatorio) |
| `snapshot.baseMarketValueUsd` | Número finito en `[0, 1_000_000]` |
| `snapshot.imageUrl` | Solo `/cards/<set>/<id>.webp` (regex estricta) o `https://assets.tcgdex.net/` |
| `grade.overallGrade` | Entero en `[1, 10]`; `valueMultiplier` siempre se recalcula con `getGradeMultiplier` |
| `grade.subgrades.*` | Números finitos en `[1, 10]` |
| `condition` *(opcional)* | `centeringOffsetX`/`Y` en `[-20, 20]`, máximo `6` defectos con `position` en `[0, 100]` |

---

## 3. Catálogo local offline (`public/catalog/` y `public/cards/`)

Generado por `scripts/sync-offline-catalog.mjs` (`public/catalog/index.json`):

| Set ID | Nombre en catálogo | Archivo JSON | Cartas | Precio sobre |
|---|---|---|---:|---:|
| `kanto-151` | Clásicos de Kanto (Offline) | Embebido en `embeddedStarterCatalog.ts` | 36 | 100 monedas |
| `sv03.5` | 151 | `public/catalog/sv03.5.json` | 207 | 150 monedas |
| `sv03` | Llamas Obsidianas | `public/catalog/sv03.json` | 230 | 140 monedas |
| `sv02` | Evoluciones en Paldea | `public/catalog/sv02.json` | 279 | 130 monedas |
| `sv01` | Escarlata y Púrpura | `public/catalog/sv01.json` | 258 | 120 monedas |
| `swsh7` | Cielos Evolutivos | `public/catalog/swsh7.json` | 237 | 180 monedas |
| `base1` | Edición Básica | `public/catalog/base1.json` | 69 | 220 monedas |
| `me01` | Megaevolución | `public/catalog/me01.json` | 188 | 170 monedas |
| `xyp` | XY Cartas de promoción | `public/catalog/xyp.json` | 216 | 190 monedas |
| `B1` | Mega Rising | `public/catalog/B1.json` | 331 | 180 monedas |

**Total:** 10 expansiones, **2.051 cartas** (2.015 en JSON local + 36 embebidas) con ilustraciones `.webp` locales.

---

## 4. Configuración PWA y caché Workbox (`vite.config.ts`)

- **Manifest:** `name: "PokéVault — Coleccionador de Cartas"`, `short_name: "PokéVault"`, `display: "standalone"`, `lang: "es"`, `theme_color: "#0f172a"`.
- **Precache (`globPatterns`):** `**/*.{js,css,html,svg,png,ico,woff2}` (excluye intencionalmente `.webp` para que la instalación del Service Worker sea instantánea).
- **Runtime caching (`CacheFirst`, 90 días):**
  - `pokevault-local-catalog`: `/\/catalog\/.*\.json$/i` (hasta 30 entradas).
  - `pokevault-local-card-images`: `/\/cards\/.*\.webp$/i` (hasta 1.600 entradas).

---

## 5. Endpoints externos opcionales

La aplicación **no requiere API keys ni secretos**. Solo al pulsar **Actualizar precios** con conexión a internet consulta:
- `https://api.tcgdex.net/v2/es/cards/<cardId>` (fallback a `/v2/en/cards/<cardId>`) con `AbortController` de `8.000 ms`.
