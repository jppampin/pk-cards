# Cómo Publicar e Instalar PokéVault en Android y PC

PokéVault es una **Progressive Web App (PWA)** offline-first publicada automáticamente en **GitHub Pages** por HTTPS, lista para instalar en pantalla completa en celulares Android y PC sin necesitar Android SDK ni compilar un APK.

---

## 1. Publicación automática en GitHub Pages (`https://jppampin.github.io/pk-cards/`)

El workflow [`.github/workflows/deploy-pages.yml`](../../.github/workflows/deploy-pages.yml) ejecuta `npm test` y `VITE_BASE_PATH=/pk-cards/ npm run build` automáticamente en cada `push` a `main`.

### Activación única en GitHub
1. Entrá a `https://github.com/jppampin/pk-cards/settings/pages`.
2. En **Build and deployment → Source**, seleccioná **GitHub Actions**.
3. Al finalizar el workflow **Deploy PokéVault to GitHub Pages** en la pestaña **Actions**, la app queda publicada en:
   `https://jppampin.github.io/pk-cards/`

---

## 2. Instalar como App Offline en Android (Chrome)

1. Abrí `https://jppampin.github.io/pk-cards/` en **Chrome** desde el celular Android.
2. Tocá el botón **"Instalar App"** en el HUD superior (o en **Perfil → Instalar App ahora**), o usá el menú **`⋮`** → **"Instalar aplicación"**.
3. Confirmá la instalación: Android crea el ícono nativo de **PokéVault** (PNG `192×192` / `512×512`) en la pantalla de inicio.
4. La aplicación corre en modo `standalone` (sin barra de navegador) y Workbox guarda los catálogos `/catalog/*.json` y las cartas `/cards/*.webp` bajo estrategia `CacheFirst` para jugar sin internet.

---

## 3. Instalar como App en PC (Chrome / Edge / Brave)

1. Abrí `https://jppampin.github.io/pk-cards/` (o probá localmente con `npm run build:pages && npm run preview`).
2. Hacé clic en **"Instalar App"** en el HUD o en el ícono de instalación de la barra de direcciones.

---

## 4. Probar en Android desde la red Wi-Fi local (desarrollo)

```bash
npm run dev -- --host
```

Abrí en Chrome del celular la IP local que imprime Vite (p. ej. `http://192.168.1.42:5173`). *(En HTTP local funciona todo el juego, pero el prompt nativo de instalación PWA requiere HTTPS como el de GitHub Pages).*

---

## 5. Mover tu colección entre PC y Android (sin servidor ni cuentas)

1. En el dispositivo origen, entrá a **Perfil** → **"Descargar respaldo (.json)"** o **"Copiar código JSON"**.
2. Pasá ese archivo `.json` al otro dispositivo.
3. En el dispositivo destino, entrá a **Perfil** → **"Cargar archivo .json"** (o pegá el texto y tocá **"Importar partida pegada"**).
4. Las rutas de cartas (`/cards/<set>/<id>.webp`) son canónicas y portables entre `localhost` y GitHub Pages.
