# Cómo Probar e Instalar PokéVault en Android y PC

PokéVault es una **Progressive Web App (PWA)** offline-first: corre directamente en el navegador y se instala como aplicación de pantalla completa sin necesidad de Android SDK ni compilar un APK.

---

## 1. Probar en Android desde la misma red Wi-Fi (desarrollo)

1. En tu PC, iniciá Vite expuesto a la red local:
   ```bash
   npm run dev -- --host
   ```
2. Vite mostrará una URL `Network`, por ejemplo `http://192.168.1.42:5173`.
3. Abrí esa URL en **Chrome** desde el celular Android conectado al mismo Wi-Fi.

> **Nota:** La instalación completa como PWA con Service Worker offline requiere **HTTPS** (o `localhost` en PC). En HTTP de red local podés jugar todo normalmente, pero Android habilita el botón nativo **"Instalar aplicación"** cuando se sirve por HTTPS.

## 2. Publicar por HTTPS e instalar como App Offline en Android

1. Generá el bundle de producción (incluye `dist/catalog/` y `dist/cards/`):
   ```bash
   npm run build
   ```
2. Subí la carpeta `dist/` a un hosting estático HTTPS (por ejemplo Netlify, Vercel, Cloudflare Pages o GitHub Pages).
3. Abrí la URL HTTPS en **Chrome para Android**.
4. Tocá el menú **`⋮`** (arriba a la derecha) → **"Instalar aplicación"** o **"Añadir a la pantalla de inicio"**.
5. A partir de ese momento:
   - Se abre en modo `standalone` (sin barra del navegador).
   - Workbox guarda en caché los assets, los catálogos `/catalog/*.json` y las imágenes `/cards/*.webp` bajo estrategia `CacheFirst`.

## 3. Instalar como App de escritorio en PC (Chrome / Edge / Brave)

1. Abrí la URL publicada (o `npm run preview` en `http://localhost:4173`).
2. Hacé clic en el ícono de **Instalar app** en el extremo derecho de la barra de direcciones.

## 4. Mover tu colección entre PC y Android (sin servidor ni cuentas)

1. En el dispositivo origen, entrá a **Perfil** → **"Descargar respaldo (.json)"** o **"Copiar código JSON"**.
2. Enviate ese archivo `.json` (por WhatsApp, Drive, cable o correo).
3. En el dispositivo destino, entrá a **Perfil** → **"Cargar archivo .json"** (o pegá el texto y tocá **"Importar partida pegada"**).
4. `saveValidator.ts` valida integridad, esquema (`schemaVersion: 1`) y seguridad antes de aplicar la colección.
