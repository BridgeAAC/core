import { defineConfig } from 'vitest/config';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

const appVersion: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

function bridgeTtsPlugin(): Plugin {
  const handler = async (req: any, res: any, next: () => void) => {
    const urlStr: string = req.url ?? '';
    if (!urlStr.startsWith('/api/tts')) {
      next();
      return;
    }
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end();
      return;
    }
    try {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      const q = String(body.q ?? '').trim().slice(0, 200);
      const tl = String(body.tl ?? 'en').trim().slice(0, 16);
      if (!q) {
        res.statusCode = 400;
        res.end('Missing q');
        return;
      }
      const target = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
        tl,
      )}&q=${encodeURIComponent(q)}`;
      const upstream = await fetch(target, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
      });
      if (!upstream.ok) {
        res.statusCode = 204;
        res.end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'private, no-store');
      res.statusCode = 200;
      res.end(buf);
    } catch {
      res.statusCode = 204;
      res.end();
    }
  };

  const staticPages = (req: any, _res: any, next: () => void) => {
    const raw: string = req.url ?? '';
    const qIdx = raw.indexOf('?');
    const pathname = qIdx >= 0 ? raw.slice(0, qIdx) : raw;
    const query = qIdx >= 0 ? raw.slice(qIdx) : '';
    if (pathname === '/try' || pathname === '/try/') {
      req.url = '/try/index.html' + query;
    } else if (pathname === '/about' || pathname === '/about/') {
      req.url = '/about/index.html' + query;
    } else if (pathname === '/privacy' || pathname === '/privacy/') {
      req.url = '/privacy.html' + query;
    } else if (pathname === '/terms' || pathname === '/terms/') {
      req.url = '/terms.html' + query;
    } else if (pathname === '/districts' || pathname === '/districts/') {
      req.url = '/districts.html' + query;
    }
    next();
  };

  return {
    name: 'bridge-tts-proxy',
    async buildStart() {
      try {
        const modPath = './scripts/patch-deps.mjs';
        await import(modPath);
      } catch {}
    },
    configureServer(server) {
      server.middlewares.use(staticPages);
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(staticPages);
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: process.env.BASE_PATH ?? (mode === 'native' ? './' : '/'),
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion),
    'import.meta.env.VITE_GITHUB_REPO': JSON.stringify(
      process.env.VITE_GITHUB_REPO || process.env.GITHUB_REPOSITORY || 'bridgeaac/core',
    ),
  },
  plugins: [
    bridgeTtsPlugin(),
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'CNAME'],
      manifest: {
        id: '/',
        name: 'BridgeAAC',
        short_name: 'BridgeAAC',
        description:
          'Free AAC app that turns taps into speech. Works offline, with natural voices, 600+ symbols, and .ce and Open Board import.',
        theme_color: '#1d4ed8',
        background_color: '#f4f6fb',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        orientation: 'any',
        start_url: './',
        scope: './',
        categories: ['education', 'medical', 'utilities', 'accessibility'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
        file_handlers: [
          {
            action: './',
            accept: {
              'application/octet-stream': ['.ce', '.c4v', '.wf', '.bridge', '.bridgebackup'],
              'application/zip': ['.obz'],
              'application/json': ['.obf'],
            },
          },
        ],
      } as any,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,wasm,woff2,json}'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/about/, /^\/try/, /^\/privacy\/?$/, /^\/terms\/?$/, /^\/districts\/?$/, /\.[a-zA-Z0-9]+$/],
        globIgnores: ['about/**', 'try/**', 'images/**', 'og-image.jpg', '404.html', '.well-known/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /(^|\.)arasaac\.org$/.test(url.hostname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'arasaac',
              expiration: { maxEntries: 4000, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 2500 },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    testTimeout: 30000,
  },
}));
