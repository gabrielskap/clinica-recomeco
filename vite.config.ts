/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// base relativa: o mesmo build funciona no GitHub Pages (subpasta) e localmente.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    target: 'es2022',
    sourcemap: true,
    // vendor (React, Radix, ícones) fica em ~460 kB sem compressão (~145 kB gzip).
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Bibliotecas em arquivo próprio: ficam em cache entre atualizações do app.
        // Um único pacote evita dependências circulares entre pedaços de bibliotecas.
        manualChunks(id) {
          if (id.includes('node_modules') && !id.includes('@fontsource')) return 'vendor';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
});
