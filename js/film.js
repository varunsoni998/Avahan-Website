/**
 * The film on the home page.
 * Plays by itself without sound while it is on screen. "Watch with sound" starts
 * it again from the beginning with sound, then it goes back to silent.
 * Computers get the Full HD file (the lighter AV1 one where the browser can play
 * it), phones get a sharp file sized for their screen.
 */
(function () {
    const vid = document.getElementById('filmVid');
    const btn = document.getElementById('filmBtn');
    if (!vid || !btn) return;
    const phone = Math.min(screen.width, screen.height) <= 600;
    const av1 = vid.canPlayType('video/mp4; codecs="av01.0.08M.10"') === 'probably';
    if (phone) { vid.poster = vid.dataset.tallPoster; vid.classList.add('tall'); }   // phones get the film re-framed shot by shot, twice as tall
    vid.src = phone ? vid.dataset.phone : av1 ? vid.dataset.av1 : vid.dataset.hd;

    const conn = navigator.connection || {};
    // No autoplay for people who asked for less motion or less data
    const auto = !matchMedia('(prefers-reduced-motion: reduce)').matches && !conn.saveData;
    let sound = false, seen = false, fellBack = false;
    const play = () => { const p = vid.play(); if (p) p.catch(() => {}); };
    const label = t => { btn.querySelector('span').textContent = t; };

    // If a browser cannot play its file after all, use the one every browser plays
    vid.addEventListener('error', () => {
        if (fellBack || phone) return;
        fellBack = true;
        vid.src = vid.dataset.hd;
        if (sound || (auto && seen)) play();
    });

    function quiet() {
        sound = false;
        vid.controls = false;
        vid.muted = true;
        vid.loop = true;
        label('Watch with sound');
        if (auto && seen) play(); else vid.pause();
    }

    btn.addEventListener('click', () => {
        if (sound) { quiet(); return; }
        sound = true;
        vid.loop = false;
        vid.controls = true;
        vid.currentTime = 0;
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
