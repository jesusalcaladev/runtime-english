// @ts-check

import preact from '@astrojs/preact'
import tailwindcss from '@tailwindcss/vite'
import { AstroPWAIntegration } from '@vite-pwa/astro'
import { defineConfig } from 'astro/config'

export default defineConfig({
  integrations: [
    preact(),
    AstroPWAIntegration({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['favicon.svg'],
      maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      manifest: {
        name: 'RuntimeEnglish — Inglés técnico para developers',
        short_name: 'RuntimeEnglish',
        description: 'Inglés técnico A1-B2 para developers, con ejercicios, progreso y slang 2026.',
        start_url: '/',
        display: 'standalone',
        background_color: '#060606',
        theme_color: '#060606',
        lang: 'es',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      generateSW: {
        navigateFallback: null,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,txt,woff,woff2}'],
        globIgnores: ['**/kokoro*', '**/ort*', '**/piper*', '**/*.onnx*', '**/voices/*'],
        // Astro emits `.html` files (build.format: 'file') but the PWA manifest
        // lists extensionless routes. On static hosting those 404, `cache.addAll`
        // rejects and the service worker never installs (no offline mode).
        manifestTransforms: [
          (entries) => ({
            manifest: entries.map((entry) => {
              const last = entry.url.split('/').pop() ?? ''
              const needsHtml = last.length > 0 && !last.includes('.')
              return needsHtml ? { ...entry, url: `${entry.url}.html` } : entry
            }),
            warnings: [],
          }),
        ],
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) =>
              request.mode === 'navigate' ||
              request.headers.get('accept')?.includes('text/html') ||
              url.pathname.endsWith('.html'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'runtimeenglish-pages',
              networkTimeoutSeconds: 3,
            },
          },
          {
            urlPattern: ({ request, sameOrigin }) =>
              sameOrigin && ['style', 'script', 'image', 'font'].includes(request.destination),
            handler: 'CacheFirst',
            options: {
              cacheName: 'runtimeenglish-assets',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Google TTS MP3s: cache-first so a line heard once starts instantly
            // (and still works offline) on later visits. The audio element gets
            // an opaque no-cors response, hence status 0.
            urlPattern: ({ url }) =>
              url.origin === 'https://translate.google.com' &&
              url.pathname.includes('/translate_tts'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'runtimeenglish-tts',
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  build: {
    format: 'file',
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      dedupe: ['preact', 'preact/hooks', 'preact/jsx-runtime', 'preact/jsx-dev-runtime'],
    },
    optimizeDeps: {
      include: ['preact', 'preact/hooks', 'preact/jsx-runtime', 'preact/jsx-dev-runtime'],
      exclude: ['kokoro-js', '@huggingface/transformers', 'onnxruntime-web'],
    },
  },
})
