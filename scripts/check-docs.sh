#!/usr/bin/env bash
# check-docs.sh — Validación anti-drift de documentación (Dual-Audience Docs-as-Code).
set -euo pipefail
cd "$(dirname "$0")/.."

ERRORS=0
fail() { echo "❌ $1" >&2; ERRORS=$((ERRORS + 1)); }

echo "🔎 [1/6] Verificando placeholders sin completar..."
if grep -rnE '\[Nombre del Proyecto\]|<Nombre del Proyecto>|TODO_PLACEHOLDER' README.md CHANGELOG.md CONTRIBUTING.md llms.txt docs/ >/dev/null 2>&1; then
  fail "Se encontraron placeholders sin completar en la documentación"
fi

echo "🔎 [2/6] Verificando llms.txt (< 100 líneas y enlaces locales válidos)..."
if [[ ! -f llms.txt ]]; then
  fail "Falta llms.txt en la raíz del repositorio"
else
  LLMS_LINES="$(wc -l < llms.txt)"
  if [[ "$LLMS_LINES" -ge 100 ]]; then
    fail "llms.txt supera el límite de 100 líneas (tiene $LLMS_LINES)"
  fi
  while IFS= read -r target; do
    [[ -z "$target" ]] && continue
    [[ "$target" =~ ^https?:// ]] && continue
    clean_target="${target%%#*}"
    if [[ "$clean_target" == docs/archive/* || "$clean_target" == docs/archive ]]; then
      fail "llms.txt no debe enlazar a docs/archive/: $target"
      continue
    fi
    [[ -e "$clean_target" ]] || fail "Enlace roto en llms.txt: $target"
  done < <(grep -oE '\]\(([^)]+)\)' llms.txt | sed -E 's/^\]\((.*)\)$/\1/')
fi

echo "🔎 [3/6] Verificando cobertura de módulos de producción en docs/reference/codebase-map.md..."
MAP_FILE="docs/reference/codebase-map.md"
if [[ ! -f "$MAP_FILE" ]]; then
  fail "Falta $MAP_FILE"
else
  while IFS= read -r src_path; do
    [[ -z "$src_path" ]] && continue
    grep -Fq "\`$src_path\`" "$MAP_FILE" || fail "Módulo no documentado en $MAP_FILE: $src_path"
  done < <(find src -type f \( -name '*.ts' -o -name '*.tsx' -o -name '*.css' \) ! -path '*/__tests__/*' ! -name '*.test.ts' ! -name '*.test.tsx' | sort)
fi

echo "🔎 [4/6] Verificando ausencia de logs/telemetría (.json/.jsonl) dentro de docs/..."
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
                    if not bl.strip() or skip_re.match(bl):
                        continue
                    cleaned = label_strip_re.sub("", bl.strip())
                    for part in edge_split_re.split(cleaned):
                        token = part.strip().rstrip(";")
                        if not token:
                            continue
                        m = node_id_re.match(token)
                        if m:
                            nodes.add(m.group(1))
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

echo "🔎 [6/6] Verificando enlaces relativos en Markdown y páginas huérfanas en docs/index.md..."
if ! python3 - <<'PY'
import pathlib, re, sys

failed = False
md_files = [pathlib.Path(p) for p in ("README.md", "CHANGELOG.md", "CONTRIBUTING.md") if pathlib.Path(p).exists()]
md_files.extend(sorted(pathlib.Path("docs").rglob("*.md")))
link_re = re.compile(r'\[[^\]]+\]\(([^)]+)\)')

for md in md_files:
    lines = md.read_text(encoding="utf-8").splitlines()
    in_fence = False
    for lineno, line in enumerate(lines, 1):
        if line.strip().startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        for raw_target in link_re.findall(line):
            target = raw_target.strip().split()[0]
            if not target or target.startswith(("#", "http://", "https://", "mailto:")):
                continue
            clean = target.split("#", 1)[0]
            if not clean:
                continue
            resolved = (md.parent / clean).resolve()
            if not resolved.exists():
                print(f"❌ Enlace roto en {md}:{lineno} -> {target}", file=sys.stderr)
                failed = True

# Ensure every living doc in docs/ (except ADRs indexed in docs/adr/README.md) is reachable from docs/index.md
index_text = pathlib.Path("docs/index.md").read_text(encoding="utf-8") if pathlib.Path("docs/index.md").exists() else ""
adr_readme_text = pathlib.Path("docs/adr/README.md").read_text(encoding="utf-8") if pathlib.Path("docs/adr/README.md").exists() else ""

for md in sorted(pathlib.Path("docs").rglob("*.md")):
    if md == pathlib.Path("docs/index.md") or "archive" in md.parts:
        continue
    rel_from_docs = md.relative_to("docs").as_posix()
    if md.parent == pathlib.Path("docs/adr") and md.name != "README.md":
        if md.name not in adr_readme_text:
            print(f"❌ ADR huérfano no listado en docs/adr/README.md: {md}", file=sys.stderr)
            failed = True
    elif rel_from_docs not in index_text:
        print(f"❌ Página huérfana no listada en docs/index.md: {md}", file=sys.stderr)
        failed = True

sys.exit(1 if failed else 0)
PY
then
  ERRORS=$((ERRORS + 1))
fi

[[ "$ERRORS" -eq 0 ]] || { echo "💥 check-docs.sh finalizó con $ERRORS error(es)." >&2; exit 1; }
echo "✅ Documentación validada sin drift."
