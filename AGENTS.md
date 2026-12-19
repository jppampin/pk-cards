# Proyecto: [Nombre del Proyecto]

## Comandos del proyecto
- Tests (opcional, para el agente de ejecución): `[ej. pytest tests/]`
- Build / Typecheck: `[ej. npm run build]`

## Contexto liviano y delegación a subagentes (Read-Only → Handoff)
- **Principio central:** Mantené la sesión principal liviana; si una exploración infla el contexto sin necesidad, delegala a un subagente **read-only** acotado.
- **Presupuesto inline:** Decidí o verificá inline en un único lote paralelo de **máximo 3 lecturas/búsquedas (~10k tokens)** con rangos acotados (nunca archivos grandes completos).
- **Disparador de exploración:** Si entender un flujo o módulo requiere más evidencia o **> 5 búsquedas secuenciales**, lanzá **un subagente read-only** (p. ej. `research` / explorador solo lectura) con alcance explícito.
- **Handoff sintético:** El subagente read-only devuelve un handoff breve (**≤ ~2k tokens**) con hallazgos y anclas `archivo:línea`. La sesión principal hace como máximo **1 spot-check puntual** y **no re-lee** toda la evidencia mapeada.
- **Escritura y cierre:** La sesión principal escribe inline siguiendo el plan (delegá escritura solo para unidades paralelas con archivos disjuntos o límite de contexto). Al cerrar, delegá la verificación agnóstica al subagente read-only `blind-reviewer`.

## Reglas transversales de eficiencia
- Agrupá lecturas y búsquedas independientes en paralelo en un mismo turno; leé rangos completos de una vez y frená la exploración apenas tengas evidencia suficiente.
- No corras la suite completa de tests dentro del loop de edición; dejala para el cierre del agente de ejecución (corré como máximo un chequeo puntual rápido si hace falta).
- Linters y analíticos del harness son **informativos** (no bloquean el desarrollo); usalos para mejorar calidad sin cortar el flujo.
- Flujo por etapas (skills bajo demanda): `/plan` (`scope-plan`, `clean-architecture`, `security-design`) → `Execute` (`clean-code-semantic`, `ub-tdd`) → `Review` (`verify-handoff` + `blind-reviewer`); documentación (`docs-modernize`).
