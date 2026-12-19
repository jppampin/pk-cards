# ADR-0001: PWA instalable con React, TypeScript y Vite para PC y Android

- **Estado:** Aceptado
- **Fecha:** 2026-12-19
- **Referencia:** Commit inicial `6659190`

## Contexto
El juego debe funcionar cómodamente tanto en PC como en celulares Android, ser instalable con experiencia de pantalla completa, operar offline y desarrollarse en una estación Linux con Node.js/npm sin depender de Android SDK ni Flutter.

## Decisión
Construir **PokéVault** como una **Progressive Web App (PWA)** con **React 19 + TypeScript (`strict`) + Vite 6 + Tailwind CSS 4 + `vite-plugin-pwa`**, usando IndexedDB (`pokevault-db`) con respaldo en `localStorage` para persistencia local y Web Audio API + CSS 3D/SVG nativo para efectos y animaciones.

## Consecuencias
- **Positivas:** Una única base de código funciona al instante en PC y Android; instalable como app `standalone` desde Chrome sin compilar APK; bundle liviano y animaciones fluidas sin librerías pesadas de partículas o archivos MP3 externos.
- **Negativas / Riesgos:** La instalación PWA completa con Service Worker en Android exige servir la build por HTTPS (en desarrollo local por IP HTTP funciona en navegador pero sin prompt de instalación).

## Alternativas consideradas
| Alternativa | Motivo de descarte |
|---|---|
| Flutter / React Native | Requiere instalar Android SDK y toolchain nativo no disponible en el entorno |
| Web + Capacitor APK | Complejidad extra innecesaria para el MVP; puede agregarse luego sobre la misma build `dist/` |
