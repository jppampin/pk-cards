# ADR-0003: Catálogo local offline en español y servicio opcional de precios TCGdex

- **Estado:** Aceptado
- **Fecha:** 2026-12-19
- **Referencia:** Implementación de base offline local (`scripts/sync-offline-catalog.mjs`)

## Contexto
`pokemontcg.io` v2 se encuentra en proceso de deprecación y restringe nuevas API keys. Además, depender de llamadas HTTP externas en tiempo real al abrir sobres o recorrer el álbum provoca latencia, fallas sin Wi-Fi y riesgo de indisponibilidad de terceros.

## Decisión
1. Usar **TCGdex API v2 en español** (`https://api.tcgdex.net/v2/es`, open-source y sin API key) únicamente en tiempo de sincronización (`npm run sync:catalog`) para descargar **6 expansiones completas (1.280 cartas JSON en `public/catalog/` + 1.280 imágenes `.webp` en `public/cards/`)**, complementadas por el set embebido `kanto-151` (36 cartas).
2. En tiempo de ejecución, `createTcgdexCatalogAdapter` lee exclusivamente archivos locales y caché IndexedDB/Workbox `CacheFirst` (cero llamadas externas al jugar).
3. Separar la verificación de precios de mercado en un puerto opcional `PriceLookupPort` (`createTcgdexPriceLookupAdapter`) invocado solo bajo demanda con el botón **Actualizar precios** cuando hay internet.

## Consecuencias
- **Positivas:** Apertura instantánea de sobres y álbum 100% offline en PC y Android con ilustraciones en alta resolución listas para zoom `3×`; cero dependencia operativa de APIs externas; precios actualizables cuando haya conexión.
- **Negativas / Riesgos:** Las 1.280 imágenes `.webp` ocupan `~98 MB` en `public/cards/` (y se copian a `dist/cards/` al construir). Se excluyeron del precache inicial de Workbox y se sirven bajo `CacheFirst` en runtime para mantener instantánea la instalación PWA.

## Alternativas consideradas
| Alternativa | Motivo de descarte |
|---|---|
| `pokemontcg.io` v2 en vivo | En deprecación, límites estrictos sin key y solo en inglés |
| TCGdex API v2 en vivo durante cada apertura | Dependencia de red, latencia en Mystery Boxes y fallo sin Wi-Fi |
| Solo JSON offline + imágenes remotas | Sin conexión inicial las cartas caerían al arte SVG de respaldo |
