# Cómo Mantener la Documentación y los ADRs

Esta guía define el proceso para mantener la documentación sincronizada con el código sin introducir *drift*.

---

## 1. Matriz de impacto anti-drift

Cuando modifiques código en el repositorio, actualizá las páginas indicadas en el mismo cambio:

| Si cambiás... | Actualizá... |
|---|---|
| Cualquier archivo agregado/renombrado/eliminado en `src/` | [`docs/reference/codebase-map.md`](../reference/codebase-map.md) |
| Scripts o dependencias en `package.json` o `scripts/` | [`docs/reference/build-and-scripts.md`](../reference/build-and-scripts.md) y [`docs/reference/project-context.md`](../reference/project-context.md) |
| Claves IndexedDB, `localStorage`, Workbox o `schemaVersion` | [`docs/reference/persistence-and-config.md`](../reference/persistence-and-config.md) |
| Probabilidades, Mystery Boxes, fallas físicas o gradeo | [`docs/explanation/gameplay-mechanics.md`](../explanation/gameplay-mechanics.md) |
| Capas, puertos o adaptadores en `src/app/container.ts` | [`docs/explanation/architecture.md`](../explanation/architecture.md) + nuevo ADR si aplica |
| Funcionalidades visibles o correcciones de bugs | [`CHANGELOG.md`](../../CHANGELOG.md) bajo `[Unreleased]` |
| Agregar, renombrar o quitar una página viva de `docs/` | [`docs/index.md`](../index.md) y [`llms.txt`](../../llms.txt) |

## 2. Reglas de ADRs inmutables (`docs/adr/`)

- Numeración correlativa: `ADR-0001`, `ADR-0002`, etc.
- **Nunca reescribas** el contenido histórico de un ADR ya `Aceptado`.
- Si una decisión cambia en el futuro:
  1. Creá un nuevo `ADR-XXXX` explicando el nuevo contexto y decisión.
  2. En el ADR anterior, actualizá únicamente la línea `Estado:` agregando `Reemplazado por ADR-XXXX`.
  3. Registrá el nuevo ADR en [`docs/adr/README.md`](../adr/README.md) y [`llms.txt`](../../llms.txt).

## 3. Reglas de diagramas Mermaid

- Máximo **10 nodos** por bloque `flowchart`/`graph` (recomendado **5–8 nodos**).
- Preferí orientación vertical (`flowchart TB` / `TD`) en flujos largos.
- Usá colores translúcidos `rgba(...)` para que sean legibles en temas claros y oscuros.
- Si un diagrama supera 9 nodos, dividilo en una vista macro + vistas por subsistema.

## 4. Validación obligatoria

Antes de cerrar cualquier cambio documental, ejecutá:

```bash
bash -n scripts/check-docs.sh
./scripts/check-docs.sh
```

El script debe terminar con **0 errores y 0 warnings**.
