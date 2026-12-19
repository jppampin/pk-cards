---
name: ub-tdd
description: Disciplina TDD Red-Green-Refactor (ub-mode de Uncle Bob) adaptada para agentes sin quemar tokens corriendo la suite completa en el loop.
---
# TDD Disciplinado — ub-mode (Etapa Execute)

Usá este ciclo al implementar lógica de negocio, casos de uso o corregir bugs:

1. **Red (Test primero):** Escribí primero un test que falle describiendo el comportamiento esperado (o que reproduzca el bug). No escribas código de producción sin un test que falle o sin que el test existente falle por la razón correcta.
2. **Green (Mínimo suficiente):** Escribí el código de producción mínimo necesario para que ese test puntual pase. Corré **únicamente el test puntual afectado**, nunca la suite completa dentro del loop de edición.
3. **Refactor (Limpieza segura):** Con el test en verde, refactorizá aplicando `clean-code-semantic` (nombres claros, funciones cortas, eliminar duplicación) y volvé a correr el test puntual.
4. **Excepción pragmática:** Para cambios puramente declarativos (configuración, estilos CSS, documentación o cableado trivial sin lógica condicional), saltá el ciclo TDD y validá con los gates finales.
