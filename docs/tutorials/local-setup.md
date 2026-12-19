# Tutorial: Puesta en Marcha Local

Esta guía te lleva desde un clon limpio del repositorio hasta correr **PokéVault** en tu PC, probar la suite de tests y generar el paquete instalable PWA.

---

## 1. Verificar prerrequisitos

Comprobá que tenés Node.js (`>= 24`, ver `.nvmrc`) y npm instalados:

```bash
node -v
npm -v
```

## 2. Instalar dependencias

Desde la raíz del repositorio:

```bash
npm install
```

## 3. Verificar o descargar el catálogo offline local

El juego lee sus 6 expansiones locales desde `public/catalog/*.json` y las ilustraciones desde `public/cards/<set>/<carta>.webp`.

- Si las carpetas `public/catalog/` y `public/cards/` ya están presentes, podés pasar directo al paso 4.
- Si necesitás descargarlas o actualizarlas desde TCGdex API v2:

```bash
npm run sync:catalog
```

El script descarga las 6 expansiones en español (`sv03.5`, `sv03`, `sv02`, `sv01`, `swsh7`, `base1`) y sus 1.280 imágenes `.webp` (~98 MB en disco) con concurrencia acotada y reintentos automáticos.

## 4. Ejecutar las pruebas y el chequeo de tipos

```bash
npm test
npm run typecheck
```

Resultado esperado: **7 archivos de prueba, 23 tests aprobados** y **0 errores** de TypeScript.

## 5. Iniciar la aplicación en modo desarrollo

```bash
npm run dev
```

Abrí `http://localhost:5173` en tu navegador. Para verificar los flujos principales:
1. En **Tienda**, tocá un sobre y deslizá o tocá para rasgarlo.
2. Tocá una carta boca abajo para ver el volteo 3D, la silueta con amagues cromáticos y el destello de aparición.
3. Entrá al **Álbum** para recorrer las hojas con bolsillos `3×3`, abrir una carta y probar **Zoom / Lupa**.
4. Llevá una carta al **Laboratorio de Gradeo** para encapsularla en un *Slab*.

## 6. Generar el build de producción PWA

```bash
npm run build
npm run preview
```

Esto genera `dist/` con `manifest.webmanifest`, `sw.js` y `workbox-*.js` listos para servir por HTTPS e instalar en Android o PC.
