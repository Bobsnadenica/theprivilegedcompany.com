import { servicePages } from '../service-pages.js';

const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function renderServiceLinks(excludeKey = '') {
    const links = Object.entries(servicePages)
        .filter(([key]) => key !== excludeKey)
        .map(([key, { en }]) => `<a href="/${key}/" data-link>${escapeText(en.label)}</a>`);
    return `<nav class="service-paths" aria-label="Service details">
        ${links.join('\n        ')}
    </nav>`;
}

export function renderServicePage(key) {
    const { service, en } = servicePages[key];
    const enquiry = `/contact/?service=${encodeURIComponent(service)}`;
    const sections = en.sections.map(({ title, body }, index) => `<section>
            <span class="label" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
            <h2>${escapeText(title)}</h2>
            <p>${escapeText(body)}</p>
        </section>`);

    return `<section class="monolith-view service-detail">
    <header class="view-header">
        <div>
            <a class="label" href="/manifest/" data-link>Services</a>
            <h1 class="display-huge">${escapeText(en.h1)}</h1>
        </div>
        <div>
            <p class="view-lead">${escapeText(en.lead)}</p>
            <a class="btn-hud btn-hud-primary" href="${enquiry}" data-link>${escapeText(en.cta)}</a>
        </div>
    </header>

    <div class="service-breakdown">
        ${sections.join('\n        ')}
    </div>

    <section class="service-question">
        <h2>${escapeText(en.question)}</h2>
        <p>${escapeText(en.answer)}</p>
    </section>

    <div class="service-enquiry">
        <a href="${enquiry}" data-link>Contact us for a quote.</a>
        <p>We agree on a price before work begins. Ask us for examples of similar work.</p>
    </div>

    ${renderServiceLinks(key)}
</section>
`;
}
