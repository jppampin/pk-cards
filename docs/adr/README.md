# Architecture Decision Records (ADRs)

Registro cronológico e inmutable de decisiones técnicas relevantes de **PokéVault (`pk-cards`)**.

| ID | Título | Estado | Fecha |
|---|---|---|---|
| [ADR-0001](ADR-0001-pwa-react-vite-offline-first.md) | PWA instalable con React, TypeScript y Vite para PC y Android | Aceptado | 2026-12-19 |
| [ADR-0002](ADR-0002-clean-architecture-boundaries.md) | Clean Architecture con Dependency Rule y puertos deterministas | Aceptado | 2026-12-19 |
| [ADR-0003](ADR-0003-offline-catalog-and-optional-tcgdex-pricing.md) | Catálogo local offline en español y servicio opcional de precios TCGdex | Aceptado | 2026-12-19 |
| [ADR-0004](ADR-0004-physical-condition-defects-and-grading.md) | Sistema de fallas físicas visibles, Lupa 3× y gradeo realista | Aceptado | 2026-12-19 |

---

## Plantilla MADR ligera

```markdown
# ADR-XXXX: Título corto de la decisión

- **Estado:** Propuesto | Aceptado | Reemplazado por ADR-YYYY
- **Fecha:** YYYY-MM-DD
- **Referencia:** Commit, PR o requerimiento

## Contexto
Problema o restricción que exige una decisión.

## Decisión
Enfoque adoptado y justificación concreta.

## Consecuencias
- **Positivas:** Beneficios medibles.
- **Negativas / Riesgos:** Costos o trade-offs asumidos.

## Alternativas consideradas
| Alternativa | Motivo de descarte |
|---|---|
| ... | ... |
```
