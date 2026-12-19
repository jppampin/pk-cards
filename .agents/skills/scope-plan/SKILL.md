---
name: scope-plan
description: Estructura la planificación (/plan) con Scope Gate, regla Ponytail, anclas file:symbol:line, fronteras Clean Architecture y handoff opcional CURRENT_PLAN.md.
---
# Scope Plan (Planificación Estructurada)

1. **Los 3 pilares del Scope Gate:** Antes de pasar a ejecución, asegurate de que queden cerrados:
   - `surface_and_entry`: dónde vive el cambio y cómo se invoca.
   - `unchanged_invariants`: archivos o módulos que está prohibido modificar.
   - `acceptance_criteria`: comando objetivo o criterio verificable de éxito.
2. **Fronteras de arquitectura (si hay módulos nuevos o refactor):** Consultá la skill `clean-architecture` para validar que las dependencias apunten hacia adentro (Dependency Rule) y definir qué capa/puerto toca el cambio.
3. **Regla Ponytail (brevedad para el humano):**
   - Justificación en máximo 2 oraciones; títulos cortos (<= 8 palabras); instrucciones en máximo 5 bullets concretos.
4. **Anclas exactas para ejecución:** Incluí referencias `archivo:símbolo:línea` en los pasos del plan para no quemar turnos re-descubriendo ubicaciones al implementar.
5. **Handoff portable (solo si se va a cambiar de harness o reiniciar sesión):** Al salir del modo `/plan`, guardá `.harness/CURRENT_PLAN.md` con frontmatter YAML (`unchanged_invariants`, `acceptance_criteria`, y opcionalmente `verify_cmd`) y checkboxes `[ ]`.
