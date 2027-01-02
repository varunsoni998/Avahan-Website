/**
 * AVAHAN · schedule, draws and results
 * ------------------------------------
 * Shared by the admin area (js/admin-schedule.js) and the participants' app (/app/).
 * It is kept in its own live record, site/schedule, away from everything else on the website:
 *   { draws: [ { id, sport, mode, cat, solo, matches: [ { id, n, r, a, b, fa, fb, day, t, v, s, sa, sb, w, l, p } ] } ] }
 *   a / b    the two sides            fa / fb  the match whose winner takes that place
 *   s        '' | 'live' | 'done'     w        'a' | 'b' | ''       sa / sb  scores
 *   l        a name of its own, such as "Third place"               p        [1st, 2nd, 3rd] for timed events
 */
const FEST_DAYS = ['2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17'];
const DRAW_MODES = { intra: 'VCET', inter: 'Other colleges', faculty: 'Faculty', all: 'Open to all' };
const DRAW_SPORTS = {   // art, minutes for a match, matches at once, categories
    'tourn-box-cricket': ['box-cricket-boys', 30, 1], 'tourn-girls-cricket': ['box-cricket-girls', 25, 1], 'tourn-overarm-cricket': ['overarm-cricket', 40, 1],
    'tourn-kabaddi': ['kabaddi', 35, 1, ['Boys', 'Girls']], 'tourn-rink-football': ['rink-football', 35, 1], 'tourn-volleyball': ['volleyball', 45, 1],
    'tourn-footvolley': ['footvolley', 25, 1], 'tourn-throwball': ['throwball', 30, 1], 'tourn-tugofwar': ['tug-of-war', 15, 1, ['Boys', 'Girls']],
    'tourn-badminton': ['badminton', 25, 2, ['Singles', 'Doubles', 'Mixed doubles']], 'tourn-table-tennis': ['table-tennis', 20, 2, ['Singles', 'Doubles', 'Departmental']],
    'tourn-pickleball': ['pickleball', 20, 1, ['Singles', 'Doubles']], 'tourn-carrom': ['carrom', 30, 4, ['Singles', 'Doubles', 'Departmental']],
    'tourn-chess': ['chess', 25, 8, ['Singles', 'Team of 3']], 'tourn-armwrestling': ['arm-wrestling', 5, 1, ['Under 65 kg', 'Under 75 kg', 'Under 85 kg', 'Open']],
    'tourn-hyrox': ['hyrox', 0, 1, ['Boys', 'Girls', 'Mixed']], 'tourn-deadlift': ['deadlift', 0, 1, ['Below 65 kg', '65–75 kg', '75–85 kg', 'Above 85 kg']]
};
const DRAW_TEAM_CATS = ['', 'Boys', 'Girls', 'Departmental', 'Team of 3'];   // here the sides are departments, not people
const drawArt = id => (DRAW_SPORTS[id] || [''])[0];
const drawCats = id => (DRAW_SPORTS[id] || [])[3] || [''];
const drawSolo = id => (DRAW_SPORTS[id] || [0, 20])[1] === 0;   // everyone competes together, the result is 1st, 2nd, 3rd

const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const toMin = t => { const [h, m] = String(t || '0:0').split(':'); return +h * 60 + +m; };
const toTime = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const sayTime = t => { if (!t) return 'Time soon'; const n = toMin(t), h = Math.floor(n / 60); return `${h % 12 || 12}:${String(n % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const sayDay = d => d ? `${+d.slice(8)} Jan` : 'Day soon';
const whenKey = m => `${m.day || '9'} ${m.t || '99'}`;
const byWhen = (x, y) => whenKey(x.m || x).localeCompare(whenKey(y.m || y)) || (x.m || x).n - (y.m || y).n;

/* Three COMPS teams become COMPS A, COMPS B and COMPS C. One stays COMPS. */
function teamNames(counts) {
    return Object.entries(counts).flatMap(([d, n]) => n > 1 ? [...Array(n)].map((_, i) => `${d} ${'ABCDEFGH'[i]}`) : n ? [d] : []);
}
const teamBase = s => String(s || '').replace(/ [A-H]$/, '');

/* A knockout draw: byes go to the front, and two teams of one department do not meet in round 1 if it can be avoided */
function makeKnockout(names, opt) {
    let list = names.slice();
    const size = Math.max(2, 2 ** Math.ceil(Math.log2(list.length))), byes = size - list.length;
    // seat 2k plays seat 2k+1; the byes are spread over the draw
    const pairs = size / 2, byeAt = new Set(), order = [];
    for (let step = pairs; order.length < pairs; step /= 2) for (let i = 0; i < pairs && order.length < pairs; i += Math.max(1, step)) if (!order.includes(i)) order.push(i);
    order.slice(0, byes).forEach(i => byeAt.add(i));
    const seat = arr => { const q = arr.slice(); return [...Array(pairs)].map((_, i) => byeAt.has(i) ? [q.shift(), null] : [q.shift(), q.shift()]); };
    let seats = seat(list);
    if (opt.mix !== false) {
        let best = Infinity;
        for (let k = 0; k < 150 && best; k++) {
            for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
            const s = seat(list), clash = s.filter(([a, b]) => b && teamBase(a) === teamBase(b)).length;
            if (clash < best) { best = clash; seats = s; }
        }
    }
    const matches = [];
    const add = (r, A, B) => { const m = { id: newId('m'), n: matches.length + 1, r, a: A.name || '', b: B.name || '', s: '', sa: '', sb: '', w: '' }; if (A.id) m.fa = A.id; if (B.id) m.fb = B.id; matches.push(m); return { id: m.id }; };
    let row = seats.map(([a, b]) => b === null ? { name: a } : add(0, { name: a }, { name: b })), r = 1;
    while (row.length > 1) { const next = []; for (let i = 0; i < row.length; i += 2) next.push(add(r, row[i], row[i + 1])); row = next; r++; }
    return setTimes(matches, opt);
}

/* Gives every match a day and a time. A round starts only when the one before it is over; after 6 pm it goes on the next morning. */
function setTimes(matches, opt) {
    const first = toMin(opt.t), len = Math.max(1, +opt.len || 20), at = Math.max(1, +opt.at || 1);
    let d = Math.max(0, FEST_DAYS.indexOf(opt.day)), now = first, used = 0, round = null;
    const step = () => { now += len; used = 0; if (now + len > Math.max(18 * 60, first + len) && d < FEST_DAYS.length - 1) { d++; now = first; } };
    matches.forEach(m => {
        if (used >= at || (round !== null && m.r !== round && used)) step();
        round = m.r; used++;
        m.day = FEST_DAYS[d]; m.t = toTime(Math.min(now, 23 * 60 + 59)); m.v = opt.v || '';
    });
    return matches;
}

const findMatch = (d, id) => d.matches.find(m => m.id === id);
function lastRound(d) { return Math.max(...d.matches.filter(m => !m.l).map(m => m.r), 0); }
function roundName(d, m) {
    if (d.solo) return 'Event';
    if (m.l) return m.l;
    const left = lastRound(d) - m.r;
    return left === 0 ? 'Final' : left === 1 ? 'Semi-final' : left === 2 ? 'Quarter-final' : `Round ${m.r + 1}`;
}
function sideName(d, m, side) {
    if (m[side]) return m[side];
    const from = m['f' + side] && findMatch(d, m['f' + side]);
    return from ? `Winner of match ${from.n}` : 'To be decided';
}
const sideKnown = (m, side) => !!m[side];

/* Marks the winner and moves it into the next match. Returns a message when that is not possible. */
function setWinner(d, id, side) {
    const m = findMatch(d, id);
    if (!m) return 'This match was removed.';
    if (!m.a || !m.b) return 'Both teams must be known first.';
    const undo = m.s === 'done' && m.w === side;
    const next = d.matches.find(x => x.fa === id || x.fb === id);
    if (next && next.s && m.s === 'done') return `Match ${next.n} has already started. Undo that one first.`;
    m.w = undo ? '' : side; m.s = undo ? '' : 'done';
    if (next) next[next.fa === id ? 'a' : 'b'] = undo ? '' : m[side];
    return '';
}
/* Everything in the draw that has not been played moves later (or earlier) by some minutes */
function shiftDraw(d, min) {
    d.matches.forEach(m => { if (!m.s && m.t) m.t = toTime(Math.min(23 * 60 + 59, Math.max(0, toMin(m.t) + min))); });
}
const allMatches = draws => draws.flatMap(d => d.matches.map(m => ({ d, m })));
