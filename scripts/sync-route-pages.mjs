import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { getSeo, pageMeta, routePath, serviceText, siteOrigin } from '../site-seo.js';
import { servicePages } from '../service-pages.js';
import { translations } from '../translations.js';
import { renderServiceLinks, renderServicePage } from './render-service-pages.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFile(path.join(root, file), 'utf8');
const write = (file, html) => writeFile(path.join(root, file), html);
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const decode = value => value.replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();

function replaceBlock(html, name, content) {
  const pattern = new RegExp(`^([ ]*)<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`, 'm');
  if (!pattern.test(html)) throw new Error(`Missing ${name} block`);
  return html.replace(pattern, (_, indent) => [`<!-- ${name}:start -->`, ...content.split('\n'), `<!-- ${name}:end -->`]
    .map(line => indent + line).join('\n'));
}

function searchHead(key, lang) {
  const meta = getSeo(key, lang);
  const title = escape(meta.title);
  const description = escape(meta.description);
  const alt = escape(meta.imageAlt);
  return [
    `<meta name="robots" content="${meta.robots}">`,
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${meta.url}">`,
    ...Object.entries(meta.alternates).map(([code, href]) => `<link rel="alternate" hreflang="${code}" href="${href}">`),
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="The Privileged Company">',
    `<meta property="og:locale" content="${meta.locale}">`,
    `<meta property="og:locale:alternate" content="${meta.otherLocale}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${meta.url}">`,
    `<meta property="og:image:alt" content="${alt}">`,
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
    `<meta name="twitter:image:alt" content="${alt}">`,
    `<script type="application/ld+json" id="site-schema">${JSON.stringify(meta.schema).replaceAll('<', '\\u003c')}</script>`
  ].join('\n');
}

// Pretranslate the same text nodes and attributes as the runtime switcher.
// Keep styles, scripts, inline drawings and the bilingual fallback opaque.
const bgText = { ...translations.bg.text, ...serviceText };
const bgAttrs = { ...bgText, ...translations.bg.attrs };
const tokens = /(<noscript>[\s\S]*?<\/noscript>|<(?:script|style|svg)\b[^>]*>[\s\S]*?<\/(?:script|style|svg)>|<!--[\s\S]*?-->|<[^>]+>)/gi;
function bulgarianPage(html) {
  const start = html.indexOf('<body ');
  const head = html.slice(0, start).replace('<html lang="en">', '<html lang="bg">');
  const body = html.slice(start).split(tokens).map((part, i) => {
    if (i % 2 === 0) {
      const key = decode(part);
      return Object.hasOwn(bgText, key) ? part.replace(/\S[\s\S]*?(?=\s*$)/, () => escape(bgText[key])) : part;
    }
    if (/^<(?:script|style|svg|noscript|!--)/i.test(part)) return part;
    if (part.startsWith('<a ')) {
      if (part.includes('data-link')) {
        part = part.replace(/href="\/([^"]*)"/, (_, path) => `href="/bg/${path}"`);
      } else {
        part = part.replace('id=61594741023963', 'id=61594916066192')
          .replace('"/dev/soroya/index.html"', '"/dev/soroya/index-bg.html"')
          .replace(/href="(\/portal\/|\/dev\/index\.html)"/, 'href="$1?lang=bg"');
      }
    }
    return part.replace('<option value="bg" lang="bg">', '<option value="bg" lang="bg" selected>')
      .replace(/ (aria-label|alt|placeholder|title)="([^"]*)"/g, (original, attr, value) => {
        const key = decode(value);
        if (!Object.hasOwn(bgAttrs, key)) return original;
        // The switch back to English needs the original, including form placeholders.
        return ` ${attr}="${escape(bgAttrs[key])}" data-i18n${attr}="${value}"`;
      });
  }).join('');
  return head + body;
}


// Keep inline boot scripts explicitly allowed, without allowing arbitrary inline JS.
// A meta CSP only covers markup after it, and cannot enforce frame-ancestors.
const hardenMetaPolicy = html => {
  const hashes = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes]) => !/\bsrc\s*=/i.test(attributes))
    .map(([, , code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
  const policyTag = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
  if (!policyTag) throw new Error('Missing source CSP');
  const policy = policyTag[1]
    .replace(/script-src[^;]*/, `script-src 'self' ${hashes.join(' ')}`)
    .replace(/frame-ancestors[^;]*;?\s*/, '');
  return html
    .replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, '')
    .replace(/\s*<meta http-equiv="X-Content-Type-Options"[^>]*>/, '')
    .replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n    <meta http-equiv="Content-Security-Policy" content="${policy}">`);
};

const shell = replaceBlock(await read('index.html'), 'services', renderServiceLinks());
const manifest = replaceBlock(await read('views/manifest.html'), 'services', renderServiceLinks());
await write('views/manifest.html', manifest);
for (const key of Object.keys(servicePages)) {
  await write(`views/${key}.html`, renderServicePage(key));
}
await write('404.html', hardenMetaPolicy(await read('404.html')));

const locations = [];
for (const key of Object.keys(pageMeta)) {
  let html = shell;
  if (key) {
    const view = await read(`views/${key}.html`);
    html = shell.replace('<body data-route="home">', `<body data-route="${key}">`)
      .replace('<div id="hub-view" class="view-container">', '<div id="hub-view" class="view-container" style="display:none">')
      .replace('<div id="dynamic-view" class="view-container" style="display: none;"></div>',
        () => `<div id="dynamic-view" class="view-container" data-prerendered="${key}">\n${view}</div>`);
    if (!html.includes(`data-prerendered="${key}"`)) throw new Error('Missing route container');
  }
  for (const lang of ['en', 'bg']) {
    const route = routePath(key, lang);
    const localized = replaceBlock(lang === 'bg' ? bulgarianPage(html) : html, 'search', searchHead(key, lang));
    const other = lang === 'bg' ? 'en' : 'bg';
    const page = replaceBlock(localized, 'language', `<noscript>
    <style>.hud-actions .language-switcher, .hud-actions #theme-toggle { display: none; }</style>
    <a class="btn-hud" lang="${other}" hreflang="${other}" href="${routePath(key, other)}">${other === 'bg' ? 'Български' : 'English'}</a>
</noscript>`);
    await mkdir(path.join(root, route), { recursive: true });
    await write(route.slice(1) + 'index.html', hardenMetaPolicy(page));
    if (!pageMeta[key].noindex) locations.push(route);
  }
}

// Use the public sharing links for projects with a separate preview page.
const paths = [...locations, '/dev/bg/', '/dev/wreckshift/', '/share/lyulin/',
  '/share/public-money/', '/share/moonhollow/', '/share/russian-roulette/'];
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(route => `  <url><loc>${siteOrigin}${route}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`Synced ${2 * Object.keys(pageMeta).length} English and Bulgarian pages and ${paths.length} sitemap entries.`);
