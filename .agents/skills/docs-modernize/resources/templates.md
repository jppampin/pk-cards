# Plantillas Reutilizables (`docs-modernize`)

Plantillas mínimas para acelerar la Fase 3 y Fase 4. Adaptá rutas, comandos y nombres de módulos a la evidencia real del repositorio.

---

## 1. `llms.txt` (en raíz, mantener < 100 líneas)

```markdown
# <Nombre del Proyecto>

> <Resumen técnico de 1–2 líneas: qué es, stack principal, plataforma, métricas reales de módulos y tests.>

## Canonical Entry Points

- [README](README.md): Project overview, features, and developer quick start.
- [Project Context Reference](docs/reference/project-context.md): Deterministic commands, architecture boundaries, and critical invariants.
- [Contributing Guide](CONTRIBUTING.md): Development workflow, testing rules, and anti-drift policy.
- [Changelog](CHANGELOG.md): Release and unreleased change history.

## Reference (Exact Technical Specs)

- [Codebase Map](docs/reference/codebase-map.md): Complete inventory of source modules and test suites.
- [Persistence & Config](docs/reference/persistence-and-config.md): Storage schemas, env vars, permissions, and entry points.
- [Build & Scripts](docs/reference/build-and-scripts.md): Toolchain versions, dependencies, and `scripts/` catalog.

## Explanation (Living Architecture)

- [Product Overview](docs/explanation/product-overview.md): Current scope and capabilities.
- [Architecture](docs/explanation/architecture.md): Component architecture and Mermaid diagrams.

## How-To & Tutorials

- [Local Setup Tutorial](docs/tutorials/local-setup.md): First build and test run.
- [Troubleshooting](docs/how-to/troubleshooting.md): Known operational issues and fixes.

## Architecture Decision Records (ADRs)

- [ADR Index](docs/adr/README.md): Index and lightweight MADR template.

## Excluded from Active Context

- `docs/archive/`: Frozen historical snapshots, legacy PRDs, and closed records (read-only; do not treat as current source of truth).
```

---

## 2. `docs/adr/README.md` (Índice + MADR ligero)

````markdown
# Architecture Decision Records (ADRs)

Registro cronológico e inmutable de decisiones técnicas relevantes.

| ID | Título | Estado | Fecha |
|---|---|---|---|
| [ADR-0001](ADR-0001-ejemplo.md) | Título | Aceptado | YYYY-MM-DD |

## Plantilla MADR ligera

```markdown
# ADR-XXXX: Título corto de la decisión

- **Estado:** Propuesto | Aceptado | Reemplazado por ADR-YYYY
- **Fecha:** YYYY-MM-DD
- **Referencia:** Commit, PR o requerimiento

## Contexto
Problema o restricción que exige una decisión.

## Decisión
Enfoque adoptado y justificación concreta.

## Consecuencias
- **Positivas:** Beneficios medibles.
- **Negativas / Riesgos:** Costos o trade-offs asumidos.

## Alternativas consideradas
| Alternativa | Motivo de descarte |
|---|---|
| ... | ... |
```
````

---

## 3. `docs/archive/README.md`

```markdown
# Archivo Histórico (Solo Lectura)

> **Advertencia:** Los documentos en `docs/archive/` son artefactos congelados de iteraciones anteriores. No reflejan necesariamente el código actual ni deben usarse como fuente de verdad para cambios nuevos.

Para documentación viva, consultá:
- [Referencia técnica](../reference/codebase-map.md)
- [Arquitectura vigente](../explanation/architecture.md)
- [Decisiones (ADRs)](../adr/README.md)
```

---

## 4. `scripts/check-docs.sh` (Esqueleto anti-drift seguro)

```bash
#!/usr/bin/env bash
# check-docs.sh — Validación anti-drift de documentación.
set -euo pipefail
cd "$(dirname "$0")/.."

ERRORS=0
fail() { echo "❌ $1" >&2; ERRORS=$((ERRORS + 1)); }

echo "🔎 [1/6] Verificando placeholders sin completar..."
if [[ -f mkdocs.yml ]] && grep -Eq '^[[:space:]]*link:[[:space:]]*https://github\.com/[[:space:]]*$' mkdocs.yml; then
  fail "mkdocs.yml contiene URL placeholder 'https://github.com/'"
fi
if grep -rnE '\[Nombre del Proyecto\]|<Nombre del Proyecto>|TODO_PLACEHOLDER' README.md llms.txt docs/ >/dev/null 2>&1; then
  fail "Se encontraron placeholders sin completar en la documentación"
fi

echo "🔎 [2/6] Verificando enlaces locales en llms.txt..."
if [[ ! -f llms.txt ]]; then
  fail "Falta llms.txt en la raíz del repositorio"
else
  while IFS= read -r target; do
    [[ -z "$target" ]] && continue
    [[ "$target" =~ ^https?:// ]] && continue
    clean_target="${target%%#*}"
    [[ -e "$clean_target" ]] || fail "Enlace roto en llms.txt: $target"
  done < <(grep -oE '\]\(([^)]+)\)' llms.txt | sed -E 's/^\]\((.*)\)$/\1/')
fi

echo "🔎 [3/6] Verificando cobertura de módulos en docs/reference/codebase-map.md..."
MAP_FILE="docs/reference/codebase-map.md"
if [[ ! -f "$MAP_FILE" ]]; then
  fail "Falta $MAP_FILE"
else
  # Adaptar el glob/directorio al stack del repositorio (ej. src/**/*.ts, pkg/**/*.go, app/src/main/**/*.kt)
  for src_path in src/*; do
    [[ -f "$src_path" ]] || continue
    src_file="$(basename "$src_path")"
    grep -Fq "\`$src_file\`" "$MAP_FILE" || fail "Módulo no documentado en $MAP_FILE: $src_file"
  done
fi

echo "🔎 [4/6] Verificando ausencia de logs/telemetría dentro de docs/..."
if [[ -n "$(find docs -type f \( -name '*.jsonl' -o -name '*.json' \) -print -quit)" ]]; then
  fail "Se encontraron archivos .json/.jsonl dentro de docs/ (mover telemetría fuera de docs/)"
fi

echo "🔎 [5/6] Verificando presupuesto de legibilidad Mermaid (<= ${MAX_MERMAID_NODES:-10} nodos)..."
if ! python3 - "${MAX_MERMAID_NODES:-10}" <<'PY'
import pathlib, re, sys
limit = int(sys.argv[1])
failed = False
skip_re = re.compile(r'^\s*(?:%%|subgraph\b|end\b|direction\b|classDef\b|class\b|style\b|linkStyle\b|click\b)')
label_strip_re = re.compile(r'"[^"]*"|\|[^|]*\|')
edge_split_re = re.compile(r'\s*(?:<-->|<==>|\-\.[^-]*\.->|--\s+[^-]*\s+-->|==\s+[^=]*\s+==>|-.->|-->|==>|---|~~~|&)\s*')
node_id_re = re.compile(r'^([A-Za-z0-9_]+)(?:\s*(?:\[\[|\[\(|\(\[|\(\(|\{\{|\(|\[|\{).*)?$')
for path in sorted(pathlib.Path("docs").rglob("*.md")):
    if "archive" in path.parts:
        continue
    lines = path.read_text(encoding="utf-8").splitlines()
    in_m, start, buf = False, 0, []
    for i, line in enumerate(lines, 1):
        s = line.strip()
        if not in_m and s.startswith("```mermaid"):
            in_m, start, buf = True, i, []
        elif in_m and s.startswith("```"):
            in_m = False
            hdr_i = next((j for j, l in enumerate(buf) if l.strip() and not l.strip().startswith("%%")), None)
            if hdr_i is not None and re.match(r'^(flowchart|graph)\b', buf[hdr_i].strip()):
                nodes = set()
                for bl in buf[hdr_i + 1:]:
                    if not bl.strip() or skip_re.match(bl): continue
                    cleaned = label_strip_re.sub("", bl.strip())
                    for part in edge_split_re.split(cleaned):
                        token = part.strip().rstrip(";")
                        if not token: continue
                        m = node_id_re.match(token)
                        if m: nodes.add(m.group(1))
                if len(nodes) > limit:
                    print(f"❌ {path}:{start} tiene {len(nodes)} nodos Mermaid (máx {limit})", file=sys.stderr)
                    failed = True
        elif in_m:
            buf.append(line)
sys.exit(1 if failed else 0)
PY
then
  ERRORS=$((ERRORS + 1))
fi

echo "🔎 [6/6] Build estricto de documentación..."
# Adaptar al generador del repo (ej. mkdocs build --strict, npm run docs:build, etc.)
if [[ -f mkdocs.yml ]]; then
  if command -v mkdocs >/dev/null 2>&1; then
    mkdocs build --strict || fail "mkdocs build --strict falló"
  else
    fail "No se encontró mkdocs para validar mkdocs build --strict"
  fi
fi

[[ "$ERRORS" -eq 0 ]] || { echo "💥 check-docs.sh finalizó con $ERRORS error(es)." >&2; exit 1; }
echo "✅ Documentación validada sin drift."
```

---

## 5. `.github/workflows/docs.yml` (Opcional, mínimo privilegio)

```yaml
name: Docs Verification

on:
  push:
    branches: [main]
    paths: ["docs/**", "mkdocs.yml", "README.md", "CHANGELOG.md", "CONTRIBUTING.md", "llms.txt", "scripts/check-docs.sh"]
  pull_request:
    paths: ["docs/**", "mkdocs.yml", "README.md", "CHANGELOG.md", "CONTRIBUTING.md", "llms.txt", "scripts/check-docs.sh"]

permissions:
  contents: read

jobs:
  check-docs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install --no-cache-dir "mkdocs-material>=9,<10"
      - run: ./scripts/check-docs.sh
```

---

## 6. Patrón de Arquitectura C4 en Pestañas (`pymdownx.tabbed`)

````markdown
=== "1. Capas (Macro)"

    ```mermaid
    flowchart TB
        Client["Cliente / UI"]
        App["Casos de Uso / Dominio"]
        Infra["Adaptadores / Servicios"]
        DB[("Persistencia")]

        Client --> App
        App --> Infra
        Infra --> DB
    ```

=== "2. Subsistema A"

    ```mermaid
    flowchart TB
        A["Componente A"] --> B["Componente B"]
        B --> C["Servicio C"]
    ```
````

---

## 7. Visor Fullscreen Zoom/Pan Offline (MkDocs Material 9.x)

Registrar en `mkdocs.yml`:

```yaml
extra_css:
  - stylesheets/extra.css
extra_javascript:
  - javascripts/mermaid-zoom.js
```

### `docs/stylesheets/extra.css`

```css
.md-typeset div.mermaid {
  position: relative;
  display: flex;
  justify-content: center;
  padding: 0.9rem 0.75rem 1.75rem;
  margin: 1rem 0;
  border: 1px solid var(--md-default-fg-color--lightest);
  border-radius: 0.45rem;
  background-color: var(--md-code-bg-color);
  cursor: zoom-in;
  overflow-x: auto;
}
.md-typeset div.mermaid::after {
  content: "Clic para ampliar";
  position: absolute;
  right: 0.6rem;
  bottom: 0.35rem;
  font-size: 0.68rem;
  color: var(--md-default-fg-color--light);
  opacity: 0.7;
  pointer-events: none;
}
.mermaid-lightbox {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: none;
  flex-direction: column;
  background: rgba(15, 18, 28, 0.88);
  backdrop-filter: blur(3px);
}
.mermaid-lightbox.is-open { display: flex; }
.mermaid-lightbox__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.65rem 1rem;
  background: var(--md-default-bg-color);
  border-bottom: 1px solid var(--md-default-fg-color--lightest);
  font-size: 0.8rem;
}
.mermaid-lightbox__controls { display: flex; gap: 0.4rem; }
.mermaid-lightbox__btn {
  padding: 0.3rem 0.65rem;
  border: 1px solid var(--md-default-fg-color--lightest);
  border-radius: 0.3rem;
  background: var(--md-code-bg-color);
  color: var(--md-default-fg-color);
  font-weight: 600;
  cursor: pointer;
}
.mermaid-lightbox__viewport {
  flex: 1;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  padding: 1.5rem;
  user-select: none;
  touch-action: none;
}
.mermaid-lightbox__viewport.is-dragging { cursor: grabbing; }
.mermaid-lightbox__stage { width: min(90vw, 1400px); transform-origin: center center; }
.mermaid-lightbox__stage > div.mermaid {
  display: flex;
  justify-content: center;
  width: 100%;
  margin: 0;
  padding: 1.25rem;
  border-radius: 0.45rem;
  background: var(--md-default-bg-color);
  cursor: inherit;
  overflow: visible;
}
.mermaid-lightbox__stage > div.mermaid::after { display: none; }
```

### `docs/javascripts/mermaid-zoom.js`

```javascript
/* Compatible con Shadow DOM cerrado (MkDocs Material 9.x), SVG directo y navigation.instant */
(function () {
  if (window.__mermaidZoomInitialized) return;
  window.__mermaidZoomInitialized = true;
  var scale = 1, tx = 0, ty = 0, dragging = false, moved = false, startX = 0, startY = 0;
  var activeHost = null, placeholder = null;

  var overlay = document.createElement("div");
  overlay.className = "mermaid-lightbox";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Visor ampliado de diagrama");

  var toolbar = document.createElement("div");
  toolbar.className = "mermaid-lightbox__toolbar";
  var hint = document.createElement("span");
  hint.textContent = "Arrastrá para mover · Rueda o botones para zoom · Esc para cerrar";
  var controls = document.createElement("div");
  controls.className = "mermaid-lightbox__controls";

  function makeBtn(label, title, fn) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "mermaid-lightbox__btn"; b.textContent = label;
    b.title = title; b.setAttribute("aria-label", title);
    b.addEventListener("click", fn); return b;
  }

  var viewport = document.createElement("div");
  viewport.className = "mermaid-lightbox__viewport";
  var stage = document.createElement("div");
  stage.className = "mermaid-lightbox__stage";

  function apply() { stage.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale.toFixed(2) + ")"; }
  function reset() { scale = 1; tx = 0; ty = 0; apply(); }
  function clamp(v) { return Math.min(4, Math.max(0.5, v)); }

  function close() {
    if (!activeHost) return;
    if (placeholder && placeholder.parentNode) {
      placeholder.parentNode.insertBefore(activeHost, placeholder);
      placeholder.parentNode.removeChild(placeholder);
    } else if (activeHost.parentNode === stage) {
      stage.removeChild(activeHost);
    }
    dragging = false; moved = false; viewport.classList.remove("is-dragging");
    activeHost = null; placeholder = null;
    overlay.classList.remove("is-open"); document.body.style.overflow = ""; reset();
  }

  function open(host) {
    if (!host || !host.parentNode) return;
    if (activeHost) close();
    if (!overlay.parentNode) document.body.appendChild(overlay);
    placeholder = document.createElement("div");
    placeholder.style.height = Math.max(host.getBoundingClientRect().height, 40) + "px";
    host.parentNode.insertBefore(placeholder, host);
    activeHost = host; stage.appendChild(host); reset();
    overlay.classList.add("is-open"); document.body.style.overflow = "hidden";
  }

  controls.appendChild(makeBtn("−", "Alejar", function () { scale = clamp(scale - 0.25); apply(); }));
  controls.appendChild(makeBtn("100%", "Restablecer", reset));
  controls.appendChild(makeBtn("+", "Acercar", function () { scale = clamp(scale + 0.25); apply(); }));
  controls.appendChild(makeBtn("✕", "Cerrar (Esc)", close));
  toolbar.appendChild(hint); toolbar.appendChild(controls);
  viewport.appendChild(stage); overlay.appendChild(toolbar); overlay.appendChild(viewport);

  document.addEventListener("click", function (e) {
    var host = e.target && e.target.closest ? e.target.closest("div.mermaid") : null;
    if (!host || host.closest(".mermaid-lightbox")) return;
    open(host);
  });
  viewport.addEventListener("click", function (e) {
    if (moved) { moved = false; return; }
    if (e.target === viewport) close();
  });
  viewport.addEventListener("wheel", function (e) {
    if (!activeHost) return;
    e.preventDefault(); scale = clamp(scale + (e.deltaY < 0 ? 0.15 : -0.15)); apply();
  }, { passive: false });
  viewport.addEventListener("pointerdown", function (e) {
    if (!activeHost || e.button !== 0) return;
    dragging = true; moved = false; startX = e.clientX - tx; startY = e.clientY - ty;
    viewport.classList.add("is-dragging"); viewport.setPointerCapture(e.pointerId);
  });
  viewport.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var nx = e.clientX - startX, ny = e.clientY - startY;
    if (Math.abs(nx - tx) > 3 || Math.abs(ny - ty) > 3) moved = true;
    tx = nx; ty = ny; apply();
  });
  function stop(e) {
    if (!dragging) return;
    dragging = false; viewport.classList.remove("is-dragging");
    if (e && viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId);
  }
  viewport.addEventListener("pointerup", stop);
  viewport.addEventListener("pointercancel", stop);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && activeHost) close(); });
  if (typeof document$ !== "undefined" && document$.subscribe) document$.subscribe(close);
})();
```
