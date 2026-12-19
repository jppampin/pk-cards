# Modelo Documental: Dual-Audience Docs-as-Code

Referencia arquitectónica para `docs-modernize`. Balancea **ergonomía cognitiva humana** (Diátaxis + Mermaid + ADRs) con **eficiencia para agentes IA** (`llms.txt` + contexto técnico desacoplado del harness).

---

## 1. Estructura objetivo del repositorio

```text
<repo-root>/
├── README.md                             # Puerta de entrada humana + Quick Start + enlaces
├── CHANGELOG.md                          # Keep a Changelog 1.1.0 + SemVer
├── CONTRIBUTING.md                       # Entorno, TDD/tests, regla anti-drift y commits
├── LICENSE                               # Licencia en archivo raíz estándar
├── llms.txt                              # Índice canónico AI-Ready (< 100 líneas, solo docs vivos)
├── mkdocs.yml                            # (o config equivalente del generador estático del repo)
├── .github/workflows/docs.yml            # CI ligero opcional (permissions: contents: read)
├── scripts/
│   ├── check-docs.sh                     # Validación anti-drift determinista
│   └── serve-docs.sh                     # Preview local (si usa generador estático)
└── docs/
    ├── index.md                          # Portada viva: mapa Diátaxis + tabla de estado real
    ├── tutorials/
    │   └── local-setup.md                # Puesta en marcha paso a paso (0 → build + tests)
    ├── how-to/
    │   ├── run-tests.md                  # Loop rápido, caché offline, sandboxes
    │   ├── deploy-or-install.md          # Despliegue / instalación en entorno o dispositivo
    │   ├── maintain-docs-and-adrs.md     # Reglas anti-drift, ADRs y diagramas Mermaid
    │   └── troubleshooting.md            # Problemas reales ya diagnosticados y sus fixes
    ├── reference/
    │   ├── codebase-map.md               # Inventario real de módulos, LOC y suite de tests
    │   ├── persistence-and-config.md     # Esquemas, env vars, permisos, endpoints o manifests
    │   ├── build-and-scripts.md          # Toolchain, dependencias y catálogo de scripts/
    │   └── project-context.md            # Contexto técnico agnóstico (comandos, fronteras, invariantes)
    ├── explanation/
    │   ├── product-overview.md           # Visión y alcance vigente (reemplaza PRDs desincronizados)
    │   ├── architecture.md               # Arquitectura actual + diagrama C4 ligero en Mermaid
    │   └── <flujos-criticos>.md          # 1 archivo por subsistema complejo + diagrama Mermaid
    ├── adr/
    │   ├── README.md                     # Índice de ADRs + plantilla MADR ligera
    │   └── ADR-0001-<decision>.md        # Numeración correlativa, registros inmutables
    └── archive/
        ├── README.md                     # Aviso explícito: histórico congelado (solo lectura)
        └── ...                           # Snapshots, PRDs viejos, bugs/planes cerrados
```

---

## 2. Regla de asignación por cuadrante (Diátaxis)

| Si el lector quiere... | Cuadrante | Estilo |
|---|---|---|
| Aprender el proyecto desde cero haciendo | `tutorials/` | Guiado paso a paso, resultado garantizado, sin desvíos |
| Resolver una tarea o problema concreto | `how-to/` | Recetas directas con comandos exactos, asume contexto mínimo |
| Consultar un dato verificable del código | `reference/` | Tablas secas, anclas `archivo:línea`, nombres exactos, sin narrativa |
| Entender el diseño, flujos o el *por qué* | `explanation/` | Conceptos, trade-offs, diagramas Mermaid y enlaces a ADRs |
| Auditar decisiones históricas e inmutables | `adr/` | Formato MADR (`Estado`, `Contexto`, `Decisión`, `Consecuencias`) |
| Consultar snapshots congelados o bugs cerrados | `archive/` | Solo lectura; excluido explícitamente de `llms.txt` |

---

## 3. Adaptación según stack y tamaño del repositorio

- **Con MkDocs Material existente:** Reutilizar `mkdocs.yml`, activar `navigation.tabs` / `navigation.sections`, mantener `pymdownx.superfences` para Mermaid y validar con `mkdocs build --strict`.
- **Con Docusaurus / VitePress / Starlight:** Aplicar el mismo árbol Diátaxis en `docs/`, ajustar la barra lateral a los 4 cuadrantes + ADRs + Archivo y validar con el comando build estricto del framework (p. ej. `onBrokenLinks: 'throw'`).
- **Sin generador estático (Markdown puro):** Omitir `mkdocs.yml` y `serve-docs.sh`; conservar exactamente la misma estructura `docs/` + `llms.txt` + `scripts/check-docs.sh` (reemplazando el paso de build estricto por un verificador de enlaces relativos en Markdown).
- **Repositorios chicos (< 10 archivos fuente):** Consolidar `how-to/` y `explanation/` en 1–2 archivos por cuadrante; nunca crear archivos vacíos o artificiales para llenar carpetas.

---

## 4. Desacoplamiento respecto al harness de agentes

Los repositorios modernos suelen montar archivos de harness local (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.agents/**`, `.claude/**`) mediante overlays o perfiles personales. Para evitar colisiones:
- `docs-modernize` **nunca toca archivos del harness**.
- Todo conocimiento operativo versionado del proyecto (comandos deterministas, fronteras arquitectónicas e invariantes) se centraliza en `docs/reference/project-context.md` y se indexa desde `llms.txt`.

---

## 5. Estándar de Legibilidad para Diagramas Mermaid

Un diagrama con 15–20 nodos en un solo `flowchart` genera SVGs de > 2 000 px que MkDocs Material (columna de ~750 px) escala a ~0.3x, volviendo ilegible el texto. Aplicá siempre estas reglas:

1. **Presupuesto visual estricto:** Entre **5 y 9 nodos** por diagrama `flowchart`/`graph` (**límite duro: 10 nodos**, validado automáticamente por `scripts/check-docs.sh`).
2. **Zoom progresivo C4 en pestañas (`pymdownx.tabbed`):**
   - **Pestaña 1 — Capas (Macro):** 4–6 bloques de alto nivel (UI, Dominio, Servicios, Persistencia, Externos).
   - **Pestañas 2..N — Subsistemas:** 1 diagrama enfocado (5–8 nodos) por área funcional clave.
3. **Orientación *vertical-first*:** Preferí `flowchart TB` / `TD` cuando un flujo tiene > 4 pasos; evitá `flowchart LR` largos y subgraphs con > 3 nodos en paralelo horizontal. Usá etiquetas cortas con `<br/>` (máx. 2–3 palabras por línea).
4. **Contraste claro/oscuro:** En bloques `rect` de `sequenceDiagram` o estilos de nodo, usá colores translúcidos `rgba(...)` (p. ej. `rgba(99, 102, 241, 0.14)`) en lugar de `rgb(...)` claros opacos que rompen la legibilidad en tema oscuro (`slate`).
5. **Visor fullscreen Zoom/Pan offline (MkDocs Material):**
   - MkDocs Material 9.x monta Mermaid en un **Shadow DOM `mode: "closed"`**, por lo que `querySelector('svg')` o `shadowRoot` devuelven `null`.
   - El visor (`docs/javascripts/mermaid-zoom.js` + `docs/stylesheets/extra.css`, ver `resources/templates.md`) usa **delegación de eventos** y re-aloja temporalmente el elemento `div.mermaid` dentro del modal fullscreen (dejando un placeholder para evitar saltos de layout), expandiendo el SVG vectorial al ancho completo con zoom (`+`/`-`/rueda), arrastre (*pan*), `Esc` y cierre limpio en `document$.subscribe`.
