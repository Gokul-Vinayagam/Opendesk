import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { copyFileSync, mkdirSync } from 'node:fs';

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/opendesk/' : '/',
  server: { watch: { ignored: ['**/docs/screenshots/**'] } },
  plugins: [
    react(),
    {
      name: 'pages-spa-fallback',
      closeBundle() {
        copyFileSync('dist/index.html', 'dist/404.html');
        for (const route of ['settings', 'starred', 'file', 'pdf']) {
          mkdirSync(`dist/${route}`, { recursive: true });
          copyFileSync('dist/index.html', `dist/${route}/index.html`);
        }
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,ico,png,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
      manifest: {
        name: 'OpenDesk',
        short_name: 'OpenDesk',
        description: 'Your local, private office workspace',
        theme_color: '#f7f7f5',
        background_color: '#f7f7f5',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'jsdom', setupFiles: ['./tests/setup.ts'], include: ['tests/**/*.test.ts'] },
});
