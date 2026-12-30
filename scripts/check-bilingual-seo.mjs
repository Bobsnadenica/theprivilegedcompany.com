// Run node scripts/check-bilingual-seo.mjs after generating the public route shells.
// Check the actual crawler-facing files independently of the generator and client router.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const origin = 'https://www.theprivilegedcompany.com';
const services = new Map([
    ['website-development', 'Website Building & Management'],
    ['app-development', 'Mobile & Web Applications'],
    ['seo', 'SEO Optimization']
]);
const routes = ['', 'manifest', 'contact', 'faq', 'privacy', 'terms', 'who-are-we',
    'architecture', 'personal-it', 'data-engine', 'b2b', ...services.keys()];
const pagePath = (lang, route) => (lang === 'bg' ? '/bg/' : '/') + (route ? route + '/' : '');
const locations = [...(await read('sitemap.xml')).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1]);
const titles = new Map();
const descriptions = new Map();

// The site's generated tags have quoted attributes. Keep encoded URL parameters intact.
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)]
    .map(([, key, , value]) => [key, value.replaceAll('&amp;', '&')]));
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const hidden = tag => /display\s*:\s*none|\shidden\b|\saria-hidden=["']true["']/i.test(tag);

function checkPage(html, lang, route) {
    const path = pagePath(lang, route);
    const canonical = origin + path;
    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
    assert.ok(head, 'Missing head');
    assert.equal(attrs(html.match(/<html\b[^>]*>/i)[0]).lang, lang, 'Wrong document language');
    const other = lang === 'en' ? 'bg' : 'en';
    assert.ok(html.includes(`hreflang="${other}" href="${pagePath(other, route)}"`), 'No direct language link without JavaScript');
    const draft = route === 'terms';
    assert.equal(locations.filter(url => url === canonical).length, draft ? 0 : 1, 'Wrong sitemap inclusion');
    const links = (head.match(/<link\b[^>]*>/gi) || []).map(attrs);
    const meta = (head.match(/<meta\b[^>]*>/gi) || []).map(attrs);
    const field = key => {
        const tags = meta.filter(m => (m.property || m.name) === key);
        assert.equal(tags.length, 1, 'Expected one ' + key);
        assert.ok(tags[0].content?.trim(), 'Empty ' + key);
        return tags[0].content;
    };
    assert.deepEqual(links.filter(tag => tag.rel === 'canonical').map(tag => tag.href), [canonical], 'Canonical URL');
    const alternates = links.filter(tag => tag.rel === 'alternate' && tag.hreflang);
    for (const locale of ['en', 'bg', 'x-default']) {
        assert.deepEqual(alternates.filter(tag => tag.hreflang === locale).map(tag => tag.href),
            [origin + pagePath(locale, route)], 'Incorrect hreflang ' + locale);
    }
    const headings = [...head.matchAll(/<title>(.*?)<\/title>/gis)];
    assert.equal(headings.length, 1, 'Expected one title');
    const title = text(headings[0][1]);
    assert.equal(field('og:title'), title.replaceAll('&amp;', '&'), 'Social title is stale');
    assert.equal(field('twitter:title'), field('og:title'), 'Social titles differ');
    const description = field('description').trim();
    assert.equal(field('og:description'), description, 'Social description is stale');
    assert.equal(field('twitter:description'), description, 'Card description is stale');
    const alphabet = lang === 'bg' ? /[а-я]/i : /[a-z]/i;
    if (draft) assert.equal(field('robots'), 'noindex, follow', 'Draft terms must stay out of search');
    else assert.doesNotMatch(field('robots'), /\b(noindex|none|nofollow)\b/i, 'Page blocked from search');
    assert.equal(field('og:url'), canonical, 'Social URL');
    assert.match(field('og:locale'), lang === 'bg' ? /^bg_BG$/ : /^en_[A-Z]{2}$/);
    for (const tag of ['og:title', 'og:description', 'twitter:title', 'twitter:description']) {
        assert.match(field(tag), alphabet, 'Check translation of ' + tag);
    }
    for (const [label, value, seen] of [['title', title, titles], ['description', description, descriptions]]) {
        assert.match(value, alphabet, 'Check translation of ' + label);
        assert.ok(!seen.has(value), 'Duplicate ' + label + ' on ' + seen.get(value));
        seen.set(value, path);
    }

    const policy = meta.find(tag => tag['http-equiv'] === 'Content-Security-Policy')?.content;
    const scriptPolicy = policy?.match(/\bscript-src\s+([^;]+)/)?.[1];
    assert.ok(scriptPolicy && !scriptPolicy.includes("'unsafe-inline'"), 'Missing safe script policy');
    const types = new Set();
    let page;
    for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
        const tag = attrs(attributes);
        if (tag.src) continue;
        if (tag.type === 'application/ld+json') {
            JSON.parse(code, (key, value) => {
                if (key === '@type') for (const type of [value].flat()) types.add(type);
                if (typeof value?.['@type'] === 'string' && value['@type'].endsWith('Page')) page = value;
                return value;
            });
        }
        const digest = createHash('sha256').update(code).digest('base64');
        assert.ok(scriptPolicy.includes(`'sha256-${digest}'`), 'Missing or stale inline script hash');
    }
    assert.ok(types.has('Organization'), 'Missing Organization schema');
    assert.ok([...types].some(type => type.endsWith('Page')), 'Missing WebPage schema');
    assert.equal(page.url, canonical);
    assert.equal(page.inLanguage, lang);
    assert.equal(page.description, description);
    if (services.has(route)) assert.equal(page.mainEntity?.['@type'], 'Service');

    // Nested shells can contain a dormant copy of home. Its links and headings must not count.
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
    assert.ok(main, 'Missing main');
    const views = main.split(/(?=<div\b[^>]*\bid="dynamic-view")/);
    const view = views[route ? 1 : 0];
    assert.ok(view, 'Missing route content');
    const container = view.match(/<div\b[^>]*>/)?.[0];
    assert.ok(container && !hidden(container), 'Route content hidden');
    const h1 = [...view.matchAll(/<h1\b([^>]*)>(.*?)<\/h1>/gis)];
    assert.equal(h1.length, 1, 'Expected one heading in the active view');
    assert.ok(!hidden(h1[0][1]) && text(h1[0][2]), 'Hidden or empty H1');
    assert.match(text(view), alphabet, 'Missing localized body copy');
    if (['', 'manifest', 'who-are-we'].includes(route)) {
        const title = lang === 'bg' ? 'сертифициран ИТ архитект' : 'certified IT architect';
        assert.ok(text(view).includes(title), 'Check the architect title on ' + path);
    }
    const anchors = [...view.matchAll(/<a\b([^>]*)>(.*?)<\/a>/gis)]
        .filter(([, attributes, body]) => !hidden(attributes) && text(body))
        .map(([, attributes]) => attrs(attributes).href)
        .filter(Boolean)
        .map(href => new URL(href, origin))
        .filter(url => url.origin === origin);
    const pointsTo = (url, target) => url.pathname.replace(/\/?$/, '/') === pagePath(lang, target)
        && (!url.searchParams.has('lang') || url.searchParams.get('lang') === lang);
    if (!route || route === 'manifest') {
        for (const service of services.keys()) {
            assert.ok(anchors.some(url => pointsTo(url, service)), 'Missing visible link to ' + service);
        }
    }
    if (services.has(route)) {
        assert.ok(text(view).length >= 200 && view.match(/<h2\b/g)?.length >= 2, 'Service page lacks detail');
        assert.ok(anchors.some(url => pointsTo(url, 'contact') && url.searchParams.get('service') === services.get(route)),
            'Missing localized service enquiry link');
    }
}

const errors = [];
for (const lang of ['en', 'bg']) {
    for (const route of routes) {
        const path = pagePath(lang, route);
        try {
            checkPage(await read(path.slice(1) + 'index.html'), lang, route);
        } catch (error) {
            errors.push(path + ' — ' + error.message);
        }
    }
}
if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
} else {
    console.log(`SEO checks passed for ${routes.length * 2} English and Bulgarian pages, including service links and enquiry targets.`);
}
