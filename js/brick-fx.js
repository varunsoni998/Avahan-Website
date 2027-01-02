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

    /* =====================================================================
       THE LOGOS, built brick by brick on the wall: the shield of the committee's crest and
       the name of the fest take turns. One letter is one stud: w white, y yellow, n navy.
       ===================================================================== */
    const LOGOS = {
        crest: '..................nnn/.................nnwnn/................nnwwwnn/...............nnwwwwwnn/..............nnwwwwwwwnn/....nnnn.....nnwwwnnnwwwnn.....nnnn/....nwwnnnnnnnwwwnnnnnwwwnnnnnnnwwn/....nwwwwwnwwwwwnnnnnnnwwwwwnwwwwwn/....nwwnwwwwwwnnnnnnnnnnnwwwwwwnwwn/.nnnnwwnnnwwnnnnnnnnnnnnnnnwwnnnwwnnnn/nnwwwwwnnnnnnnnnnwnwnwnnnnnnnnnnwwwwwnn/nwwwwwwnnnnnnnnnnwwwwwnnnnnnnnnnwwwwwwn/nnnwwwwnnnnnnnnwnnnwnnnwnnnnnnnnwwwwnnn/..nwwwwwnnnnnnwwnnnwnnnwwnnnnnnwwwwwn/..nnwwnwwwnnnnwwnnwwwnnwwnnnnwwwnwwnn/...nnwwnwwwwwwwwwwwwwwwwwwwwwwwnwwnn/....nnwwnnwwwwwwwwwwwwwwwwwwwnnwwnn/....nnnnnnnnnwwwwwwwwwwwwwnnnnnnnnnn/...nnyyyynnnnnnnnnnnnnnnnnnnnnnyyyyn/...nyynnnnyyynnnyyynnyyynnyyynyynnnn/...nyynnnnynnynynnnynynnynnynnyyn/...nyynnnnynnynynnnynynnynnynnyynnn/...nnyyynnyyynnynnnynyyynnnynnnyyynn/....nnnyynynnnnynnnynynynnnynnnnnyyn/......nyynynnnnynnnynynnynnynnnnnyyn/...nnnnyynynnnnnyyynnynnynnynnnnnyyn/...nyyyynnnnnnnnnnnnnnnnnnnnnnyyyynn/...nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn/........nnnnwwwwwwwwwwwwwwwnnnn/......nnnwwwwwwwwwwwwwwwwwwwwwnnn/....nnnwwwwwwnnnnnnnnnnnnnwwwwwwnnn/..nnnwwwwwwnnnnnnnnnnnnnnnnnwwwwwwnnn/.nnwwwwwnnnwwnnnnnnnnnnnnnwwnnnwwwwwnn/.nwwwwnnn.nnwwnnnnnnnnnnnwwnn.nnnwwwwn/nnwwwnn....nnwwnnnnnnnnnwwnn....nnwwwnn/nwwnnn......nnwwnnnnnnnwwnn......nnnwwn/nnnn.........nnwwnnnnnwwnn.........nnnn/..............nnwwnnnwwnn/...............nnwwwwwnn/................nnwwwnn/.................nnwnn/..................nnn',
        name: '.nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn/nnyyynnyynyynnyyynnyynyynnyyynnyynnyyn/nyynyynyynyynyynyynyynyynyynyynyyynyyn/nyynyynyynyynyynyynyynyynyynyynyyynyyn/nyyyyynyynyynyyyyynyyyyynyyyyynyyyyyyn/nyynyynyynyynyynyynyynyynyynyynyynyyyn/nyynyynnyyynnyynyynyynyynyynyynyynyyyn/nyynyynnnynnnyynyynyynyynyynyynyynnyyn/nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn/......nnnnnnnnnnnnnnnnnnnnnnnnn/......nwwwwnnnwwwnnwwwwnnwwwwwn/......nnnnwwnwwnwwnnnnwwnnnnwwn/.......nnnwwnwwnwwnnnnwwnnnnwwn/......nnwwwnnwwnwwnnwwwnnnnwwnn/......nwwnnnnwwnwwnwwnnnnnnwwn/......nwwnnnnwwnwwnwwnnnnnwwnn/......nwwwwwnnwwwnnwwwwwnnwwn/......nnnnnnnnnnnnnnnnnnnnnnn'
    };
    let turn = 0;
    const nextLogo = () => { try { turn = +localStorage.getItem('avahan_logo') || 0; localStorage.setItem('avahan_logo', turn + 1); } catch (e) { turn++; } return turn % 2 ? 'name' : 'crest'; };

    /* =====================================================================
       1. THE WALL THAT PASSES BY
       Everything is drawn once and then only moved by the browser's own animations, which
       run on the graphics chip: they stay smooth even while the next page is being loaded.
       ===================================================================== */
    const TEETH = 7, GLIDE = 'cubic-bezier(.62,.02,.34,1)', later = ms => new Promise(r => setTimeout(r, ms));
    const place = (el, x, y, w, h) => { el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;max-width:none;pointer-events:none`; return el; };
    const ended = (a, ms) => Promise.race([a.finished.catch(() => {}), later(ms + 400)]);   // a tab in the background does not animate
    class Logo {
        constructor(which, w, h, d) {   // the size of the screen in css pixels, and how many real pixels go in one
            const art = LOGOS[which].split('/'), R = this.R = art.length, C = Math.max(...art.map(r => r.length)), rnd = random(3), studs = {}, phone = w < 700;
            const s = this.s = Math.max(2, Math.floor(d * Math.min(w * (phone ? .94 : which === 'crest' ? .5 : .62) / C, h * .8 / R)));
            this.d = d; this.W = C * s; this.x = Math.round((w * d - C * s) / 2); this.y = Math.round((h * d - R * s) / 2);
            const SHADES = { w: ['#fffdf6', '#fbf5e6', '#f4ecd8'], y: ['#ffc82c', '#ffd150', '#f5bd1e'], n: ['#14224f', '#182858', '#111d45'] };
            const stud = col => {
                if (studs[col]) return studs[col];
                const k = studs[col] = sheet(s, s), q = k.getContext('2d'), a = s / 2, b = s * .48, r = s * .3;
                q.fillStyle = col; q.fillRect(0, 0, s, s); q.fillStyle = '#ffffff50'; q.fillRect(0, 0, s, Math.max(1, s * .07)); q.fillStyle = '#00000038'; q.fillRect(0, s * .9, s, s * .1);
                q.fillStyle = '#00000030'; q.beginPath(); q.arc(a + s * .06, b + s * .09, r, 0, 7); q.fill(); q.fillStyle = col; q.beginPath(); q.arc(a, b, r, 0, 7); q.fill();
                const l = q.createLinearGradient(a - r, b - r, a + r, b + r); l.addColorStop(0, '#ffffff66'); l.addColorStop(.5, '#ffffff00'); l.addColorStop(1, '#00000030'); q.fillStyle = l; q.beginPath(); q.arc(a, b, r, 0, 7); q.fill();
                return k;
            };
            this.bricks = [];
            art.forEach((row, y) => {
                for (let x = 0; x < row.length;) {
                    const k = row[x]; if (k === '.') { x++; continue; }
                    let n = 1; const most = 1 + Math.floor(rnd() * 4); while (n < most && row[x + n] === k) n++;
                    this.bricks.push({ x, y, n, t: stud(SHADES[k][Math.floor(rnd() * 3)]), g: Math.floor(rnd() * 3) }); x += n;
                }
            });
        }
        paint(g, list, ox, oy) {
            const s = this.s, e = Math.max(1, Math.round(s * .05));
            g.fillStyle = '#00000038';
            list.forEach(b => { for (let i = 0; i < b.n; i++) g.drawImage(b.t, ox + (b.x + i) * s, oy + b.y * s); g.fillRect(ox + (b.x + b.n) * s - e, oy + b.y * s, e, s); });
        }
        shadow(g, ox, oy) { const s = this.s; g.fillStyle = '#00000034'; g.beginPath(); this.bricks.forEach(b => g.rect(Math.round(ox + b.x * s + s * .25), Math.round(oy + b.y * s + s * .35), b.n * s, s)); g.fill(); }
        bake(g, oy) { this.shadow(g, this.x, oy + this.y); this.paint(g, this.bricks, this.x, oy + this.y); }   // all at once, as part of the wall
        build(host, top, wait) {   // brick by brick: a few handfuls of bricks per row, the bottom rows first
            const { s, d, R, W } = this, per = Math.ceil(R / 14), bands = Math.ceil(R / per), sh = sheet(W + s, (R + 1) * s);
            this.shadow(sh.getContext('2d'), 0, 0); host.appendChild(place(sh, this.x / d, top + this.y / d, sh.width / d, sh.height / d));
            sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: wait + 120, fill: 'both' });
            for (let b = 0; b < bands; b++) for (let k = 0; k < 3; k++) {
                const list = this.bricks.filter(r => Math.floor(r.y / per) === b && r.g === k); if (!list.length) continue;
                const cv = sheet(W, per * s); this.paint(cv.getContext('2d'), list, 0, -b * per * s);
                host.appendChild(place(cv, this.x / d, top + (this.y + b * per * s) / d, cv.width / d, cv.height / d));
                cv.animate([{ opacity: 0, transform: `translateY(${-s / d * 5}px)` }, { opacity: 1, offset: .45 }, { opacity: 1, transform: 'none' }], { duration: 200, delay: wait + (bands - 1 - b) / bands * 330 + k * 36, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'both' });
            }
            return wait + 330 + 72 + 200;   // when the last brick is on
        }
    }
    class Wall {
        constructor(colour, host, box) {   // box: where on the screen, in css pixels; the whole screen when left out
            const d = this.d = DPR(), w = this.w = box ? box.width : root.clientWidth || innerWidth, h = this.h = box ? box.height : innerHeight;
            const k = Math.round(w * d / (w < 700 ? 13 : 30)), c = this.c = k / d, cols = Math.ceil(w / c), rows = this.rows = Math.ceil(h / c), all = rows + TEETH * 2, rnd = random(7);
            const line = (a, b, e) => [...Array(cols)].map((_, i) => Math.max(1, Math.min(TEETH - 1, Math.round(3.4 + 1.9 * Math.sin(i / cols * 6.3 * a + b) + 1.2 * Math.sin(i / cols * 6.3 * e + b * 2.1) + (rnd() - .5) * 2.2))));
            const A = line(1.1, .6, 3.3), B = line(1.6, 2.4, 2.7), cv = this.cv = sheet(w * d, all * k), g = this.g = cv.getContext('2d'), wall = wallOf(colour, cols, all, k), edge = wallOf('white', cols, 8, k);
            for (let i = 0; i < cols; i++) {
                const top = TEETH - A[i], end = TEETH + rows + B[i], x = i * k;
                g.fillStyle = '#0000003d'; g.fillRect(x - k * .28, top * k - k * .4, k * 1.1, k); g.fillRect(x, end * k, k, k * .42);
            }
            for (let i = 0; i < cols; i++) {
                const top = TEETH - A[i], end = TEETH + rows + B[i], x = i * k, n = Math.min(A[i], 1 + Math.floor(rnd() * 3)), m = Math.min(B[i], 1 + Math.floor(rnd() * 3));
                g.drawImage(wall, x, top * k, k, (end - top) * k, x, top * k, k, (end - top) * k);
                for (let r = 0; r < n; r++) g.drawImage(edge, x, r * k, k, k, x, (top + r) * k, k, k);
                for (let r = 0; r < m; r++) g.drawImage(edge, x, (r + 3) * k, k, k, x, (end - 1 - r) * k, k, k);
            }
            const el = this.el = document.createElement('div'), move = this.move = document.createElement('div');
            el.className = 'brick-wall'; el.setAttribute('aria-hidden', 'true');
            el.style.cssText = `position:fixed;left:${box ? box.left : 0}px;top:${box ? box.top : 0}px;width:${w}px;height:${h}px;z-index:${box ? 4 : 400};overflow:hidden;contain:strict`;
            this.top = TEETH * c; this.far = h + this.top;
            place(move, 0, -this.top, w, all * c).style.willChange = 'transform';
            move.appendChild(place(cv, 0, 0, cv.width / d, cv.height / d)); el.appendChild(move);
            this.air = document.createElement('div'); place(this.air, 0, 0, w, h); el.appendChild(this.air);
            this.host = host || document.body || root;
        }
        show() { this.host.appendChild(this.el); return this; }
        gone() { this.el.remove(); }
        bake(which) { new Logo(which, this.w, this.h, this.d).bake(this.g, this.top * this.d); this.which = which; }
        build(which, wait) { this.which = which; return new Logo(which, this.w, this.h, this.d).build(this.move, this.top, wait); }
        throwBricks(n, ms, up) {   // loose bricks pop off along the edge
            const ims = usable(), { w, h, c } = this; if (!ims.length) return 0;
            for (let i = 0; i < n; i++) {
                const at = .15 + Math.random() * .5, s = c * (1.3 + Math.random() * 1.3), x = (i + .2 + Math.random() * .6) / n * w, y = h - (at - .1) * 1.25 * h, vx = (Math.random() - .5) * w * .3, vy = -(.5 + Math.random() * .45) * h * .75, r = Math.random() * 360, vr = (Math.random() - .5) * 420, T = up ? .5 : 1.1;
                const im = ims[Math.floor(Math.random() * ims.length)].cloneNode(); im.alt = ''; place(im, x - s / 2, y - s / 2, s, 0).style.height = 'auto';
                const keys = [...Array(9)].map((_, j) => { const t = j / 8 * T; return { transform: `translate(${vx * t}px,${vy * t + h * 1.25 * t * t}px) rotate(${r + vr * t}deg)`, opacity: up && j > 4 ? (8 - j) / 4 : 1 }; });
                this.air.appendChild(im); keys.splice(1, 0, { ...keys[0], offset: .01 }); keys[0] = { ...keys[0], opacity: 0 }; im.animate(keys, { duration: T * 1000, delay: at * ms, fill: 'both' });   // unseen until its moment
            }
            return up ? 0 : 900;
        }
        cover(ms, n) { this.show(); if (n) this.throwBricks(n, ms, true); return ended(this.move.animate([{ transform: `translate3d(0,${this.far}px,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: ms, easing: GLIDE, fill: 'both' }), ms); }
        lift(ms, n) {
            const rest = this.throwBricks(n, ms, false), a = this.move.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(0,${-(this.rows + TEETH) * this.c - 2}px,0)` }], { duration: ms, easing: GLIDE, fill: 'both' });
            this.el.style.pointerEvents = 'none';
            return ended(a, ms).then(() => { this.move.remove(); setTimeout(() => this.gone(), rest); });
        }
    }

    /* Inside an app: the wall comes up, the screen changes behind it, the wall goes on */
    let busy = null, todo = null;
    BrickFX.change = (swap, colour, box, ms) => {
        if (todo) { todo = swap; return; }   // another tap while the wall comes up: the last one counts
        if (busy || document.hidden) { swap(); return; }
        todo = swap; loadLoose();
        const w = busy = new Wall(colour || 'blue', document.body, box), t = ms || 250;
        w.cover(t, 0).then(() => {
            const now = todo; todo = null;
            try { now(); } finally { requestAnimationFrame(() => requestAnimationFrame(() => w.lift(t, 5).then(() => { busy = null; }))); setTimeout(() => { busy = null; }, t + 900); }
        });
    };
    BrickFX.open = (colour, ms) => { loadLoose(); const w = new Wall(colour, document.body).show(), t = w.build(nextLogo(), 60); return later(t + 260).then(() => w.lift(ms || 450, 8)); };

    /* On the website: from one page to the next */
    const PAGES = ['index', 'intra', 'inter', 'faculty', 'winners', 'committee'], some = () => innerWidth < 700 ? 7 : 12;
    const pageOf = path => { const m = path.match(/^\/(?:([a-z]+)(?:\.html)?)?$/); return !m ? '' : PAGES.includes(m[1] || 'index') ? m[1] || 'index' : ''; };
    const here = pageOf(location.pathname);
    if (here) {
        let leaving = false, cover = null, ready = null;
        const colourOf = to => to === 'intra' || to === 'faculty' ? 'red' : 'blue';
        const fetched = new Set();
        BrickFX.ready = url => {   // a finger or the pointer is on a link: get the wall and the page ready
            const u = new URL(url, document.baseURI), to = u.origin === location.origin && pageOf(u.pathname); if (!to || to === here || leaving) return;
            loadLoose();
            if (!fetched.has(to)) { fetched.add(to); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.href; document.head.appendChild(l); }
            const colour = colourOf(to);
            if (!ready || ready.colour !== colour || ready.w !== root.clientWidth || ready.h !== innerHeight) { ready = new Wall(colour); ready.colour = colour; }
        };
        BrickFX.go = url => {
            const u = new URL(url, document.baseURI), to = pageOf(u.pathname);
            if (leaving) return;
            if (!to || document.hidden) { location.href = url; return; }
            BrickFX.ready(url);
            leaving = true; const c = cover = ready || new Wall(colourOf(to)); ready = null;
            c.build(nextLogo(), 300);
            document.querySelectorAll('video').forEach(v => v.pause());   // nobody sees them behind the wall
            c.cover(540, some());
            setTimeout(() => {
                if (cover !== c) return;
                // the size goes along: the next page has no scrollbar yet, and a wall of another size would jump sideways
                try { sessionStorage.setItem(FLAG, [colourOf(to), c.w, c.h, innerWidth, innerHeight, c.which].join()); } catch (e) {}
                location.href = u.href;
                setTimeout(clear, 8000);   // the next page did not come: give this one back
            }, 880);   // the last bricks click on while the next page is on its way
        };
        const clear = () => { if (cover) cover.gone(); cover = null; leaving = false; try { sessionStorage.removeItem(FLAG); } catch (e) {} };
        addEventListener('pageshow', e => { if (e.persisted) clear(); });   // "back" returns to a page that was left behind a wall
        const linkOf = e => { const a = e.target.closest && e.target.closest('a[href]'); return a && (!a.target || a.target === '_self') && !a.hasAttribute('download') ? a : null; };
        ['pointerover', 'pointerdown', 'focusin'].forEach(t => document.addEventListener(t, e => { const a = linkOf(e); if (a) BrickFX.ready(a.href); }, { passive: true }));
        document.addEventListener('click', e => {
            const a = linkOf(e);
            if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const u = new URL(a.href, document.baseURI), to = u.origin === location.origin && pageOf(u.pathname);
            if (!to || to === here) return;
            e.preventDefault(); BrickFX.go(u.href);
        });

        // arriving: the finished wall is there before the page shows, and lifts once the page is built
        let sent = [];
        try { sent = (sessionStorage.getItem(FLAG) || '').split(','); sessionStorage.removeItem(FLAG); } catch (e) {}
        if (WALLS[sent[0]] && !root.classList.contains('show-intro')) {
            loadLoose();
            const same = +sent[3] === innerWidth && +sent[4] === innerHeight, w = new Wall(sent[0], root, same ? { left: 0, top: 0, width: +sent[1], height: +sent[2] } : null);
            w.el.style.zIndex = 400; w.bake(LOGOS[sent[5]] ? sent[5] : 'crest'); w.show(); root.classList.add('walled');
            const from = performance.now(); let gone = false;
            const lift = () => {
                if (gone) return; gone = true;
                // wait until the page has finished building itself, so there is nothing left to disturb the wall
                let calm = 0, was = performance.now(); const t0 = was;
                const look = t => { calm = t - was < 26 ? calm + 1 : 0; was = t; if (t - from > 220 && (calm >= 4 || t - t0 > 600)) w.lift(560, some()).then(() => root.classList.remove('walled')); else requestAnimationFrame(look); };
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
        const air = document.createElement('div');
        air.setAttribute('aria-hidden', 'true'); air.style.cssText = 'position:fixed;inset:0;z-index:25;pointer-events:none;overflow:hidden;contain:strict'; document.body.appendChild(air);
        let W = 0, VH = 0, d = 1, c = 0;
        const pop = (x, y, ims) => {   // one loose brick pops off and falls out of the screen
            const size = c / d * (1.2 + Math.random() * 1.3), vx = (Math.random() - .5) * W * .3, vy = -(.45 + Math.random() * .45) * VH * .8, r = Math.random() * 360, vr = (Math.random() - .5) * 420, im = ims[Math.floor(Math.random() * ims.length)].cloneNode();
            im.alt = ''; place(im, x - size / 2, y - size / 2, size, 0).style.height = 'auto'; air.appendChild(im);
            const a = im.animate([...Array(10)].map((_, j) => { const t = j / 9 * 1.5; return { transform: `translate(${vx * t}px,${vy * t + VH * 1.2 * t * t}px) rotate(${r + vr * t}deg)` }; }), { duration: 1500, fill: 'both' });
            a.onfinish = a.oncancel = () => im.remove(); setTimeout(() => im.remove(), 2200);
        };
        parts.forEach((t, j) => {
            t.box = document.createElement('div'); t.box.setAttribute('aria-hidden', 'true'); t.box.style.cssText = 'position:relative;height:0;z-index:7;pointer-events:none';
            t.cv = sheet(1, 1); t.cv.style.cssText = 'position:absolute;left:0;bottom:0;width:100%;display:none'; t.box.appendChild(t.cv); t.el.before(t.box); t.j = j; if (t.colour === 'yellow') t.el.style.backgroundColor = '#ffc82c';   // already yellow under its bricks
        });
        function size() {
            const w = root.clientWidth; if (w === W && Math.abs(innerHeight - VH) < 160) return;   // a phone's address bar coming and going is not a new size
            W = w; VH = innerHeight; d = DPR(); c = Math.round(w * d / (w < 700 ? 15 : 40));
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
                if (!on) { if (t.on) { t.on = false; t.cv.style.display = 'none'; } if (p <= 0) t.pop.forEach(b => { b.done = false; }); return; }
                if (!t.on) { t.on = true; t.cv.style.display = 'block'; loadLoose(); if (!t.wall) t.wall = wallOf(t.colour, t.cols, 12, c); }
                const amp = Math.round(Math.min(1, sy / (VH * .3)) * Math.min(1, p * 3.2) * Math.min(1, Math.max(0, (1.02 - p) * 2.6)) * 12) / 12, hs = t.h.map(h => amp < .06 ? 0 : Math.max(1, Math.round(h * amp))), key = hs.join();
                if (key !== t.key) {   // the bricks only change when one clicks on or off
                    t.key = key; const g = t.cv.getContext('2d'), H = t.cv.height; g.clearRect(0, 0, t.cv.width, H);
                    g.fillStyle = '#00000040'; hs.forEach((n, i) => { if (n) g.fillRect(i * c - c * .25, H - (n + t.th[i]) * c - c * .35, c * 1.1, H); });
                    hs.forEach((n, i) => { if (!n) return; for (let k = 1; k <= n + t.th[i]; k++) g.drawImage(k > n ? t.white : t.wall, i * c, (12 - k) * c, c, c, i * c, H - k * c, c, c); });
                }
                const ims = usable();
                if (ims.length && sy > VH * .08) t.pop.forEach(b => {
                    if (b.done || p < b.at) return; b.done = true; if (p > b.at + .35) return;
                    const i = Math.min(t.cols - 1, Math.floor(b.x * t.cols));
                    pop(b.x * W, y - (hs[i] + 1) * c / d, ims);
                });
            });
        }
        let asked = false; const ask = () => { if (!asked) { asked = true; requestAnimationFrame(paint); } };
        addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); ask();
        // everything is drawn in quiet moments after the page has loaded, not in the middle of a scroll
        const idle = window.requestIdleCallback || (f => setTimeout(f, 200)), prepare = () => { loadLoose(); const t = parts.find(t => !t.wall); if (!t) return; size(); t.wall = wallOf(t.colour, t.cols, 12, c); idle(prepare); };
        addEventListener('load', () => setTimeout(() => idle(prepare), 900));
    }

    /* =====================================================================
       3. PICTURES BUILD THEMSELVES
       ===================================================================== */
    const built = new Set(), back = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
    function buildPicture(img, name) {
        const key = (name || '') + img.src;
        if (built.has(key) || img._brick || !img.offsetWidth) return;
        img._brick = true;
        const box = img.parentElement, d = Math.min(1.25, DPR()), w = img.offsetWidth, h = img.offsetHeight, cs = getComputedStyle(img);
        if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
        const cv = sheet(w * d, h * d), g = cv.getContext('2d'), C = Math.max(6, Math.round(w / (w < 420 ? 20 : 28))), cw = cv.width / C, R = Math.max(3, Math.round(cv.height / cw)), ch = cv.height / R;
        cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = `position:absolute;left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${w}px;height:${h}px;pointer-events:none;border-radius:${cs.borderRadius}`;
        const board = sheet(cv.width, cv.height), q = board.getContext('2d'); q.fillStyle = '#e9dcc0'; q.fillRect(0, 0, cv.width, cv.height);
        const dot = sheet(cw, ch), o = dot.getContext('2d'); o.fillStyle = '#00000016'; o.beginPath(); o.arc(cw * .54, ch * .57, cw * .3, 0, 7); o.fill(); o.fillStyle = '#f2e7cf'; o.beginPath(); o.arc(cw * .5, ch * .5, cw * .3, 0, 7); o.fill();
        for (let a = 0; a < C; a++) for (let b = 0; b < R; b++) q.drawImage(dot, a * cw, b * ch);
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
                const mark = sheet(cw, ch), m = mark.getContext('2d'); m.strokeStyle = '#0000002e'; m.strokeRect(0, 0, cw, ch); m.fillStyle = '#ffffff30'; m.beginPath(); m.arc(cw * .47, ch * .46, cw * .29, 0, 7); m.fill();
                let left = late.map((at, i) => i), run = 0, was = 0;
                const step = t => {
                    if (!cv.isConnected) return; run += was ? Math.min(34, t - was) : 0; was = t; const e = run / 1000, moving = [];
                    left = left.filter(i => {   // a brick that has landed becomes part of the board
                        const k = (e - late[i]) / .28; if (k < 1) { if (k > 0) moving.push([i, k]); return true; }
                        const X = i % C * cw, Y = Math.floor(i / C) * ch; q.drawImage(pic, X, Y, cw, ch, X, Y, cw + .6, ch + .6); q.drawImage(mark, X, Y); return false;
                    });
                    g.globalAlpha = 1; g.drawImage(board, 0, 0);
                    moving.forEach(([i, k]) => { const X = i % C * cw, Y = Math.floor(i / C) * ch; g.globalAlpha = Math.min(1, k * 3); g.drawImage(pic, X, Y, cw, ch, X, Y - (1 - back(k)) * ch * 3.5, cw + .6, ch + .6); });
                    if (left.length) requestAnimationFrame(step); else cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }).onfinish = () => cv.remove();   // the studs melt into the picture
                };
                requestAnimationFrame(step); setTimeout(() => cv.remove(), 4000);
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
