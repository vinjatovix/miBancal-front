import { setTimeout as wait } from 'node:timers/promises';

import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig as defineVitestConfig } from 'vitest/config';

import packageJson from './package.json' with { type: 'json' };
import { devSitePasswordPlugin } from './scripts/devSitePasswordPlugin.ts';
import { sitemapPlugin } from './scripts/sitemap/sitemapPlugin.ts';
import {
  API_PUBLIC_PLANTS_PATTERN,
  NAVIGATE_FALLBACK_DENYLIST
} from './src/shared/sw/urlPatterns.ts';

const COVERAGE_THRESHOLDS = {
  perFile: false,
  lines: 85,
  statements: 85,
  functions: 85,
  branches: 80,
  'src/services/**': { lines: 95 },
  'src/shared/api/**': { lines: 95 },
  'src/shared/utils/**': { lines: 95 },
  'src/shared/errors/**': { lines: 95 },
  'src/i18n/**': { lines: 95 }
};

export default defineVitestConfig(({ mode }) => {
  const isPartialTestRun = process.env.PARTIAL_TEST_RUN === 'true';
  const env = loadEnv(mode, process.cwd(), '');
  const isDev = mode !== 'production' || env.VITE_SHOW_DEV_BANNER === 'true';

  return {
    plugins: [
      react(),
      devSitePasswordPlugin({
        siteEnv: env.SITE_ENV,
        railwayEnvironment: env.RAILWAY_ENVIRONMENT_NAME,
        user: env.DEV_USER,
        passwordHash: env.DEV_PASSWORD_HASH
      }),
      sitemapPlugin({
        siteEnv: env.SITE_ENV,
        apiUrl: env.VITE_API_URL,
        fetch,
        wait,
        version: packageJson.version,
        keepPublishedFor: env.SITEMAP_KEEP_PUBLISHED_FOR,
        log: (message) => console.log(message),
        warn: (message) => console.warn(message)
      }),
      VitePWA({
        registerType: 'prompt',
        devOptions: {
          enabled: process.env.SW_DEV === 'true',
          type: 'module'
        },
        workbox: {
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [...NAVIGATE_FALLBACK_DENYLIST],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: [
            '**/node_modules/**/*',
            '**/bareDomainServiceWorker.js',
            '**/previews/**'
          ],
          runtimeCaching: [
            {
              urlPattern: API_PUBLIC_PLANTS_PATTERN,
              method: 'GET',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-public-plants',
                networkTimeoutSeconds: 3,
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            }
          ]
        },
        manifest: {
          name: isDev ? 'MiBancal (Dev)' : 'MiBancal',
          short_name: isDev ? 'MiBancal [Dev]' : 'MiBancal',
          description: 'Catálogo de plantas y gestión de bancales',
          start_url: '/',
          display: 'standalone',
          background_color: '#f3fbf6',
          theme_color: '#002718',
          lang: 'es',
          icons: [
            {
              src: '/icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/icons/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            },
            {
              src: '/icons/apple-touch-icon.png',
              sizes: '180x180',
              type: 'image/png',
              purpose: 'any'
            }
          ]
        }
      })
    ],

    build: {
      target: 'es2023',
      manifest: true
    },

    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './tests/setup.ts',
      testTimeout: 20_000,
      env: {
        VITE_API_URL: 'http://api.test',
        VITE_LEGAL_NOTICE_UNTIL: '9999-12-31'
      },
      coverage: {
        provider: 'v8',
        reporter: ['text', 'lcov'],
        reportsDirectory: './coverage',
        include: ['src/**'],
        exclude: ['src/main.tsx', 'src/**/*.d.ts'],
        thresholds: isPartialTestRun ? undefined : COVERAGE_THRESHOLDS
      }
    }
  };
});
