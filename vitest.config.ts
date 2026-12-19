import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@domain': decodeURIComponent(new URL('./src/domain', import.meta.url).pathname),
      '@application': decodeURIComponent(new URL('./src/application', import.meta.url).pathname),
      '@infrastructure': decodeURIComponent(new URL('./src/infrastructure', import.meta.url).pathname),
      '@ui': decodeURIComponent(new URL('./src/ui', import.meta.url).pathname),
    },
  },
});
