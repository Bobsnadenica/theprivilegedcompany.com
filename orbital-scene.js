// The film follows native page scroll. Its still image doubles as the motion and data-saving fallback.
class OrbitalScene extends HTMLElement {
    connectedCallback() {
        const video = this.querySelector('video');
        if (!video) return;
        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        const connection = navigator.connection;
        let visible = false;
        let frame = 0;

        const draw = () => {
            frame = 0;
            if (!visible || document.hidden || motion.matches || connection?.saveData || video.readyState < 2 || video.seeking) return;
            // A basic static server can deliver the entire film without supporting byte ranges.
            // Let the browser play it normally on that server rather than retry an impossible seek.
            if (!video.seekable.length || video.seekable.end(0) === 0) {
                this.dataset.ready = '';
                if (video.paused && !video.ended) video.play().catch(() => {});
                return;
            }
            if (!video.paused) video.pause();
            const bounds = this.getBoundingClientRect();
            const start = Math.max(0, scrollY + bounds.top - innerHeight);
            const end = Math.min(document.documentElement.scrollHeight - innerHeight, scrollY + bounds.bottom);
            const progress = Math.min(1, Math.max(0, (scrollY - start) / Math.max(1, end - start)));
            const target = progress * Math.max(0, video.duration - 1 / 48);
            if (Math.abs(video.currentTime - target) > 1 / 96) video.currentTime = target;
            else this.dataset.ready = '';
        };
        const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
        const sync = () => {
            const enabled = visible && !document.hidden && !motion.matches && !connection?.saveData;
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            if (enabled) {
                if (!video.hasAttribute('src')) video.src = video.dataset.src;
                video.preload = 'auto';
                window.addEventListener('scroll', schedule, { passive: true });
                window.addEventListener('resize', schedule);
                schedule();
            } else {
                video.pause();
                cancelAnimationFrame(frame);
                frame = 0;
                if (motion.matches || connection?.saveData) {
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
        const listeners = new AbortController();
        const options = { signal: listeners.signal };
        video.addEventListener('loadeddata', schedule, options);
        video.addEventListener('error', () => { delete this.dataset.ready; }, options);
        video.addEventListener('seeked', () => { if (visible && !motion.matches && !connection?.saveData) this.dataset.ready = ''; schedule(); }, options);
        motion.addEventListener('change', sync, options);
        connection?.addEventListener('change', sync, options);
        document.addEventListener('visibilitychange', sync, options);
        observer.observe(this);
        this.cleanup = () => {
            observer.disconnect();
            listeners.abort();
            visible = false;
            sync();
        };
    }

    disconnectedCallback() { this.cleanup?.(); }
}
customElements.define('orbital-scene', OrbitalScene);
