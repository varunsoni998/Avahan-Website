/**
 * The film on the home page.
 * Plays a small silent copy by itself while it is on screen. "Watch with sound"
 * starts the full film from the beginning, then goes back to the silent copy.
 */
(function () {
    const vid = document.getElementById('filmVid');
    const btn = document.getElementById('filmBtn');
    if (!vid || !btn) return;
    const loopSrc = vid.getAttribute('src');
    const conn = navigator.connection || {};
    // No autoplay for people who asked for less motion or less data
    const auto = !matchMedia('(prefers-reduced-motion: reduce)').matches && !conn.saveData;
    let sound = false, seen = false;
    const play = () => { const p = vid.play(); if (p) p.catch(() => {}); };
    const label = t => { btn.querySelector('span').textContent = t; };

    function quiet() {
        sound = false;
        vid.controls = false;
        vid.muted = true;
        vid.loop = true;
        vid.src = loopSrc;
        label('Watch with sound');
        if (auto && seen) play();
    }

    btn.addEventListener('click', () => {
        if (sound) { quiet(); return; }
        sound = true;
        vid.loop = false;
        vid.controls = true;
        vid.src = vid.dataset.full;
        vid.muted = false;
        vid.volume = 1;
        label('Stop the film');
        vid.scrollIntoView({ block: 'center', behavior: auto ? 'smooth' : 'auto' });
        play();
    });
    vid.addEventListener('ended', () => {
        if (!sound) return;
        if (document.fullscreenElement === vid) document.exitFullscreen().catch(() => {});
        quiet();
    });

    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        if (!seen) vid.pause();
        else if (auto && !sound) play();
    }, { threshold: 0.25 }).observe(vid);
})();
