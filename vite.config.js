// Vite config: React + PWA (offline support via service worker).
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

// The app version comes from package.json (the release script bumps it).
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'LurnLurn POS',
        short_name: 'LurnLurn',
        start_url: '/',
        display: 'standalone',
        background_color: '#0c1d4a',
        theme_color: '#0c1d4a',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Cache every built file so the app opens with no internet.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,ttf}'], maximumFileSizeToCacheInBytes: 3 * 1024 * 1024 },
    }),
  ],
})
