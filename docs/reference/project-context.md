# Contexto Técnico del Proyecto (`pk-cards`)

Referencia operativa agnóstica de herramienta para humanos y agentes IA. Contiene comandos deterministas, fronteras de arquitectura e invariantes críticos.

---

## 1. Comandos deterministas

```bash
# Pruebas unitarias (7 suites, 23 tests)
npm test

# Chequeo estricto de tipos TypeScript
npm run typecheck

# Build de producción PWA (dist/ + sw.js + manifest.webmanifest)
npm run build

# Validación anti-drift de documentación
./scripts/check-docs.sh

# Sincronizar catálogo offline local (requiere internet)
npm run sync:catalog
```

---

## 2. Fronteras arquitectónicas (Dependency Rule)

- **`src/domain/`**: Entidades, value objects y motores puros (`packOpeningEngine`, `conditionEngine`, `gradingEngine`, `valuationEngine`, `missionEngine`, `saveValidator`). Cero imports de React, DOM, Fetch o IndexedDB.
- **`src/application/`**: Puertos (`CardCatalogPort`, `PriceLookupPort`, `StoragePort`, `RandomPort`, `ClockPort`, `IdGeneratorPort`) y casos de uso (`createGameService`). Sin imports de `src/infrastructure/` ni `src/ui/`.
- **`src/infrastructure/`**: Implementaciones concretas (`tcgdexCatalogAdapter`, `embeddedStarterCatalog`, `indexedDbStorageAdapter`, `browserAdapters`).
- **`src/app/container.ts`**: Único *Composition Root* que cablea adaptadores concretos con `createGameService`.
- **`src/ui/`**: Componentes React (*Humble Objects*). Consumen únicamente `GameContext` y modelos/funciones puras de `@domain` / `@application`. Prohibido importar desde `@infrastructure`.

---

## 3. Invariantes críticos del producto

1. **Offline-first obligatorio:** abrir sobres, Mystery Boxes, consultar el álbum, inspeccionar con lupa y gradear deben funcionar con `navigator.onLine === false` leyendo únicamente `/catalog/*.json`, `/cards/*.webp` y `EMBEDDED_KANTO_CARDS`.
2. **Compatibilidad de partidas (`schemaVersion: 1`):** los campos opcionales nuevos (como `OwnedCard.condition`) deben tolerar su ausencia en respaldos existentes y validarse con cotas seguras en `saveValidator.ts`.
3. **Recálculo determinista de multiplicadores:** `saveValidator.ts` nunca confía en `grade.valueMultiplier` importado; siempre lo recalcula con `getGradeMultiplier(overallGrade, isPristine)`.
4. **Mutaciones serializadas en UI:** toda mutación de estado en `GameContext.tsx` pasa por el lock *single-flight* `runMutation` + `stateRef` para evitar pérdida de datos por closures obsoletos.
5. **Protección de cartas valiosas:** `sellCard` bloquea la venta de cartas marcadas como favoritas y `sellDuplicates` conserva siempre la mejor copia, todas las favoritas y todos los *Slabs* gradeados.
6. **Seguridad de entradas externas:** cero `dangerouslySetInnerHTML`, cero secretos/API keys y whitelist estricta de rutas de imagen (`/cards/<set>/<id>.webp` y `https://assets.tcgdex.net/`).
