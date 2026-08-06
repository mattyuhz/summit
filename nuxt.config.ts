export default defineNuxtConfig({
  compatibilityDate: '2026-08-01',
  ssr: false,
  modules: ['@vite-pwa/nuxt'],
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      title: 'Summit',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#2f5d3a' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Summit' },
      ],
      link: [
        { rel: 'icon', href: (process.env.NUXT_APP_BASE_URL || '/') + 'favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: (process.env.NUXT_APP_BASE_URL || '/') + 'apple-touch-icon.png' },
      ],
    },
  },
  css: ['~/assets/css/main.css'],
  vite: {
    resolve: {
      alias: {
        // exceljs ships a browser bundle; the default entry is Node-only
        exceljs: 'exceljs/dist/exceljs.min.js',
      },
    },
  },
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'Summit — trails & trips',
      short_name: 'Summit',
      description: 'Your personal trail, trip, and gear journal.',
      display: 'standalone',
      background_color: '#f6f4ef',
      theme_color: '#2f5d3a',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
      maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
    },
  },
})
