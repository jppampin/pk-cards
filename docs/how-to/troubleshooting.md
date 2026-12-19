# Solución de Problemas (Troubleshooting)

Registro de problemas reales diagnosticados en **PokéVault (`pk-cards`)** y cómo resolverlos.

---

## 1. Las cartas de una expansión aparecen con arte SVG de respaldo en lugar de fotos

**Causa:** Faltan las imágenes locales en `public/cards/` o no se ejecutó la sincronización inicial del catálogo offline.

**Solución:**
```bash
npm run sync:catalog
```
Verificá que `public/cards/` contenga las carpetas `sv03.5`, `sv03`, `sv02`, `sv01`, `swsh7` y `base1` (1.280 archivos `.webp`). Si estás probando una build de producción, regenerá `dist/` con `npm run build`.

---

## 2. "Actualizar precios" no cambia los valores o indica sin conexión

**Causa:** El dispositivo está sin internet (`navigator.onLine === false`), el set corresponde a cartas embebidas sintéticas (`kanto-*`), o los precios locales ya coinciden con los de TCGdex.

**Comportamiento esperado:** El juego nunca se bloquea sin internet; conserva automáticamente los precios guardados en `public/catalog/*.json` y en tu partida local.

---

## 3. Al importar una partida JSON aparece un error de validación

**Causas posibles (`src/domain/services/saveValidator.ts`):**
- El archivo supera **2 MB** o la colección supera **5.000 cartas**.
- El `schemaVersion` no es `1`.
- Hay números negativos, `NaN`, fuera de rango (`coins > 1_000_000_000`, `subgrades` fuera de `1..10`) o `instanceId` duplicados.
- El JSON contiene claves prohibidas (`__proto__`, `constructor`, `prototype`).

**Solución:** Exportá nuevamente el respaldo desde **Perfil → Descargar respaldo (.json)** sin editar manualmente los identificadores.

---

## 4. El audio de apertura o gradeo no suena al abrir la app

**Causa:** Los navegadores móviles (Android Chrome) suspenden `AudioContext` hasta recibir una interacción táctil del usuario, o el sonido está silenciado desde el botón superior.

**Solución:** Verificá que el ícono de parlante en el HUD superior esté activo (en color amarillo) y tocá cualquier botón o sobre para reactivar el contexto de audio.

---

## 5. Error de script `esbuild` en `npm install` (npm 12+)

**Contexto:** `npm 12` puede mostrar el aviso `esbuild@0.25.12 (postinstall: node install.js) blocked` por políticas de `allowScripts`.

**Solución:** En Linux x64 el binario precompilado (`@esbuild/linux-x64`) funciona igual sin ejecutar `postinstall`. Comprobalo corriendo `npm test && npm run build`; si en otro sistema operativo faltara el binario, aprobá el script con `npm install-scripts approve esbuild`.
