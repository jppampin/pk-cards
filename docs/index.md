# Documentación de PokéVault (`pk-cards`)

Portal documental vivo bajo el modelo **Dual-Audience Docs-as-Code** (Diátaxis + ADRs inmutables + control anti-drift).

---

## Estado real del repositorio

| Métrica | Valor verificado |
|---|---|
| Stack | React `19`, TypeScript `5.7` (`strict`), Vite `6.2`, Tailwind CSS `4`, `vite-plugin-pwa` |
| Módulos de producción (`src/`) | **34 archivos** |
| Suites de prueba (`Vitest`) | **7 archivos** (**24 tests**) |
| Catálogo offline local (`public/catalog/` + `public/cards/`) | **9 expansiones** (`2.015 cartas` con imágenes `.webp` locales) |
| Set embebido en bundle | *Clásicos de Kanto* (`36 cartas`) |
| Esquema de guardado | `schemaVersion: 1` (IndexedDB `pokevault-db` + fallback `localStorage`) |

---

## Mapa de navegación (Diátaxis)

### 1. Tutoriales (`tutorials/`) — Aprender haciendo
- [Puesta en marcha local](tutorials/local-setup.md): instalación, catálogo offline, pruebas y primer build PWA.

### 2. Guías prácticas (`how-to/`) — Resolver tareas concretas
- [Ejecutar pruebas y chequeos](how-to/run-tests.md): TDD rápido, suite completa, typecheck y validación documental.
- [Instalar en Android y PC](how-to/install-android-and-pc.md): probar en red Wi-Fi local y publicar/instalar la PWA offline.
- [Mantener documentación y ADRs](how-to/maintain-docs-and-adrs.md): matriz de impacto anti-drift, reglas de ADRs y presupuesto Mermaid.
- [Solución de problemas](how-to/troubleshooting.md): incidencias reales diagnosticadas y sus soluciones.

### 3. Referencia técnica (`reference/`) — Datos exactos del código
- [Mapa del código fuente](reference/codebase-map.md): inventario completo de los 38 archivos de `src/` y sus LOC.
- [Persistencia y configuración](reference/persistence-and-config.md): IndexedDB, `localStorage`, esquema v1, Workbox PWA y límites de seguridad.
- [Build y scripts](reference/build-and-scripts.md): toolchain, dependencias, scripts npm y utilidades en `scripts/`.
- [Contexto técnico del proyecto](reference/project-context.md): comandos deterministas, fronteras de arquitectura e invariantes.

### 4. Explicaciones (`explanation/`) — Diseño y porqués
- [Visión del producto](explanation/product-overview.md): objetivo, público y alcance funcional.
- [Arquitectura](explanation/architecture.md): Clean Architecture, puertos/adaptadores y diagramas C4 en Mermaid.
- [Mecánicas de juego y gradeo](explanation/gameplay-mechanics.md): probabilidades, fallas físicas, fórmulas de valuación y coreografía de apertura.

### 5. Decisiones arquitectónicas (`adr/`)
- [Índice de ADRs y plantilla MADR](adr/README.md)
