---
name: verify-handoff
description: Procedimiento de cierre: capturar git diff y delegar la verificación agnóstica (solo lectura) al subagente blind-reviewer sin acoplarla a un runner de tests.
---
# Verify Handoff (Cierre con Verificador Agnóstico)

La ejecución de tests corresponde al agente de ejecución durante el desarrollo (`ub-tdd`). El verificador (`blind-reviewer`) es un **agente independiente, agnóstico de stack/runner y de solo lectura**.

Al terminar de implementar los cambios:
1. Obtené el `git diff` actual (`git add -N .` antes si hay archivos nuevos) o el resumen de archivos modificados si no hay Git.
2. Invocá al subagente `blind-reviewer` en su ventana limpia pasándole **únicamente**:
   - El plan aprobado (o `.harness/CURRENT_PLAN.md`) con sus `acceptance_criteria` e `unchanged_invariants`.
   - El `git diff` actual (o los cambios realizados).
   - *(Opcional)* Resumen breve de la evidencia de tests/chequeos ya corridos por el agente de ejecución, si aplica a la tarea.
3. Si devuelve hallazgos bloqueantes, corregilos y repetí el paso 1–2; si devuelve `APPROVED`, presentá el resumen final al usuario.
