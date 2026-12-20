import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Served from https://vitali02.github.io/training-app/
export default defineConfig({
  base: '/training-app/',
  build: {
    // libraries in their own files: an app update re-downloads only the small app chunk
    rollupOptions: { output: { manualChunks(id) {
      if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) return 'firebase';
      if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
    } } }
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Training',
        short_name: 'Training',
        description: 'Personal workout tracker',
        start_url: '/training-app/',
        scope: '/training-app/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0F1114',
        theme_color: '#0F1114',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/training-app/index.html'
      }
    })
  ]
});
