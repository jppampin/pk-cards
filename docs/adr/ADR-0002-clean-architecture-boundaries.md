# ADR-0002: Clean Architecture con Dependency Rule y puertos deterministas

- **Estado:** Aceptado
- **Fecha:** 2026-12-19
- **Referencia:** Commit inicial `6659190`

## Contexto
La lógica del simulador incluye probabilidades de sobres, garantías de Mystery Boxes, rachas de 24h, gradeo, valuación y validación de seguridad de backups JSON. Acoplar esa lógica a React, `Math.random()`, `Date.now()` o IndexedDB volvería las pruebas frágiles y lentas.

## Decisión
Organizar el código en capas estrictas bajo la **Dependency Rule** (`src/ui` y `src/infrastructure` → `src/application` → `src/domain`), inyectando `CardCatalogPort`, `PriceLookupPort`, `StoragePort`, `RandomPort`, `ClockPort` e `IdGeneratorPort` únicamente en el *Composition Root* (`src/app/container.ts`). La capa UI actúa como *Humble Object* sobre `GameContext` con lock *single-flight* (`runMutation`).

## Consecuencias
- **Positivas:** Las 23 pruebas unitarias de dominio, casos de uso y sanitización corren en ~1 segundo en Node sin navegador ni flakiness; la UI puede evolucionar radicalmente (como ocurrió en el rediseño v2) sin tocar las reglas de negocio.
- **Negativas / Riesgos:** Requiere disciplina al exponer nuevas capacidades a la UI (siempre a través de `GameContext`/puertos, nunca importando adaptadores de `src/infrastructure/`).

## Alternativas consideradas
| Alternativa | Motivo de descarte |
|---|---|
| Lógica incrustada en hooks React | Imposibilita tests deterministas rápidos y genera acoplamiento con el render |
| Redux / Zustand global con side effects acoplados | Sobre-ingeniería frente a un `GameService` puro con Context + `runMutation` |
