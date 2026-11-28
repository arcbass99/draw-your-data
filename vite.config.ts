import path from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|scheduler)/,
              priority: 30,
            },
            {
              name: 'vendor-d3',
              test: /node_modules[\\/]d3-/,
              priority: 25,
            },
            {
              name: 'vendor-data',
              test: /node_modules[\\/](papaparse|date-fns|simple-statistics|dexie|dexie-react-hooks|lz-string)/,
              priority: 20,
            },
            {
              name: 'vendor-ui',
              test: /node_modules[\\/](lucide-react|zustand|zundo)/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
