/**
 * Illustrated pictures for the sport cards. All drawn in code (original artwork, no photos),
 * so they stay sharp on every screen and load instantly.
 * artForSport() in js/data.js picks a scene by the sport's name.
 */
const SPORT_SCENES = (() => {
    const K = '#16130e', W = '#fffbf2', RED = '#d7263d', BLUE = '#2346c8', YEL = '#ffc82c', GRN = '#1f9e5a', WOOD = '#e9b872';
    const SK = ['#8d5a3b', '#c98a5e', '#a86f48', '#e0a878'];
    const g = (t, s) => `<g transform="${t}">${s}</g>`;
    const P = (d, f, w = 7, x = '') => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w}" ${x}/>`;
    const C = (x, y, r, f, w = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${K}" stroke-width="${w}"/>`;
    const R = (x, y, w, h, r, f, s = 7) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${K}" stroke-width="${s}"/>`;
    const L = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
    const tint = (d, o = .16) => `<path d="${d}" fill="#000" fill-opacity="${o}"/>`;
    const shine = (d, w = 8) => L(d, '#fff', w, 'stroke-opacity=".6"');
    const shadow = (x, y, rx, ry = 13) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" fill-opacity=".28"/>`;
    const speed = (a, c = W) => a.map(([x, y, x2, y2, w]) => L(`M${x} ${y}L${x2} ${y2}`, c, w || 8, 'stroke-opacity=".9"')).join('');
    let uid = 0;

    /* backdrop: sun rays, soft dots, and a floor with its own lines */
    function scene(sky, floor, lines, art, o = {}) {
        const h = o.h || 318, cx = o.cx || 400, cy = o.cy || 215;
        let rays = '';
        for (let i = 0; i < 24; i += 2) {
            const a = i * Math.PI / 12, b = a + Math.PI / 12;
            rays += `M${cx} ${cy}L${(cx + 900 * Math.cos(a)).toFixed()} ${(cy + 900 * Math.sin(a)).toFixed()}L${(cx + 900 * Math.cos(b)).toFixed()} ${(cy + 900 * Math.sin(b)).toFixed()}Z`;
        }
        let dots = '';
        for (let r = 0; r < 6; r++) for (let c = 0; c < 9 - r; c++) dots += `<circle cx="${18 + c * 26 + (r % 2) * 13}" cy="${18 + r * 23}" r="${(7 - r * .9 - c * .35).toFixed(1)}"/>`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice"><rect width="800" height="450" fill="${sky}"/><path d="${rays}" fill="#fff" fill-opacity=".13"/><g fill="#fff" fill-opacity=".22">${dots}</g><rect y="${h}" width="800" height="${450 - h}" fill="${floor}"/><g fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="6">${lines}</g><path d="M0 ${h}H800" stroke="${K}" stroke-width="7"/><g stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    const net = (x, y, w, h, s = 26, c = W) => {
        let d = '';
        for (let i = 0; i <= w; i += s) d += `M${x + i} ${y}v${h}`;
        for (let j = 0; j <= h; j += s) d += `M${x} ${y + j}h${w}`;
        return L(d, c, 3, 'stroke-opacity=".75"');
    };
    const courtNet = (y, h, post = 330) => net(60, y, 680, h, 24) + R(56, y - 10, 688, 20, 4, W, 6) + R(44, y - 22, 18, post - y + 22, 5, YEL, 6) + R(738, y - 22, 18, post - y + 22, 5, YEL, 6);

    /* ---- equipment ---- */
    const football = (x, y, r) => {
        const id = 'f' + (++uid), pt = (a, d) => [(d * Math.sin(a)).toFixed(1), (-d * Math.cos(a)).toFixed(1)];
        let s = '', T = Math.PI * 2 / 5;
        s += `<polygon points="${[0, 1, 2, 3, 4].map(i => pt(i * T, 34)).join(' ')}" fill="${K}"/>`;
        for (let i = 0; i < 5; i++) {
            s += L(`M${pt(i * T, 34).join(' ')}L${pt(i * T, 68).join(' ')}`, K, 5);
            s += `<polygon points="${[pt(i * T, 68), pt(i * T + .36, 80), pt(i * T + .3, 104), pt(i * T - .3, 104), pt(i * T - .36, 80)].join(' ')}" fill="${K}"/>`;
            s += L(`M${pt(i * T + .36, 80).join(' ')}L${pt((i + 1) * T - .36, 80).join(' ')}`, K, 5);
        }
        return g(`translate(${x} ${y}) rotate(14) scale(${r / 100})`, `<clipPath id="${id}"><circle r="100"/></clipPath><circle r="100" fill="${W}"/><g clip-path="url(#${id})">${s}${tint('M-100 20A100 100 0 0 0 100 20A110 90 0 0 1 -100 20Z', .2)}</g><circle r="100" fill="none" stroke="${K}" stroke-width="${700 / r}"/>`);
    };
    const volleyball = (x, y, r, a = YEL, b = BLUE) => {
        const id = 'v' + (++uid);
        let s = '';
        for (let i = 0; i < 3; i++) s += g(`rotate(${i * 120})`, `<path d="M0 0C10 -50 60 -80 110 -70L110 60C80 20 40 0 0 0Z" fill="${i === 1 ? W : i ? b : a}"/>` + L('M0 0C10 -50 60 -80 110 -70M0 0C40 0 80 20 110 60M6 -22C40 -46 74 -52 112 -40M14 -6C50 -16 80 -12 112 8', K, 5));
        return g(`translate(${x} ${y}) scale(${r / 100})`, `<clipPath id="${id}"><circle r="100"/></clipPath><circle r="100" fill="${W}"/><g clip-path="url(#${id})">${s}${tint('M-100 20A100 100 0 0 0 100 20A110 90 0 0 1 -100 20Z', .18)}</g><circle r="100" fill="none" stroke="${K}" stroke-width="${700 / r}"/>` + shine('M-66 -42A78 78 0 0 1 -34 -70', 10));
    };
    const cricketBall = (x, y, r, rot = 20) => g(`translate(${x} ${y}) rotate(${rot}) scale(${r / 100})`,
        `<circle r="100" fill="${RED}" stroke="${K}" stroke-width="${700 / r}"/>` + tint('M-98 16A100 100 0 0 0 98 16A110 84 0 0 1 -98 16Z', .22) +
        L('M-14 -97Q18 0 -14 97M14 -97Q46 0 14 97', W, 6) + L('M-1 -84l18 3M8 -60l20 2M14 -34l20 0M16 -8l20 0M16 18l20 -1M12 44l20 -3M4 70l19 -4', W, 7) + shine('M-72 -36A80 80 0 0 1 -44 -66', 11));
    const bat = (x, y, rot, s = 1, grip = BLUE) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
        R(-11, -190, 22, 100, 9, grip) + L('M-9 -170l18 8M-9 -150l18 8M-9 -130l18 8', W, 4) +
        P('M-13 -98L13 -98L34 -70V120Q34 146 0 146Q-34 146 -34 120V-70Z', WOOD) + tint('M8 -92L34 -70V120Q34 146 0 146Q12 130 12 100Z', .15) + L('M-14 -50V96M0 -30V60', '#b98545', 4) + R(-34, -34, 68, 40, 0, RED, 5));
    const stumps = (x, y, s = 1, hit = false) => g(`translate(${x} ${y}) scale(${s})`, hit
        ? g('rotate(-17 -34 0)', R(-42, -170, 16, 170, 6, WOOD, 6)) + R(-8, -170, 16, 170, 6, WOOD, 6) + g('rotate(20 34 0)', R(26, -170, 16, 170, 6, WOOD, 6)) + g('rotate(-28 -40 -206)', R(-66, -212, 46, 12, 6, YEL, 5)) + g('rotate(34 48 -214)', R(26, -220, 46, 12, 6, YEL, 5))
        : [-34, 0, 34].map(i => R(i - 8, -170, 16, 170, 6, WOOD, 6)).join('') + R(-42, -181, 40, 11, 5, YEL, 5) + R(2, -181, 40, 11, 5, YEL, 5));
    const racket = (x, y, rot, s, c) => {
        const id = 'r' + (++uid); let d = '';
        for (let i = -80; i <= 80; i += 20) d += `M${i} -210V10M-90 ${i - 95}H90`;
        return g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`, R(-6, 0, 12, 110, 4, '#cfd4e2', 6) + R(-13, 96, 26, 104, 9, K, 6) + L('M-10 116l20 9M-10 138l20 9M-10 160l20 9', c, 6) +
            `<clipPath id="${id}"><ellipse cy="-95" rx="72" ry="94"/></clipPath><ellipse cy="-95" rx="72" ry="94" fill="#fff" fill-opacity=".28"/><g clip-path="url(#${id})">${L(d, W, 3.5)}</g><ellipse cy="-95" rx="74" ry="96" fill="none" stroke="${K}" stroke-width="22"/><ellipse cy="-95" rx="74" ry="96" fill="none" stroke="${c}" stroke-width="10"/>`);
    };
    const shuttle = (x, y, rot, s) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
        P('M-24 0L-66 -112Q-50 -130 -36 -114Q-20 -134 0 -116Q20 -134 36 -114Q50 -130 66 -112L24 0Z', W) + L('M-12 0L-36 -112M0 0V-114M12 0L36 -112', K, 4) + L('M-38 -40H38M-52 -76H52', RED, 6) + P('M-28 -4H28V14A28 28 0 0 1 -28 14Z', RED) + shine('M-14 8v8', 7));
    const ttBat = (x, y, rot, s, c) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
        R(-17, 74, 34, 96, 10, WOOD) + L('M0 92V152', '#b98545', 5) + P('M-34 84Q-100 60 -100 -14A100 100 0 0 1 100 -14Q100 60 34 84Z', c) + tint('M60 -92A100 100 0 0 1 34 84L-10 84Q92 40 60 -92Z', .18) + L('M-46 66H46', K, 6) + shine('M-74 -30A76 76 0 0 1 -34 -80', 10));
    const paddle = (x, y, rot, s, c) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
        R(-17, 90, 34, 100, 10, K) + L('M-13 114l26 10M-13 136l26 10M-13 158l26 10', W, 5) + P('M-22 104L-76 58V-92Q-76 -126 -42 -126H42Q76 -126 76 -92V58L22 104Z', c) + `<rect x="-54" y="-102" width="108" height="146" rx="16" fill="none" stroke="#fff" stroke-width="7"/>` + L('M-30 14L30 -72M-4 24L42 -40', '#fff', 10, 'stroke-opacity=".55"') + tint('M44 -126Q76 -126 76 -92V58L22 104L4 104L52 50Z', .15));
    const pickleBall = (x, y, r) => g(`translate(${x} ${y}) scale(${r / 100})`, `<circle r="100" fill="#f4f13c" stroke="${K}" stroke-width="${700 / r}"/>` + [[0, 0], [-46, -26], [44, -34], [-2, -60], [-40, 32], [46, 24], [4, 58]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="13" ry="14" fill="${K}" fill-opacity=".8"/>`).join('') + tint('M-98 16A100 100 0 0 0 98 16A110 84 0 0 1 -98 16Z', .14));
    const plate = (x, y, rx, ry, c) => `<ellipse cx="${x + 12}" cy="${y}" rx="${rx}" ry="${ry}" fill="${K}" stroke="${K}" stroke-width="7"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${K}" stroke-width="7"/><ellipse cx="${x}" cy="${y}" rx="${rx * .62}" ry="${ry * .66}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="5"/><ellipse cx="${x}" cy="${y}" rx="${rx * .24}" ry="${ry * .22}" fill="#cfd4e2" stroke="${K}" stroke-width="5"/>`;

    /* ---- players: j = joint positions, drawn as chunky outlined limbs ---- */
    function player(j, shirt, skin, o = {}) {
        const line = (pts, c, w) => { const d = 'M' + pts.map(p => p.join(' ')).join('L'); return L(d, K, w + 12) + L(d, c, w); };
        const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const arm = a => line([j.sh, ...a], skin, 20) + line([j.sh, mid(j.sh, a[0], .6)], shirt, 24);
        const leg = l => line([j.hip, ...l], skin, 24) + line([j.hip, mid(j.hip, l[0], .75)], o.shorts || K, 30) +
            line([[l[1][0] - 3, l[1][1]], [l[1][0] + (o.dir || 1) * 20, l[1][1] + 3]], W, 15);
        const [hx, hy] = j.head, d = o.dir || 1;
        const hair = o.girl ? P(`M${hx - d * 14} ${hy - 20}Q${hx - d * 66} ${hy - 22} ${hx - d * 60} ${hy + 30}Q${hx - d * 36} ${hy + 8} ${hx - d * 20} ${hy + 6}Z`, '#2a1c14', 6) : '';
        return leg(j.legB) + arm(j.armB) + line([j.sh, j.hip], shirt, 46) + leg(j.legF) + hair + C(hx, hy, 27, skin, 6) +
            `<path d="M${hx - 27} ${hy - 1}A27 27 0 0 1 ${hx + 27} ${hy - 1}Q${hx + d * 6} ${hy - 14} ${hx - d * 10} ${hy - 9}Q${hx - d * 14} ${hy + 6} ${hx - d * 27} ${hy + 6}Z" fill="#2a1c14"/>` +
            `<circle cx="${hx + d * 13}" cy="${hy + 3}" r="3.6" fill="${K}"/>` + arm(j.armF);
    }

    const persp = `<path d="M150 450L270 318M650 450L530 318M60 384H740"/>`;
    const S = {};
    /* ---- the scenes ---- */
    S.carrom = scene('#c8442f', '#8f2c20', '', shadow(400, 420, 330, 16) +
        P('M190 96H610L720 392H80Z', '#7a4521', 9) + P('M212 116H588L680 372H120Z', '#f3cf91', 6) +
        L('M262 158H538L590 330H210Z', K, 4) + `<ellipse cx="400" cy="238" rx="74" ry="46" fill="none" stroke="${RED}" stroke-width="7"/>` +
        [[232, 132, 19, 11], [568, 132, 19, 11], [152, 354, 25, 14], [648, 354, 25, 14]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${K}"/>`).join('') +
        [[400, 226, RED], [356, 214, W], [444, 214, K], [366, 250, K], [434, 250, W], [400, 268, W], [400, 190, K], [520, 176, W], [296, 186, K], [560, 262, K]].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y + 9}" rx="24" ry="14" fill="${K}"/><ellipse cx="${x}" cy="${y}" rx="24" ry="14" fill="${c}" stroke="${K}" stroke-width="5"/><ellipse cx="${x}" cy="${y}" rx="12" ry="6.5" fill="none" stroke="${c === K ? '#8b857a' : K}" stroke-width="3"/>`).join('') +
        speed([[276, 372, 304, 340], [312, 384, 334, 352], [244, 354, 276, 326]], RED) +
        `<ellipse cx="352" cy="330" rx="36" ry="21" fill="${K}"/><ellipse cx="352" cy="318" rx="36" ry="21" fill="${BLUE}" stroke="${K}" stroke-width="6"/><ellipse cx="352" cy="318" rx="18" ry="10" fill="${YEL}" stroke="${K}" stroke-width="4"/>`, { h: 330 });

    const base = (x, y, w, c) => P(`M${x - w} ${y}Q${x - w} ${y - 30} ${x - w * .72} ${y - 34}H${x + w * .72}Q${x + w} ${y - 30} ${x + w} ${y}Q${x} ${y + 26} ${x - w} ${y}Z`, c);
    let sq = ''; for (let r = 0; r < 3; r++) for (let c = -7; c < 7; c++) if ((r + c + 20) % 2) { const y = [300, 336, 384, 450], f = v => 400 + v * (70 + r * 24), n = v => 400 + v * (94 + r * 24); sq += `M${f(c)} ${y[r]}L${f(c + 1)} ${y[r]}L${n(c + 1)} ${y[r + 1]}L${n(c)} ${y[r + 1]}Z`; }
    S.chess = scene('#ffb81c', '#fff3d6', `<path d="${sq}" fill="${K}" stroke="none"/>`,
        shadow(400, 404, 100) + base(400, 392, 88, W) + P('M344 358Q356 300 326 262Q296 270 276 254Q262 238 280 220L330 172Q336 128 386 108L398 82L418 108Q492 134 484 250Q480 316 458 358Z', W) + tint('M430 114Q492 140 484 250Q480 316 458 358H420Q462 230 430 114Z', .16) + L('M418 126Q452 160 444 222M394 128Q380 128 372 142', K, 6) + `<circle cx="352" cy="180" r="8" fill="${K}"/>` + L('M286 238l14 -4', K, 6) + L('M352 338H452', K, 6) +
        shadow(618, 398, 66) + base(618, 388, 58, RED) + P('M584 354Q606 310 600 268H636Q630 310 652 354Z', RED) + R(588, 256, 60, 18, 8, RED) + C(618, 226, 36, RED) + shine('M600 216A22 22 0 0 1 612 205', 7) +
        shadow(182, 398, 66) + base(182, 388, 58, BLUE) + P('M150 354Q168 292 162 226H202Q196 292 214 354Z', BLUE) + P('M142 178H160V192H173V178H191V192H204V178H222V226H142Z', BLUE) + shine('M156 206v8', 7), { h: 300 });

    S.tabletennis = scene('#e8462f', '#7d1f18', '', shadow(400, 436, 330, 10) + P('M90 318H710L790 420H10Z', '#1b5fc0', 8) + L('M400 322V416M104 330H696', W, 7) + net(120, 268, 560, 60, 18) + R(112, 260, 576, 14, 4, W, 6) + R(106, 256, 14, 82, 4, K, 3) + R(680, 256, 14, 82, 4, K, 3) +
        ttBat(286, 184, -28, 1.2, '#b3172c') + ttBat(560, 206, 30, .92, '#26242b') + speed([[424, 88, 468, 64], [434, 118, 484, 100], [424, 58, 452, 40]]) + C(410, 116, 27, W, 6) + tint('M385 122A27 27 0 0 0 435 122A30 24 0 0 1 385 122Z', .2), { h: 330 });

    S.badminton = scene('#6a3fb5', '#1f9e5a', persp, courtNet(240, 66, 344) + racket(292, 232, 34, 1.12, YEL) + speed([[452, 96, 504, 62, 9], [470, 142, 530, 112, 9], [446, 58, 480, 34, 9]]) + shuttle(560, 214, 42, 1.12));

    let cage = net(0, 0, 800, 300, 44, '#fff');
    S.boxcricket = scene('#1c9a58', '#127042', persp, cage + shadow(196, 398, 66) + stumps(196, 396, 1.12) + shadow(430, 414, 90) + bat(438, 262, 34, 1.12) + speed([[640, 250, 560, 212, 10], [664, 212, 596, 180, 10], [636, 292, 566, 256, 10]]) + cricketBall(676, 164, 54));
    S.girlscricket = scene('#d6407f', '#1f9e5a', persp, cage + shadow(560, 408, 70) + stumps(604, 400, 1.05) + shadow(330, 412, 100) +
        player({ head: [318, 118], sh: [316, 180], hip: [300, 268], legB: [[262, 324], [226, 392]], legF: [[352, 322], [362, 396]], armB: [[360, 216], [404, 194]], armF: [[368, 236], [412, 206]] }, BLUE, SK[3], { girl: true, shorts: '#1a2f8c' }) +
        g('translate(412 200) rotate(-128) scale(.72)', bat(0, 130, 180, 1, RED).replace('translate(0 130) rotate(180)', 'translate(0 160) rotate(0)')) + cricketBall(716, 186, 40));
    S.overarm = scene('#2346c8', '#c79a5b', `<path d="M250 450L340 318M550 450L460 318M280 408H520" />`, shadow(566, 402, 90) + stumps(566, 398, 1.32, true) +
        P('M306 236Q170 170 20 176Q110 200 96 214Q40 222 14 250Q110 246 130 262Q92 284 66 316Q190 300 300 300Z', YEL, 6) + P('M300 250Q200 208 110 212Q170 230 160 244Q190 252 180 270Q240 276 300 288Z', '#f26a1b', 0) + cricketBall(352, 254, 94, 12) + speed([[482, 214, 506, 194, 9], [488, 262, 514, 262, 9], [478, 308, 502, 326, 9]]));

    S.kabaddi = scene('#f26a1b', '#2346c8', `<path d="M400 318V450M210 318L130 450M590 318L670 450"/>`, shadow(250, 410, 120) + shadow(586, 410, 120) +
        player({ head: [652, 146], sh: [640, 206], hip: [648, 288], legB: [[694, 336], [708, 400]], legF: [[606, 336], [614, 402]], armB: [[600, 240], [548, 226]], armF: [[586, 236], [540, 258]] }, GRN, SK[1], { dir: -1 }) +
        player({ head: [538, 160], sh: [528, 220], hip: [546, 300], legB: [[590, 346], [604, 404]], legF: [[502, 344], [512, 406]], armB: [[486, 218], [444, 194]], armF: [[480, 248], [434, 238]] }, GRN, SK[2], { dir: -1 }) +
        player({ head: [294, 160], sh: [266, 212], hip: [214, 278], legB: [[154, 330], [84, 384]], legF: [[294, 316], [300, 398]], armB: [[222, 184], [168, 158]], armF: [[328, 236], [396, 214]] }, RED, SK[0]) + speed([[60, 214, 120, 214, 9], [36, 252, 112, 252, 9], [60, 290, 110, 290, 9]]));

    S.football = scene('#12a064', '#0d6e47', `<path d="M100 450L190 318M700 450L610 318"/>`, R(-12, 262, 824, 62, 0, YEL, 7) + L('M0 293H800', RED, 12) + `<rect x="170" y="66" width="460" height="254" fill="#0b5a3b"/>` + net(170, 70, 460, 250, 30) + L('M164 326V64H636V326', K, 24) + L('M164 326V64H636V326', W, 12) + shadow(400, 414, 110, 15) + speed([[206, 372, 276, 316, 11], [184, 326, 260, 282, 11], [250, 402, 308, 350, 11]]) + football(406, 244, 122));
    S.volleyball = scene('#2346c8', '#f28a2e', persp, courtNet(222, 96, 350) + shadow(400, 414, 90) + speed([[214, 292, 276, 238, 10], [196, 242, 262, 204, 10], [252, 328, 304, 278, 10]]) + volleyball(400, 168, 118));
    S.footvolley = scene('#26b4d9', '#f3cf83', '', C(660, 92, 48, YEL, 6) + P('M0 318V282Q90 262 190 286T400 284T620 282T800 288V318Z', '#1b86c4', 6) + `<g fill="#000" fill-opacity=".14">${[[70, 350], [160, 424], [330, 376], [500, 430], [640, 372], [744, 426]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="16" ry="5"/>`).join('')}</g>` +
        net(470, 196, 330, 72, 24) + R(462, 186, 344, 18, 4, W, 6) + R(452, 170, 20, 226, 6, RED, 6) + shadow(246, 412, 110) +
        player({ head: [160, 158], sh: [180, 214], hip: [226, 282], legB: [[246, 342], [226, 404]], legF: [[306, 254], [372, 196]], armB: [[222, 176], [260, 136]], armF: [[134, 244], [88, 214]] }, YEL, SK[2], { shorts: BLUE }) + speed([[424, 212, 448, 186, 9], [392, 160, 398, 130, 9]]) + football(432, 118, 54));
    S.throwball = scene('#e23f74', '#2346c8', persp, courtNet(226, 80, 350) + shadow(256, 414, 90) +
        player({ head: [246, 136], sh: [246, 198], hip: [244, 286], legB: [[204, 342], [176, 402]], legF: [[290, 338], [302, 404]], armB: [[202, 236], [240, 262]], armF: [[312, 168], [348, 108]] }, YEL, SK[1], { girl: true }) + speed([[398, 120, 456, 100, 10], [398, 154, 460, 142, 10], [404, 84, 446, 62, 10]]) + volleyball(548, 124, 74, RED, W));

    const puller = (x, d, c, s, girl) => player({ head: [x - d * 48, 172], sh: [x - d * 30, 230], hip: [x - d * 6, 304], legB: [[x + d * 40, 338], [x + d * 62, 400]], legF: [[x + d * 60, 322], [x + d * 104, 392]], armB: [[x + d * 24, 262], [x + d * 66, 246]], armF: [[x + d * 10, 270], [x + d * 44, 250]] }, c, s, { dir: d, girl });
    S.tugofwar = scene('#d7263d', '#2b9a4f', `<path d="M400 318V450" stroke-dasharray="16 14"/>`, shadow(190, 412, 180) + shadow(610, 412, 180) + L('M0 262Q200 238 400 250T800 262', K, 26) + L('M0 262Q200 238 400 250T800 262', '#f3d9a4', 15) + L('M0 262Q200 238 400 250T800 262', '#b98545', 15, 'stroke-dasharray="4 16" stroke-linecap="butt"') +
        puller(124, 1, BLUE, SK[1]) + puller(252, 1, BLUE, SK[0]) + puller(676, -1, YEL, SK[3]) + puller(548, -1, YEL, SK[2]) + P('M388 244H412V318L400 304L388 318Z', RED, 6));

    S.armwrestling = scene('#26242b', '#7a4521', `<path d="M0 372H800M120 318V372M360 318V372M640 318V372M240 372V450M500 372V450" stroke="${K}" stroke-opacity=".5"/>`,
        `<path d="M400 36L424 96L486 62L470 124L548 126L488 170L560 210L240 210L312 170L252 126L330 124L314 62L376 96Z" fill="${YEL}" stroke="${K}" stroke-width="7"/>` + shadow(210, 380, 120) + shadow(590, 380, 120) +
        P('M66 450L92 330Q140 300 206 330L264 372Q276 404 236 414L160 450Z', BLUE) + P('M734 450L708 330Q660 300 594 330L536 372Q524 404 564 414L640 450Z', RED) +
        P('M190 398Q176 356 220 318L338 188L406 242L300 368Q250 420 190 398Z', SK[3]) + tint('M190 398Q250 420 300 368L406 242L388 228L280 350Q240 390 186 380Z', .15) +
        P('M610 398Q624 356 580 318L462 188L394 242L500 368Q550 420 610 398Z', SK[0]) + tint('M610 398Q550 420 500 368L394 242L410 230L516 350Q556 390 614 380Z', .18) +
        P('M326 190L352 126Q366 108 392 114L436 122Q458 130 456 154L446 220Q438 246 408 246L360 236Z', SK[3]) +
        P('M474 190L456 130Q446 112 420 114L380 118Q360 126 366 146Q376 158 396 154Q374 160 378 178Q384 190 402 184Q384 194 392 210Q400 218 414 212Q404 226 418 236Q440 244 462 226Z', SK[0]) + P('M352 128Q356 96 388 94Q418 94 424 116Q416 132 390 130Q372 136 366 152Z', SK[3], 6) +
        g('rotate(47 262 304)', R(222, 278, 30, 78, 6, W, 6)) + g('rotate(-47 538 304)', R(548, 278, 30, 78, 6, W, 6)), { h: 340, cy: 150 });

    S.pickleball = scene('#0f9f8f', '#2346c8', persp, courtNet(254, 60, 350) + paddle(280, 216, -24, 1.18, '#f2542d') + speed([[420, 246, 474, 214, 10], [432, 206, 484, 180, 10], [430, 288, 478, 254, 10]]) + pickleBall(572, 168, 74));

    S.hyrox = scene('#ffc82c', '#2a2d39', `<path d="M0 384H800" stroke="${YEL}" stroke-dasharray="40 26"/>`, `<path d="M0 60L800 -20V20L0 100Z" fill="${K}"/><path d="M0 116L800 36V48L0 128Z" fill="${K}"/>` + shadow(270, 408, 130) + shadow(560, 408, 170) +
        P('M470 396L450 372H716L742 348V396Z', RED) + R(498, 176, 18, 200, 6, '#cfd4e2') + R(664, 176, 18, 200, 6, '#cfd4e2') + R(572, 210, 20, 160, 6, '#cfd4e2') + [[526, 336], [526, 300], [526, 264]].map(([x, y], i) => R(x, y, 114, 34, 9, i === 1 ? YEL : K, 6)).join('') + L('M540 317H626', W, 4, 'stroke-opacity=".5"') +
        player({ head: [360, 144], sh: [336, 202], hip: [270, 268], legB: [[214, 322], [146, 384]], legF: [[330, 318], [320, 396]], armB: [[404, 236], [486, 230]], armF: [[400, 258], [492, 262]] }, BLUE, SK[1]) + speed([[96, 190, 178, 190, 9], [64, 230, 164, 230, 9], [90, 270, 160, 270, 9]], K));

    S.deadlift = scene('#6a3fb5', '#26242b', `<path d="M90 450L160 330H640L710 450" />`, shadow(400, 416, 330, 16) +
        [[-1, 1]].map(() => { const sh = SK[2]; const ln = (d, c, w) => L(d, K, w + 13) + L(d, c, w);
            return ln('M370 270L320 316L342 392', sh, 32) + ln('M430 270L480 316L458 392', sh, 32) + ln('M372 262L330 304', K, 40) + ln('M428 262L470 304', K, 40) + ln('M330 398H346', W, 20) + ln('M454 398H470', W, 20) + P('M322 152Q400 118 478 152L450 268Q400 286 350 268Z', RED) + P('M348 246Q400 262 452 246L450 276Q400 292 350 276Z', '#7a4521', 6) + R(386, 248, 28, 30, 5, YEL, 5) +
                C(400, 102, 35, sh) + `<path d="M365 100A35 35 0 0 1 435 100Q400 78 365 100Z" fill="#2a1c14"/><circle cx="388" cy="108" r="4" fill="${K}"/><circle cx="412" cy="108" r="4" fill="${K}"/>` + L('M382 96l12 4M418 96l-12 4', K, 5) + R(391, 121, 18, 7, 3, W, 3); })[0] +
        L('M60 300Q400 268 740 300', K, 20) + L('M60 300Q400 268 740 300', '#cfd4e2', 9) +
        [['M328 166L286 226L302 284', 1], ['M472 166L514 226L498 284', 1]].map(([d]) => L(d, K, 41) + L(d, SK[2], 28)).join('') + C(302, 284, 19, SK[2], 6) + C(498, 284, 19, SK[2], 6) +
        plate(196, 300, 26, 84, YEL) + plate(156, 300, 32, 106, RED) + plate(112, 302, 32, 106, BLUE) + plate(592, 300, 26, 84, YEL) + plate(632, 300, 32, 106, RED) + plate(676, 302, 32, 106, BLUE), { h: 330 });
    return S;
})();

function sceneForSport(sport) {
    const s = String(sport || '').toLowerCase(), S = SPORT_SCENES;
    if (/girl/.test(s) && /cricket/.test(s)) return S.girlscricket;
    if (/overarm/.test(s)) return S.overarm;
    if (/cricket/.test(s)) return S.boxcricket;
    if (/foot ?volley/.test(s)) return S.footvolley;
    if (/football|soccer|futsal/.test(s)) return S.football;
    const rules = [['kabaddi', 'kabaddi'], ['throw ?ball', 'throwball'], ['volley', 'volleyball'], ['badminton', 'badminton'], ['tug', 'tugofwar'], ['chess', 'chess'], ['table ?tennis', 'tabletennis'], ['carrom', 'carrom'], ['arm.?wrest', 'armwrestling'], ['pickle', 'pickleball'], ['hyrox', 'hyrox'], ['dead ?lift', 'deadlift']];
    const hit = rules.find(r => new RegExp(r[0]).test(s));
    return hit ? S[hit[1]] : '';
}
