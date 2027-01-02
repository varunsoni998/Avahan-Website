/**
 * AVAHAN 2027 · brick animations, shared by the website and both phone apps
 *  1. Page change: the old page breaks away along a stepped brick edge, a studded wall
 *     passes by, and the next page is under it.
 *  2. Home page: the next part climbs in through bricks while you scroll.
 *  3. Pictures build themselves on a studded board, brick by brick.
 *  4. The coloured dividers snap together one brick at a time.
 * This file sits in the head, so the wall is already there when a new page first shows.
 * The animations are always on.
 */
(function () {
    const root = document.documentElement, FLAG = 'avahan_wall';
    const reduce = false;   // the animations are always on (the committee's choice)
    const BrickFX = window.BrickFX = { off: reduce, change: (swap) => swap(), snap() { return false; }, build() {}, open() {} };
    if (reduce) { try { sessionStorage.removeItem(FLAG); } catch (e) {} return; }

    const WALLS = { red: ['#d7263d', '#d7263d', '#c62136', '#e03349'], blue: ['#2346c8', '#2346c8', '#1f3fb8', '#2a50d8'], yellow: ['#ffc82c', '#ffc82c', '#f5bd1e', '#ffd150'], cream: ['#f4ead6', '#efe3cb', '#f8f0df'], white: ['#fffdf6', '#fbf5e6', '#f4ecd8'] };
    const random = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
    const DPR = () => Math.min(1.5, window.devicePixelRatio || 1);
    const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

    /* A wall of studded bricks as one picture; c is the size of one stud */
    function wallOf(name, cols, rows, c) {
        const k = sheet(cols * c, rows * c), g = k.getContext('2d'), rnd = random(5), shades = WALLS[name], studs = {};
        const stud = col => {
            if (studs[col]) return studs[col];
            const s = studs[col] = sheet(c, c), q = s.getContext('2d'), x = c / 2, y = c * .49, R = c * .3;
            q.fillStyle = col; q.fillRect(0, 0, c, c);
            q.fillStyle = '#ffffff38'; q.fillRect(0, 0, c, c * .05); q.fillStyle = '#00000034'; q.fillRect(0, c * .93, c, c * .08);
            q.fillStyle = '#0000002c'; q.beginPath(); q.ellipse(x + c * .07, y + c * .1, R, R, 0, 0, 7); q.fill();
            q.fillStyle = col; q.beginPath(); q.arc(x, y, R, 0, 7); q.fill();
            const l = q.createLinearGradient(x - R, y - R, x + R, y + R); l.addColorStop(0, '#ffffff5c'); l.addColorStop(.5, '#ffffff00'); l.addColorStop(1, '#0000002e');
            q.fillStyle = l; q.beginPath(); q.arc(x, y, R, 0, 7); q.fill(); q.lineWidth = Math.max(1, c * .03); q.strokeStyle = '#00000020'; q.stroke();
            return s;
        };
        for (let r = 0; r < rows; r++) for (let x = -Math.floor(rnd() * 3); x < cols;) {
            const n = 1 + Math.floor(rnd() * 4), s = stud(shades[Math.floor(rnd() * shades.length)]);
            for (let i = 0; i < n; i++) g.drawImage(s, (x + i) * c, r * c);
            g.fillStyle = '#00000038'; g.fillRect((x + n) * c - c * .05, r * c, c * .05, c); x += n;
        }
        return k;
    }

    /* Loose bricks: the pictures that already float around the site */
    let loose = [];
    function loadLoose() {
        if (loose.length) return;
        ['red-0', 'yellow-1', 'blue-2', 'green-0', 'orange-1', 'purple-2', 'sky-0', 'white-1'].forEach(n => { const i = new Image(); i.src = `/assets/bricks/fly-${n}.webp`; loose.push(i); });
    }
    const usable = () => loose.filter(i => i.complete && i.naturalWidth);
    function fly(g, b, t, H, c, seen = 1) {   // one loose brick, t seconds after it popped off
        if (t < 0 || t > 1.7) return;
        const s = b.s * c;
        g.save(); g.translate(b.x + b.vx * t, b.y + b.vy * t + H * 1.2 * t * t); g.rotate(b.r + b.vr * t);
        g.globalAlpha = .16 * seen; g.fillStyle = '#000'; g.beginPath(); g.ellipse(s * .02, s * .07, s * .4, s * .27, 0, 0, 7); g.fill(); g.globalAlpha = seen;
        g.drawImage(b.im, -s / 2, -s / 2, s, s * b.im.naturalHeight / b.im.naturalWidth); g.restore();
    }
    const loosen = (n, W, H, rnd) => { const ims = usable(); return !ims.length ? [] : [...Array(n)].map((_, i) => ({ x: (i + .2 + rnd() * .6) / n * W, y: 0, at: .12 + rnd() * .6, vx: (rnd() - .5) * W * .34, vy: -(.5 + rnd() * .5) * H * .75, r: rnd() * 6, vr: (rnd() - .5) * 9, s: 1.3 + rnd() * 1.4, im: ims[Math.floor(rnd() * ims.length)] })); };

    /* =====================================================================
       THE LOGOS, built brick by brick on the wall: the shield of the committee's crest and
       the name of the fest take turns. One letter is one stud: w white, y yellow, n navy.
       ===================================================================== */
    const LOGOS = {
        crest: '..................nnn/.................nnwnn/................nnwwwnn/...............nnwwwwwnn/..............nnwwwwwwwnn/....nnnn.....nnwwwnnnwwwnn.....nnnn/....nwwnnnnnnnwwwnnnnnwwwnnnnnnnwwn/....nwwwwwnwwwwwnnnnnnnwwwwwnwwwwwn/....nwwnwwwwwwnnnnnnnnnnnwwwwwwnwwn/.nnnnwwnnnwwnnnnnnnnnnnnnnnwwnnnwwnnnn/nnwwwwwnnnnnnnnnnwnwnwnnnnnnnnnnwwwwwnn/nwwwwwwnnnnnnnnnnwwwwwnnnnnnnnnnwwwwwwn/nnnwwwwnnnnnnnnwnnnwnnnwnnnnnnnnwwwwnnn/..nwwwwwnnnnnnwwnnnwnnnwwnnnnnnwwwwwn/..nnwwnwwwnnnnwwnnwwwnnwwnnnnwwwnwwnn/...nnwwnwwwwwwwwwwwwwwwwwwwwwwwnwwnn/....nnwwnnwwwwwwwwwwwwwwwwwwwnnwwnn/....nnnnnnnnnwwwwwwwwwwwwwnnnnnnnnnn/...nnyyyynnnnnnnnnnnnnnnnnnnnnnyyyyn/...nyynnnnyyynnnyyynnyyynnyyynyynnnn/...nyynnnnynnynynnnynynnynnynnyyn/...nyynnnnynnynynnnynynnynnynnyynnn/...nnyyynnyyynnynnnynyyynnnynnnyyynn/....nnnyynynnnnynnnynynynnnynnnnnyyn/......nyynynnnnynnnynynnynnynnnnnyyn/...nnnnyynynnnnnyyynnynnynnynnnnnyyn/...nyyyynnnnnnnnnnnnnnnnnnnnnnyyyynn/...nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn/........nnnnwwwwwwwwwwwwwwwnnnn/......nnnwwwwwwwwwwwwwwwwwwwwwnnn/....nnnwwwwwwnnnnnnnnnnnnnwwwwwwnnn/..nnnwwwwwwnnnnnnnnnnnnnnnnnwwwwwwnnn/.nnwwwwwnnnwwnnnnnnnnnnnnnwwnnnwwwwwnn/.nwwwwnnn.nnwwnnnnnnnnnnnwwnn.nnnwwwwn/nnwwwnn....nnwwnnnnnnnnnwwnn....nnwwwnn/nwwnnn......nnwwnnnnnnnwwnn......nnnwwn/nnnn.........nnwwnnnnnwwnn.........nnnn/..............nnwwnnnwwnn/...............nnwwwwwnn/................nnwwwnn/.................nnwnn/..................nnn',
        name: '.nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn/nnyyynnyynyynnyyynnyynyynnyyynnyynnyyn/nyynyynyynyynyynyynyynyynyynyynyyynyyn/nyynyynyynyynyynyynyynyynyynyynyyynyyn/nyyyyynyynyynyyyyynyyyyynyyyyynyyyyyyn/nyynyynyynyynyynyynyynyynyynyynyynyyyn/nyynyynnyyynnyynyynyynyynyynyynyynyyyn/nyynyynnnynnnyynyynyynyynyynyynyynnyyn/nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn/......nnnnnnnnnnnnnnnnnnnnnnnnn/......nwwwwnnnwwwnnwwwwnnwwwwwn/......nnnnwwnwwnwwnnnnwwnnnnwwn/.......nnnwwnwwnwwnnnnwwnnnnwwn/......nnwwwnnwwnwwnnwwwnnnnwwnn/......nwwnnnnwwnwwnwwnnnnnnwwn/......nwwnnnnwwnwwnwwnnnnnwwnn/......nwwwwwnnwwwnnwwwwwnnwwn/......nnnnnnnnnnnnnnnnnnnnnnn'
    };
    const LOGO_MS = 660;   // from the first brick to the last
    class Logo {
        constructor(which, W, H, phone) {
            const art = LOGOS[which].split('/'), R = art.length, C = Math.max(...art.map(r => r.length)), rnd = random(3), studs = {};
            const s = this.s = Math.max(2, Math.floor(Math.min(W * (phone ? .94 : which === 'crest' ? .5 : .62) / C, H * .8 / R)));
            const SHADES = { w: ['#fffdf6', '#fbf5e6', '#f4ecd8'], y: ['#ffc82c', '#ffd150', '#f5bd1e'], n: ['#14224f', '#182858', '#111d45'] };
            this.x = Math.round((W - C * s) / 2); this.y = Math.round((H - R * s) / 2); this.bricks = [];
            const g = (this.cv = sheet(C * s, R * s)).getContext('2d');
            const stud = col => {
                if (studs[col]) return studs[col];
                const k = studs[col] = sheet(s, s), q = k.getContext('2d'), a = s / 2, b = s * .48, r = s * .3;
                q.fillStyle = col; q.fillRect(0, 0, s, s); q.fillStyle = '#ffffff50'; q.fillRect(0, 0, s, Math.max(1, s * .07)); q.fillStyle = '#00000038'; q.fillRect(0, s * .9, s, s * .1);
                q.fillStyle = '#00000030'; q.beginPath(); q.arc(a + s * .06, b + s * .09, r, 0, 7); q.fill(); q.fillStyle = col; q.beginPath(); q.arc(a, b, r, 0, 7); q.fill();
                const l = q.createLinearGradient(a - r, b - r, a + r, b + r); l.addColorStop(0, '#ffffff66'); l.addColorStop(.5, '#ffffff00'); l.addColorStop(1, '#00000030'); q.fillStyle = l; q.beginPath(); q.arc(a, b, r, 0, 7); q.fill();
                return k;
            };
            art.forEach((row, y) => {
                for (let x = 0; x < row.length;) {
                    const k = row[x]; if (k === '.') { x++; continue; }
                    let n = 1; const most = 1 + Math.floor(rnd() * 4); while (n < most && row[x + n] === k) n++;
                    const t = stud(SHADES[k][Math.floor(rnd() * 3)]); for (let i = 0; i < n; i++) g.drawImage(t, (x + i) * s, y * s);
                    g.fillStyle = '#00000038'; g.fillRect((x + n) * s - Math.max(1, s * .05), y * s, Math.max(1, s * .05), s);
                    this.bricks.push({ x: x * s, y: y * s, w: n * s, at: (k === 'n' ? 0 : .07) + (R - y) / R * .33 + rnd() * .1 }); x += n;
                }
            });
        }
        draw(g, ms) {   // ms since the first brick
            const s = this.s, t = ms / 1000;
            g.fillStyle = '#00000030'; this.bricks.forEach(b => { if (t >= b.at + .16) g.fillRect(this.x + b.x + s * .25, this.y + b.y + s * .35, b.w, s); });
            this.bricks.forEach(b => {
                const k = Math.min(1, (t - b.at) / .16); if (k <= 0) return;
                const X = this.x + b.x, Y = this.y + b.y;
                if (k === 1) { g.drawImage(this.cv, b.x, b.y, b.w, s, X, Y, b.w, s); return; }
                const z = 1 + (1 - k) * (1 - k) * 1.3, w = b.w * z, h = s * z, x = X + (b.w - w) / 2, y = Y + (s - h) / 2;
                g.globalAlpha = Math.min(1, k * 2.5); g.fillStyle = '#00000040'; g.fillRect(x + s * (1 - k) * .8, y + s * (1 - k) * 1.2, w, h);
                g.drawImage(this.cv, b.x, b.y, b.w, s, x, y - (1 - k) * s * 1.5, w, h); g.globalAlpha = 1;
            });
        }
    }
    let turn = 0;
    const nextLogo = () => { try { turn = +localStorage.getItem('avahan_logo') || 0; localStorage.setItem('avahan_logo', turn + 1); } catch (e) { turn++; } return turn % 2 ? 'name' : 'crest'; };

    /* =====================================================================
       1. THE WALL THAT PASSES BY
       ===================================================================== */
    const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, REACH = 6;
    class Wall {
        constructor(colour, host, box) {   // box: where on the screen, in css pixels; the whole screen when left out
            const d = this.d = DPR(), w = box ? box.width : root.clientWidth || innerWidth, h = box ? box.height : innerHeight; this.w = w; this.h = h;
            const cv = this.cv = sheet(w * d, h * d); cv.className = 'brick-wall'; cv.setAttribute('aria-hidden', 'true');
            cv.style.cssText = `position:fixed;left:${box ? box.left : 0}px;top:${box ? box.top : 0}px;width:${w}px;height:${h}px;z-index:${box ? 4 : 400};pointer-events:auto`;
            const W = this.W = cv.width, H = this.H = cv.height, c = this.c = Math.round(W / (w < 700 ? 13 : 30)), cols = this.cols = Math.ceil(W / c), rows = this.rows = Math.ceil(H / c) + 1, rnd = this.rnd = random(7);
            this.g = cv.getContext('2d'); this.wall = wallOf(colour, cols, rows, c); this.edge = wallOf('white', cols, 8, c);
            const line = (a, b, e) => [...Array(cols)].map((_, i) => Math.round(2.1 * Math.sin(i / cols * 6.3 * a + b) + 1.3 * Math.sin(i / cols * 6.3 * e + b * 2.1) + (rnd() - .5) * 2.2));
            this.A = line(1.1, .6, 3.3); this.B = line(1.6, 2.4, 2.7);
            this.ta = [...Array(cols)].map((_, i) => Math.max(1, 1 + Math.round(1.2 + 1.3 * Math.sin(i * .55 + 1) + rnd())));
            this.tb = [...Array(cols)].map((_, i) => Math.max(1, 1 + Math.round(1.1 + 1.3 * Math.sin(i * .5 + 3) + rnd())));
            (host || document.body || root).appendChild(cv);
        }
        front(p, i, L) { return H0(this, p) + Math.round(L[i] * Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, p))) * 1.6)); }
        bits(n) { return loosen(n, this.W, this.H, this.rnd); }
        loose(bits, p, sec, L) { bits.forEach(b => { if (p < b.at) return; if (!b.y) b.y = this.H - this.front(b.at, Math.min(this.cols - 1, Math.floor(b.x / this.c)), L) * this.c || 1; fly(this.g, b, (p - b.at) * sec, this.H, this.c, this.fade); }); }
        full() { this.g.drawImage(this.wall, 0, 0); if (this.logo) this.logo.draw(this.g, this.built); }
        carry(which, ms) { this.logo = new Logo(which, this.W, this.H, this.w < 700); this.which = which; this.built = ms || 0; }
        finish() {   // the wall stands: keep building until the last brick is on, with a moment to look at it
            return new Promise(done => {
                let was = 0;
                const step = t => {
                    if (!this.cv.isConnected) return done();
                    this.built += was ? Math.min(34, t - was) : 0; was = t;
                    if (this.built <= LOGO_MS + 40) this.full();
                    if (this.built < LOGO_MS + 320) { requestAnimationFrame(step); return; }
                    this.logo.draw(this.wall.getContext('2d'), 9999); this.logo = null; this.full(); done();   // now it is part of the wall, and leaves with it
                };
                requestAnimationFrame(step);
            });
        }
        cover(p, sec, bits) {
            const { g, W, H, c, cols, A, ta } = this; g.clearRect(0, 0, W, H);
            const top = i => H - this.front(p, i, A) * c;
            g.fillStyle = '#0000003d'; for (let i = 0; i < cols; i++) g.fillRect(i * c - c * .28, top(i) - c * .42, c * 1.1, H);
            for (let i = 0; i < cols; i++) {
                const t = top(i), y = Math.max(0, t + ta[i] * c);
                if (y < H) g.drawImage(this.wall, i * c, y, c, H - y, i * c, y, c, H - y);
                for (let k = 0; k < ta[i]; k++) { const yy = t + k * c; if (yy > -c && yy < H) g.drawImage(this.edge, i * c, (((Math.round(yy / c) % 8) + 8) % 8) * c, c, c, i * c, yy, c, c); }
            }
            g.globalAlpha = 1; if (this.logo && p > .5) { this.built = (p - .5) * sec * 1000; this.logo.draw(g, this.built); } this.fade = Math.min(1, (1 - p) * 3.2); this.loose(bits, p, sec, A); this.fade = 1;   // gone by the time the next page takes over
        }
        reveal(p, sec, bits) {
            const { g, W, H, c, cols, B, tb } = this; g.clearRect(0, 0, W, H);
            if (p < 1) {
                const bot = i => H - this.front(p, i, B) * c;
                for (let i = 0; i < cols; i++) {
                    const y = bot(i); g.fillStyle = '#0000003d'; g.fillRect(i * c, y, c, c * .42);
                    if (y > 0) g.drawImage(this.wall, i * c, 0, c, Math.min(H, y), i * c, 0, c, Math.min(H, y));
                    for (let k = 1; k <= tb[i]; k++) { const yy = y - k * c; if (yy > -c && yy < H) g.drawImage(this.edge, i * c, (((Math.round(yy / c) % 8) + 8) % 8) * c, c, c, i * c, yy, c, c); }
                }
            }
            this.loose(bits, p, sec, B);
        }
        play(kind, ms, n) {   // resolves when the wall stands, or when it is out of the way
            const bits = this.bits(n), sec = ms / 1000;
            return new Promise(done => {
                let was = 0, run = 0, told = false;
                const last = kind === 'reveal' && bits.length ? 1 + .9 / sec : 1;
                const step = t => {
                    if (!this.cv.isConnected) return done();
                    run += was ? Math.min(34, t - was) : 0; was = t; const p = Math.min(last, run / ms);   // a busy moment slows the wall, it never makes it skip
                    this[kind](p, sec, bits);
                    if (p >= 1 && !told) { told = true; if (kind === 'reveal') this.cv.style.pointerEvents = 'none'; done(); }
                    if (p < last) requestAnimationFrame(step); else if (kind === 'reveal') this.cv.remove(); else this.full();
                };
                requestAnimationFrame(step);
                setTimeout(() => { if (!told) { told = true; if (kind === 'reveal') this.cv.remove(); done(); } }, ms * 3 + 1500);   // a tab in the background draws nothing
            });
        }
    }
    function H0(w, p) { return Math.round((w.rows + REACH + 3) * ease(Math.min(1, Math.max(0, p))) - 3); }

    /* Inside an app: the wall comes up, the screen changes behind it, the wall goes on */
    let busy = null, todo = null;
    BrickFX.change = (swap, colour, box, ms) => {
        if (todo) { todo = swap; return; }   // another tap while the wall comes up: the last one counts
        if (busy || document.hidden) { swap(); return; }
        todo = swap; loadLoose();
        const w = busy = new Wall(colour || 'blue', document.body, box), t = ms || 250;
        w.play('cover', t, 0).then(() => {
            w.full(); const now = todo; todo = null;
            try { now(); } finally { requestAnimationFrame(() => w.play('reveal', t, 5).then(() => { busy = null; })); setTimeout(() => { busy = null; w.cv.style.pointerEvents = 'none'; }, t + 900); }
        });
    };
    BrickFX.open = (colour, ms) => { const w = new Wall(colour, document.body); w.carry(nextLogo()); w.full(); return w.finish().then(() => w.play('reveal', ms || 450, 8)); };

    /* On the website: from one page to the next */
    const PAGES = ['index', 'intra', 'inter', 'faculty', 'winners', 'committee'];
    const pageOf = path => { const m = path.match(/^\/(?:([a-z]+)(?:\.html)?)?$/); return !m ? '' : PAGES.includes(m[1] || 'index') ? m[1] || 'index' : ''; };
    const here = pageOf(location.pathname);
    if (here) {
        let leaving = false, cover = null;
        BrickFX.go = url => {
            const u = new URL(url, document.baseURI), to = pageOf(u.pathname);
            if (leaving) return;
            if (!to || document.hidden) { location.href = url; return; }
            leaving = true;
            const colour = to === 'intra' || to === 'faculty' ? 'red' : 'blue';
            const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.href; document.head.appendChild(l);
            const c = cover = new Wall(colour); c.carry(nextLogo());
            cover.play('cover', 560, innerWidth < 700 ? 9 : 16).then(() => {
                // the size goes along: the next page has no scrollbar yet, and a wall of another size would jump sideways
                const tell = () => { if (cover !== c) return; try { sessionStorage.setItem(FLAG, [colour, c.w, c.h, innerWidth, innerHeight, c.which, Math.round(c.built), Date.now()].join()); } catch (e) {} };
                tell(); addEventListener('pagehide', tell, { once: true }); c.finish();   // this page goes on building while the next one loads, and the next one carries on from the same brick
                location.href = u.href;
                setTimeout(clear, 8000);   // the next page did not come: give this one back
            });
        };
        const clear = () => { if (cover) cover.cv.remove(); cover = null; leaving = false; try { sessionStorage.removeItem(FLAG); } catch (e) {} };
        addEventListener('pageshow', e => { if (e.persisted) { clear(); try { sessionStorage.removeItem(FLAG); } catch (x) {} } });   // "back" returns to a page that was left behind a wall
        document.addEventListener('click', e => {
            const a = e.target.closest && e.target.closest('a[href]');
            if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
            const u = new URL(a.href, document.baseURI), to = u.origin === location.origin && pageOf(u.pathname);
            if (!to || to === here) return;
            e.preventDefault(); BrickFX.go(u.href);
        });

        // arriving: the wall is drawn before the page shows, and lifts once the page is built
        let colour = '';
        try { colour = sessionStorage.getItem(FLAG) || ''; sessionStorage.removeItem(FLAG); } catch (e) {}
        const sent = colour.split(','); colour = sent[0];
        if (WALLS[colour] && !root.classList.contains('show-intro')) {
            loadLoose();
            const same = +sent[3] === innerWidth && +sent[4] === innerHeight, w = new Wall(colour, root, same ? { left: 0, top: 0, width: +sent[1], height: +sent[2] } : null); w.carry(LOGOS[sent[5]] ? sent[5] : 'crest', (+sent[6] || 0) + Math.min(800, Math.max(0, Date.now() - sent[7] || 0))); w.full();   // the old page went on building until this moment
            w.cv.style.zIndex = 400;
            root.classList.add('walled');
            let gone = false; const logoUp = w.finish();
            const lift = () => { if (gone) return; gone = true; 
                // wait until the page has finished building itself, so the wall lifts smoothly
                let calm = 0, was = performance.now(); const from = was;
                const look = t => { calm = t - was < 26 ? calm + 1 : 0; was = t; if (calm >= 4 || t - from > 700) logoUp.then(() => w.play('reveal', 560, innerWidth < 700 ? 9 : 16).then(() => root.classList.remove('walled'))); else requestAnimationFrame(look); };
                requestAnimationFrame(look);
            };
            if (document.readyState !== 'loading') lift(); else document.addEventListener('DOMContentLoaded', lift);
            setTimeout(lift, 1800);   // a slow connection never keeps people behind the wall
        }
    }

    /* =====================================================================
       2. THE NEXT PART CLIMBS IN WHILE YOU SCROLL (home page)
       ===================================================================== */
    function setupTears() {
        const parts = [['.faculty-strip', 'yellow'], ['#about', 'cream'], ['#trivia', 'yellow']].map(([s, colour]) => ({ el: document.querySelector('body > ' + s), colour })).filter(t => t.el && t.el.previousElementSibling);
        if (!parts.length) return;
        const big = innerWidth >= 900 && matchMedia('(pointer: fine)').matches, air = sheet(1, 1), ag = air.getContext('2d');
        air.setAttribute('aria-hidden', 'true'); air.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:25;pointer-events:none;display:none'; document.body.appendChild(air);
        let bits = [], running = false, W = 0, VH = 0, d = 1, c = 0;
        const fall = () => {
            ag.clearRect(0, 0, air.width, air.height); const now = performance.now();
            bits = bits.filter(b => now - b.t0 < 1700); bits.forEach(b => fly(ag, b, (now - b.t0) / 1000, air.height, c));
            if (bits.length) requestAnimationFrame(fall); else { running = false; air.style.display = 'none'; }
        };
        parts.forEach((t, j) => {
            t.up = t.el.previousElementSibling;   // the part above
            t.box = document.createElement('div'); t.box.setAttribute('aria-hidden', 'true'); t.box.style.cssText = 'position:relative;height:0;z-index:7;pointer-events:none';
            t.cv = sheet(1, 1); t.cv.style.cssText = 'position:absolute;left:0;bottom:0;width:100%;display:none'; t.box.appendChild(t.cv); t.el.before(t.box); t.j = j; if (t.colour === 'yellow') t.el.style.backgroundColor = '#ffc82c';   // already yellow under its bricks
        });
        function size() {
            const w = root.clientWidth; if (w === W && Math.abs(innerHeight - VH) < 160) return;   // a phone's address bar coming and going is not a new size
            W = w; VH = innerHeight; d = DPR(); c = Math.round(w * d / (w < 700 ? 15 : 40));
            air.width = w * d; air.height = VH * d;
            const cols = Math.ceil(w * d / c), white = wallOf('white', cols, 12, c);
            parts.forEach(t => {
                const rnd = random(11 + t.j * 7);
                t.cols = cols; t.white = white; t.wall = null; t.key = ''; t.cv.width = w * d; t.cv.height = 12 * c;
                t.h = [...Array(cols)].map((_, i) => 3.2 + 2 * Math.sin(i / cols * 7 + t.j * 2) + 1.3 * Math.sin(i / cols * 20 + t.j) + rnd() * 1.8);
                t.th = [...Array(cols)].map(() => 1 + Math.floor(rnd() * 2.3)); t.pop = [...Array(w < 700 ? 5 : 8)].map((_, i, a) => ({ x: (i + rnd()) / a.length, at: .14 + rnd() * .5, done: false }));
            });
        }
        function paint() {
            asked = false; size(); const sy = scrollY;
            parts.forEach(t => {
                const y = t.box.getBoundingClientRect().top, p = (VH - y) / VH, on = p > 0 && p < 1.25;
                if (!on) { if (t.on) { t.on = false; t.cv.style.display = 'none'; t.up.style.transform = t.up.style.clipPath = ''; } if (p <= 0) t.pop.forEach(b => { b.done = false; }); return; }
                if (!t.on) { t.on = true; t.cv.style.display = 'block'; loadLoose(); if (!t.wall) t.wall = wallOf(t.colour, t.cols, 12, c); }
                if (big) { const lag = Math.round(Math.min(Math.max(0, sy * 1.5), (VH - y)) * .4); t.up.style.transform = `translateY(${lag}px)`; t.up.style.clipPath = `inset(-60px -60px ${lag}px -60px)`; }   // the part above stays behind a little
                const amp = Math.min(1, sy / (VH * .3)) * Math.min(1, p * 3.2) * Math.min(1, Math.max(0, (1.02 - p) * 2.6)), hs = t.h.map(h => amp < .06 ? 0 : Math.max(1, Math.round(h * amp))), key = hs.join();
                if (key !== t.key) {   // the bricks only change when one clicks on or off
                    t.key = key; const g = t.cv.getContext('2d'), H = t.cv.height; g.clearRect(0, 0, t.cv.width, H);
                    g.fillStyle = '#00000040'; hs.forEach((n, i) => { if (n) g.fillRect(i * c - c * .25, H - (n + t.th[i]) * c - c * .35, c * 1.1, H); });
                    hs.forEach((n, i) => { if (!n) return; for (let k = 1; k <= n + t.th[i]; k++) g.drawImage(k > n ? t.white : t.wall, i * c, (12 - k) * c, c, c, i * c, H - k * c, c, c); });
                }
                const ims = usable();
                if (ims.length && sy > VH * .08) t.pop.forEach(b => {
                    if (b.done || p < b.at) return; b.done = true; if (p > b.at + .35) return;
                    const i = Math.min(t.cols - 1, Math.floor(b.x * t.cols));
                    bits.push({ x: b.x * W * d, y: y * d - (hs[i] + 1) * c, vx: (Math.random() - .5) * W * d * .3, vy: -(.45 + Math.random() * .45) * VH * d * .8, r: Math.random() * 6, vr: (Math.random() - .5) * 8, s: 1.2 + Math.random() * 1.3, im: ims[Math.floor(Math.random() * ims.length)], t0: performance.now() });
                    if (!running) { running = true; air.style.display = 'block'; requestAnimationFrame(fall); }
                });
            });
        }
        let asked = false; const ask = () => { if (!asked) { asked = true; requestAnimationFrame(paint); } };
        addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();
    }

    /* =====================================================================
       3. PICTURES BUILD THEMSELVES
       ===================================================================== */
    const built = new Set(), back = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
    function buildPicture(img, name) {
        const key = (name || '') + img.src;
        if (built.has(key) || img._brick || !img.offsetWidth) return;
        img._brick = true;
        const box = img.parentElement, d = DPR(), w = img.offsetWidth, h = img.offsetHeight, cs = getComputedStyle(img);
        if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
        const cv = sheet(w * d, h * d), g = cv.getContext('2d'), C = Math.max(6, Math.round(w / (w < 420 ? 20 : 28))), cw = cv.width / C, R = Math.max(3, Math.round(cv.height / cw)), ch = cv.height / R;
        cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = `position:absolute;left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${w}px;height:${h}px;pointer-events:none;border-radius:${cs.borderRadius}`;
        const board = sheet(cv.width, cv.height), q = board.getContext('2d'); q.fillStyle = '#e9dcc0'; q.fillRect(0, 0, cv.width, cv.height);
        for (let a = 0; a < C; a++) for (let b = 0; b < R; b++) { q.fillStyle = '#00000016'; q.beginPath(); q.arc((a + .54) * cw, (b + .57) * ch, cw * .3, 0, 7); q.fill(); q.fillStyle = '#f2e7cf'; q.beginPath(); q.arc((a + .5) * cw, (b + .5) * ch, cw * .3, 0, 7); q.fill(); }
        g.drawImage(board, 0, 0); img.after(cv);
        const late = [...Array(C * R)].map((_, i) => (R - 1 - Math.floor(i / C)) / R * .7 + Math.random() * .2);
        const io = new IntersectionObserver(es => {
            if (!es[es.length - 1].isIntersecting) return; io.disconnect(); built.add(key);
            const ready = img.complete && img.naturalWidth ? Promise.resolve() : new Promise((ok, no) => { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', no, { once: true }); setTimeout(no, 4000); });
            ready.then(() => {
                // the same cut of the picture that the page shows
                const nw = img.naturalWidth, nh = img.naturalHeight, s = Math.max(cv.width / nw, cv.height / nh), pos = cs.objectPosition.split(' ').map(v => parseFloat(v) / 100), pic = sheet(cv.width, cv.height);
                if (cs.objectFit !== 'cover') throw 0;
                pic.getContext('2d').drawImage(img, (cv.width - nw * s) * (isNaN(pos[0]) ? .5 : pos[0]), (cv.height - nh * s) * (isNaN(pos[1]) ? .5 : pos[1]), nw * s, nh * s);
                let t0 = 0;
                const step = t => {
                    if (!cv.isConnected) return; if (!t0) t0 = t; const e = (t - t0) / 1000;
                    if (e > 1.35) { cv.remove(); return; }
                    g.globalAlpha = 1; g.drawImage(board, 0, 0); const fresh = Math.max(0, 1 - Math.max(0, e - .95) / .38);
                    for (let i = C * R - 1; i >= 0; i--) {
                        const k = (e - late[i]) / .28; if (k <= 0) continue;
                        const a = i % C, b = Math.floor(i / C), X = a * cw, Y = b * ch, y = k >= 1 ? Y : Y - (1 - back(k)) * ch * 3.5;
                        g.globalAlpha = Math.min(1, k * 3); g.drawImage(pic, X, Y, cw, ch, X, y, cw + .6, ch + .6);
                        if (fresh > 0) { g.globalAlpha *= fresh; g.strokeStyle = '#0000002e'; g.lineWidth = 1; g.strokeRect(X, y, cw, ch); g.fillStyle = '#ffffff30'; g.beginPath(); g.arc(X + cw * .47, y + ch * .46, cw * .29, 0, 7); g.fill(); }
                    }
                    requestAnimationFrame(step);
                };
                requestAnimationFrame(step); setTimeout(() => cv.remove(), 2500);
            }).catch(() => cv.remove());
        }, { rootMargin: '0px 0px -14% 0px' });
        io.observe(box);
    }
    BrickFX.build = buildPicture;
    function setupPictures() {
        const sets = [['#about', '.about-pic:not(.crest) img'], ['#champions', '.win-photo'], ['#news', '.news-media img']].map(([s, i]) => [document.querySelector(s), i]).filter(x => x[0]);
        sets.forEach(([part, sel]) => {
            const scan = () => part.querySelectorAll(sel).forEach(i => buildPicture(i, part.id));
            // the board goes on shortly before the part comes into view
            new IntersectionObserver((es, io) => { if (!es[es.length - 1].isIntersecting) return; io.disconnect(); scan(); let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 0); }).observe(part, { childList: true, subtree: true }); }, { rootMargin: '500px 0px' }).observe(part);
        });
    }

    /* =====================================================================
       4. DIVIDERS SNAP TOGETHER (called by js/bricks.js when one comes into view)
       ===================================================================== */
    const strip = new Image();
    BrickFX.snap = row => {
        const w = row.offsetWidth, h = row.offsetHeight; if (w < 60) return false;
        row.style.transition = 'none'; row.style.visibility = 'hidden'; row.classList.add('built');
        const end = () => { row.style.visibility = ''; }, run = () => {
            const d = DPR(), up = 110, cv = sheet(w * d, (h + up) * d), g = cv.getContext('2d'), sw = strip.naturalWidth * 34 / strip.naturalHeight, off = parseFloat(row.style.backgroundPosition) || 0;
            cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = `position:absolute;left:-10px;bottom:0;width:${w}px;height:${h + up}px;z-index:6;pointer-events:none`; row.after(cv); g.scale(d, d);
            const pic = sheet(w * d, h * d), q = pic.getContext('2d'); q.scale(d, d); q.fillStyle = '#16130e'; q.fillRect(0, 0, w, h);
            for (let x = ((off % sw) - sw) % sw; x < w; x += sw) q.drawImage(strip, x, 2, sw, 34);
            const bw = innerWidth < 700 ? 52 : 68, n = Math.ceil(w / bw), late = [...Array(n)].map((_, i) => i / n * .55 + Math.random() * .1); let t0 = 0;
            const step = t => {
                if (!t0) t0 = t; const e = (t - t0) / 1000; g.clearRect(0, 0, w, h + up);
                if (e > 1) { end(); cv.remove(); return; }
                for (let i = 0; i < n; i++) { const k = (e - late[i]) / .3; if (k <= 0) continue; g.globalAlpha = Math.min(1, k * 4); const bx = Math.min(bw, w - i * bw); g.drawImage(pic, i * bw * d, 0, bx * d, h * d, i * bw, up - (k >= 1 ? 0 : (1 - back(k)) * up), bx, h); }
                requestAnimationFrame(step);
            };
            requestAnimationFrame(step); setTimeout(() => { end(); cv.remove(); }, 2200);
        };
        if (strip.complete && strip.naturalWidth) run(); else { strip.onload = run; strip.onerror = end; setTimeout(end, 2500); strip.src = '/assets/bricks/strip.webp'; }
        return true;
    };

    addEventListener('load', () => setTimeout(loadLoose, 1200));
    if (here) document.addEventListener('DOMContentLoaded', () => { strip.src = '/assets/bricks/strip.webp'; if (here === 'index') { setupTears(); setupPictures(); } });
})();
