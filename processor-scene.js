import { createProcessor } from './processor-model.js';

class ProcessorScene extends HTMLElement {
    connectedCallback() {
        const canvas = this.querySelector('canvas');
        const passage = this.closest('.processor-passage');
        if (!canvas || !passage) return;
        const panel = this.parentElement;
        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        const connection = navigator.connection;
        const still = () => motion.matches || connection?.saveData;
        const listeners = new AbortController();
        const options = { signal: listeners.signal };
        let visible = false, failed = false, pending = 0, inset = 0;
        let materials, model;

        const schedule = () => {
            if (visible && !failed && !still() && !document.hidden && !pending) pending = requestAnimationFrame(draw);
        };
        const layout = () => {
            const clearance = (document.getElementById('main-hud')?.getBoundingClientRect().bottom || 0) + 12;
            const free = innerHeight - panel.offsetHeight;
            inset = Math.round(Math.max(clearance, free * .44));
            passage.toggleAttribute('data-pin', !still() && !failed && free >= inset + 12);
            passage.style.setProperty('--processor-top', inset + 'px');
            schedule();
        };
        const fallback = () => {
            failed = true;
            delete this.dataset.ready;
            layout();
        };
        function draw() {
            pending = 0;
            if (!visible || failed || still() || document.hidden) return;
            if (!materials) {
                materials = new Image();
                materials.addEventListener('load', schedule, options);
                materials.addEventListener('error', fallback, options);
                materials.src = '/assets/about/processor-materials.webp';
            }
            if (!materials.complete || !materials.naturalWidth) return;
            if (!model) {
                try { model = createProcessor(canvas, materials); } catch { return fallback(); }
                if (!model) return fallback();
            }
            const width = canvas.clientWidth, height = canvas.clientHeight;
            if (!width || !height) return;
            const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1400000 / (width * height)));
            const w = Math.round(width * density), h = Math.round(height * density);
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }

            const top = scrollY + passage.getBoundingClientRect().top;
            const start = Math.max(0, top - innerHeight + Math.min(height * .45, innerHeight * .28));
            const end = Math.min(document.documentElement.scrollHeight - innerHeight,
                top + passage.clientHeight - panel.offsetHeight - inset);
            const t = Math.min(1, Math.max(0, (scrollY - start) / Math.max(1, end - start)));
            model.draw(t * t * (3 - 2 * t));
            canvas.parentElement.dataset.ready = '';
        }
        const sync = () => {
            window.removeEventListener('scroll', schedule);
            cancelAnimationFrame(pending);
            pending = 0;
            if (still()) delete this.dataset.ready;
            if (visible && !failed && !still() && !document.hidden) {
                window.addEventListener('scroll', schedule, { passive: true });
                schedule();
            }
        };
        const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
        const resize = new ResizeObserver(layout);
        canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); model = null; fallback(); }, options);
        canvas.addEventListener('webglcontextrestored', () => { failed = false; layout(); sync(); }, options);
        const preferenceChanged = () => { layout(); sync(); };
        motion.addEventListener('change', preferenceChanged, options);
        connection?.addEventListener('change', preferenceChanged, options);
        window.addEventListener('resize', layout, options);
        document.addEventListener('visibilitychange', sync, options);
        resize.observe(panel);
        observer.observe(this);
        this.cleanup = () => {
            observer.disconnect(); resize.disconnect(); listeners.abort();
            visible = false; sync(); model?.dispose();
            delete this.dataset.ready;
        };
    }
    disconnectedCallback() { this.cleanup?.(); }
}
customElements.define('processor-scene', ProcessorScene);
