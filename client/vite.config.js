import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import istanbul from 'vite-plugin-istanbul';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    istanbul({
      include: ['src/**/*.js', 'src/**/*.jsx'],
      exclude: ['node_modules', 'cypress', 'src/**/*.cy.js', 'src/**/*.cy.jsx'],
      extension: ['.js', '.jsx'],
      requireEnv: false,
      cypress: true,
      checkProd: true,
    }),
  ],
  resolve: {
    alias: {
      '@test': fileURLToPath(new URL('./cypress/support', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
