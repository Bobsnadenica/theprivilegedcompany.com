// Native page scroll drives one camera move and its film. The poster works independently.
class OrbitalScene extends HTMLElement {
    connectedCallback() {
        const video = this.querySelector('video');
        const camera = this.querySelector('.orbital-frame');
        const passage = this.closest('.orbital-passage');
        if (!video || !camera || !passage) return;
        const panel = this.parentElement;
        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        const connection = navigator.connection;
        const still = () => motion.matches || connection?.saveData;
        let visible = false;
        let frame = 0;
        let inset = 0;

        const draw = () => {
            frame = 0;
            if (!visible || document.hidden || still() || video.error) return;
            const bounds = passage.getBoundingClientRect();
            const top = scrollY + bounds.top;
            const start = Math.max(0, top - innerHeight + Math.min(this.clientHeight * .45, innerHeight * .28));
            const lastScroll = document.documentElement.scrollHeight - innerHeight;
            const end = Math.min(lastScroll, top + passage.clientHeight - panel.offsetHeight - inset);
            const progress = Math.min(1, Math.max(0, (scrollY - start) / Math.max(1, end - start)));
            const ease = progress * progress * (3 - 2 * progress);
            // Start close to the face. Pull back to show the gesture and its direction toward the copy.
            const close = 1 - ease;
            camera.style.transform = `translate3d(${3.5 * close}%, ${2 * close}%, 0) scale(${1 + .14 * close})`;

            if (video.readyState < 2 || video.seeking) return;
            if (!video.seekable.length || video.seekable.end(0) === 0) {
                // Some local preview servers cannot seek. Keep the framing tied to scroll there too.
                this.dataset.ready = '';
                if (video.paused && !video.ended) video.play().catch(() => {});
                return;
            }
            if (!video.paused) video.pause();
            const target = ease * Math.max(0, video.duration - 1 / 48);
            if (Math.abs(video.currentTime - target) > 1 / 96) video.currentTime = target;
            else this.dataset.ready = '';
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
        const layout = () => {
            const clearance = (document.getElementById('main-hud')?.getBoundingClientRect().bottom || 0) + 12;
            const free = innerHeight - panel.offsetHeight;
            inset = Math.round(Math.max(clearance, free * .44));
            // Short screens and long translations always retain normal access to the enquiry.
            passage.toggleAttribute('data-pin', !still() && !video.error && free >= inset + 12);
            passage.style.setProperty('--orbital-top', inset + 'px');
            if (visible) schedule();
        };
        const sync = () => {
            window.removeEventListener('scroll', schedule);
            if (visible && !document.hidden && !still()) {
                if (!video.hasAttribute('src')) {
                    video.preload = 'auto';
                    video.src = video.dataset.src;
                }
                window.addEventListener('scroll', schedule, { passive: true });
                schedule();
            } else {
                video.pause();
                cancelAnimationFrame(frame);
                frame = 0;
                if (still()) {
                    camera.style.removeProperty('transform');
                    delete this.dataset.ready;
                    if (video.hasAttribute('src')) {
                        video.removeAttribute('src');
                        video.load();
                    }
                }
            }
        };
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
        });
        const resize = new ResizeObserver(layout);
        const listeners = new AbortController();
        const options = { signal: listeners.signal };
        video.addEventListener('loadeddata', schedule, options);
        video.addEventListener('seeked', () => {
            if (visible && !still()) this.dataset.ready = '';
            schedule();
        }, options);
        video.addEventListener('error', () => { delete this.dataset.ready; camera.style.removeProperty('transform'); layout(); }, options);
        const preferenceChanged = () => { layout(); sync(); };
        motion.addEventListener('change', preferenceChanged, options);
        connection?.addEventListener('change', preferenceChanged, options);
        document.addEventListener('visibilitychange', sync, options);
        window.addEventListener('resize', layout, options);
        resize.observe(panel);
        observer.observe(this);
        this.cleanup = () => {
            observer.disconnect();
            resize.disconnect();
            listeners.abort();
            visible = false;
            sync();
        };
    }

    disconnectedCallback() { this.cleanup?.(); }
}
customElements.define('orbital-scene', OrbitalScene);
