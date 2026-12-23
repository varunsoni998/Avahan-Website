/**
 * AVAHAN 2027 · brick theme
 *  1. Stud text: headings and main buttons are built from toy-brick studs.
 *  2. AVAHAN buddies: our own block-built characters, animated around the page.
 *  4. Cards get studs on top; rows of bricks divide the sections.
 *  5. Floating bricks behind the page that you can nudge with the mouse.
 *  6. Sport cards slide in a carousel.
 * Built to stay light: pictures are drawn once, only what is on screen moves,
 * and everything stops for people who ask their device for less motion.
 */
(function () {
    window.AVAHAN_BRICKS = true;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rand = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    /* =====================================================================
       BRICK BUDDY: an original block-built character (not a real toy figure)
       ===================================================================== */
    const SKINS = ['#f3c69b', '#d9a066', '#a8693f', '#7a4a2a'];
    function shade(hex, amt) {
        const n = parseInt(hex.slice(1), 16);
        const f = c => clamp(Math.round(c + amt * 255), 0, 255);
        return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f((n >> 8) & 255) << 8) + f(n & 255)).toString(16).slice(1);
    }
    let buddyN = 0;
    /* The AVAHAN hoodie character: glossy toy plastic, our own shape.
       pose: '' (arms down), 'cross' (arms folded), 'cheer' (fist up), 'mega' (megaphone) */
    function buddySVG(o) {
        const id = 'bd' + (++buddyN);
        const skin = o.skin || SKINS[1], hood = '#1d1c21', jeans = '#2c2d34', hair = '#241a14', ink = '#16130e';
        const L = (c, a) => shade(c, a);
        const grad = (n, c) => `<linearGradient id="${id}${n}" x1="0" x2="1"><stop offset="0" stop-color="${L(c, .2)}"/><stop offset=".35" stop-color="${L(c, .08)}"/><stop offset=".75" stop-color="${c}"/><stop offset="1" stop-color="${L(c, -.15)}"/></linearGradient>`;
        const pose = o.pose || '';
        const hand = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="11.5" fill="url(#${id}f)"/><ellipse cx="${cx - 3.5}" cy="${cy - 4}" rx="4" ry="2.6" fill="#fff" opacity=".5"/>`;
        const sleeve = (x) => `<rect x="${x}" y="80" width="22" height="46" rx="11" fill="url(#${id}s)"/><rect x="${x + 4}" y="84" width="4" height="32" rx="2" fill="#fff" opacity=".18"/><rect x="${x + 1}" y="116" width="20" height="8" rx="4" fill="${L(hood, .1)}"/>`;
        let arms;
        if (pose === 'cross') {
            arms = `<g class="b-armL">${sleeve(3).replace('height="46"', 'height="30"')}</g><g class="b-armR">${sleeve(95).replace('height="46"', 'height="30"')}</g>
              <g class="b-fold"><rect x="14" y="98" width="70" height="18" rx="9" fill="url(#${id}s)"/><rect x="36" y="104" width="70" height="18" rx="9" fill="${L(hood, .06)}"/><rect x="40" y="106" width="60" height="3" rx="1.5" fill="#fff" opacity=".18"/>${hand(100, 101)}${hand(22, 114)}</g>`;
        } else {
            const right = pose === 'cheer' ? `<g transform="rotate(-160 106 84)">${sleeve(95)}${hand(106, 130)}</g>`
                : pose === 'mega' ? `<g transform="rotate(-78 106 84)">${sleeve(95)}${hand(106, 130)}<g transform="rotate(78 106 132)"><path d="M112 124 L150 108 L150 150 L112 136 Z" fill="#ffc82c"/><path d="M112 124 L150 108 L150 116 L112 128 Z" fill="#fff" opacity=".35"/><ellipse cx="150" cy="129" rx="7" ry="21" fill="#d9a50e"/><rect x="100" y="125" width="14" height="13" rx="4" fill="${L(hood, .15)}"/></g></g>`
                : `${sleeve(95)}${hand(106, 130)}`;
            arms = `<g class="b-armL">${sleeve(3)}${hand(14, 130)}</g><g class="b-armR">${right}</g>`;
        }
        return `<svg class="buddy-svg" viewBox="-30 -36 ${pose === 'mega' ? 230 : 190} 250" aria-hidden="true">
  <defs>${grad('s', hood)}${grad('p', jeans)}${grad('h', hair)}
    <radialGradient id="${id}f" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${L(skin, .14)}"/><stop offset=".6" stop-color="${skin}"/><stop offset="1" stop-color="${L(skin, -.16)}"/></radialGradient>
  </defs>
  <ellipse cx="60" cy="204" rx="42" ry="6" fill="#000" opacity=".16"/>
  <g class="b-legL"><path d="M33 128h26v50H33z" fill="url(#${id}p)"/><path d="M37 132v44" stroke="#c9b48a" stroke-width="1.2" stroke-dasharray="3 2" opacity=".7"/><path d="M29 176h30a7 7 0 0 1 7 7v5H24v-6a6 6 0 0 1 5-6z" fill="#f4f1ea"/><path d="M33 179q6 3 14 0" fill="none" stroke="#cfc8b8" stroke-width="2"/><rect x="24" y="188" width="42" height="5" rx="2.5" fill="${ink}"/><rect x="27" y="177" width="12" height="3" rx="1.5" fill="#fff" opacity=".7"/></g>
  <g class="b-legR"><path d="M61 128h26v50H61z" fill="url(#${id}p)"/><path d="M83 132v44" stroke="#c9b48a" stroke-width="1.2" stroke-dasharray="3 2" opacity=".7"/><path d="M61 176h30a6 6 0 0 1 5 6v6H54v-5a7 7 0 0 1 7-7z" fill="#f4f1ea"/><path d="M73 179q6 3 14 0" fill="none" stroke="#cfc8b8" stroke-width="2"/><rect x="54" y="188" width="42" height="5" rx="2.5" fill="${ink}"/><rect x="62" y="177" width="12" height="3" rx="1.5" fill="#fff" opacity=".7"/></g>
  <g class="b-body">
    <path d="M38 64c4-6 40-6 44 0l6 12H32z" fill="${L(hood, .08)}"/>
    <path d="M28 72h64a8 8 0 0 1 8 8l3 52H17l3-52a8 8 0 0 1 8-8z" fill="url(#${id}s)"/>
    <path d="M28 72h64a8 8 0 0 1 8 8v3H20v-3a8 8 0 0 1 8-8z" fill="#fff" opacity=".1"/>
    <path d="M20 122h80v10H20z" fill="${L(hood, -.05)}"/><path d="M20 122h80" stroke="#fff" stroke-opacity=".12" stroke-width="1.5"/>
    <path d="M52 76v18M68 76v18" stroke="#f4f1ea" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="52" cy="95" r="2" fill="#f4f1ea"/><circle cx="68" cy="95" r="2" fill="#f4f1ea"/>
    <path d="M60 98l2.2 5.4 5.4 2.1-5.4 2.2L60 113l-2.2-5.3-5.4-2.2 5.4-2.1z" fill="#fff"/>
    <text x="60" y="121" text-anchor="middle" font-family="Montserrat, Barlow, sans-serif" font-weight="700" font-size="10.5" letter-spacing="1.2" fill="#fff">AVAHAN</text>
    <rect x="24" y="84" width="5" height="30" rx="2.5" fill="#fff" opacity=".14"/>
  </g>
  ${arms}
  <rect x="50" y="62" width="20" height="10" rx="3" fill="${L(skin, -.1)}"/>
  <g class="b-head">
    <rect x="24" y="-4" width="72" height="70" rx="22" fill="url(#${id}f)"/>
    <ellipse cx="40" cy="26" rx="6" ry="10" fill="#fff" opacity=".25"/>
    <path d="M18 22c-6-16 2-34 18-40 6-10 24-12 34-6 12-4 28 2 32 14 10 6 10 22 2 32-2-10-8-16-16-18 2 6 0 12-4 14-2-8-8-12-14-12-6 6-16 8-26 6 2 4 0 8-4 10-4-6-10-6-14-4-6 0-8 2-8 4z" fill="url(#${id}h)"/>
    <path d="M34 -14c8-6 20-8 30-4" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".3"/>
    <path d="M38 20q8-5 16 0M66 20q8-5 16 0" fill="none" stroke="${hair}" stroke-width="4" stroke-linecap="round"/>
    <g class="b-eyes"><ellipse cx="47" cy="31" rx="5" ry="6.5" fill="${ink}"/><ellipse cx="73" cy="31" rx="5" ry="6.5" fill="${ink}"/><circle cx="49" cy="28.5" r="1.8" fill="#fff"/><circle cx="75" cy="28.5" r="1.8" fill="#fff"/></g>
    <path class="b-mouth" d="M45 44 Q62 60 77 42 Q62 50 45 44 Z" fill="${ink}"/>
    <path d="M47 44.5 Q62 49 75 43 L74 45.5 Q62 51 48 47 Z" fill="#fff"/>
  </g>
</svg>`;
    }
    window.buddySVG = buddySVG;
    function makeBuddy(cls, opts) {
        const el = document.createElement('div');
        el.className = 'buddy ' + cls;
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = buddySVG(opts);
        return el;
    }
    // play/pause a buddy's looping animation only while it is on screen
    function liveWhenVisible(el, target) {
        new IntersectionObserver(es => es.forEach(e => el.classList.toggle('live', e.isIntersecting))).observe(target || el);
    }

    /* =====================================================================
       1. STUD MOSAIC TEXT: headings, card titles and buttons are rebuilt as
          tiles with studs: a coloured plate, outlined letters, 3D studs.
       ===================================================================== */
    const studSprites = new Map();
    function studSprite(color, s) {
        const key = color + s;
        if (studSprites.has(key)) return studSprites.get(key);
        const dp = Math.min(2, window.devicePixelRatio || 1), n = Math.ceil(s * dp);
        const c = document.createElement('canvas'); c.width = c.height = n;
        const g = c.getContext('2d'); g.scale(dp, dp);
        g.fillStyle = shade(color, -0.07); g.fillRect(0, 0, s, s);                 // the tile
        g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, s, s * 0.08);
        const r = s * 0.36, cx = s / 2, cy = s / 2;
        g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.arc(cx + s * 0.07, cy + s * 0.08, r, 0, 6.283); g.fill();   // stud shadow
        const gr = g.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r);
        gr.addColorStop(0, shade(color, 0.22)); gr.addColorStop(0.6, color); gr.addColorStop(1, shade(color, -0.12));
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill();
        g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(cx - r * 0.35, cy - r * 0.4, r * 0.28, r * 0.18, -0.6, 0, 6.283); g.fill();
        studSprites.set(key, c);
        return c;
    }
    const HL_SEL = '.hl, .intro-title > span, .year';
    function segmentsOf(el, k, out) {
        out = out || [];
        el.childNodes.forEach(n => {
            if (n.nodeType === 3) { if (n.textContent) out.push({ t: n.textContent, k: k || 1 }); return; }
            if (n.nodeType !== 1 || n.matches('svg, i, canvas, .sr-only, [aria-hidden="true"]')) return;
            segmentsOf(n, n.matches(HL_SEL) ? 2 : k, out);
        });
        return out;
    }
    const mosaicJobs = [];
    function mosaic(el, o) {
        if (!el._segs) {   // join letters that an earlier effect split into separate pieces
            el._segs = segmentsOf(el).reduce((acc, sg) => { const l = acc[acc.length - 1]; if (l && l.k === sg.k) l.t += sg.t; else acc.push({ t: sg.t, k: sg.k }); return acc; }, []);
        }
        const cs = getComputedStyle(el);
        const up = o.upper || cs.textTransform === 'uppercase';
        const items = [];
        el._segs.forEach(sg => {
            const txt = (up ? sg.t.toUpperCase() : sg.t).replace(/\s+/g, ' ');
            txt.split(/( )/).forEach(w => { if (w === ' ') { if (items.length) items[items.length - 1].sp = true; } else if (w) items.push({ t: w, k: sg.k, sp: false }); });
        });
        if (!items.length) return;
        const plain = items.map(i => i.t + (i.sp ? ' ' : '')).join('').trim();
        const box = o.mode === 'box';
        let s = o.stud;
        const fam = cs.fontFamily, wt = cs.fontWeight;
        const m = document.createElement('canvas').getContext('2d');
        m.font = `${wt} 100px ${fam}`;
        const cap = (m.measureText('H').actualBoundingBoxAscent || 72) / 100;
        const pad = o.big ? 5 : o.plate ? 2 : 1;
        const track = o.big ? 5.6 : 1.4;   // gap between letters, in cells
        const WX = o.wide || 1.18;
        let W = el.clientWidth, Hb = el.clientHeight, rows, cols, gridH, lines, F, lineRows;
        const measure = () => {
            F = rows * s / cap; m.font = `${wt} ${F}px ${fam}`; m.letterSpacing = (s * track) + 'px';
        };
        const wrap = (maxW) => {
            const ls = []; let cur = [], w = 0;
            items.forEach(it => {
                const iw = m.measureText(it.t).width * WX, spw = m.measureText(' ').width * WX;
                const add = (cur.length ? (cur[cur.length - 1].sp ? spw : 0) : 0) + iw;
                if (cur.length && w + add > maxW && !box) { ls.push(cur); cur = [it]; w = iw; }
                else { cur.push(it); w += add; }
            });
            if (cur.length) ls.push(cur);
            return ls;
        };
        const lineW = ln => WX * ln.reduce((a, it, i) => a + m.measureText(it.t).width + (i < ln.length - 1 && it.sp ? m.measureText(' ').width : 0), 0);
        if (box) {
            if (!o.block) { el.style.width = ''; W = el.clientWidth; }   // start from the button's natural size
            rows = o.rows;
            for (;;) {
                measure();
                lines = wrap(1e9);
                const need = Math.ceil(lineW(lines[0]) / s) + 2 * (pad + 3);
                cols = Math.floor(W / s);
                if (need <= cols) break;
                const par = el.parentElement, pcs = par && getComputedStyle(par);
                const room = Math.floor((par ? par.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight) : W) / s);
                if (!o.block && need <= room) { el.style.width = (need * s + 2) + 'px'; W = el.clientWidth; cols = Math.floor(W / s); break; }
                if (!o.block) { el.style.width = (room * s) + 'px'; W = el.clientWidth; }
                if (rows <= 6) { s *= 0.92; continue; }
                rows--;
            }
            gridH = Math.floor(el.clientHeight / s);
        } else {
            rows = o.rows;
            for (;;) {
                measure();
                cols = Math.floor(W / s);
                const widest = Math.max(...items.map(it => m.measureText(it.t).width * WX)) + s;
                lines = wrap((cols - 2 * pad) * s);
                if (widest <= (cols - 2 * pad) * s || rows <= 6) { if (widest > (cols - 2 * pad) * s) { s *= 0.92; continue; } break; }
                rows--;
            }
            lineRows = o.big ? rows + 13 : Math.ceil(rows * 1.4);
            gridH = lines.length * lineRows - (lineRows - rows) + 2 * pad + 1;
        }
        lineRows = lineRows || rows;
        // draw the words big (4x the grid) in two marker colours, then read back each cell
        const SS = 2, off = document.createElement('canvas');
        off.width = cols * SS; off.height = gridH * SS;
        const g = off.getContext('2d');
        g.font = `${wt} ${F / s * SS}px ${fam}`; g.letterSpacing = (SS * track) + 'px';
        g.lineJoin = 'round'; g.lineWidth = SS * (o.fatten || 0.001);
        lines.forEach((ln, li) => {
            let x, y;
            if (box) { x = Math.round((cols - lineW(ln) / s) / 2) * SS; y = (Math.floor((gridH - rows) / 2) + rows) * SS; }
            else { x = pad * SS; y = (pad + li * lineRows + rows) * SS; }
            ln.forEach((it, i) => {
                g.fillStyle = g.strokeStyle = it.k === 2 ? '#ff0000' : '#0000ff';
                g.save(); g.translate(x, y); g.scale(WX, 1);
                if (g.lineWidth > 0.01) g.strokeText(it.t, 0, 0);
                g.fillText(it.t, 0, 0); g.restore();
                x += ((g.measureText(it.t).width) + (i < ln.length - 1 && it.sp ? g.measureText(' ').width : 0)) * WX;
            });
        });
        const px = g.getImageData(0, 0, off.width, off.height).data;
        const grid = new Uint8Array(cols * gridH);
        for (let y = 0; y < gridH; y++) for (let x = 0; x < cols; x++) {
            let a = 0, rsum = 0, bsum = 0;
            for (let yy = 0; yy < SS; yy++) for (let xx = 0; xx < SS; xx++) {
                const i = (((y * SS + yy) * off.width) + x * SS + xx) * 4;
                a += px[i + 3]; rsum += px[i] * px[i + 3]; bsum += px[i + 2] * px[i + 3];
            }
            if (a / (SS * SS * 255) > (o.cut || 0.5)) grid[y * cols + x] = rsum > bsum ? 2 : 1;
        }
        const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= gridH) ? 0 : grid[y * cols + x];
        for (let y = 0; y < gridH; y++) for (let x = 0; x < cols; x++) {     // drop stray single studs
            if (!at(x, y)) continue; let nb = 0;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && at(x + dx, y + dy)) nb++;
            if (nb <= 1) grid[y * cols + x] = 0;
        }
        if (o.big) { bigLetters(el, plain, { grid, cols, gridH, rows, lineRows, pad, s, lines: lines.length, o }); return; }
        // outline ring around the letters
        if (o.outline) {
            const ring = [];
            for (let y = 0; y < gridH; y++) for (let x = 0; x < cols; x++) {
                if (at(x, y)) continue;
                let hit = false;
                for (let dy = -1; dy <= 1 && !hit; dy++) for (let dx = -1; dx <= 1; dx++) { const v = at(x + dx, y + dy); if (v === 1 || v === 2) { hit = true; break; } }
                if (hit) ring.push(y * cols + x);
            }
            ring.forEach(i => { grid[i] = 3; });
        }
        // the plate behind (a rounded rectangle of studs)
        let x0 = cols, x1 = -1, y0 = gridH, y1 = -1;
        for (let y = 0; y < gridH; y++) for (let x = 0; x < cols; x++) if (grid[y * cols + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (box) { x0 = 0; y0 = 0; x1 = cols - 1; y1 = gridH - 1; }
        else { x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(cols - 1, x1 + 1); y1 = Math.min(gridH - 1, y1 + 1); }
        if (o.plate) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const corner = (x === x0 || x === x1) && (y === y0 || y === y1);
            if (!grid[y * cols + x] && !corner) grid[y * cols + x] = 4;
        }
        const colors = [null, o.letter, o.hl || o.letter, o.outline, o.plate];
        const cells = [];
        for (let y = 0; y < gridH; y++) for (let x = 0; x < cols; x++) {
            const v = grid[y * cols + x]; if (!v) continue;
            cells.push({ x: x - x0, y: y - y0, c: colors[v], d: (x - x0) * (box ? 3 : 6) + rand(0, box ? 60 : 110) + (v === 4 ? 60 : 0) });
        }
        const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
        // swap the element's words for the mosaic (the words stay for screen readers)
        let cv = el.querySelector(':scope > canvas.mosaic');
        if (!cv) {
            if (box) {
                [...el.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) { const sp = document.createElement('span'); sp.textContent = n.textContent; n.replaceWith(sp); } });
                el.setAttribute('aria-label', plain);
            } else {
                el.innerHTML = `<span class="sr-only">${plain.replace(/</g, '&lt;')}</span>`;
            }
            cv = document.createElement('canvas'); cv.className = 'mosaic'; cv.setAttribute('aria-hidden', 'true');
            el.appendChild(cv);
            el.classList.add(box ? 'mosaic-box' : 'mosaic-text');
        }
        const dp = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.ceil(cw * s * dp); cv.height = Math.ceil(ch * s * dp);
        cv.style.width = cw * s + 'px'; cv.style.height = ch * s + 'px';
        if (box) { cv.style.left = Math.floor((el.clientWidth - cw * s) / 2) + 'px'; cv.style.top = Math.floor((el.clientHeight - ch * s) / 2) + 'px'; }
        drawMosaic({ cv, s, dp, cells });
        if (el.dataset.mShown === '1' || reduce) el.classList.add('m-shown');
        else revealIO.observe(el);
    }
    /* Big brick letters: yellow bricks with studs, a white brick outline and a deep navy base */
    function bigLetters(el, plain, q) {
        const { grid, cols, gridH, rows, lineRows, pad, lines, o } = q;
        const dp = Math.max(2, Math.min(3, window.devicePixelRatio || 1)), u = q.s * dp;     // u = one cell in real pixels
        const M = 5, W = cols + M * 2, H = gridH + M * 2 + 3;
        const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= gridH) ? 0 : grid[y * cols + x];
        const grow = r => { const a = new Uint8Array(W * H); for (let y = 0; y < gridH; y++) for (let x = 0; x < cols; x++) if (at(x, y)) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) < r * 2) a[(y + M + dy) * W + x + M + dx] = 1; return a; };
        const white = grow(2), dark = grow(4), base = dark.slice();
        for (let k = 1; k <= 4; k++) for (let y = 0; y + k < H; y++) for (let x = 0; x < W; x++) if (dark[y * W + x]) base[(y + k) * W + x] = 1;
        let x0 = W, x1 = 0, y0 = H, y1 = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (base[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0 + 1) * u); c.height = Math.ceil((y1 - y0 + 1) * u); const g = c.getContext('2d'); g.setTransform(u, 0, 0, u, -x0 * u, -y0 * u); return [c, g]; };
        const fill = (g, test, col) => { g.fillStyle = col; for (let y = 0; y < H; y++) for (let x = 0; x < W;) { if (!test(x, y)) { x++; continue; } let e = x; while (e < W && test(e, y)) e++; g.fillRect(x, y, e - x + .04, 1.04); x = e; } };
        const seams = (g, a, col, step) => { g.fillStyle = col; const w = .16; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[y * W + x]) { if (y % step === 0) g.fillRect(x, y, 1, w); if ((x + (Math.floor(y / step) % 2) * 2) % (step + 1) === 0) g.fillRect(x, y, w, 1); } };
        const [cv, c] = mk();
        const has = a => (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[y * W + x];
        fill(c, has(base), '#0c1420'); fill(c, has(dark), '#1b2636'); seams(c, base, 'rgba(0,0,0,.45)', 4);
        // light catches the top edge of the base
        fill(c, (x, y) => has(dark)(x, y) && !has(dark)(x, y - 1), '#33425a');
        const [wc, w] = mk();
        fill(w, has(white), '#f7f7f5'); seams(w, white, 'rgba(60,70,90,.28)', 4);
        fill(w, (x, y) => has(white)(x, y) && !has(white)(x, y + 1), '#cfd2d8');
        c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(wc, 0, 0);
        const L = (x, y) => at(x - M, y - M);
        [[1, o.letter, o.lo, o.hi], [2, o.hl || o.letter, null, null]].forEach(([v, col, lo, hi]) => {
            const [lc, g] = mk();
            const isV = (x, y) => L(x, y) === v;
            fill(g, isV, col);
            g.globalCompositeOperation = 'source-atop';
            lo = lo || 'rgba(0,0,0,.28)'; hi = hi || 'rgba(255,255,255,.4)';
            const B = rows / 5;
            for (let li = 0; li < lines; li++) for (let b = 0; b < 5; b++) {
                const top = M + pad + li * lineRows + b * B, my = Math.floor(top + B / 2);
                g.fillStyle = 'rgba(70,40,0,.42)'; g.fillRect(0, top, W, .22);
                g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, top + .22, W, .3);
                for (let x = 0; x < W; x++) {
                    if (!isV(x, my)) continue;
                    let e = x; while (isV(e, my)) e++;
                    const n = Math.max(1, Math.round((e - x) / B)), bw = (e - x) / n;
                    for (let i = 0; i < n; i++) {
                        const bx = x + i * bw, t = rand(0, 1);
                        if (t < .22) { g.fillStyle = v === 1 && o.lo ? 'rgba(225,140,0,.22)' : 'rgba(0,0,0,.14)'; g.fillRect(bx, top, bw, B); }
                        if (i) { g.fillStyle = 'rgba(70,40,0,.42)'; g.fillRect(bx, top, .22, B); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(bx + .22, top + .2, .28, B); }
                        // the round stud, only where the brick is whole
                        const cx = bx + bw / 2, cy = top + B / 2, r = Math.min(B, bw) * .29;
                        if (![[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, d]) => isV(Math.floor(cx + a * r * .9), Math.floor(cy + d * r * .9)))) continue;
                        const disc = (dx, dy, rr, f) => { g.fillStyle = f; g.beginPath(); g.arc(cx + dx, cy + dy, rr, 0, 7); g.fill(); };
                        disc(.35, .55, r * 1.12, 'rgba(70,35,0,.38)'); disc(0, 0, r * 1.06, lo); disc(-.12, -.14, r, hi); disc(.05, .08, r * .86, col);
                    }
                    x = e;
                }
            }
            fill(g, (x, y) => isV(x, y) && !L(x, y - 1), 'rgba(255,255,255,.32)');
            fill(g, (x, y) => isV(x, y) && !L(x, y + 1), 'rgba(90,50,0,.28)');
            c.save(); c.shadowColor = 'rgba(20,25,40,.45)'; c.shadowBlur = u * .8; c.shadowOffsetY = u * .5; c.drawImage(lc, 0, 0); c.restore();
        });
        const old = el.querySelector(':scope > canvas.mosaic');
        if (old) old.remove(); else el.innerHTML = `<span class="sr-only">${plain.replace(/</g, '&lt;')}</span>`;
        cv.className = 'mosaic'; cv.setAttribute('aria-hidden', 'true');
        cv.style.width = cv.width / dp + 'px'; cv.style.height = cv.height / dp + 'px';
        el.appendChild(cv); el.classList.add('mosaic-text');
        if (el.dataset.mShown === '1' || reduce) el.classList.add('m-shown'); else revealIO.observe(el);
    }
    function drawMosaic(job) {
        const { cv, s, dp, cells } = job;
        const c = cv.getContext('2d');
        c.setTransform(dp, 0, 0, dp, 0, 0);
        c.clearRect(0, 0, cv.width, cv.height);
        const pats = new Map();
        const pat = col => {
            if (pats.has(col)) return pats.get(col);
            const sp = studSprite(col, s), pt = c.createPattern(sp, 'repeat');
            if (pt.setTransform) pt.setTransform(new DOMMatrix([s / sp.width, 0, 0, s / sp.height, 0, 0]));
            pats.set(col, pt); return pt;
        };
        // cells come row by row, left to right: join neighbours of the same colour
        for (let i = 0; i < cells.length;) {
            const a = cells[i]; let j = i + 1;
            while (j < cells.length && cells[j].y === a.y && cells[j].c === a.c && cells[j].x === cells[j - 1].x + 1) j++;
            c.fillStyle = pat(a.c);
            c.fillRect(a.x * s, a.y * s, (j - i) * s, s);
            i = j;
        }
    }
    // fade a finished mosaic in the first time it scrolls into view
    const revealIO = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        revealIO.unobserve(e.target);
        e.target.dataset.mShown = '1';
        e.target.classList.add('m-shown');
    }), { rootMargin: '0px 0px -6% 0px' });
    // colour sets for each place (AVAHAN's own colours)
    const INK = '#16130e', WHITE = '#ffffff', RED = '#d7263d', BLUE = '#2346c8', YEL = '#ffc82c';
    function headingColors(el) {
        const sec = el.closest('.section');
        if (sec && (sec.classList.contains('section-blue') || sec.classList.contains('section-night'))) return { plate: YEL, letter: INK, hl: RED, outline: WHITE };
        return { plate: BLUE, letter: WHITE, hl: YEL, outline: INK };
    }
    const BIG = (desk, phone) => () => ({ big: true, stud: innerWidth < 700 ? phone : desk, rows: 25, fatten: 0.3, wide: 1.42, letter: '#ffcd0a', lo: '#e3a800', hi: '#ffe25a', hl: '#ee1322' });
    const MOSAIC_TARGETS = [
        ['.win-hero h1', BIG(2.9, 1.75)],
        ['.team-hero h1', BIG(2.15, 1.32)],
        ['.section h2', BIG(2.2, 1.4)],
        ['.leader-card h3', BIG(1.7, 1.35)],
        ['.rulebook-card h3', BIG(1.7, 1.35)],
        ['.form-card h3', BIG(1.45, 1.2)],
    ];
    const watched = new WeakSet();
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => queueStuds()) : null;
    const keyOf = el => { const pw = el.parentElement ? el.parentElement.clientWidth : 0; return (el.classList.contains('mosaic-box') ? pw : el.clientWidth + 'x' + el.clientHeight) + '|' + pw; };
    function build(el) {
        if (!el._mfn || (!el.offsetParent && !el.closest('.intro'))) return;
        mosaic(el, el._mfn(el));
        el.dataset.mKey = keyOf(el);
        if (ro && !watched.has(el)) { watched.add(el); ro.observe(el.classList.contains('mosaic-box') ? el.parentElement : el); }
    }
    const nearIO = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        nearIO.unobserve(e.target); e.target._near = true;
        build(e.target);
    }), { rootMargin: '700px 0px' });
    const idle = window.requestIdleCallback || (fn => setTimeout(() => fn({ timeRemaining: () => 8 }), 60));
    let pending = [], idling = false;
    function drainIdle(dl) {
        while (pending.length && dl.timeRemaining() > 6) {
            const el = pending.shift();
            if (!el._near) { el._near = true; nearIO.unobserve(el); build(el); }
        }
        if (pending.length) idle(drainIdle); else idling = false;
    }
    function applyStuds() {
        MOSAIC_TARGETS.forEach(([sel, fn]) => document.querySelectorAll(sel).forEach(el => {
            el._mfn = fn;
            if (!el._near) {
                if (!el._queued) { el._queued = true; nearIO.observe(el); pending.push(el); }
                return;
            }
            if (el.dataset.mKey === keyOf(el) && el.querySelector(':scope > canvas.mosaic')) return;
            build(el);
        }));
        if (pending.length && !idling) {
            idling = true;
            pending.sort((a, b2) => a.getBoundingClientRect().top - b2.getBoundingClientRect().top);
            idle(drainIdle);
        }
    }
    let studTimer;
    const queueStuds = () => { clearTimeout(studTimer); studTimer = setTimeout(applyStuds, 120); };

    /* =====================================================================
       2. BUDDIES AROUND THE PAGE
       ===================================================================== */
    function setupBuddies() {
        // a) sitting on the jersey board, legs swinging, waving now and then
        const rivalry = document.querySelector('.rivalry');
        if (rivalry) {
            const b = makeBuddy('b-sit', { pose: 'cross', skin: SKINS[1] });
            rivalry.appendChild(b); liveWhenVisible(b, rivalry);
            // sit him on the top edge of the jersey board, legs dangling over the front
            const board = document.getElementById('deptJerseys');
            const place = () => { if (board) b.style.top = (board.offsetTop - b.offsetWidth * 1.4 * 0.6) + 'px'; };
            place(); window.addEventListener('resize', place);
        }
        // b) peeking from behind the standings card
        const side = document.getElementById('boardSide');
        if (side) {
            const add = () => {
                if (side.querySelector('.b-peek')) return;
                const b = makeBuddy('b-peek', { pose: 'cheer', skin: SKINS[0] });
                side.prepend(b); liveWhenVisible(b, side);
            };
            add(); new MutationObserver(add).observe(side, { childList: true });
        }
        // c) dribbling a ball along the bottom of the registration section
        const reg = document.getElementById('registrations');
        if (reg) {
            const lane = document.createElement('div'); lane.className = 'b-lane'; lane.setAttribute('aria-hidden', 'true');
            const b = makeBuddy('b-run', { skin: SKINS[2] });
            const ball = document.createElement('span'); ball.className = 'b-ball';
            ball.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#16130e" stroke-width="6"/><polygon points="50,33 66,45 60,64 40,64 34,45" fill="#16130e"/><path d="M50 4v29M66 45l28-8M60 64l18 24M40 64l-18 24M34 45 6 37" stroke="#16130e" stroke-width="5"/></svg>';
            const runner = document.createElement('div'); runner.className = 'b-runner';
            runner.append(b, ball); lane.appendChild(runner); reg.appendChild(lane);
            liveWhenVisible(lane, reg);
        }
        // d) waving goodbye from the footer
        const foot = document.querySelector('.footer');
        if (foot) {
            const b = makeBuddy('b-bye', { pose: 'mega', skin: SKINS[3] });
            foot.appendChild(b); liveWhenVisible(b, foot);
        }
    }

    /* =====================================================================
       4. BRICK CARDS, BRICK-ROW DIVIDERS, BRICKS THAT SNAP IN
       ===================================================================== */
    function toHex(c) {
        const m = c.match(/\d+(\.\d+)?/g); if (!m) return '#fffbf2';
        if (m.length > 3 && +m[3] === 0) return null;
        return '#' + m.slice(0, 3).map(v => (+v | 0).toString(16).padStart(2, '0')).join('');
    }
    // one stud seen from the front, outlined in ink like the rest of the site
    function studURI(color) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="12"><path d="M6 13V4.5A3.5 3.5 0 0 1 9.5 1h9A3.5 3.5 0 0 1 22 4.5V13" fill="${color}" stroke="#16130e" stroke-width="2"/><rect x="9" y="3.5" width="3" height="8" rx="1.5" fill="#fff" fill-opacity=".5"/><rect x="18" y="3.5" width="2" height="8" rx="1" fill="#000" fill-opacity=".14"/></svg>`;
        return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    }
    const CARD_SEL = '.card, .leader-card, .board, .form-card, .rulebook-card, .trivia, .jerseys, .member, .headshot, .win-card, .win-stats > div, .empty';
    function brickCard(el) {
        if (el.classList.contains('brick-card')) return;
        const bg = toHex(getComputedStyle(el).backgroundColor) || '#fffbf2';
        el.style.setProperty('--studs', studURI(bg));
        el.classList.add('brick-card');
        const gloss = document.createElement('span'); gloss.className = 'brick-gloss'; gloss.setAttribute('aria-hidden', 'true');
        el.appendChild(gloss);
        // snap down into place like a brick when it scrolls in
        if (!reduce && el.classList.contains('reveal') && !el.classList.contains('shown')) {
            const mo = new MutationObserver(() => {
                if (!el.classList.contains('shown')) return;
                mo.disconnect();
                el.style.animationDelay = el.style.transitionDelay || '0ms';
                el.classList.add('snap');
            });
            mo.observe(el, { attributes: true, attributeFilter: ['class'] });
        }
    }
    function applyBrickCards() { document.querySelectorAll(CARD_SEL).forEach(brickCard); }

    const ROW_COLORS = ['#d7263d', '#2346c8', '#ffc82c', '#1f9e5a', '#fffbf2', '#f26a1b', '#d7263d', '#2346c8', '#ffc82c'];
    function drawRow(cv, si) {
        const dp = Math.min(2, window.devicePixelRatio || 1), W = cv.parentElement.clientWidth + 20, H = 36;
        if (cv._w === W) return;
        cv._w = W;
        cv.width = Math.ceil(W * dp); cv.height = H * dp; cv.style.width = W + 'px'; cv.style.height = H + 'px';
        const g = cv.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0);
        const top = 13, bh = 22, U = 28;
        for (let x = 0, i = 0; x < W; i++) {
            const n = [2, 4, 4, 6, 3][(si * 7 + i * 3) % 5], c = ROW_COLORS[(i * 5 + si * 3 + ((i * i) % 4)) % ROW_COLORS.length];
            const w = n * U;
            // studs on top
            for (let k = 0; k < n; k++) {
                const sx = x + k * U + 6;
                g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 2;
                g.beginPath(); g.moveTo(sx, top + 1); g.lineTo(sx, top - 8); g.quadraticCurveTo(sx, top - 11, sx + 3, top - 11); g.lineTo(sx + 13, top - 11); g.quadraticCurveTo(sx + 16, top - 11, sx + 16, top - 8); g.lineTo(sx + 16, top + 1); g.fill(); g.stroke();
                g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(sx + 3, top - 8, 3, 8);
            }
            // the brick
            g.fillStyle = c; g.fillRect(x + 1, top, w - 2, bh);
            g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, top + 1, w - 4, 3);
            g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 2, top + bh - 5, w - 4, 4);
            g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x + 1, top, w - 2, bh);
            x += w - 2;
        }
    }
    function setupDividers() {
        const blocks = [document.querySelector('.hero'), ...document.querySelectorAll('.section')].filter(Boolean);
        const rows = [];
        blocks.forEach((sec, si) => {
            const row = document.createElement('canvas');
            row.className = 'brick-row'; row.setAttribute('aria-hidden', 'true');
            sec.appendChild(row); drawRow(row, si); rows.push([row, si]);
            if (reduce) { row.classList.add('built'); return; }
            const io = new IntersectionObserver(es => es.forEach(e => {
                if (!e.isIntersecting) return; io.disconnect(); row.classList.add('built');
            }), { rootMargin: '0px 0px -4% 0px' });
            io.observe(row);
        });
        let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => rows.forEach(([r, si]) => drawRow(r, si)), 200); });
    }

    /* =====================================================================
       5. HERO PLAYGROUND: bricks rain onto the stud-built title, knock the
          letters about, and pile up. Mouse pushes things, a click drops more.
          (2D physics by matter.js)
       ===================================================================== */
    const PALETTE = ['#d7263d', '#2346c8', '#ffc82c', '#1f9e5a', '#f26a1b', '#6a3fb5', '#ffffff', '#16a3c9'];
    const brickPics = new Map();
    function brickPic(c, studs, w, h, round) {
        const key = [c, studs, w, h, round].join();
        if (brickPics.has(key)) return brickPics.get(key);
        const dp = Math.min(2, window.devicePixelRatio || 1);
        const d = Math.max(6, h * 0.5), sh = Math.max(4, w / studs * 0.32), H2 = sh + d + h, W2 = w + d * 0.55;
        const cv = document.createElement('canvas'); cv.width = Math.ceil(W2 * dp); cv.height = Math.ceil(H2 * dp);
        const g = cv.getContext('2d'); g.scale(dp, dp);
        const sx = d * 0.55;                                     // the top leans back to the right a little
        // side face
        g.fillStyle = shade(c, -0.22);
        g.beginPath(); g.moveTo(w, sh + d); g.lineTo(w + sx, sh); g.lineTo(w + sx, sh + h); g.lineTo(w, sh + d + h); g.closePath(); g.fill();
        // top face
        g.fillStyle = shade(c, 0.1);
        g.beginPath(); g.moveTo(0, sh + d); g.lineTo(sx, sh); g.lineTo(w + sx, sh); g.lineTo(w, sh + d); g.closePath(); g.fill();
        // studs, two rows deep
        const pitch = w / studs, rx = pitch * 0.32, ry = rx * 0.45, hg = sh * 0.9;
        for (const fy of [0.3, 0.78]) for (let i = 0; i < studs; i++) {
            const cx = pitch * (i + 0.5) + sx * (1 - fy), cy = sh + d * fy;
            const sg = g.createLinearGradient(cx - rx, 0, cx + rx, 0);
            sg.addColorStop(0, shade(c, 0.16)); sg.addColorStop(0.5, c); sg.addColorStop(1, shade(c, -0.18));
            g.fillStyle = sg; g.fillRect(cx - rx, cy - hg, rx * 2, hg);
            g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 3.1416); g.fill();
            g.fillStyle = shade(c, 0.18); g.beginPath(); g.ellipse(cx, cy - hg, rx, ry, 0, 0, 6.283); g.fill();
            g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(cx - rx * 0.35, cy - hg, rx * 0.28, ry * 0.45, 0, 0, 6.283); g.fill();
        }
        // front face with a glossy top edge
        const fg = g.createLinearGradient(0, sh + d, 0, sh + d + h);
        fg.addColorStop(0, shade(c, 0.08)); fg.addColorStop(0.5, c); fg.addColorStop(1, shade(c, -0.1));
        g.fillStyle = fg; g.beginPath(); g.roundRect(0, sh + d, w, h, round ? h / 2 : 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(3, sh + d + 1.5, w - 6, 2);
        g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(2, sh + d + 3, 2, h - 7);
        const out = { cv, W2, H2, top: sh + d };
        brickPics.set(key, out);
        return out;
    }
    /* Floating bricks behind the whole page. One fixed layer draws every brick
       that is on screen. Each brick floats around its own spot; the pointer
       pushes it away and a soft spring (no bounce) brings it home. The title
       letters in the hero use the same spring, so they wobble too. */
    function setupFloatingBricks() {
        if (reduce) return;
        const LITE = ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4) ? 0.6 : 1;
        const hero = document.querySelector('.hero'), h1 = hero && hero.querySelector('h1');
        // 1) the hero title as separate stud-built letters
        const letters = [];
        if (h1) {
            if (!h1._lines) {
                const year = (h1.querySelector('.year') || {}).textContent || '2027';
                const word = h1.textContent.replace(year, '').trim() || 'Avahan';
                h1._lines = [[word, false], [year.trim(), true]];
            }
            h1.innerHTML = `<span class="sr-only">${h1._lines.map(l => l[0]).join(' ')}</span>`;
            h1.classList.add('play-title');
            const colW = Math.min(h1.clientWidth || 520, 600);
            const st = Math.min(3.4, colW / (Math.max(...h1._lines.map(l => l[0].length)) * 28));   // size of one cell, so the longest word fits
            h1._lines.forEach(([txt, hl]) => {
                const line = document.createElement('span'); line.className = 'play-line'; line.setAttribute('aria-hidden', 'true');
                h1.appendChild(line);
                [...txt.toUpperCase()].forEach(ch => {
                    if (!ch.trim()) return;
                    const sp = document.createElement('span'); sp.className = 'play-ltr'; sp.textContent = ch;
                    sp.style.width = '400px'; line.appendChild(sp);
                    mosaic(sp, { big: true, stud: st, rows: 25, fatten: 0.3, wide: 1.42, letter: hl ? '#e3172b' : '#2450e0' });
                    sp.style.width = '';
                    sp.style.setProperty('--i', letters.length);
                    letters.push({ el: sp, dx: 0, dy: 0, vx: 0, vy: 0, a: 0, va: 0 });
                });
            });
        }
        // the brick title is ready: show it (it was hidden so the plain text never flashes)
        h1 && h1.classList.add('title-in');
        if (h1) root.classList.remove('title-pending');
        // 2) each brick is its own little picture placed inside its section, so it
        //    scrolls with the page natively; only the gentle float is animated
        let VW = innerWidth, VH = innerHeight;
        const SHAPES = [[2, 1.2], [4, 1.2], [2, 1.2], [1, 1.2], [3, 1.2], [2, 0.45], [4, 0.45], [1, 1.2, true], [2, 1.2]];
        const blocks = [hero, ...document.querySelectorAll('.section')].filter(Boolean);
        let bricks = [];
        const near = (c1, c2) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const a = p(c1), b2 = p(c2); return Math.hypot(a[0] - b2[0], a[1] - b2[1], a[2] - b2[2]) < 90; };
        function measureLetters() {
            const hr = hero.getBoundingClientRect();
            letters.forEach(L => { L.el.style.transform = ''; });
            letters.forEach(L => { const r = L.el.getBoundingClientRect(); L.ox = r.left - hr.left + r.width / 2; L.oy = r.top - hr.top + r.height / 2; });
        }
        function layout() {
            VW = innerWidth; VH = innerHeight;
            if (hero) measureLetters();
            document.querySelectorAll('.float-brick').forEach(e => e.remove());
            bricks = [];
            const small = VW < 700;
            blocks.forEach((blk, bi) => {
                blk.classList.add('has-floaters');
                const br = blk.getBoundingClientRect(), Wb = br.width, Hb = br.height, pad = small ? 14 : 22;
                const bg = toHex(getComputedStyle(blk).backgroundColor) || '#f6efe0';
                const wrap = blk.querySelector(':scope > .wrap') || blk;
                const keep = [...wrap.querySelectorAll(':scope > *, :scope > * > *, :scope > * > * > *')]
                    .filter(el => el.offsetWidth && !el.classList.contains('brick-row') && !el.matches('.b-lane') && el.children.length < 3)
                    .map(el => { const r = el.getBoundingClientRect(); return { l: r.left - br.left - pad, t: r.top - br.top - pad, r: r.right - br.left + pad, b: r.bottom - br.top + pad }; })
                    .filter(k => (k.r - k.l) * (k.b - k.t) < Wb * Hb * 0.9);
                const free = (x, y, rx, ry) => keep.every(k => x + rx < k.l || x - rx > k.r || y + ry < k.t || y - ry > k.b);
                const cell = small ? 120 : 150;
                const cands = [];
                for (let gy = 80; gy < Hb - 70; gy += cell * 0.8) for (let gx = small ? -10 : 20; gx < Wb + 10; gx += cell) {
                    cands.push({ x: gx + rand(-0.32, 0.32) * cell, y: gy + rand(-0.3, 0.3) * cell * 0.8 });
                }
                // phones have tiny margins: also try spots hugging both edges, half off-screen
                if (small) for (let gy = 60; gy < Hb - 60; gy += 110) { cands.push({ x: rand(-8, 8), y: gy + rand(-20, 20) }); cands.push({ x: Wb + rand(-8, 8), y: gy + rand(-20, 20) }); }
                cands.sort(() => Math.random() - 0.5);
                const want = Math.round(clamp(Math.round(Hb / (small ? 150 : 110)), 3, small ? 9 : 18) * LITE);
                const mine = [];
                const palette = PALETTE.filter(c => !near(c, bg));
                for (const cd of cands) {
                    if (mine.length >= want) break;
                    const z = Math.random();
                    const u = (small ? 11 : 14) + z * (small ? 8 : 16);
                    const [studs, hh, round] = SHAPES[(Math.random() * SHAPES.length) | 0];
                    const w = studs * u, h = hh * u;
                    const rx = w * 0.62, ry = h * 0.62 + u * 0.6;
                    // edge bricks may hang off the screen; others must stay clear of content
                    const edge = cd.x < 30 || cd.x > Wb - 30;
                    if (!free(cd.x, cd.y, edge ? rx * 0.55 : rx, ry)) continue;
                    if (mine.some(m => Math.hypot(m.x - cd.x, (m.y - cd.y) * 1.2) < (small ? 85 : 115))) continue;
                    const x = cd.x, y = cd.y;
                    mine.push({ x, y, rx, ry });
                    const pic = brickPic(palette[(Math.random() * palette.length) | 0], studs, w, h, round);
                    // outer box: moved by the mouse only; inner picture: floats by itself (CSS, on the graphics chip)
                    const el = document.createElement('div');
                    el.className = 'float-brick'; el.setAttribute('aria-hidden', 'true');
                    el.style.left = (x - w / 2) + 'px'; el.style.top = (y - h / 2 - pic.top) + 'px';
                    el.style.width = pic.W2 + 'px'; el.style.height = pic.H2 + 'px';
                    el.style.transformOrigin = `${w / 2}px ${h / 2 + pic.top}px`;
                    el.style.setProperty('--o', (0.82 + z * 0.18).toFixed(2));
                    const cvb = document.createElement('canvas');
                    cvb.width = pic.cv.width; cvb.height = pic.cv.height;
                    cvb.getContext('2d').drawImage(pic.cv, 0, 0);
                    const a0 = rand(-0.55, 0.55), amp = 5 + z * 7;
                    cvb.style.cssText = `transform-origin:${w / 2}px ${h / 2 + pic.top}px;--r0:${a0.toFixed(3)}rad;--r1:${(a0 + rand(-0.16, 0.16)).toFixed(3)}rad;--ax:${rand(-amp, amp).toFixed(1)}px;--ay:${(rand(-1, 1) * amp * 1.3).toFixed(1)}px;animation-duration:${rand(5, 9).toFixed(2)}s;animation-delay:-${rand(0, 9).toFixed(2)}s`;
                    el.appendChild(cvb);
                    blk.appendChild(el);
                    bricks.push({ el, blk, bi, x, y, z, dx: 0, dy: 0, vx: 0, vy: 0, a: 0, va: 0, on: false });
                }
            });
        }
        const seen = new Set(), live = new Set();
        const io = new IntersectionObserver(es => es.forEach(e => {
            if (e.isIntersecting) live.add(e.target); else live.delete(e.target);
            e.target.classList.toggle('floaters-live', e.isIntersecting);

            if (!e.isIntersecting || seen.has(e.target)) return;
            seen.add(e.target);
            bricks.forEach((b, i) => { if (b.blk === e.target && !b.on) { b.on = true; b.el.style.transitionDelay = (120 + (i % 7) * 90) + 'ms'; b.el.classList.add('on'); } });
        }), { rootMargin: '120px 0px -8% 0px' });
        let px = -9999, py = -9999, pvx = 0, pvy = 0;
        addEventListener('pointermove', e => { pvx = e.clientX - px; pvy = e.clientY - py; px = e.clientX; py = e.clientY; wake(); }, { passive: true });
        document.addEventListener('pointerleave', () => { px = py = -9999; });
        const K = 30, C = 2 * Math.sqrt(K);                                     // critically damped: smooth, no bounce
        function spring(o, fx, fy, dt) {
            o.vx += (-K * o.dx - C * o.vx + fx) * dt; o.vy += (-K * o.dy - C * o.vy + fy) * dt;
            o.dx += o.vx * dt; o.dy += o.vy * dt;
            o.va += (-K * o.a - C * o.va) * dt; o.a += o.va * dt;
        }
        function push(cx, cy, R, strength) {
            const ddx = cx - px, ddy = cy - py, d = Math.hypot(ddx, ddy);
            if (d > R || d < 0.01) return [0, 0, 0];
            const f = (1 - d / R) ** 2 * strength;
            const tq = (ddx * pvy - ddy * pvx) * 0.0006 * (1 - d / R);
            return [ddx / d * f, ddy / d * f, tq];
        }
        let last = 0, running = true, looping = false;
        function wake() { if (!looping && running && live.size) { looping = true; last = 0; requestAnimationFrame(frame); } }
        function frame(now) {
            if (!running || !live.size) { looping = false; return; }
            const dt = Math.min(0.033, (now - (last || now)) / 1000) || 0.016; last = now;
            let busy = false;
            // read every position first, then write: no layout thrash
            const rects = blocks.map(b => live.has(b) ? b.getBoundingClientRect() : null);
            for (const b of bricks) {
                const r = rects[b.bi];
                if (!r || !b.on) continue;
                const [fx, fy, tq] = push(r.left + b.x + b.dx, r.top + b.y + b.dy, 120 + b.z * 40, 2000 + b.z * 1300);
                const was = Math.abs(b.dx) + Math.abs(b.dy) + Math.abs(b.a) * 40 > 0.08;
                if (!fx && !fy && !was) { if (b.moved) { b.el.style.transform = ''; b.moved = false; } continue; }
                spring(b, fx, fy, dt); b.va += tq * 14 * dt; b.a = clamp(b.a, -0.5, 0.5);
                b.el.style.transform = `translate3d(${b.dx.toFixed(2)}px,${b.dy.toFixed(2)}px,0) rotate(${b.a.toFixed(4)}rad)`;
                b.moved = true; busy = true;
            }
            const hr = rects[0];
            if (hero && hr) for (const L of letters) {
                if (L.ox == null) continue;
                const [fx, fy, tq] = push(hr.left + L.ox + L.dx, hr.top + L.oy + L.dy, 110, 1500);
                spring(L, fx, fy, dt); L.va += tq * 40 * dt;
                const moving = Math.abs(L.dx) + Math.abs(L.dy) + Math.abs(L.a) * 50 > 0.05 || fx || fy;
                if (moving || L.wasMoving) L.el.style.transform = moving ? `translate3d(${L.dx.toFixed(2)}px,${L.dy.toFixed(2)}px,0) rotate(${L.a.toFixed(4)}rad)` : '';
                L.wasMoving = moving; if (moving) busy = true;
            }
            pvx *= 0.8; pvy *= 0.8;
            if (busy || Math.abs(pvx) + Math.abs(pvy) > 0.5) requestAnimationFrame(frame); else looping = false;
        }
        const go = () => {
            layout(); blocks.forEach(b => io.observe(b));
        };
        if (root.classList.contains('show-intro')) {
            const mo = new MutationObserver(() => { if (!root.classList.contains('show-intro')) { mo.disconnect(); setTimeout(go, 250); } });
            mo.observe(root, { attributes: true, attributeFilter: ['class'] });
        }
        else setTimeout(go, 900);
        document.addEventListener('visibilitychange', () => { running = !document.hidden; });
        let rt; addEventListener('resize', () => { if (Math.abs(innerWidth - VW) < 2) return; clearTimeout(rt); rt = setTimeout(() => { layout(); bricks.forEach(b => { if (seen.has(b.blk)) { b.on = true; b.el.classList.add('on'); } }); }, 250); });
    }

    /* =====================================================================
       6. PHONES: the sport cards become a swipe carousel with dots
       ===================================================================== */
    function setupCarousel() {
        const grid = document.getElementById('tournamentsGrid');
        if (!grid) return;
        const bar = document.createElement('div');
        bar.className = 'tc-bar'; bar.setAttribute('aria-label', 'Sports');
        grid.after(bar);
        const cards = () => [...grid.querySelectorAll(':scope > .tourn-card')];
        function build() {
            const list = cards();
            bar.innerHTML = `<button type="button" class="tc-arrow prev" aria-label="Previous sport">&larr;</button>
                <div class="tc-dots">${list.map((c, i) => `<button type="button" class="tc-dot" aria-label="Show ${(c.querySelector('h3') || {}).textContent || 'sport ' + (i + 1)}"></button>`).join('')}</div>
                <span class="tc-count"><b>1</b> / ${list.length}</span>
                <button type="button" class="tc-arrow next" aria-label="Next sport">&rarr;</button>`;
            bar.querySelectorAll('.tc-dot').forEach((d, i) => d.addEventListener('click', () => go(i)));
            bar.querySelector('.prev').addEventListener('click', () => go(current() - 1));
            bar.querySelector('.next').addEventListener('click', () => go(current() + 1));
            mark();
        }
        const phone = () => innerWidth < 700;
        const padL = () => parseFloat(getComputedStyle(grid).paddingLeft) || 0;
        function current() {
            const list = cards();
            if (!phone()) {   // laptop: the first card that starts in view
                if (grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 4) return list.length - 1;
                let best = 0, bd = 1e9;
                list.forEach((c, i) => { const d = Math.abs(c.offsetLeft - padL() - grid.scrollLeft); if (d < bd) { bd = d; best = i; } });
                return best;
            }
            const mid = grid.scrollLeft + grid.clientWidth / 2;
            let best = 0, bd = 1e9;
            list.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
            return best;
        }
        function go(i) {
            const list = cards(); i = clamp(i, 0, list.length - 1);
            const c = list[i]; if (!c) return;
            const left = phone() ? c.offsetLeft - (grid.clientWidth - c.offsetWidth) / 2 : c.offsetLeft - padL();
            grid.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
        }
        // laptops: drag the row with the mouse
        let drag = null;
        grid.addEventListener('pointerdown', e => {
            if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button, a, input')) return;
            drag = { x: e.clientX, left: grid.scrollLeft, moved: false };
            grid.classList.add('dragging');
        });
        addEventListener('pointermove', e => {
            if (!drag) return;
            const dx = e.clientX - drag.x;
            if (Math.abs(dx) > 4) drag.moved = true;
            grid.scrollLeft = drag.left - dx;
        });
        addEventListener('pointerup', () => {
            if (!drag) return;
            grid.classList.remove('dragging');
            if (drag.moved) { go(current()); grid._justDragged = true; setTimeout(() => { grid._justDragged = false; }, 0); }
            drag = null;
        });
        grid.addEventListener('click', e => { if (grid._justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
        function mark() {
            const i = current();
            bar.querySelectorAll('.tc-dot').forEach((d, k) => d.classList.toggle('on', k === i));
            const b = bar.querySelector('.tc-count b'); if (b) b.textContent = i + 1;
            const n = cards().length;
            bar.querySelector('.prev').disabled = i === 0;
            bar.querySelector('.next').disabled = i === n - 1;
        }
        let tk; grid.addEventListener('scroll', () => { cancelAnimationFrame(tk); tk = requestAnimationFrame(mark); }, { passive: true });
        new MutationObserver(build).observe(grid, { childList: true });
        build();
    }

    const root = document.documentElement;

    document.addEventListener('DOMContentLoaded', () => {
        setupBuddies();
        setupCarousel();
        setupDividers();
        applyBrickCards();
        // other pages fill in their cards a moment later
        setTimeout(() => { applyBrickCards(); queueStuds(); }, 500);
        addEventListener('load', () => { applyBrickCards(); queueStuds(); });
        ['tournamentsGrid', 'boardSide', 'newsGrid', 'leaderboard', 'teamGroups', 'facultyFeature', 'winnersGrid', 'winStats'].forEach(id => { const el = document.getElementById(id); if (el) new MutationObserver(applyBrickCards).observe(el, { childList: true, subtree: true }); });
        (document.fonts ? Promise.all([document.fonts.ready, document.fonts.load('64px Anton'), document.fonts.load('700 16px Barlow')]).catch(() => {}) : Promise.resolve()).then(() => {
            applyStuds();
            setupFloatingBricks();
            ['tournamentsGrid', 'boardSide', 'newsGrid'].forEach(id => { const el = document.getElementById(id); if (el) new MutationObserver(queueStuds).observe(el, { childList: true, subtree: false }); });
            window.addEventListener('resize', queueStuds);
        });
    });
})();
