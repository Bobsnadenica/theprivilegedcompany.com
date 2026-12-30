(() => {
    const root = document.documentElement;
    const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
    const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
    const language = document.getElementById('language');
    const params = new URLSearchParams(location.search);
    const query = params.get('lang');
    let lang = ['bg', 'en'].includes(query) ? query : read('tpc-language') === 'bg' ? 'bg' : 'en';
    const translated = [...document.querySelectorAll('[data-bg]')];
    translated.forEach(node => { node.dataset.en = node.textContent; });
    const search = document.getElementById('project-search');
    const clear = document.getElementById('clear-search');
    const cards = [...document.querySelectorAll('.portal-tile')];
    const categories = [...document.querySelectorAll('[data-category]')];
    const groups = [...document.querySelectorAll('.portal-section')].map(section => ({
        section, name: section.dataset.group, items: [...section.querySelectorAll('.portal-tile')]
    }));
    let active = groups.find(group => group.name === params.get('category'))?.name || 'all';
    const totals = new Map(groups.map(group => [group.name, group.items.length]));
    totals.set('all', cards.length);
    const searchable = new Map(cards.map(card => [card, `${card.textContent} ${[...card.querySelectorAll('[data-bg]')].map(node => node.dataset.bg).join(' ')}`.toLocaleLowerCase()]));
    // The chosen section is shareable. Search text stays in the current tab.
    function updateUrl() {
        const url = new URL(location.href);
        url.searchParams.set('lang', lang);
        if (active === 'all') url.searchParams.delete('category');
        else url.searchParams.set('category', active);
        if (groups.some(group => url.hash === '#' + group.name + '-heading')) url.hash = '';
        history.replaceState(history.state, '', url);
    }
    function filter() {
        const words = search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
        let count = 0;
        for (const {section, name, items} of groups) {
            const selected = active === 'all' || active === name;
            const before = count;
            for (const card of items) {
                card.hidden = !selected || !words.every(word => searchable.get(card).includes(word));
                if (!card.hidden) count++;
            }
            section.hidden = before === count;
        }
        for (const button of categories) {
            button.setAttribute('aria-pressed', String(active === button.dataset.category));
        }
        const status = document.getElementById('search-status');
        status.classList.toggle('sr-only', !words.length);
        status.textContent = lang === 'bg' ? `Показани проекти: ${count} от ${totals.get(active)}` : `${count} of ${totals.get(active)} projects`;
        document.getElementById('no-results').hidden = count > 0;
        clear.hidden = !words.length;
    }
    function translate() {
        root.lang = lang;
        language.value = lang;
        document.title = (lang === 'bg' ? 'Проекти и експерименти' : 'Projects & experiments') + ' | The Privileged Company';
        document.querySelectorAll('.portal-kicker, .portal-cta, [data-game-language]').forEach(link => {
            const url = new URL(link.href);
            if (link.classList.contains('portal-kicker') || link.classList.contains('portal-cta')) {
                url.pathname = (lang === 'bg' ? '/bg' : '') + url.pathname.replace(/^\/bg\//, '/');
            }
            url.searchParams.set('lang', lang);
            link.href = url.pathname + url.search + url.hash;
        });
        translated.forEach(node => { node.textContent = node.dataset[lang]; });
        search.placeholder = lang === 'bg' ? 'Търси по име или тема…' : 'Search by name or topic…';
        document.getElementById('theme-toggle').setAttribute('aria-label', lang === 'bg' ? 'Тъмна тема' : 'Dark theme');
        document.getElementById('map').setAttribute('aria-label', lang === 'bg' ? 'Позиция на Международната космическа станция' : 'International Space Station position');
        filter();
    }
    language.addEventListener('change', () => {
        lang = language.value; save('tpc-language', lang);
        updateUrl();
        translate();
    });
    for (const button of categories) {
        button.querySelector('.category-count').textContent = totals.get(button.dataset.category);
        button.addEventListener('click', () => {
            active = button.dataset.category;
            filter();
            updateUrl();
        });
    }
    document.getElementById('reset-projects').addEventListener('click', () => {
        active = 'all';
        clearSearch();
        updateUrl();
    });
    search.addEventListener('input', filter);
    function clearSearch() { search.value = ''; filter(); search.focus(); }
    clear.addEventListener('click', clearSearch);
    search.addEventListener('keydown', event => { if (event.key === 'Escape') clearSearch(); });
    const toggle = document.getElementById('theme-toggle');
    function setTheme(dark) {
        root.classList.toggle('dark', dark);
        toggle.setAttribute('aria-pressed', String(dark));
        document.getElementById('sun-icon').classList.toggle('hidden', !dark);
        document.getElementById('moon-icon').classList.toggle('hidden', dark);
        document.getElementById('theme-color-meta').content = dark ? '#10100f' : '#fb7e14';
    }
    // Honour the main site preference, with a fallback for older hub visits.
    setTheme((read('tpc-theme') || read('theme')) !== 'light');
    toggle.addEventListener('click', () => {
        const dark = !root.classList.contains('dark'); setTheme(dark); save('tpc-theme', dark ? 'dark' : 'light');
    });
    translate();
    document.getElementById('project-controls').hidden = false;
    // The hub no longer needs or retains precise location from the legacy map.
    try { localStorage.removeItem('userLocation'); localStorage.removeItem('mapState'); } catch {}
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js').catch(() => {});

    const loadButton = document.getElementById('load-map');
    const status = document.getElementById('map-status');
    const container = document.getElementById('map-container');
    let map, marker, timer, busy = false, inView = false;
    const message = (en, bg) => { status.textContent = lang === 'bg' ? bg : en; };
    function loadLeaflet() {
        if (window.L) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            const js = document.createElement('script'); js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            const timeout = setTimeout(() => { js.remove(); reject(new Error('Map timed out')); }, 10000);
            js.onload = () => { clearTimeout(timeout); resolve(); };
            js.onerror = () => { clearTimeout(timeout); reject(new Error('Map unavailable')); };
            document.head.append(css, js);
        });
    }
    async function update() {
        clearTimeout(timer);
        if (!map || busy || document.hidden || !inView) return;
        busy = true;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        try {
            const response = await fetch('https://api.wheretheiss.at/v1/satellites/25544', { signal: controller.signal });
            if (!response.ok) throw new Error('ISS unavailable');
            const { latitude, longitude, timestamp } = await response.json();
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || !Number.isFinite(timestamp)) throw new Error('Invalid position');
            if (!marker) {
                marker = L.circleMarker([latitude, longitude], { radius: 8, color: '#fff1c1', fillColor: '#dba04b', fillOpacity: 1 }).addTo(map).bindTooltip('ISS / МКС');
                map.setView([latitude, longitude], 2);
            } else marker.setLatLng([latitude, longitude]);
            const time = new Date(timestamp * 1000).toLocaleTimeString(lang === 'bg' ? 'bg-BG' : 'en-GB');
            message(`ISS position observed at ${time} · Where the ISS at?`, `Позиция на МКС към ${time} · Where the ISS at?`);
        } catch {
            message('Live position unavailable. Retrying while the map is visible.', 'Позицията е недостъпна. Ще опитаме пак, докато картата е отворена.');
        } finally {
            clearTimeout(timeout); busy = false;
            if (!document.hidden && inView) timer = setTimeout(update, 15000);
        }
    }
    loadButton.addEventListener('click', async () => {
        loadButton.disabled = true;
        message('Loading the map…', 'Зареждане на картата…');
        try {
            await loadLeaflet(); container.hidden = false;
            map = L.map('map', { scrollWheelZoom: false }).setView([0, 0], 2);
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 8, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(map);
            loadButton.hidden = true;
            new IntersectionObserver(entries => {
                inView = entries[0].isIntersecting;
                if (inView) update(); else clearTimeout(timer);
            }).observe(container);
        } catch { loadButton.disabled = false; message('The map could not load. Please try again.', 'Картата не се зареди. Опитай отново.'); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else update(); });
    window.addEventListener('pagehide', () => clearTimeout(timer));
    window.addEventListener('pageshow', () => { if (map) { map.invalidateSize(); update(); } });
})();
