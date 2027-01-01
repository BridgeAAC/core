import voiceDownloads from './src/engine/voice-downloads.json' with { type: 'json' };
import { defineConfig } from 'vitest/config';
import { readFileSync, readdirSync, existsSync, rmSync, mkdirSync, cpSync, openSync, fstatSync, closeSync } from 'node:fs';

function readRegularFile(path: string): Buffer | null {
  let fd: number;
  try {
    fd = openSync(path, 'r');
  } catch {
    return null;
  }
  try {
    return fstatSync(fd).isFile() ? readFileSync(fd) : null;
  } catch {
    return null;
  } finally {
    closeSync(fd);
  }
}
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { buildSite, docForPath, fillPage, postForPath, renderDoc, renderFeed, renderPost, renderPostsIndex, renderWikiPage, wikiNameForPath } from './scripts/site-build.mjs';
import { ensureMulberry } from './scripts/fetch-mulberry.mjs';

const base = process.env.BASE_PATH ?? './';
const root = fileURLToPath(new URL('.', import.meta.url));
const siteDir = resolve(root, 'site');
const publicDir = resolve(root, 'public');
const webOut = resolve(root, 'dist');
const sharedIcons = ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const appVersion: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

function mulberryPlugin(): Plugin {
  return {
    name: 'bridgeaac-mulberry',
    async buildStart() {
      if (process.env.VITEST) return;
      await ensureMulberry();
    },
  };
}

function localeCoveragePlugin(): Plugin {
  const id = 'virtual:locale-coverage';
  const resolvedId = `\0${id}`;
  const dir = resolve(root, 'src/locales');
  return {
    name: 'bridge-locale-coverage',
    resolveId(source) {
      return source === id ? resolvedId : undefined;
    },
    load(loadId) {
      if (loadId !== resolvedId) return undefined;
      const template = Object.keys(JSON.parse(readFileSync(resolve(dir, 'en.json'), 'utf8')));
      const out: Record<string, number> = {};
      for (const name of readdirSync(dir)) {
        if (!name.endsWith('.json') || name === 'en.json') continue;
        this.addWatchFile(resolve(dir, name));
        const dict = JSON.parse(readFileSync(resolve(dir, name), 'utf8')) as Record<string, unknown>;
        const done = template.filter((k) => typeof dict[k] === 'string' && dict[k] !== '').length;
        out[name.slice(0, -'.json'.length)] = template.length ? Math.floor((done / template.length) * 1000) / 1000 : 0;
      }
      return `export default ${JSON.stringify(out)};`;
    },
  };
}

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

  const sitePages: Record<string, string> = {
    '/home': 'index.html',
    '/home/': 'index.html',
    '/go.js': 'go.js',
    '/nav.js': 'nav.js',
    '/video.js': 'video.js',
    '/home.js': 'home.js',
    '/site.css': 'site.css',
    '/advisory': 'advisory/index.html',
    '/advisory/': 'advisory/index.html',
    '/advisory/advisory.css': 'advisory/advisory.css',
    '/beta': 'beta/index.html',
    '/beta/': 'beta/index.html',
    '/beta/beta.css': 'beta/beta.css',
    '/try': 'try/index.html',
    '/try/': 'try/index.html',
    '/try/try.js': 'try/try.js',
    '/free-aac-apps': 'free-aac-apps/index.html',
    '/free-aac-apps/': 'free-aac-apps/index.html',
    '/free-aac-apps/proloquo2go-touchchat-lamp': 'free-aac-apps/proloquo2go-touchchat-lamp/index.html',
    '/free-aac-apps/proloquo2go-touchchat-lamp/': 'free-aac-apps/proloquo2go-touchchat-lamp/index.html',
    '/free-aac-apps/android-chromebook': 'free-aac-apps/android-chromebook/index.html',
    '/free-aac-apps/android-chromebook/': 'free-aac-apps/android-chromebook/index.html',
    '/free-aac-apps/while-you-wait': 'free-aac-apps/while-you-wait/index.html',
    '/free-aac-apps/while-you-wait/': 'free-aac-apps/while-you-wait/index.html',
    '/about': 'about/index.html',
    '/about/': 'about/index.html',
    '/privacy': 'privacy.html',
    '/privacy/': 'privacy.html',
    '/privacy.html': 'privacy.html',
    '/terms': 'terms.html',
    '/terms/': 'terms.html',
    '/terms.html': 'terms.html',
    '/districts': 'districts.html',
    '/districts/': 'districts.html',
    '/districts.html': 'districts.html',
    '/og-image.jpg': 'og-image.jpg',
    '/404': '404.html',
  };
  const types: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', png: 'image/png', obf: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2' };

  const staticPages = (req: any, res: any, next: () => void) => {
    const raw: string = req.url ?? '';
    const qIdx = raw.indexOf('?');
    const pathname = qIdx >= 0 ? raw.slice(0, qIdx) : raw;
    const docRoute = docForPath(pathname);
    if (docRoute) {
      res.setHeader('Content-Type', types.html);
      res.end(renderDoc(docRoute));
      return;
    }
    const post = postForPath(pathname);
    if (post) {
      res.setHeader('Content-Type', post.kind === 'feed' ? 'application/rss+xml; charset=utf-8' : types.html);
      res.end(post.kind === 'feed' ? renderFeed() : post.kind === 'index' ? renderPostsIndex() : renderPost(post.slug));
      return;
    }
    const postImage = pathname.match(/^\/posts\/images\/([\w.-]+)$/);
    if (postImage) {
      const bytes = readRegularFile(resolve(root, 'posts', 'images', postImage[1]));
      if (bytes) {
        res.setHeader('Content-Type', types[postImage[1].split('.').pop() ?? ''] ?? 'application/octet-stream');
        res.end(bytes);
        return;
      }
    }
    const wikiName = wikiNameForPath(pathname);
    if (wikiName) {
      res.setHeader('Content-Type', types.html);
      res.end(renderWikiPage(wikiName));
      return;
    }
    const wikiImage = pathname.match(/^\/help\/images\/([\w.-]+)$/);
    if (wikiImage) {
      const img = resolve(root, 'wiki', 'images', wikiImage[1]);
      const bytes = readRegularFile(img);
      if (bytes) {
        res.setHeader('Content-Type', types[img.split('.').pop() ?? ''] ?? 'application/octet-stream');
        res.end(bytes);
        return;
      }
    }
    const file = sitePages[pathname] ?? (/^\/(images|images\/tour|images\/layouts|samples|symbols|fonts)\/[\w.-]+$/.test(pathname) ? pathname.slice(1) : undefined);
    if (!file) {
      next();
      return;
    }
    const bytes = readRegularFile(resolve(siteDir, file));
    if (!bytes) {
      next();
      return;
    }
    res.setHeader('Content-Type', types[file.split('.').pop() ?? ''] ?? 'application/octet-stream');
    res.end(file.endsWith('.html') ? fillPage(bytes.toString('utf8')) : bytes);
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

function sitePlugin(): Plugin {
  return {
    name: 'bridge-site',
    apply: 'build',
    buildStart() {
      rmSync(webOut, { recursive: true, force: true });
      mkdirSync(webOut, { recursive: true });
      buildSite(webOut);
      for (const f of sharedIcons) cpSync(resolve(publicDir, f), resolve(webOut, f));
    },
  };
}

export default defineConfig(({ mode }) => {
  const native = mode === 'native';
  return {
  base,
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion),
    'import.meta.env.VITE_GITHUB_REPO': JSON.stringify(
      process.env.VITE_GITHUB_REPO || process.env.GITHUB_REPOSITORY || 'bridgeaac/core',
    ),
  },
  plugins: [
    mulberryPlugin(),
    {
      name: 'bridge-voice-previews',
      writeBundle({ dir }) {
        if (!dir) return;
        const previews = resolve(dir, 'voice-previews');
        if (!existsSync(previews)) return;
        for (const file of readdirSync(previews)) {
          if (file.endsWith('.mp3') && !voiceDownloads.includes(file.slice(0, -4))) {
            rmSync(resolve(previews, file));
          }
        }
      },
    },
    ...(native ? [] : [sitePlugin()]),
    localeCoveragePlugin(),
    bridgeTtsPlugin(),
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      ...(native
        ? {}
        : {
            filename: '../sw.js',
            includeAssets: [],
            includeManifestIcons: false,
            scope: '/',
            integration: {
              beforeBuildServiceWorker(options: any) {
                const extra = options.workbox.additionalManifestEntries ?? [];
                options.workbox.additionalManifestEntries = extra.map((e: any) =>
                  typeof e === 'string' ? `app/${e}` : { ...e, url: `app/${e.url}` },
                );
              },
            },
          }),
      manifest: {
        id: '/',
        name: 'BridgeAAC',
        short_name: 'BridgeAAC',
        description:
          'Free AAC app that turns taps into speech. Works offline, with natural voices, 770+ symbols, and .ce and Open Board import.',
        theme_color: '#1d4ed8',
        background_color: '#f4f6fb',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        orientation: 'any',
        start_url: './',
        scope: native ? './' : '/',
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
        ...(native
          ? {
              globPatterns: ['**/*.{js,css,html,svg,png,wasm,woff2,json}'],
              navigateFallback: 'index.html',
              navigateFallbackDenylist: [/^\/api\//, /\.[a-zA-Z0-9]+$/],
            }
          : {
              globDirectory: webOut,
              globPatterns: ['app/**/*.{js,css,html,svg,png,wasm,woff2,json}', 'index.html', 'go.js', 'home.js', 'site.css', 'fonts/*.woff2', 'symbols/*.svg', 'images/*.jpg', 'icon.svg', 'apple-touch-icon.png'],
              dontCacheBustURLsMatching: /^app\/assets\//,
              navigateFallback: 'app/index.html',
              navigateFallbackAllowlist: [/^\/app(\/|$)/],
              navigateFallbackDenylist: [/\.[a-zA-Z0-9]+$/],
            }),
        globIgnores: ['**/mulberry/**'],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/mulberry/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'mulberry-symbols',
              expiration: { maxEntries: 4000 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 2500,
    outDir: native ? 'dist' : 'dist/app',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    testTimeout: 30000,
  },
  };
});
