# PokéVault (`pk-cards`)

Simulador instalable (**PWA**) de colección y apertura de sobres y Mystery Boxes de cartas Pokémon TCG en español, diseñado para funcionar **100% offline en PC y Android**.

---

## Funcionalidades principales

- **Sobres 3D y Cofres Mystery Box:** rasgado interactivo, mazo boca abajo con volteo 3D (`rotateY`), secuencia de intriga estilo evolución (silueta, temblor, amagues cromáticos y destello de clímax) y efectos de sonido sintetizados con Web Audio API.
- **Catálogo offline local (1.316 cartas):** 6 expansiones descargadas en español (`sv03.5` 151, `sv03`, `sv02`, `sv01`, `swsh7`, `base1` = **1.280 cartas** con imágenes `.webp` locales) + set embebido *Clásicos de Kanto* (**36 cartas**).
- **Álbum físico con hojas y espacios vacíos:** carpeta personalizable (4 colores de tapa), anillos metálicos, bolsillos plásticos `3×3` (doble hoja en PC, deslizable en Android) y espacios numerados para cartas faltantes.
- **Fallas físicas, Lupa de Zoom (`1×–3×`) y Laboratorio de Gradeo:** cada carta nace con estado físico real (*Pack Fresh* o fallas visibles de centrado, esquinas, bordes, superficie o líneas de impresión), inspeccionable con lupa y guía de centrado antes de encapsularla en *Slabs* `PKA`, `PSA` o `BGS` (nota `2` a `10 Pristine Black Label`).
- **Economía flexible + Respaldo JSON:** monedas virtuales, regalo diario con racha, misiones, venta inteligente de repetidas (protegiendo favoritas y *Slabs*), interruptor **Modo Libre**, verificación opcional de precios online vía TCGdex y exportar/importar partida entre PC y Android sin cuentas ni servidor.

---

## Inicio rápido

Requisitos: **Node.js >= 24** (ver `.nvmrc`) y **npm**.

```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) Re-sincronizar catálogo e imágenes .webp locales
npm run sync:catalog

# 3. Iniciar servidor de desarrollo (PC)
npm run dev

# 4. Iniciar accesible desde Android en la misma red Wi-Fi
npm run dev -- --host

# 5. Ejecutar pruebas, typecheck y build PWA
npm test
npm run typecheck
npm run build
```

---

## Documentación

La documentación sigue el modelo **Diátaxis** en [`docs/`](docs/index.md):

| Qué buscás | Enlace |
|---|---|
| Portal de documentación y estado real | [docs/index.md](docs/index.md) |
| Tutorial de puesta en marcha local | [docs/tutorials/local-setup.md](docs/tutorials/local-setup.md) |
| Instalar como app en Android y PC | [docs/how-to/install-android-and-pc.md](docs/how-to/install-android-and-pc.md) |
| Correr pruebas y validar documentación | [docs/how-to/run-tests.md](docs/how-to/run-tests.md) |
| Solución de problemas comunes | [docs/how-to/troubleshooting.md](docs/how-to/troubleshooting.md) |
| Mapa exacto del código fuente | [docs/reference/codebase-map.md](docs/reference/codebase-map.md) |
| Persistencia, caché PWA y esquema | [docs/reference/persistence-and-config.md](docs/reference/persistence-and-config.md) |
| Arquitectura y diagramas C4 | [docs/explanation/architecture.md](docs/explanation/architecture.md) |
| Mecánicas de juego y gradeo | [docs/explanation/gameplay-mechanics.md](docs/explanation/gameplay-mechanics.md) |
| Registro de decisiones (ADRs) | [docs/adr/README.md](docs/adr/README.md) |
| Índice compacto para agentes IA | [llms.txt](llms.txt) |
| Historial de cambios | [CHANGELOG.md](CHANGELOG.md) |
| Guía de contribución | [CONTRIBUTING.md](CONTRIBUTING.md) |
