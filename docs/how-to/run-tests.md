# Cómo Ejecutar Pruebas y Validaciones

Recetas directas para correr pruebas unitarias, chequeo estricto de tipos, build de producción y control anti-drift de documentación.

---

## 1. Suite completa de pruebas (Vitest)

```bash
npm test
```

Ejecuta `vitest run` en entorno `node` sobre los 7 archivos `src/**/*.test.ts` (23 pruebas deterministas sin red ni navegador).

## 2. Loop TDD rápido (un solo archivo)

Durante el desarrollo, corré únicamente el archivo afectado:

```bash
npx vitest run src/domain/services/__tests__/conditionEngine.test.ts
npx vitest run src/domain/services/__tests__/gradingEngine.test.ts
npx vitest run src/application/use-cases/__tests__/gameUseCases.test.ts
```

Para modo observación interactivo:

```bash
npm run test:watch
```

## 3. Chequeo de tipos y build PWA

```bash
npm run typecheck
npm run build
```

- `typecheck` valida `tsconfig.app.json` y `tsconfig.node.json` en modo `strict: true` sin emitir archivos.
- `build` compila TypeScript y empaqueta la PWA en `dist/`.

## 4. Validación anti-drift de documentación

```bash
./scripts/check-docs.sh
```

Valida de forma determinista:
1. Ausencia de placeholders sin completar.
2. Integridad de todos los enlaces locales en `llms.txt`.
3. Cobertura del 100% de módulos de producción de `src/` en `docs/reference/codebase-map.md`.
4. Ausencia de archivos `.json`/`.jsonl` dentro de `docs/`.
5. Presupuesto visual Mermaid (`<= 10` nodos por bloque `flowchart`/`graph`).
6. Integridad de todos los enlaces relativos en los archivos Markdown del proyecto.
