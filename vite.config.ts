import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/** Vite and Vitest share one config so the `@/` alias means the same thing in the app and in tests. */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // A fixed, uncommon port so this project never shares 5173 with another Vite app, and `host`
    // lets a phone on the same Wi-Fi open the dev server.
    port: 5180,
    strictPort: true,
    host: true,
  },
  test: {
    // Pure logic runs in Node. DOM tests opt in per file with a `@vitest-environment` docblock.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
