# Arquitectura de PokéVault

PokéVault aplica **Clean Architecture** (Regla de Dependencia estricta hacia adentro) y el patrón *Humble Object* en React, permitiendo testear el 100% de las reglas de negocio de forma determinista sin navegador, DOM ni red.

Ver decisiones relacionadas en [ADR-0001](../adr/ADR-0001-pwa-react-vite-offline-first.md), [ADR-0002](../adr/ADR-0002-clean-architecture-boundaries.md) y [ADR-0003](../adr/ADR-0003-offline-catalog-and-optional-tcgdex-pricing.md).

---

## 1. Vista Macro por Capas (C4)

Las dependencias de código fuente apuntan siempre hacia el núcleo (`src/domain/`). `src/app/container.ts` es el único punto de ensamblado (*Composition Root*).

```mermaid
flowchart TB
    UI["React UI<br/>(Humble Objects)"]
    Ctx["GameContext<br/>(Lock single-flight)"]
    UC["Casos de Uso<br/>(src/application)"]
    Dom["Dominio Puro<br/>(src/domain)"]
    Infra["Adaptadores<br/>(src/infrastructure)"]
    Store[("IndexedDB +<br/>localStorage")]

    UI --> Ctx
    Ctx --> UC
    UC --> Dom
    Infra -.->|implementa puertos| UC
    Infra --> Store
```

---

## 2. Subsistema de Catálogo Offline y Precios Opcionales

Durante el juego normal **no se realiza ninguna llamada externa**: los sets y las 1.280 ilustraciones `.webp` se leen desde disco/Workbox local. TCGdex API v2 se invoca únicamente cuando la usuaria solicita **Actualizar precios** con conexión disponible.

```mermaid
flowchart TB
    UI["Tienda y Álbum<br/>(UI)"]
    AppSvc["GameContext /<br/>GameService"]
    CatPort["CardCatalogPort<br/>(local-first)"]
    PricePort["PriceLookupPort<br/>(opcional online)"]
    LocalFiles[("public/catalog/*.json<br/>public/cards/*.webp")]
    Embedded["embeddedStarterCatalog<br/>(36 cartas Kanto)"]
    Tcgdex["TCGdex API v2<br/>(solo precios)"]

    UI --> AppSvc
    AppSvc --> CatPort
    AppSvc --> PricePort
    CatPort --> LocalFiles
    CatPort -.->|fallback| Embedded
    PricePort -.->|si hay red| Tcgdex
```

---

## 3. Garantías de diseño aplicadas

- **Determinismo total en tests:** toda fuente no determinista (`RandomPort`, `ClockPort`, `IdGeneratorPort`) se inyecta por puerto, permitiendo probar probabilidades, rachas de 24h y gradeo en milisegundos con `Vitest`.
- **Concurrencia segura en UI:** `GameContext.tsx` protege todas las operaciones de mutación con `runMutation` + `stateRef`/`busyRef`, evitando pisadas por closures obsoletos durante operaciones async.
- **Resiliencia sin internet:** cada `OwnedCard` guarda su `snapshot: CardDefinition` completo; si se importa una partida en otro dispositivo sin caché previa, las cartas conservan su nombre, stats y valor.
