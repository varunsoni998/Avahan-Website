/**
 * Opening section: the brick stadium.
 * Pick a goal, the AVAHAN boy kicks the ball in, and the page moves to the right sports list.
 *
 * Kept light on purpose:
 *  - the stadium is one still picture; only the strip with the crowd moves, as a small silent
 *    video that the phone or laptop plays on its video chip (no 3D runs on the visitor's device)
 *  - everything stops when it is off the screen or the tab is hidden
 *  - weak devices, data saver and "reduce motion" get the still picture; so does any device
 *    that turns out to be running slowly
 */
(function () {
    const st = document.getElementById('stadium');
    if (!st) return;
    const root = document.documentElement, A = 'assets/hero/';
    const phone = matchMedia('(max-width: 700px)').matches, P = phone ? 'm' : 'd';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const net = navigator.connection || {};
    let lite = reduce || net.saveData || /(^|-)2g/.test(net.effectiveType || '') || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2;
    const crowd = st.querySelector('.crowd'), cheer = st.querySelector('.cheer');
    const boy = st.querySelector('.boy'), boyImg = boy.querySelector('img'), kick = boy.querySelector('i'), ball = st.querySelector('.st-ball');
    let onScreen = false, busy = false, extras = false, loaded = false;

    const goLite = () => { lite = true; root.classList.add('lite'); [crowd, cheer].forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); v.style.display = 'none'; }); boyImg.src = A + 'boy-still.webp'; };
    const sync = () => {
        if (lite) return;
        const go = loaded && onScreen && !document.hidden && !root.classList.contains('show-intro');
        if (go) {
            if (!crowd.src) { crowd.src = `${A}${P}-crowd.mp4`; boyImg.src = A + 'boy.webp'; }
            if (crowd.paused) crowd.play().then(() => crowd.classList.add('on')).catch(() => {});
        } else if (!crowd.paused) crowd.pause();
    };
    if (lite) goLite();
    // the page itself comes first; the crowd starts moving once everything else has arrived
    const ready = () => setTimeout(() => { loaded = true; sync(); }, 300);
    if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
    new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.05 }).observe(st);
    document.addEventListener('visibilitychange', sync);
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });

    // the kick and the cheering are only fetched when someone is about to use them
    const loadExtras = () => {
        if (extras) return; extras = true;
        ['L', 'R'].forEach(s => { const i = new Image(); i.src = `${A}kick-${s}.webp`; if (i.decode) i.decode().catch(() => {}); });
        if (!lite) { cheer.preload = 'auto'; cheer.src = `${A}${P}-cheer.mp4`; }
    };
    st.addEventListener('pointerenter', loadExtras, { once: true });
    st.addEventListener('touchstart', loadExtras, { once: true, passive: true });
    st.addEventListener('focusin', loadExtras, { once: true });

    // safety net: if the page cannot keep up, drop to the still picture
    addEventListener('load', () => setTimeout(function watch() {
        if (lite) return;
        if (!onScreen || document.hidden || root.classList.contains('show-intro')) { setTimeout(watch, 2000); return; }
        let n = 0; const t0 = performance.now();
        requestAnimationFrame(function f(t) {
            n++;
            if (t - t0 < 2500) { requestAnimationFrame(f); return; }
            if (!document.hidden && onScreen && n / (t - t0) * 1000 < 24) goLite();
        });
    }, 3500));

    const wait = ms => new Promise(r => setTimeout(r, ms));
    async function shoot(btn) {
        if (busy) return;
        const mode = btn.dataset.mode, side = btn.dataset.side, goal = st.querySelector(`.goal[data-side="${side}"]`);
        const go = () => {
            if (window.setRegMode) setRegMode(mode);
            const reg = document.getElementById('registrations');
            if (reg) reg.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
        };
        if (reduce) { go(); return; }
        busy = true; loadExtras();
        if (phone) { boy.scrollIntoView({ behavior: 'smooth', block: 'center' }); await wait(550); }   // bring the kick into view
        // 20 frames in a 5 x 4 sheet
        kick.style.backgroundImage = `url(${A}kick-${side}.webp)`;
        const im = new Image(); im.src = `${A}kick-${side}.webp`;
        await Promise.race([im.decode ? im.decode().catch(() => {}) : 0, wait(900)]);
        boy.classList.add('kicking');
        const frames = Array.from({ length: 20 }, (_, i) => ({ backgroundPosition: `${(i % 5) * 25}% ${(i / 5 | 0) * 100 / 3}%`, easing: 'step-end' }));
        kick.animate(frames, { duration: 800, fill: 'forwards' });
        await wait(360);
        const b = ball.getBoundingClientRect(), g = goal.getBoundingClientRect();
        const dx = g.left + g.width / 2 - b.left - b.width / 2, dy = g.top + g.height * 0.5 - b.top - b.height / 2, spin = side === 'L' ? -1 : 1;
        const fly = ball.animate([
            { transform: 'none', easing: 'cubic-bezier(.2,.6,.6,1)' },
            { transform: `translate(${dx * 0.55}px, ${dy - b.height * 1.1}px) scale(.82) rotate(${spin * 380}deg)`, offset: 0.55, easing: 'cubic-bezier(.4,0,.8,.6)' },
            { transform: `translate(${dx}px, ${dy}px) scale(.62) rotate(${spin * 760}deg)` }
        ], { duration: 620, fill: 'forwards' });
        await wait(600);
        if (!lite && cheer.readyState >= 3) { cheer.currentTime = 0; cheer.play().catch(() => {}); st.classList.add('cheering'); }
        st.classList.add('scored'); goal.classList.add('hit');
        if (window.confetti && !lite) confetti({ particleCount: phone ? 40 : 80, spread: 75, startVelocity: 32, origin: { x: (g.left + g.width / 2) / innerWidth, y: Math.max(0, g.top + g.height * 0.4) / innerHeight }, disableForReducedMotion: true });
        await wait(1500);
        go();
        await wait(1400);
        st.classList.remove('scored', 'cheering'); goal.classList.remove('hit'); boy.classList.remove('kicking');
        fly.cancel(); kick.getAnimations().forEach(a => a.cancel()); cheer.pause(); busy = false;
    }
    st.querySelectorAll('.pick-btn').forEach(b => {
        const goal = st.querySelector(`.goal[data-side="${b.dataset.side}"]`);
        b.addEventListener('click', () => shoot(b));
        goal.addEventListener('click', () => shoot(b));          // the goal itself works too
        [b, goal].forEach(el => {                                 // pointing at one lights up both
            el.addEventListener('pointerenter', () => { goal.classList.add('aim'); b.classList.add('aim'); });
            el.addEventListener('pointerleave', () => { goal.classList.remove('aim'); b.classList.remove('aim'); });
        });
    });
})();
