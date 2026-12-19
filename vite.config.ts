import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'PokéVault — Coleccionador de Cartas',
        short_name: 'PokéVault',
        description:
          'Abrí sobres y Mystery Boxes de Pokémon TCG, armá tu álbum y gradeá tus cartas favoritas.',
        theme_color: '#0f172a',
        background_color: '#0b1120',
        display: 'standalone',
        orientation: 'portrait-primary',
        lang: 'es',
        start_url: '/',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /\/catalog\/.*\.json$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pokevault-local-catalog',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
            },
          },
          {
            urlPattern: /\/cards\/.*\.webp$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pokevault-local-card-images',
              expiration: {
                maxEntries: 1600,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@domain': decodeURIComponent(new URL('./src/domain', import.meta.url).pathname),
      '@application': decodeURIComponent(new URL('./src/application', import.meta.url).pathname),
      '@infrastructure': decodeURIComponent(new URL('./src/infrastructure', import.meta.url).pathname),
      '@ui': decodeURIComponent(new URL('./src/ui', import.meta.url).pathname),
    },
  },
});
