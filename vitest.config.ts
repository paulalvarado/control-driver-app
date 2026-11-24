import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

/** Pruebas unitarias de utilidades (lib/). Los componentes se prueban en fases posteriores. */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['src/**/*.test.ts'] },
});
