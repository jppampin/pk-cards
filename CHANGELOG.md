# Changelog

Todos los cambios relevantes de **PokéVault (`pk-cards`)** se documentan en este archivo siguiendo [Keep a Changelog 1.1.0](https://keepachangelog.com/es-ES/1.1.0/) y [Versionado Semántico](https://semver.org/lang/es/).

## [Unreleased]

## [1.4.0] - 2026-12-19

### Added
- **Compartir cartas de tu colección como postal PNG + mensaje (`CardShareModal.tsx`, `cardShareImage.ts`, `cardShareFormatter.ts`):** generador Canvas 2D (`900×1260`) sin dependencias externas con arte real `.webp`, encabezado oficial de *Slab* (`PKA`/`PSA`/`BGS` + nota + certificado + subnotas) cuando está gradeada, acabado, valor USD y firma de entrenadora.
- **Envío por WhatsApp y otras apps con mensaje editable:** modal con vista previa en vivo, 3 tonos rápidos (`Presumir`, `Con valor`, `Corto`), Web Share API Level 2 (`navigator.share` con archivo PNG + texto en móviles/apps compatibles), acceso directo a **WhatsApp** (`wa.me`), descarga PNG y copia al portapapeles.
- **Accesos directos en 3 pantallas:** botón **Compartir** en el detalle de carta (`CardDetailModal.tsx`), **Compartir Slab** tras recibir calificación (`GradingPage.tsx`) y **Compartir esta carta** al revelar una carta en apertura (`PackOpeningModal.tsx`).

## [1.3.0] - 2026-12-19

### Added
- **Catálogo de cartas por colección (`CatalogPage.tsx`):** nueva pestaña **Catálogo** en el dock (desktop y móvil de 5 columnas) más acceso directo **Ver cartas del set** en cada sobre de la Tienda (`openCatalogForSet`), con progreso por colección, carta más buscada, filtros por posesión (`Obtenidas`/`Faltantes`), rareza, búsqueda por nombre/`#`, ordenamiento y modal de vista previa con valores estimados por acabado.
- **Estimador de valor antes de gradear (`GradingValueEstimator.tsx`, `gradingEngine.ts`, `valuationEngine.ts`):** proyección determinista en dominio (`estimateGradeDistribution` + `buildGradingValueProjection`) integrada en la cabina de **Gradeo** mostrando valor actual, valor esperado, punto de equilibrio (*break-even*), notas bloqueadas por fallas físicas y tabla por calificación (`10 Pristine` hasta `6` o inferior alcanzable) con probabilidad `%`, USD, monedas de venta y balance neto frente al costo del servicio (`Estándar`/`Prestigio`/Modo Libre).
- **Pinch-to-Zoom reutilizable en navegación de cartas (`pinchZoomMath.ts`, `usePinchZoom.ts`):** pellizco multitáctil con 2 dedos anclado al punto medio, arrastre fluido sin lag CSS, rueda del mouse / pinch de trackpad y doble toque integrados en la **Lupa (`CardZoomModal.tsx`)**, **Detalle de carta (`CardDetailModal.tsx`)** y vista previa del **Catálogo**.

## [1.2.1] - 2026-12-19

### Changed
- **Coreografía cinematográfica más pausada con aceleración progresiva hacia el climax (`src/ui/animation/choreography.ts`):** duraciones ~20–30% más apreciables (`chargeMs`, `tearBurstMs`), curvas de aceleración (`easeInAnticipate`, `easeProgressiveRip`), entrada/salida continua entre cartas (`card-deal-in` / `card-exit-out`), espera del cruce de 90° en el flip 3D antes de iniciar la carga y sincronización de todas las animaciones CSS vía `--charge-ms`, `--climax-ms` y `--tear-ms` (incluyendo replay de Absol).
- **Motor Canvas 3D persistente y GPU-friendly (`CinematicCanvasVfx.tsx`, `canvasSprites.ts`):** sprites offscreen con halo pre-horneado (`drawImage`), física normalizada por delta-time (`dt <= 0.05s`) consistente en 60/90/120 Hz, tope DPR `1.5`, y deduplicación de capas DOM/SVG redundantes en `AbsolRevealCinematic.tsx`, `ElementalRevealFx.tsx` y `RevealEffects.tsx`.
- **Precarga asíncrona de cartas y audio warm-up (`imagePreloader.ts`, `PokemonCardView.tsx`, `browserAdapters.ts`):** precarga y `img.decode()` de `.webp` al iniciar la sesión de apertura, carga `eager` + `decoding="async"` dentro de los modales de apertura/detalle, `sound.warmUp()` en el primer gesto y `disconnect()` de nodos Web Audio al finalizar.

### Fixed
- **Bug de traba y arranque saltado (*stutter + jump*) en cinemáticas:** eliminados `ctx.shadowBlur` y `ctx.createRadialGradient` del loop por partícula, evitado el desmontaje/remontaje del `<canvas>` entre `charging → climax → revealed`, retirado `backdrop-blur-lg` de contenedores con `camera-shake`, eliminada la animación de `letter-spacing` y `background: radial-gradient` en CSS, y sacado el rasgado de sobres/cofres de `setState` por frame (usando refs y variables CSS GPU-compositadas).
- **Snaps geométricos y parpadeos entre fases:** corregido el retroceso de `-95°` a `0°` en la tapa del cofre Mystery Box (`--chest-lid-start-deg`), el doble transform de la solapa del sobre al iniciar `isTearing`, el salto de escala/opacidad al emerger la carta tras el climax y el parpadeo oscuro entre `silhouette_charging` y `climax_flash`.

## [1.2.0] - 2026-12-19

### Added
- **Publicación PWA en GitHub Pages (`https://jppampin.github.io/pk-cards/`):** workflow `.github/workflows/deploy-pages.yml` de mínimo privilegio, íconos PNG reales (`192×192`, `512×512`, `apple-touch-icon.png`) para instalación nativa en Android, soporte de subruta `VITE_BASE_PATH` / `BASE_URL` en Vite, catálogo y cartas sin romper respaldos portables, y botón in-app **Instalar App** (`usePwaInstall.ts`).
- **Pinning de runtime Node.js 24 LTS:** archivo `.nvmrc` (`24`) y declaración `"engines": { "node": ">=24.0.0" }` en `package.json`.

### Changed
- **Migración de GitHub Actions de Node 20 (deprecado) a Node 24:** actualizadas las 5 Actions de `.github/workflows/deploy-pages.yml` (`checkout@v6`, `setup-node@v6` leyendo `.nvmrc`, `configure-pages@v6`, `upload-pages-artifact@v5`, `deploy-pages@v5`) y requisitos de entorno en `README.md`, `CONTRIBUTING.md` y `docs/tutorials/local-setup.md` a `Node.js >= 24`.
- **Botón Demo de Absol:** ocultado en builds de producción.

## [1.1.0] - 2026-12-19

### Added
- **Motor cinematográfico 3D en HTML5 Canvas a 60fps (`CinematicCanvasVfx.tsx`):** proyección 3D de partículas con mezcla aditiva (`lighter`), rayos fractales procedimentales con ramificaciones, anillos volumétricos, haces de luz, barras cinematográficas (*letterbox*) y sacudida real de cámara al impacto.
- **Cinemática exclusiva de Eclipse Lunar para Absol (`AbsolRevealCinematic.tsx`):** luna sangrienta con corona de plasma animada, ojos carmesí con *lens flare*, plumas plateadas en 3D, triple Tajo Umbrío en pantalla completa, supernova de 220 partículas, arpa lunar sintetizada, botón **Demo: Eclipse de Absol** en la Tienda y repetición desde el detalle de cualquier variante de Absol.
- **Apertura 3D real de Mystery Box y rasgado progresivo de sobres (`BoosterPackArt.tsx`, `PackOpeningModal.tsx`):** cofre isométrico 3D (`preserve-3d`) con tapa abisagrada (`rotateX(-132deg)`), cerradura que se desprende, haz volumétrico vertical y fuente de partículas; tira superior de sobres rasgable progresivamente de izquierda a derecha con chispas y sonido de papel metálico.
- **Animaciones elementales por tipo de Pokémon (`ElementalRevealFx.tsx`):** fuego, agua, rayos, planta, psíquico, dragón, lucha, oscuro, metal y cósmico sincronizados con la carga de silueta, amagues cromáticos y estallido.
- **Catálogo offline ampliado a 10 expansiones (2.051 cartas) + precios online opcionales:** script `scripts/sync-offline-catalog.mjs` (`npm run sync:catalog`) con 9 expansiones descargadas (`sv03.5`, `sv03`, `sv02`, `sv01`, `swsh7`, `base1`, `me01` Megaevolución, `xyp` XY Promos y `B1` Mega Rising = 2.015 cartas y 12 variantes de Absol) más 36 cartas embebidas de Kanto; puerto `PriceLookupPort` y botón **Actualizar precios** en el Álbum.
- **Sistema de fallas físicas y Lupa de Zoom (`1×–3×`):** motor `conditionEngine.ts` con 5 tipos de defectos visibles (*off-center*, esquinas blanqueadas, desgaste de bordes, rayones y líneas de impresión) conectados a las sub-notas de `gradingEngine.ts`, y modal `CardZoomModal.tsx` con arrastre, guía de centrado y marcadores de fallas.
- **Experiencia visual de juego (PokéVault v2) y reinicio seguro:** tipografía redondeada (`Fredoka` + `Nunito`), botones táctiles 3D, álbum físico con tapa personalizable, anillos metálicos, hojas `3×3` y espacios vacíos numerados (`BinderPage.tsx`), y caso de uso `resetGame` con doble confirmación en **Perfil**.
- **Documentación Dual-Audience Docs-as-Code:** portal Diátaxis en `docs/`, 4 ADRs inmutables en `docs/adr/`, `README.md`, `CONTRIBUTING.md`, `llms.txt` y script anti-drift `scripts/check-docs.sh`.

### Fixed
- **Zoom modal dentro de detalle:** movido `<CardZoomModal>` fuera del backdrop clickeable de `CardDetailModal` y agregado `stopPropagation` para evitar que los botones de zoom cerraran el modal.
- **Intercepción táctil 3D y gestos móviles:** bloqueo de `pointer-events` en caras ocultas durante volteo 3D, margen seguro para *Slabs*, filtro direccional `dx`/`dy` y manejo de `pointercancel` en swipes.
- **Concurrencia y validación de guardado:** lock *single-flight* en `GameContext`, cotas numéricas seguras y unicidad de `instanceId` en `saveValidator.ts`, y protección contra envenenamiento de caché offline en `loadSetCards`.

## [1.0.0] - 2026-12-19

### Added
- Inicialización de **PokéVault (`pk-cards`)** como PWA React 19 + TypeScript + Vite + Tailwind CSS v4 bajo Clean Architecture (`domain`, `application`, `infrastructure`, `app`, `ui`).
- Motores puros de apertura de sobres (10 cartas), 4 tiers de Mystery Boxes (Bronce, Plata, Oro, Mítica), gradeo `PKA`/`PSA`/`BGS` con sub-notas, valuación de mercado, misiones coleccionables y validador estricto de respaldos JSON (`schemaVersion: 1`).
- Persistencia local en IndexedDB (`pokevault-db`) con respaldo en `localStorage`, efectos de sonido sintetizados con Web Audio API y suite inicial de pruebas unitarias con Vitest.
