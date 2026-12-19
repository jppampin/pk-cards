# Mapa del Código Fuente (`src/`)

Inventario exacto de los **56 archivos** de `src/` (**46 archivos de producción** y **10 suites de pruebas**).

---

## Resumen por capa

| Capa | Producción (archivos) | Tests (archivos) | Total (archivos) |
|---|---:|---:|---:|
| `src/domain/` | 9 | 5 | 14 |
| `src/application/` | 2 | 1 | 3 |
| `src/infrastructure/` | 4 | 1 | 5 |
| `src/app/` | 1 | 0 | 1 |
| `src/ui/` | 28 | 3 | 31 |
| Raíz `src/` (`main.tsx`, `vite-env.d.ts`) | 2 | 0 | 2 |
| **Total** | **46** | **10** | **56** |

---

## 1. Capa de Dominio (`src/domain/`)

Reglas de negocio puras en TypeScript sin dependencias externas.

| Archivo | LOC | Responsabilidad |
|---|---:|---|
| `src/domain/models/card.ts` | 75 | Tipos `RarityTier`, `CardFinish`, `CardCategory`, `CardDefinition`, `SetSummary` y etiquetas en español |
| `src/domain/models/collection.ts` | 112 | Tipos `OwnedCard`, `GradingReport`, `Subgrades`, `CardCondition`, `CardDefect`, `MissionState`, `GameState` (`CURRENT_SCHEMA_VERSION = 1`) |
| `src/domain/models/shop.ts` | 99 | Constantes de economía (`INITIAL_COINS`, `COINS_PER_USD`, `SELL_RATE`), costos de gradeo y catálogo de 4 `MYSTERY_BOX_TIERS` |
| `src/domain/services/conditionEngine.ts` | 164 | Generación determinista de estado físico (`rollCardCondition`, `createPackFreshCondition`) con 5 tipos de fallas |
| `src/domain/services/gradingEngine.ts` | 145 | Evaluación de 4 sub-notas penalizadas por fallas físicas (`gradeCardWithRng`) y emisión de certificado |
| `src/domain/services/missionEngine.ts` | 120 | Definición y reconciliación de las 8 misiones coleccionables (`createInitialMissions`, `reconcileMissions`) |
| `src/domain/services/packOpeningEngine.ts` | 212 | Motor de sobres de 10 cartas (`openBoosterPack`) y apertura de Mystery Boxes (`openMysteryBox`) |
| `src/domain/services/saveValidator.ts` | 359 | Validación estricta de importación/exportación JSON (`parseAndValidateGameState`), cotas seguras y anti prototype-pollution |
| `src/domain/services/valuationEngine.ts` | 72 | Cálculo de valor de mercado USD por acabado y gradeo (`computeCardValueUsd`, `computeSellPriceCoins`, `getGradeMultiplier`) |

---

## 2. Capa de Aplicación (`src/application/`)

Puertos (interfaces) e interactores de casos de uso.

| Archivo | LOC | Responsabilidad |
|---|---:|---|
| `src/application/ports/index.ts` | 30 | Puertos `CardCatalogPort`, `PriceLookupPort`, `StoragePort`, `RandomPort`, `ClockPort`, `IdGeneratorPort` |
| `src/application/use-cases/gameUseCases.ts` | 603 | `createGameService` (sobres, Mystery Boxes, gradeo, venta individual/repetidas, regalo diario, misiones, Modo Libre, export/import, `refreshCollectionPrices`) |

---

## 3. Capa de Infraestructura (`src/infrastructure/`)

Adaptadores concretos desacoplados del dominio.

| Archivo | LOC | Responsabilidad |
|---|---:|---|
| `src/infrastructure/catalog/embeddedStarterCatalog.ts` | 771 | Set embebido *Clásicos de Kanto* (`kanto-151`, 36 cartas) con rutas locales `/cards/...` |
| `src/infrastructure/catalog/tcgdexCatalogAdapter.ts` | 263 | Adaptador local-first `createTcgdexCatalogAdapter` (`/catalog/*.json`) + servicio opcional `createTcgdexPriceLookupAdapter` y `sanitizeCardImageUrl` |
| `src/infrastructure/storage/indexedDbStorageAdapter.ts` | 138 | Persistencia en IndexedDB (`pokevault-db`) con respaldo en `localStorage` y `CatalogCacheStore` |
| `src/infrastructure/system/browserAdapters.ts` | 178 | `WebCryptoRandomAdapter`, `SystemClockAdapter`, `UuidGeneratorAdapter` y sintetizador Web Audio `SoundEffectsEngine` |

---

## 4. Composition Root y Entrada (`src/app/` y `src/main.tsx`)

| Archivo | LOC | Responsabilidad |
|---|---:|---|
| `src/app/container.ts` | 40 | Cableado único de adaptadores y `createGameService` en `createAppContainer` |
| `src/main.tsx` | 21 | Punto de montaje React 19 con `GameProvider` |
| `src/vite-env.d.ts` | 1 | Declaraciones de tipos de cliente Vite (`import.meta.env.BASE_URL`) |

---

## 5. Interfaz de Usuario (`src/ui/`)

Componentes React (*Humble Objects*) y hoja de estilos de juego/animaciones.

| Archivo | LOC | Responsabilidad |
|---|---:|---|
| `src/ui/App.tsx` | 246 | Shell principal, HUD de juego (rango, monedas, regalo diario, Modo Libre) y dock responsivo PC/Android |
| `src/ui/context/GameContext.tsx` | 459 | Estado React, lock *single-flight* (`runMutation`), caché de sets (`loadSetCards`) y despacho de acciones |
| `src/ui/hooks/pinchZoomMath.ts` | 91 | Matemática pura de pinch-to-zoom (escala acotada, anclaje del punto medio entre 2 dedos, pan y rueda) |
| `src/ui/hooks/usePinchZoom.ts` | 215 | Hook reutilizable de pinch-to-zoom multitáctil, rueda del mouse, doble toque y arrastre fluido |
| `src/ui/hooks/usePwaInstall.ts` | 53 | Hook para capturar `beforeinstallprompt`, detectar modo `standalone` y ofrecer instalación PWA en 1 toque |
| `src/ui/pages/ShopPage.tsx` | 233 | Estantería de sobres 3D con acceso al Catálogo y vitrina de los 4 cofres Mystery Box |
| `src/ui/pages/CatalogPage.tsx` | 488 | Catálogo completo de cartas disponibles por colección con progreso, filtros, búsqueda y vista previa con pinch-to-zoom |
| `src/ui/pages/BinderPage.tsx` | 775 | Álbum físico con tapa personalizable, anillos metálicos, hojas `3×3`, espacios vacíos, vitrina de *Slabs*, búsqueda y botón actualizar precios |
| `src/ui/pages/GradingPage.tsx` | 418 | Cabina animada PokéLab con estimador de valor, barras de escaneo, lupa y compartir Slab |
| `src/ui/pages/ProfilePage.tsx` | 276 | Carnet de entrenadora, misiones con progreso, exportar/importar JSON e instrucciones PWA |
| `src/ui/components/AbsolRevealCinematic.tsx` | 258 | Cinemática exclusiva de Eclipse Lunar, ojos carmesí, plumas plateadas y doble Tajo Umbrío para variantes de Absol |
| `src/ui/components/BoosterPackArt.tsx` | 246 | Arte 3D de sobres metalizados con tira rasgable progresiva y cofres Mystery Box |
| `src/ui/components/CardBackSvg.tsx` | 157 | Dorso Pokémon ilustrado en SVG con brillo de anticipación por rareza |
| `src/ui/components/CardDetailModal.tsx` | 590 | Detalle completo de carta con pinch-to-zoom, volteo, compartir tarjeta, resumen físico y replay de Absol |
| `src/ui/components/CardShareModal.tsx` | 341 | Modal rápido para compartir carta con vista previa PNG, mensaje editable, Web Share API, WhatsApp y descarga |
| `src/ui/components/CardZoomModal.tsx` | 273 | Lupa interactiva `1×–3×` con arrastre, guía de centrado y marcadores de fallas |
| `src/ui/components/CinematicCanvasVfx.tsx` | 482 | Motor 3D en HTML5 Canvas a 60fps con mezcla aditiva de luz, rayos fractales, partículas 3D, corona lunar de plasma y triple Tajo Umbrío |
| `src/ui/components/ElementalRevealFx.tsx` | 396 | Animaciones SVG elementales por tipo de Pokémon (fuego, agua, rayos, planta, psíquico, dragón, lucha, oscuro, metal y cósmico) |
| `src/ui/components/GradingValueEstimator.tsx` | 162 | Proyección de valor USD, monedas, balance neto, break-even y probabilidades por nota antes de enviar a gradear |
| `src/ui/components/PackOpeningModal.tsx` | 623 | Modal de apertura cinematográfica: rasgado progresivo → dorso → silueta elemental con amagues → destello de clímax → aparición y resumen |
| `src/ui/components/PokemonCardView.tsx` | 416 | Carta holográfica 3D táctil/mouse, carcasa *Slab*, arte SVG de respaldo y renderizado visual de fallas físicas |
| `src/ui/components/RevealEffects.tsx` | 193 | Rayos giratorios traseros (`layer="back"`) y destello blanco/dorado + triple shockwave + 16 estrellas en primer plano (`layer="front"`) |
| `src/ui/animation/canvasSprites.ts` | 158 | Caché acotada de sprites offscreen (halo horneado) para dibujar partículas Canvas vía `drawImage` sin `shadowBlur` |
| `src/ui/animation/choreography.ts` | 112 | Curvas de anticipación con aceleración final (`easeInAnticipate`, `easeProgressiveRip`), `clampDeltaSec` (`<= 0.05s`) y cronogramas únicos por rareza |
| `src/ui/animation/imagePreloader.ts` | 45 | Resolución `BASE_URL` y precarga + decodificación asíncrona (`img.decode()`) de cartas `.webp` antes de la revelación |
| `src/ui/share/cardShareFormatter.ts` | 125 | Formateo puro de mensajes por tono (`hype`/`value`/`short`), slug seguro `.png`, URL `wa.me` y detección de Web Share API |
| `src/ui/share/cardShareImage.ts` | 434 | Generador Canvas 2D (`900×1260`) de postal coleccionable PNG con arte real, Slab y valor USD |
| `src/ui/styles/index.css` | 1070 | Tailwind CSS v4, botones `.game-btn`, shaders holo 3D, volteo `rotateY`, animaciones GPU-compositadas de apertura y hojas del álbum |

---

## 6. Suite de Pruebas (`Vitest` — 10 archivos, 44 tests)

| Archivo de prueba | LOC | Qué valida |
|---|---:|---|
| `src/domain/services/__tests__/conditionEngine.test.ts` | 82 | Generación Pack Fresh vs. fallas y penalización de gradeo (4 tests) |
| `src/domain/services/__tests__/gradingEngine.test.ts` | 141 | Subnotas, Pristine 10, distribución exacta por tier/defectos y proyección de valor/break-even (5 tests) |
| `src/domain/services/__tests__/packOpeningEngine.test.ts` | 81 | Distribución de 10 cartas por sobre y garantías de Mystery Box Mítica (2 tests) |
| `src/domain/services/__tests__/saveValidator.test.ts` | 146 | Recálculo de multiplicador, rechazo de overflow/claves inseguras/duplicados y validación de `condition` (3 tests) |
| `src/domain/services/__tests__/valuationEngine.test.ts` | 69 | Multiplicadores de acabado, *Slabs* 10/Pristine, escenarios por nota y precio de venta mínimo (4 tests) |
| `src/application/use-cases/__tests__/gameUseCases.test.ts` | 195 | Ciclo completo con puertos en memoria: inicio, sobres, Modo Libre, gradeo, venta de repetidas, regalo 24h y `refreshCollectionPrices` (8 tests) |
| `src/infrastructure/catalog/__tests__/tcgdexCatalogAdapter.test.ts` | 28 | Normalización de rarezas ES/EN y sanitización anti-traversal de rutas `/cards/*.webp` (2 tests) |
| `src/ui/animation/__tests__/choreography.test.ts` | 73 | Clamping de delta-time (`<= 0.05s`), curvas de aceleración progresiva y coherencia de cronogramas por rareza (6 tests) |
| `src/ui/hooks/__tests__/pinchZoomMath.test.ts` | 77 | Clamping de zoom/pan, ratio 2 dedos con anclaje de punto medio, desplazamiento y rueda (5 tests) |
| `src/ui/share/__tests__/cardShareFormatter.test.ts` | 115 | Mensajes por tono, Slabs Pristine 10, sanitización `.png`, encoding `wa.me` y capacidades de navegador (5 tests) |
