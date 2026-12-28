import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { seo } from './seo';

const now = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const BUILD = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}. ${pad(now.getHours())}:${pad(now.getMinutes())}`;

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [
    seo(),
    {
      // Im Kopf hält das Stylesheet den ersten Anstrich auf. Am Ende des Körpers steht das Ladebild schon vorher.
      name: 'ladebild-zuerst',
      apply: 'build',
      transformIndexHtml: { order: 'post', handler: (html) => {
        const links = html.match(/<link rel="stylesheet"[^>]*>/g) ?? [];
        return links.reduce((h, l) => h.replace(l, ''), html).replace('</body>', `${links.join('')}</body>`);
      } },
    },
    VitePWA({
      // Eine neue Fassung lädt im Hintergrund und gilt ab dem nächsten Start. Kein Neuladen mitten in der Fahrt.
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeManifestIcons: false,
      workbox: { globPatterns: ['**/*.{html,js,css,woff2,svg,png}'], skipWaiting: true, clientsClaim: true, navigateFallbackDenylist: [/\.(txt|xml|jpg)$/] },
      manifest: {
        name: 'Knapp.',
        short_name: 'Knapp',
        description: 'Ein Spiel über die Sekunde davor.',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#1e2124',
        theme_color: '#1e2124',
        categories: ['games', 'education'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { testTimeout: 20000 },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1200 },
});
