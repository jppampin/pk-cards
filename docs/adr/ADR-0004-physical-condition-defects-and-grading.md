# ADR-0004: Sistema de fallas físicas visibles, Lupa 3× y gradeo realista

- **Estado:** Aceptado
- **Fecha:** 2026-12-19
- **Referencia:** Implementación de `conditionEngine.ts` y `CardZoomModal.tsx`

## Contexto
En la primera versión, el gradeo dependía solo del azar en el momento de gradear y casi siempre otorgaba notas `8–10`, sin ofrecer una mecánica real de inspección previa ni variedad genuina entre copias repetidas.

## Decisión
1. Añadir `condition?: CardCondition` (opcional, 100% retrocompatible con `schemaVersion: 1`) a cada `OwnedCard` generada en `packOpeningEngine.ts`, mediante el motor puro `conditionEngine.ts` (~20% *Pack Fresh* sin fallas, ~80% con 1 a 3 fallas entre `off_center`, `whitened_corners`, `edge_wear`, `surface_scratch` y `print_line`).
2. Dibujar las fallas visualmente sobre la carta en `PokemonCardView.tsx` e incorporar `CardZoomModal.tsx` (zoom `1×–3×`, arrastre táctil/mouse, guía de centrado y marcadores de fallas) accesible desde `CardDetailModal` y `GradingPage`.
3. Penalizar en `gradingEngine.ts` cada sub-nota (`centering`, `corners`, `edges`, `surface`) según las fallas reales de la carta, habilitando notas realistas desde `2` hasta `10 Pristine Black Label`.

## Consecuencias
- **Positivas:** Inspeccionar con lupa antes de gastar monedas en gradear se convierte en una decisión divertida y significativa; obtener un **PSA/BGS 10** vuelve a sentirse especial y meritorio.
- **Negativas / Riesgos:** Las partidas exportadas antes de este cambio tienen `condition: undefined` (tratadas con gracia como sin penalización extra hasta abrir nuevas cartas).

## Alternativas consideradas
| Alternativa | Motivo de descarte |
|---|---|
| Solo bajar la probabilidad de PSA 10 en `gradingEngine` | Se sentía arbitrario sin evidencia visual inspeccionable por la jugadora |
| Romper `schemaVersion: 1` haciendo `condition` obligatorio | Invalidaría partidas guardadas previamente sin necesidad real |
