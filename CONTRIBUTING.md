# Guía de Contribución

Gracias por colaborar en **PokéVault (`pk-cards`)**. Este proyecto mantiene una arquitectura limpia estricta y documentación sincronizada con el código.

---

## 1. Requisitos del entorno

- **Node.js** `>= 24` (ver `.nvmrc`) y **npm**
- **Python 3** (usado por `scripts/check-docs.sh` para validar presupuesto de diagramas Mermaid y enlaces Markdown)

## 2. Reglas de arquitectura

Las dependencias deben apuntar siempre hacia adentro (**Dependency Rule**):

```text
src/ui/ + src/infrastructure/  --->  src/application/  --->  src/domain/
```

- `src/domain/**`: TypeScript puro. Prohibido importar React, `window`, `fetch`, `IndexedDB` o módulos de infraestructura.
- `src/application/**`: Casos de uso y puertos (interfaces). Sin imports de `react` ni de `src/infrastructure/**`.
- `src/ui/**`: Componentes React (*Humble Objects*). Consumen únicamente `GameContext` y modelos/servicios de dominio o aplicación, nunca adaptadores de `src/infrastructure/**`.
- `src/app/container.ts`: Único *Composition Root* donde se cablean adaptadores concretos con casos de uso.

Ver [docs/explanation/architecture.md](docs/explanation/architecture.md) y [docs/adr/ADR-0002-clean-architecture-boundaries.md](docs/adr/ADR-0002-clean-architecture-boundaries.md).

## 3. Flujo de desarrollo y pruebas

1. Para cambios en lógica de dominio o casos de uso, escribí primero la prueba unitaria en Vitest con RNG y reloj deterministas (`RandomPort`, `ClockPort`).
2. Antes de abrir un PR o hacer commit, ejecutá los gates completos:

```bash
npm test
npm run typecheck
npm run build
./scripts/check-docs.sh
```

## 4. Política anti-drift de documentación

Todo cambio que agregue, renombre o elimine archivos en `src/`, cambie comandos en `package.json`, modifique el esquema de guardado (`schemaVersion`) o introduzca una decisión arquitectónica debe actualizar en el mismo cambio:

- [`docs/reference/codebase-map.md`](docs/reference/codebase-map.md) (inventario exacto de módulos)
- [`CHANGELOG.md`](CHANGELOG.md) bajo `[Unreleased]`
- Un nuevo ADR en [`docs/adr/`](docs/adr/README.md) si hubo decisión arquitectónica (nunca reescribir ADRs aceptados)

Consultá el procedimiento completo en [docs/how-to/maintain-docs-and-adrs.md](docs/how-to/maintain-docs-and-adrs.md).

## 5. Convención de commits

Se recomienda [Conventional Commits](https://www.conventionalcommits.org/es/):

- `feat: ...` — nueva funcionalidad
- `fix: ...` — corrección de bug
- `docs: ...` — documentación y ADRs
- `refactor: ...` — mejora interna sin cambio de comportamiento
- `test: ...` — pruebas automatizadas
