// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://camiicode.dev',
  integrations: [react(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
    // react-dom/client ships as CommonJS; pre-bundle it so the island can import `createRoot`.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    },
  },
});
