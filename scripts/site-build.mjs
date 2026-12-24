import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, cpSync, rmSync, statSync } from 'node:fs';
import { resolve, join, dirname, relative, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const siteDir = resolve(root, 'site');
export const wikiDir = resolve(root, 'wiki');
export const postsDir = resolve(root, 'posts');
const partialsDir = resolve(siteDir, '_partials');
const wikiRepoUrl = 'https://github.com/BridgeAAC/core/wiki';
const wikiSourceUrl = 'https://github.com/BridgeAAC/core/blob/main/wiki';

const partial = (name) => readFileSync(resolve(partialsDir, `${name}.html`), 'utf8');

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function fillPage(html) {
  return html
    .replace(/<!-- site:head -->/g, () => partial('head'))
    .replace(/<!-- site:header(?: ([\w-]+))? -->/g, (_, current) => {
      let out = partial('header');
      if (current) out = out.split(`data-nav="${current}"`).join(`data-nav="${current}" aria-current="page"`);
      return out.replace(/<details class="drop">([\s\S]*?)<\/details>/g, (m, inner) => (inner.includes('aria-current="page"') ? `<details class="drop current">${inner}</details>` : m));
    })
    .replace(/<!-- site:footer -->/g, () => partial('footer'));
}

function lastChanged(file) {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { cwd: root, encoding: 'utf8' }).trim() || null;
  } catch {
    return null;
  }
}

function breadcrumbs(items) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })),
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

export const pageSlug = (name) => (name === 'Home' ? '' : name.toLowerCase());
export const pageHref = (name) => (name === 'Home' ? '/help/' : `/help/${pageSlug(name)}/`);

function stripTags(html) {
  let prev;
  let out = html;
  do {
    prev = out;
    out = out.replace(/<[^<>]*>/g, '');
  } while (out !== prev);
  return out.replace(/[<>]/g, '');
}

const headingId = (text) =>
  stripTags(text)
    .toLowerCase()
    .replace(/&[a-z]+;/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');

function rewriteHref(href, pages) {
  if (!href) return href;
  if (/^(mailto:|tel:|#)/i.test(href)) return href;
  const gh = href.match(/^https?:\/\/github\.com\/bridgeaac\/core\/wiki\/?([^#?]*)(#.*)?$/i);
  if (gh) {
    const name = gh[1] || 'Home';
    const match = pages.find((p) => p.toLowerCase() === name.toLowerCase());
    if (match) return pageHref(match) + (gh[2] || '');
    return href;
  }
  if (/^https?:\/\/github\.com\/bridgeaac\/core\/blob\/main\/docs\/network\.md(#.*)?$/i.test(href)) return '/network/' + (href.split('#')[1] ? `#${href.split('#')[1]}` : '');
  const site = href.match(/^https?:\/\/(?:www\.)?bridgeaac\.org(\/.*)?$/i);
  if (site) return site[1] || '/';
  if (/^[a-z]+:/i.test(href) || href.startsWith('/')) return href;
  if (href.startsWith('images/')) return `/help/${href}`;
  const [name, hash] = href.split('#');
  const match = pages.find((p) => p.toLowerCase() === name.toLowerCase());
  if (match) return pageHref(match) + (hash ? `#${hash}` : '');
  return href;
}

const alertTitles = { NOTE: 'Note', TIP: 'Tip', IMPORTANT: 'Important', WARNING: 'Warning', CAUTION: 'Caution' };

function convertAlerts(md) {
  const lines = md.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/);
    if (!m) {
      out.push(lines[i]);
      continue;
    }
    const body = [];
    while (i + 1 < lines.length && /^>/.test(lines[i + 1])) {
      i += 1;
      body.push(lines[i].replace(/^>\s?/, ''));
    }
    const kind = m[1].toLowerCase();
    out.push('', `<div class="callout callout-${kind}"><p class="callout-title">${alertTitles[m[1]]}</p>`, '', ...body, '', '</div>', '');
  }
  return out.join('\n');
}

function makeMarked(pages) {
  const marked = new Marked({ gfm: true });
  const used = new Map();
  marked.use({
    walkTokens(token) {
      if ((token.type === 'link' || token.type === 'image') && token.href) token.href = rewriteHref(token.href, pages);
    },
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        let id = headingId(text) || 'section';
        const n = used.get(id) || 0;
        used.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        return `<h${depth} id="${id}">${text}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens);
        const yt = href.match(/^https:\/\/(?:www\.)?youtube\.com\/watch\?v=([\w-]{11})$/);
        if (yt && tokens.length === 1 && tokens[0].type === 'image') {
          return `<a class="video" href="${escapeHtml(href)}" data-video="${yt[1]}">${inner}<span class="video-play" aria-hidden="true"></span></a>`;
        }
        return `<a href="${escapeHtml(href)}"${title ? ` title="${escapeHtml(title)}"` : ''}>${inner}</a>`;
      },
      image({ href, title, text }) {
        return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text || '')}" loading="lazy"${title ? ` title="${escapeHtml(title)}"` : ''} />`;
      },
    },
  });
  return marked;
}

export function wikiPages() {
  if (!existsSync(wikiDir)) return [];
  return readdirSync(wikiDir)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    .map((f) => f.slice(0, -3));
}

function pageTitle(md, name) {
  const h1 = md.match(/^#\s+(.+)$/m);
  const raw = h1 ? h1[1] : name.replace(/-/g, ' ');
  return raw.replace(/[*_`]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
}

function describe(md) {
  const paras = md
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !/^(#|>|!|\||-{3,}|```|<|\*\s|-\s|\d+\.)/.test(p) && !/^\[[^\]]*\]\([^)]*\)$/.test(p));
  const para = paras.find((p) => p.length >= 60 && !p.endsWith(':')) ?? paras[0];
  if (!para) return 'BridgeAAC help and guides.';
  const text = para.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  return text.length > 158 ? `${text.slice(0, 155).replace(/\s+\S*$/, '')}...` : text;
}

function plainText(html) {
  return stripTags(html)
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function labelBlocks(html) {
  let heading = '';
  const seen = new Map();
  const unique = (label) => {
    const n = (seen.get(label) ?? 0) + 1;
    seen.set(label, n);
    const full = n > 1 ? `${label}, ${n}` : label;
    return full.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  };
  return html
    .replace(/<h([1-6])[^>]*>[\s\S]*?<\/h\1>|<table>|<pre>/g, (m) => {
      if (m.startsWith('<h')) {
        heading = plainText(m);
        seen.clear();
        return m;
      }
      const suffix = heading ? `: ${heading}` : '';
      if (m === '<table>') return `<div class="table-wrap" role="region" tabindex="0" aria-label="${unique(`Table${suffix}`)}"><table>`;
      return `<pre tabindex="0" role="region" aria-label="${unique(`Code or diagram${suffix}`)}">`;
    })
    .replace(/<\/table>/g, '</table></div>')
    .replace(/<th><\/th>/g, '<th><span class="visually-hidden">Item</span></th>');
}

export function renderWikiPage(name) {
  const pages = wikiPages();
  if (!pages.includes(name)) return null;
  const md = readFileSync(resolve(wikiDir, `${name}.md`), 'utf8');
  const sidebarMd = existsSync(resolve(wikiDir, '_Sidebar.md')) ? readFileSync(resolve(wikiDir, '_Sidebar.md'), 'utf8') : '';
  const body = labelBlocks(makeMarked(pages).parse(convertAlerts(md)));
  const sidebar = sidebarMd
    ? makeMarked(pages)
        .parse(sidebarMd.replace(/^---\s*$/gm, '').replace(/^###\s+.*$/m, ''))
        .replace(/<h4 id="[^"]*">/g, '<h2 class="side-title">')
        .replace(/<\/h4>/g, '</h2>')
        .split(`href="${pageHref(name)}"`)
        .join(`href="${pageHref(name)}" aria-current="page"`)
    : '';
  const title = pageTitle(md, name);
  const href = pageHref(name);
  const fullTitle = name === 'Home' ? 'BridgeAAC Help and Guides' : `${title} · BridgeAAC Help`;
  const template = readFileSync(resolve(partialsDir, 'help.html'), 'utf8');
  const fill = {
    title: escapeHtml(fullTitle),
    description: escapeHtml(describe(md)),
    canonical: `https://bridgeaac.org${href}`,
    sidebar,
    body,
    github: `${wikiRepoUrl}/${name === 'Home' ? '' : name}`,
    source: `${wikiSourceUrl}/${name}.md`,
    jsonld: breadcrumbs(
      name === 'Home'
        ? [['BridgeAAC', 'https://bridgeaac.org/'], ['Help', `https://bridgeaac.org${href}`]]
        : [['BridgeAAC', 'https://bridgeaac.org/'], ['Help', 'https://bridgeaac.org/help/'], [title, `https://bridgeaac.org${href}`]],
    ),
  };
  return fillPage(template.replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k] ?? ''));
}

const repoBlob = 'https://github.com/BridgeAAC/core/blob/main';
const docPages = { '/network/': { file: 'docs/network.md', nav: 'network' } };

export function docForPath(pathname) {
  const key = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return docPages[key] ? key : null;
}

export function renderDoc(route) {
  const doc = docPages[route];
  if (!doc) return null;
  const file = resolve(root, doc.file);
  const md = readFileSync(file, 'utf8');
  const marked = makeMarked([]);
  marked.use({
    walkTokens(token) {
      if (token.type === 'link' && token.href && !/^([a-z]+:|\/|#)/i.test(token.href)) {
        token.href = new URL(token.href, `${repoBlob}/${doc.file}`).href;
      }
    },
  });
  const body = labelBlocks(marked.parse(convertAlerts(md)));
  const title = pageTitle(md, 'Network');
  const template = readFileSync(resolve(partialsDir, 'doc.html'), 'utf8');
  const fill = {
    title: escapeHtml(`${title} · BridgeAAC`),
    description: escapeHtml(describe(md)),
    canonical: `https://bridgeaac.org${route}`,
    nav: doc.nav,
    body,
    source: `${repoBlob}/${doc.file}`,
    jsonld: breadcrumbs([['BridgeAAC', 'https://bridgeaac.org/'], [title, `https://bridgeaac.org${route}`]]),
  };
  return fillPage(template.replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k] ?? ''));
}

export function wikiNameForPath(pathname) {
  const m = pathname.match(/^\/help(?:\/([\w-]+))?\/?$/);
  if (!m) return null;
  if (!m[1]) return 'Home';
  return wikiPages().find((p) => p.toLowerCase() === m[1].toLowerCase()) ?? null;
}

const siteUrl = 'https://bridgeaac.org';
const feedTitle = 'BridgeAAC News';
const feedDescription = 'News and updates from BridgeAAC, the free AAC app.';

function frontMatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: {}, body: md };
  const meta = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim();
  }
  return { meta, body: md.slice(m[0].length) };
}

const longDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const rssDate = (iso) => new Date(`${iso}T12:00:00Z`).toUTCString();
const postImage = (src) => (!src ? '' : /^([a-z]+:|\/)/i.test(src) ? src : `/posts/${src}`);
const absolute = (html) => html.replace(/(href|src)="\//g, `$1="${siteUrl}/`);

export function posts() {
  if (!existsSync(postsDir)) return [];
  return readdirSync(postsDir)
    .map((f) => f.match(/^(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md$/))
    .filter(Boolean)
    .map(([file, date, slug]) => {
      const { meta, body } = frontMatter(readFileSync(resolve(postsDir, file), 'utf8'));
      return {
        file,
        date,
        slug,
        href: `/posts/${slug}/`,
        title: meta.title || slug.replace(/-/g, ' '),
        summary: meta.summary || describe(body),
        image: postImage(meta.image),
        imageAlt: meta.imageAlt || '',
        author: meta.author || 'BridgeAAC',
        body,
      };
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

const postHtml = (post) => labelBlocks(makeMarked(wikiPages()).parse(convertAlerts(post.body)));

export function renderPost(slug) {
  const post = posts().find((p) => p.slug === slug);
  if (!post) return null;
  const url = `${siteUrl}${post.href}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    author: { '@type': 'Person', name: post.author },
    publisher: { '@type': 'Organization', name: 'BridgeAAC', url: `${siteUrl}/` },
    mainEntityOfPage: url,
    ...(post.image ? { image: `${siteUrl}${post.image}` } : {}),
  };
  const template = readFileSync(resolve(partialsDir, 'post.html'), 'utf8');
  const fill = {
    title: escapeHtml(`${post.title} · BridgeAAC News`),
    heading: escapeHtml(post.title),
    description: escapeHtml(post.summary),
    canonical: url,
    ogImage: post.image ? `${siteUrl}${post.image}` : `${siteUrl}/og-image.jpg`,
    hero: post.image ? `<img class="post-hero" src="${escapeHtml(post.image)}" alt="${escapeHtml(post.imageAlt)}" width="1200" height="630" />` : '',
    date: post.date,
    dateText: longDate(post.date),
    author: escapeHtml(post.author),
    body: postHtml(post),
    jsonld:
      breadcrumbs([['BridgeAAC', `${siteUrl}/`], ['News', `${siteUrl}/posts/`], [post.title, url]]) +
      `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  };
  return fillPage(template.replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k] ?? ''));
}

export function renderPostsIndex() {
  const list = posts();
  const items = list.length
    ? list
        .map(
          (p) => `<li class="post-card">
  <a href="${p.href}">
    ${p.image ? `<img src="${escapeHtml(p.image)}" alt="" width="1200" height="630" loading="lazy" />` : ''}
    <span class="post-card-text">
      <time datetime="${p.date}">${longDate(p.date)}</time>
      <span class="post-card-title">${escapeHtml(p.title)}</span>
      <span class="post-card-summary">${escapeHtml(p.summary)}</span>
    </span>
  </a>
</li>`,
        )
        .join('\n')
    : '<li>No posts yet.</li>';
  const template = readFileSync(resolve(partialsDir, 'posts.html'), 'utf8');
  const fill = {
    items,
    jsonld: breadcrumbs([['BridgeAAC', `${siteUrl}/`], ['News', `${siteUrl}/posts/`]]),
  };
  return fillPage(template.replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k] ?? ''));
}

const cdata = (s) => `<![CDATA[${s.replace(/\]\]>/g, ']]]]><![CDATA[>')}]]>`;
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderFeed() {
  const list = posts();
  const items = list
    .map((p) => {
      const url = `${siteUrl}${p.href}`;
      const hero = p.image ? `<p><img src="${siteUrl}${p.image}" alt="${escapeHtml(p.imageAlt)}" /></p>` : '';
      return `    <item>
      <title>${xml(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rssDate(p.date)}</pubDate>
      <dc:creator>${xml(p.author)}</dc:creator>
      <description>${xml(p.summary)}</description>
      <content:encoded>${cdata(absolute(hero + postHtml(p)))}</content:encoded>
    </item>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${feedTitle}</title>
    <link>${siteUrl}/posts/</link>
    <description>${feedDescription}</description>
    <language>en-us</language>
    <atom:link href="${siteUrl}/posts/feed.xml" rel="self" type="application/rss+xml" />
${list.length ? `    <lastBuildDate>${rssDate(list[0].date)}</lastBuildDate>\n` : ''}    <image><url>${siteUrl}/apple-touch-icon.png</url><title>${feedTitle}</title><link>${siteUrl}/posts/</link></image>
${items}
  </channel>
</rss>
`;
}

export function postForPath(pathname) {
  if (/^\/posts\/?$/.test(pathname)) return { kind: 'index' };
  if (pathname === '/posts/feed.xml') return { kind: 'feed' };
  const m = pathname.match(/^\/posts\/([a-z0-9-]+)\/?$/);
  if (m && posts().some((p) => p.slug === m[1])) return { kind: 'post', slug: m[1] };
  return null;
}

function walk(dir) {
  const out = [];
  for (const item of readdirSync(dir)) {
    const full = join(dir, item);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

export function buildSite(outDir) {
  cpSync(siteDir, outDir, { recursive: true, filter: (src) => !src.includes(`${sep}_partials`) });
  rmSync(resolve(outDir, '_partials'), { recursive: true, force: true });
  for (const file of walk(siteDir)) {
    if (!file.endsWith('.html') || file.includes(`${sep}_partials${sep}`)) continue;
    const target = resolve(outDir, relative(siteDir, file));
    writeFileSync(target, fillPage(readFileSync(file, 'utf8')));
  }
  const pages = wikiPages();
  for (const name of pages) {
    const dir = resolve(outDir, 'help', pageSlug(name));
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'index.html'), renderWikiPage(name));
  }
  for (const route of Object.keys(docPages)) {
    const dir = resolve(outDir, route.slice(1));
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'index.html'), renderDoc(route));
  }
  const postList = posts();
  mkdirSync(resolve(outDir, 'posts'), { recursive: true });
  writeFileSync(resolve(outDir, 'posts', 'index.html'), renderPostsIndex());
  writeFileSync(resolve(outDir, 'posts', 'feed.xml'), renderFeed());
  for (const post of postList) {
    const dir = resolve(outDir, 'posts', post.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'index.html'), renderPost(post.slug));
  }
  if (existsSync(resolve(postsDir, 'images'))) cpSync(resolve(postsDir, 'images'), resolve(outDir, 'posts', 'images'), { recursive: true });
  const sitemap = resolve(outDir, 'sitemap.xml');
  let sitemapXml = null;
  try {
    sitemapXml = readFileSync(sitemap, 'utf8');
  } catch {}
  if (sitemapXml !== null) {
    const urls = pages
      .map((name) => {
        const date = lastChanged(`wiki/${name}.md`);
        return `  <url><loc>https://bridgeaac.org${pageHref(name)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}<priority>${name === 'Home' ? '0.8' : '0.5'}</priority></url>`;
      })
      .join('\n');
    const docUrls = Object.keys(docPages)
      .map((r) => {
        const date = lastChanged(docPages[r].file);
        return `  <url><loc>https://bridgeaac.org${r}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}<priority>0.5</priority></url>`;
      })
      .join('\n');
    const postUrls = [
      `  <url><loc>${siteUrl}/posts/</loc>${postList.length ? `<lastmod>${postList[0].date}</lastmod>` : ''}<priority>0.6</priority></url>`,
      ...postList.map((p) => `  <url><loc>${siteUrl}${p.href}</loc><lastmod>${p.date}</lastmod><priority>0.5</priority></url>`),
    ].join('\n');
    writeFileSync(sitemap, sitemapXml.replace('</urlset>', `${urls}\n${docUrls}\n${postUrls}\n</urlset>`));
  }
  if (existsSync(resolve(wikiDir, 'images'))) cpSync(resolve(wikiDir, 'images'), resolve(outDir, 'help', 'images'), { recursive: true });
  return pages.length;
}
