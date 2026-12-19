# Referencia de Build, Dependencias y Scripts

Catálogo exacto de toolchain, dependencias de `package.json`, alias de módulos y scripts operativos en `scripts/`.

---

## 1. Scripts npm (`package.json`)

| Comando | Ejecución real | Uso |
|---|---|---|
| `npm run dev` | `vite` | Servidor de desarrollo HMR en `http://localhost:5173` (`-- --host` para red local Android) |
| `npm run build` | `tsc -b && vite build` | Compila TypeScript en modo estricto y genera bundle PWA en `dist/` (raíz `/`) |
| `npm run build:pages` | `VITE_BASE_PATH=/pk-cards/ tsc -b && VITE_BASE_PATH=/pk-cards/ vite build` | Genera bundle PWA configurado para subruta de GitHub Pages (`/pk-cards/`) |
| `npm run preview` | `vite preview` | Sirve `dist/` localmente para probar la build de producción |
| `npm run typecheck` | `tsc -b --noEmit` | Chequeo de tipos sobre `tsconfig.app.json` y `tsconfig.node.json` sin emitir archivos |
| `npm test` | `vitest run` | Ejecuta la suite completa de pruebas unitarias una vez |
| `npm run test:watch` | `vitest` | Ejecuta Vitest en modo watch interactivo |
| `npm run sync:catalog` | `node scripts/sync-offline-catalog.mjs` | Descarga/actualiza las 6 expansiones JSON y sus 1.280 imágenes `.webp` locales |

---

## 2. Dependencias declaradas (`package.json`)

### Producción (`dependencies`)
| Paquete | Rango | Rol |
|---|---|---|
| `react` | `^19.0.0` | Biblioteca UI |
| `react-dom` | `^19.0.0` | Renderizado DOM |
| `lucide-react` | `^0.475.0` | Íconos vectoriales |

### Desarrollo (`devDependencies`)
| Paquete | Rango | Rol |
|---|---|---|
| `typescript` | `^5.7.0` | Tipado estático (`strict: true`) |
| `vite` | `^6.2.0` | Bundler y dev server |
| `@vitejs/plugin-react` | `^4.3.4` | Integración React + Fast Refresh |
| `vite-plugin-pwa` | `^0.21.1` | Generación de `manifest.webmanifest` y Service Worker Workbox |
| `tailwindcss` / `@tailwindcss/vite` | `^4.0.0` | Estilos utilitarios CSS v4 |
| `vitest` | `^3.0.0` | Runner de pruebas unitarias |
| `@types/react` / `@types/react-dom` | `^19.0.0` | Tipos TypeScript para React 19 |

---

## 3. Alias de resolución (`tsconfig.app.json`, `vite.config.ts`, `vitest.config.ts`)

| Alias | Directorio destino |
|---|---|
| `@domain/*` | `src/domain/*` |
| `@application/*` | `src/application/*` |
| `@infrastructure/*` | `src/infrastructure/*` |
| `@ui/*` | `src/ui/*` |

---

## 4. Catálogo de `scripts/`

| Script | Lenguaje | Función |
|---|---|---|
| `scripts/sync-offline-catalog.mjs` | Node.js ESM (`358 LOC`) | Descarga en paralelo (`CONCURRENCY = 12`, timeout `12s`, reintentos) las 6 expansiones en español desde TCGdex v2 y guarda `public/catalog/*.json` + `public/cards/<set>/<id>.webp` |
| `scripts/check-docs.sh` | Bash + Python 3 | Validación anti-drift de documentación: placeholders, `llms.txt`, cobertura de `src/` en `codebase-map.md`, ausencia de `.json`/`.jsonl` en `docs/`, presupuesto Mermaid (`<= 10` nodos) e integridad de enlaces Markdown |
