---
name: docs-modernize
description: >-
  Audita, remedia, moderniza y actualiza de forma incremental la documentación de un
  repositorio bajo el modelo Dual-Audience Docs-as-Code (Diátaxis liviano, ADRs
  inmutables, diagramas Mermaid, llms.txt y control anti-drift), protegiendo código
  de producción y archivos del harness de agentes. Usar cuando se pida actualizar,
  reestructurar, auditar o sanear la documentación de un proyecto.
---

# Docs Modernize (Dual-Audience Docs-as-Code)

Procedimiento reutilizable y agnóstico de stack para llevar la documentación de un repositorio al estándar **Dual-Audience Docs-as-Code** (legible para humanos + optimizada para agentes IA sin colisionar con el harness local).

## Invariantes irrenunciables

Antes de tocar cualquier archivo, declaralos en `unchanged_invariants`:
- **Cero cambios en código y build del producto:** No modificar código fuente de aplicación, tests ni manifests/dependencias del proyecto.
- **Cero colisión con el harness de agentes:** Nunca crear ni modificar `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, `opencode.json`, `.agents/**`, `.claude/**`, `.opencode/**`, `.github/agents/**`, `.github/hooks/**` ni `.git/info/exclude`. La capa *AI-Ready* versionada del repo vive en `llms.txt` + `docs/reference/project-context.md`.
- **Cero secretos filtrados:** Al inspeccionar remotos (`git remote -v`) o configs, sanitizar siempre credenciales/PATs antes de escribir URLs en docs o configuraciones.
- **ADRs inmutables:** Nunca reescribir decisiones históricas de ADRs aceptados; ante cambios posteriores, emitir un nuevo ADR y añadir solo una nota `Superseded by ADR-XXXX` en el anterior.

## Selección de modo: Incremental (evolutivo) vs. Completo

Antes de iniciar la auditoría, determiná automáticamente el modo de ejecución:

- **Modo Completo (5 fases):** Usalo si el repositorio todavía no tiene la base documental (`docs/index.md`, `llms.txt`, `CHANGELOG.md`, `scripts/check-docs.sh`) o si el usuario pide explícitamente una auditoría completa, reestructuración integral o cierre de sprint/release.
- **Modo Incremental (evolutivo — por defecto ante pedidos de actualización):** Usalo cuando la base anterior ya existe y el pedido apunta a mantener la documentación sincronizada con cambios recientes sin re-auditar todo el repositorio.

### Procedimiento del Modo Incremental
1. **Marca de agua (*watermark*):** Obtené el último commit que tocó `CHANGELOG.md` mediante `git log -n 1 --format=%H -- CHANGELOG.md` (o usá el rango explícito que indique el usuario, p. ej. `main...HEAD`). Usá `CHANGELOG.md` —y no cualquier página suelta de `docs/`— para evitar correr la marca ante correcciones menores aisladas.
2. **Delta de cambios:** Listá los commits y archivos modificados desde esa marca con `git log <SHA>..HEAD --oneline --stat` (incluyendo cambios locales sin commitear si corresponde). Si no hay delta relevante, informalo y evitá reescribir documentación vigente.
3. **Cruce de impacto:** Cruzá los archivos modificados contra la tabla de mantenimiento (`docs/how-to/maintain-docs.md` o `docs/how-to/maintain-docs-and-adrs.md`, si existe) y `docs/reference/codebase-map.md` para identificar únicamente las páginas afectadas.
4. **Actualización acotada:**
   - Editá solo las páginas afectadas usando evidencia verificada del diff y del código.
   - Registrá un nuevo ADR en `docs/adr/` solo si existió una decisión arquitectónica real (respetando la inmutabilidad de ADRs aceptados).
   - Actualizá `CHANGELOG.md` (*Keep a Changelog*), preservando IDs de ticket si los commits los incluyen (ej. `PROJ-123: ...`) para trazabilidad directa.
   - Tocá `llms.txt` únicamente si se agregan, renombran o eliminan páginas vivas.
5. **Cierre y validación:** Respetá todas las `unchanged_invariants`, ejecutá `./scripts/check-docs.sh` hasta obtener **0 errores y 0 warnings**, y cerrá con la revisión final (`verify-handoff` / `blind-reviewer`).

## Flujo completo en 5 fases

### 1. Auditoría Read-Only (Contexto liviano)
1. Delegá a un subagente **read-only** (`research`) el relevamiento completo (handoff ≤ 2k tokens con anclas `archivo:línea`):
   - Stack real, estructura de módulos, conteo exacto de archivos/LOC/tests, persistencia, scripts y CI.
   - Inventario de toda la documentación existente (`README*`, `docs/`, árboles paralelos, ADRs, logs, configs de sitios estáticos).
   - Matriz de *drift*: contradicciones verificables entre docs y código, duplicados, enlaces rotos, estados desactualizados y brechas.
2. En la sesión principal hacé como máximo **1 spot-check puntual** (≤ 3 archivos clave, p. ej. `README.md`, config del generador y portada de docs).

### 2. Planificación y Scope Gate (`/plan`)
1. Consultá [references/architecture-model.md](./references/architecture-model.md) para adaptar la estructura al tamaño y generador del repo (MkDocs, Docusaurus, VitePress o Markdown plano).
2. Presentá el plan con `surface_and_entry`, `unchanged_invariants` y `acceptance_criteria` objetivos.
3. Pedí confirmación explícita antes de ejecutar si el plan implica:
   - Eliminar árboles documentales duplicados o mover logs/telemetría fuera de `docs/`.
   - Agregar un workflow de CI nuevo (`.github/workflows/docs.yml`).
   - Reemplazar URLs placeholder o definir el idioma principal.

### 3. Consolidación histórica y escritura Diátaxis
1. **Rescate y segregación:** Rescatá bugs/evidencias útiles de árboles duplicados antes de retirarlos; mové documentos congelados, PRDs antiguos y planes cerrados a `docs/archive/` con un `docs/archive/README.md` de solo lectura; sacá logs/telemetría (`.json`/`.jsonl`) fuera de `docs/`.
2. **Cuadrantes vivos (`docs/`):** Redactá exclusivamente desde evidencia verificada en el código:
   - `docs/tutorials/` — Onboarding paso a paso (primer build y test).
   - `docs/how-to/` — Recetas por tarea (tests, deploy, mantenimiento de docs/ADRs, troubleshooting real).
   - `docs/reference/` — Tablas exactas: mapa de módulos/tests, persistencia/config, build/scripts y `project-context.md` (comandos deterministas, fronteras e invariantes).
   - `docs/explanation/` — Visión de producto y arquitectura vigente con diagramas **Mermaid** legibles bajo **presupuesto visual C4**: máximo **7–9 nodos** (límite duro 10) por diagrama `flowchart`/`graph`. Si el sistema tiene más componentes, dividí obligatoriamente en *Vista de Capas (Macro)* + *Vistas por Subsistema* usando pestañas (`pymdownx.tabbed`) o subsecciones; preferí orientación vertical (`TB`/`TD`) en flujos > 4 pasos y colores `rgba(...)` con buen contraste en modo claro y oscuro.
3. **ADRs (`docs/adr/`):** Normalizá numeración correlativa (`ADR-0001..N`), creá `docs/adr/README.md` y registrá en nuevos ADRs las decisiones recientes sin documentar.
4. **Raíz y capa *AI-Ready*:** Actualizá `README.md`, creá/actualizá `CHANGELOG.md` (*Keep a Changelog*), `CONTRIBUTING.md`, `LICENSE` (si estaba embebida) y `llms.txt` (< 100 líneas, apuntando solo a docs vivos y excluyendo `docs/archive/`). Ver plantillas en [resources/templates.md](./resources/templates.md).

### 4. Control Anti-Drift y CI
1. Actualizá la configuración del sitio de docs (p. ej. `mkdocs.yml`) para cubrir el 100 % de los `.md` en `docs/` (0 páginas huérfanas, 0 URLs placeholder) y repará scripts locales de preview si tienen bugs. En MkDocs Material, incorporá el visor fullscreen Zoom/Pan 100 % offline (`docs/stylesheets/extra.css` + `docs/javascripts/mermaid-zoom.js`, compatible con Shadow DOM cerrado de Material 9.x).
2. Creá `scripts/check-docs.sh` con controles deterministas:
   - Cero placeholders residuales en docs y config.
   - Integridad de enlaces locales en `llms.txt`.
   - Cobertura de módulos de producción en `docs/reference/codebase-map.md`.
   - Ausencia de archivos de telemetría (`.json`/`.jsonl`) dentro de `docs/` (usando `find ... -print -quit` para evitar falsos negativos por `SIGPIPE` con `pipefail`).
   - Presupuesto de legibilidad Mermaid (`<= 10` nodos por bloque `flowchart`/`graph` en documentación viva, excluyendo `docs/archive/`).
   - Build estricto del generador de docs (ej. `mkdocs build --strict`).
3. Si se aprobó CI, agregá `.github/workflows/docs.yml` con `permissions: { contents: read }` y dependencias acotadas por versión mayor.

### 5. Verificación y Cierre (`verify-handoff`)
1. Ejecutá:
   - `bash -n scripts/check-docs.sh` (y scripts tocados).
   - `./scripts/check-docs.sh` hasta obtener **0 errores y 0 warnings**.
   - Verificación de `unchanged_invariants` (`git diff --name-only` vacío sobre código, tests, build y harness).
   - Chequeo de páginas `.md` huérfanas frente a la navegación del sitio.
2. Delegá la revisión final al subagente read-only `blind-reviewer` (`verify-handoff`) pasando plan, diff/archivos cambiados y evidencia. Corregí cualquier hallazgo relevante y re-validá antes de entregar el cierre.
