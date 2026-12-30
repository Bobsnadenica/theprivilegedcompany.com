#!/usr/bin/env node
// Check static Pages entry points against exact Git filenames, even on macOS.
// Include new non-ignored files so this also works before staging a new route.
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const origin = 'https://www.theprivilegedcompany.com';
const ownedHosts = new Set([new URL(origin).hostname, 'theprivilegedcompany.com']);
const files = new Set(execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
  cwd: root, encoding: 'utf8'
}).split('\0').filter(name => name && statSync(join(root, name), { throwIfNoEntry: false })?.isFile()));

// Fragments, extension UI and source templates have separate runtime/build roots.
const sourceOnly = [
  'views/', 'portal/src/', 'dev/PenTest_browser/', 'dev/Russian-roulette/packages/',
  'dev/nest-quest/src/', 'dev/bg/app/', 'dev/aipost247/aipost247/', 'dev/Mist_of_Atlas/game/'
];
const pages = [...files].filter(name => name.endsWith('.html') && name !== 'dev/Cylinder/index.html'
  && !sourceOnly.some(prefix => name.startsWith(prefix)));
const failures = [];
const ids = new Map();
const links = [];
const fail = (file, message) => failures.push(`${file} — ${message}`);
for (const file of pages) {
  const html = (await readFile(join(root, file), 'utf8'))
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2\s*>/gi, '$1');
  if (!html.trim()) fail(file, 'Empty HTML page');
  const tags = html.match(/<[a-z][\w:-]*\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi) || [];
  const page = new URL(file.split('/').map(encodeURIComponent).join('/'), origin);
  const baseTag = tags.find(tag => /^<base\b/i.test(tag));
  const base = new URL(baseTag?.match(/\shref=["']([^"']+)["']/i)?.[1] || '', page);
  const anchors = new Set();
  for (const tag of tags) {
    const id = tag.match(/\sid\s*=\s*["']([^"']+)["']/i)?.[1];
    if (id) {
      if (anchors.has(id)) fail(file, 'Duplicate ID #' + id);
      anchors.add(id);
    }
    const preview = /^<meta\b/i.test(tag) && /(?:property|name)=["'](?:og:image|og:url|twitter:image)["']/i.test(tag);
    if (/^<base\b/i.test(tag)) continue;
    for (const [, attr, , raw] of tag.matchAll(/\s(href|src|poster|action|srcset|content)\s*=\s*(["'])(.*?)\2/gis)) {
      if (attr === 'content' && !preview) continue;
      const value = raw.trim().replaceAll('&amp;', '&');
      if (!value || /^(data|mailto|tel|javascript|blob):/i.test(value) || /[{}<>]/.test(value)) continue;
      const refs = attr === 'srcset' ? value.split(',').map(src => src.trim().split(/\s+/)[0]) : [value];
      for (const ref of refs) links.push({ file, ref, base });
    }
  }
  ids.set(file, anchors);
}

let checked = 0;
for (const { file, ref, base } of links) {
  try {
    const url = new URL(ref, base);
    if (!ownedHosts.has(url.hostname)) continue;
    const pathname = decodeURIComponent(url.pathname).slice(1);
    const target = files.has(pathname) ? pathname : (pathname && !pathname.endsWith('/') ? pathname + '/' : pathname) + 'index.html';
    checked++;
    if (!files.has(target)) fail(file, 'Missing file or wrong case ' + ref);
    // Query-style fragments (for example #map?focus=...) belong to the app router.
    const fragment = decodeURIComponent(url.hash.slice(1));
    if (fragment && !fragment.includes('?') && ids.has(target) && !ids.get(target).has(fragment)) {
      fail(file, 'Missing anchor ' + ref);
    }
  } catch {
    fail(file, 'Invalid URL ' + ref);
  }
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Validated ${checked} local references across ${pages.length} static HTML files.`);
}
