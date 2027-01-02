/**
 * AVAHAN · schedule, draws and results
 * ------------------------------------
 * Shared by the admin area (js/admin-schedule.js) and the participants' app (/app/).
 * Kept in its own live record, site/schedule, away from everything else on the website:
 *   { draws: [ { id, sport, mode, cat, t, at, solo, matches: [ … ] } ] }
 *   t / at   when the first match of a day starts, and how many matches run at once. Every other time is worked out.
 *   match    { id, n, r, day, v, a, b, fa, fb, s, w, sc, st, ft, t, l, e }
 *     a / b    the two sides            fa / fb  the match whose winner takes that place
 *     s        '' | 'live' | 'done'     w        'a' | 'b' | ''
 *     sc       { a: { … }, b: { … } } with the fields of SCORES below      st / ft  when it really started and finished
 *     t        only when a match has a time of its own                     l        a name of its own, such as "Third place"
 *     e        [ { id, n, … } ] everyone in a deadlift or Hyrox event
 */
const FEST_DAYS = ['2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17'];
const DRAW_MODES = { intra: 'Intra', inter: 'Inter', faculty: 'Faculty', all: 'Intra and Inter' };

/* What is written down for each kind of sport. Each field: [key, label, kind]
   kind 'n' a number, '+' a small number with + and − buttons, 't' a time or a decimal.
   tie: asked only when the main numbers are level. */
/* IPF GL points, worked out from the body weight and the best lift (the official 2020 formula for lifting without equipment).
   x is 'f' for a girl. Under 30 kg the body weight is not filled in properly yet. */
function glPoints(e) {
    const body = num(e.b), kg = num(e.k), [A, B, C] = e.x === 'f' ? [610.32796, 1045.59282, 0.03048] : [1199.72839, 1025.18162, 0.00921];
    return body < 30 || body > 300 || kg <= 0 ? 0 : Math.round(kg * 1e4 / (A - B * Math.exp(-C * body))) / 100;
}
const SCORES = {
    goals: { fields: [['g', 'Goals', '+']], tie: ['p', 'Penalties', '+'], unit: 'goals' },
    cricket: { fields: [['r', 'Runs', 'n'], ['w', 'Wickets', 'n'], ['o', 'Overs', 't']], tie: ['s', 'Super over runs', 'n'], unit: 'runs' },
    raids: { fields: [['p', 'Points', 'n']], tie: ['x', 'Extra raid points', 'n'], unit: 'points' },
    points: { fields: [['p', 'Points', 'n']], unit: 'points' },
    sets: { fields: [['1', 'Set 1', 'n'], ['2', 'Set 2', 'n'], ['3', 'Set 3', 'n']], sets: true, unit: 'sets' },
    rounds: { fields: [['n', 'Rounds won', '+']], unit: 'rounds' },
    boards: { fields: [['n', 'Games won', 't']], unit: 'games' },
    win: { fields: [] },
    lift: { list: [['b', 'Body weight (kg)', 't'], ['k', 'Lifted (kg)', 't']], by: (x, y) => glPoints(y) - glPoints(x) || num(x.b) - num(y.b), who: 'lifter', has: e => glPoints(e) > 0 },
    race: { list: [['m', 'Time (min:sec)', 't']], by: (x, y) => raceTime(x.m) - raceTime(y.m), who: 'team', has: e => e.m }
};
const DRAW_SPORTS = {   // art, usual minutes (only for the first guess of a time), matches at once, categories, how it is scored
    'tourn-box-cricket': ['box-cricket-boys', 30, 1, , 'cricket'], 'tourn-girls-cricket': ['box-cricket-girls', 25, 1, , 'cricket'], 'tourn-overarm-cricket': ['overarm-cricket', 40, 1, , 'cricket'],
    'tourn-kabaddi': ['kabaddi', 35, 1, ['Boys', 'Girls'], 'raids'], 'tourn-rink-football': ['rink-football', 35, 1, , 'goals'], 'tourn-volleyball': ['volleyball', 45, 1, , 'sets'],
    'tourn-footvolley': ['footvolley', 25, 1, , 'sets'], 'tourn-throwball': ['throwball', 30, 1, , 'sets'], 'tourn-tugofwar': ['tug-of-war', 15, 1, ['Boys', 'Girls'], 'rounds'],
    'tourn-badminton': ['badminton', 25, 2, ['Singles', 'Doubles', 'Mixed doubles'], 'sets'], 'tourn-table-tennis': ['table-tennis', 20, 2, ['Singles', 'Doubles', 'Departmental'], 'sets'],
    'tourn-pickleball': ['pickleball', 20, 1, ['Singles', 'Doubles'], 'sets'], 'tourn-carrom': ['carrom', 30, 4, ['Singles', 'Doubles', 'Departmental'], 'points'],
    'tourn-chess': ['chess', 25, 8, ['Singles', 'Team of 3'], 'win'], 'tourn-armwrestling': ['arm-wrestling', 5, 1, ['Under 65 kg', 'Under 75 kg', 'Under 85 kg', 'Open'], 'rounds'],
    'tourn-hyrox': ['hyrox', 0, 1, ['Boys', 'Girls', 'Mixed'], 'race'], 'tourn-deadlift': ['deadlift', 0, 1, ['Below 65 kg', '65–75 kg', '75–85 kg', 'Above 85 kg'], 'lift']
};
/* Who can enter a sport: the same rule as the website's Intra, Inter and Faculty pages (sportOpenFor in js/app.js) */
const sportSides = t => ['intra', 'inter', 'faculty'].filter(k => k === 'faculty' ? t.faculty === true : t[k] !== false);
const drawArt = id => (DRAW_SPORTS[id] || [''])[0];
const drawCats = id => (DRAW_SPORTS[id] || [])[3] || [''];
const scoreKind = d => SCORES[d.sport === 'tourn-chess' && d.cat === 'Team of 3' ? 'boards' : (DRAW_SPORTS[d.sport] || [])[4]] || SCORES.points;
const drawSolo = id => !!scoreKind({ sport: id }).list;   // everyone competes together, ranked by their result

const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const num = v => parseFloat(String(v == null ? '' : v).replace(',', '.')) || 0;
const raceTime = v => { const p = String(v || '').split(/[:.]/).map(Number); return !v || p.some(isNaN) ? Infinity : p.reduce((a, b) => a * 60 + b, 0); };
const toMin = t => { const [h, m] = String(t || '0:0').split(':'); return +h * 60 + +m; };
const sayMin = n => { const h = Math.floor(n / 60) % 24; return `${h % 12 || 12}:${String(Math.floor(n % 60)).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const sayTime = t => t ? sayMin(toMin(t)) : '';
const sayDay = d => d ? `${+d.slice(8)} Jan` : 'Day soon';
const indiaNow = ms => { const s = new Date(ms).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }); return { day: s.slice(0, 10), min: toMin(s.slice(11, 16)) }; };

/* Department teams are called COMPS A, COMPS B and so on */
const teamBase = s => String(s || '').replace(/ [A-H]$/, '');
/* The department a side plays for: 'COMPS B', or a name with its department, such as 'Aditya Raut, COMPS' or 'Aditya Raut (COMPS B)' */
const DRAW_DEPTS = ['EXTC', 'VLSI', 'CIVIL', 'MECH', 'IT', 'AIDS', 'CSE-DS', 'COMPS', 'ASH'];
function deptOf(s) {
    const tail = String(s || '').match(/(?:,\s*|\()([^,()]+)\)?\s*$/);
    return [s, tail && tail[1]].map(x => teamBase(String(x || '').trim()).toUpperCase()).find(x => DRAW_DEPTS.includes(x)) || '';
}

/* A player with a branch is kept as 'Aditya Raut, COMPS'. personOf gives [name, branch]; sideHtml shows the branch small, after the name */
function personOf(s) { const p = String(s || '').match(/^(.+?),\s*([A-Z-]+)$/); return p && DRAW_DEPTS.includes(p[2]) ? [p[1], p[2]] : [String(s || ''), '']; }
const sideHtml = (s, esc) => { const [n, d] = personOf(s); return esc(n) + (d ? ` <small class="br">${d}</small>` : ''); };
/* Singles and arm wrestling: one player against another */
const drawPlayers = (sport, cat) => /Singles/.test(cat || '') || sport === 'tourn-armwrestling';

/* A knockout draw. Byes are spread out, and two teams of one department do not meet in round 1 if it can be avoided */
function makeKnockout(names, opt) {
    let list = names.slice();
    const size = Math.max(2, 2 ** Math.ceil(Math.log2(list.length))), byes = size - list.length;
    const pairs = size / 2, byeAt = new Set(), order = [];
    for (let step = pairs; order.length < pairs; step /= 2) for (let i = 0; i < pairs && order.length < pairs; i += Math.max(1, step)) if (!order.includes(i)) order.push(i);
    order.slice(0, byes).forEach(i => byeAt.add(i));
    const seat = arr => { const q = arr.slice(); return [...Array(pairs)].map((_, i) => byeAt.has(i) ? [q.shift(), null] : [q.shift(), q.shift()]); };
    let seats = seat(list);
    if (opt.mix !== false) {
        let best = Infinity;
        for (let k = 0; k < 150 && best; k++) {
            for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
            const s = seat(list), same = (a, b) => a && b && !!deptOf(a) && deptOf(a) === deptOf(b);
            // everyone's first match: a pair of round 1, or two teams with a bye who meet in round 2
            const clash = s.filter(([a, b], i) => same(a, b) || (i % 2 && !b && !s[i - 1][1] && same(a, s[i - 1][0]))).length;
            if (clash < best) { best = clash; seats = s; }
        }
    }
    const matches = [];
    const add = (r, A, B) => { const m = { id: newId('m'), n: matches.length + 1, r, a: A.name || '', b: B.name || '', s: '', w: '', day: opt.day, v: opt.v || '' }; if (A.id) m.fa = A.id; if (B.id) m.fb = B.id; matches.push(m); return { id: m.id }; };
    let row = seats.map(([a, b]) => b === null ? { name: a } : add(0, { name: a }, { name: b })), r = 1;
    while (row.length > 1) { const next = []; for (let i = 0; i < row.length; i += 2) next.push(add(r, row[i], row[i + 1])); row = next; r++; }
    return matches;
}

/* ---------- Times that look after themselves ----------
   Only the first match of a day has a set time. The rest follow it: when a match ends late or early, everything behind it
   moves too. The pace comes from the matches of this draw that are already over. */
function paceOf(d) {
    const took = d.matches.filter(m => m.st && m.ft && m.ft > m.st).map(m => (m.ft - m.st) / 6e4).filter(x => x >= ((DRAW_SPORTS[d.sport] || [0, 20])[1] || 20) / 4 && x <= 180);
    return took.length > 1 ? took.reduce((a, b) => a + b, 0) / took.length : (DRAW_SPORTS[d.sport] || [0, 20])[1] || 20;
}
/* A match that was not played on its day goes to the front of the next one. From 8 pm on, today is over. */
function dayOf(m, now) {
    if (m.s === 'done') return m.day;
    const open = FEST_DAYS.find(x => x > now.day || (x === now.day && (now.min < 1200 || m.s === 'live'))) || FEST_DAYS[3];
    return m.day < open ? open : m.day;
}
/* { match id: { day, min, set, before } }: the day, the minutes of that day, whether it is a set time, and how many matches come before it */
function timesOf(d, ms) {
    const now = indiaNow(ms), out = {}, pace = paceOf(d), first = toMin(d.t || '09:00');
    [...new Set(d.matches.map(m => dayOf(m, now)))].forEach(day => {
        const list = d.matches.filter(m => dayOf(m, now) === day).sort((x, y) => x.day.localeCompare(y.day) || x.r - y.r || x.n - y.n), floor = day === now.day ? now.min : 0;
        const lanes = Array(Math.max(1, +d.at || 1)).fill(0), end = {}, lane = () => lanes.indexOf(Math.min(...lanes));
        let before = 0, seen = false;
        list.filter(m => m.s === 'live').forEach(m => { const e = Math.max(floor + 1, (m.st ? indiaNow(m.st).min : floor) + pace); end[m.id] = e; lanes[lane()] = e; before++; seen = true; });
        list.forEach(m => {
            if (m.s) { if (m.s === 'done') seen = true; return; }
            const i = lane(), fixed = m.t && m.day === day ? toMin(m.t) : 0;
            const feed = Math.max(end[m.fa] || 0, end[m.fb] || 0);
            const at = Math.max(lanes[i], feed, fixed || first, floor);
            out[m.id] = { day, min: at, set: at === (fixed || first) && (!!fixed || !seen), before };
            lanes[i] = end[m.id] = at + pace; before++;
            if (lanes.every(Boolean)) seen = true;
        });
    });
    return out;
}
const sayWhen = x => !x ? 'Time soon' : x.set ? sayMin(x.min) : `About ${sayMin(Math.ceil(x.min / 5) * 5)}`;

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

/* ---------- Scores ---------- */
const part = (m, s, k) => ((m.sc || {})[s] || {})[k] || '';
const setsWon = (m, s) => ['1', '2', '3'].filter(k => part(m, s, k) !== '' && part(m, s === 'a' ? 'b' : 'a', k) !== '' && num(part(m, s, k)) > num(part(m, s === 'a' ? 'b' : 'a', k))).length;
const mainScore = (d, m, s) => { const k = scoreKind(d); return k.sets ? setsWon(m, s) : k.fields[0] ? num(part(m, s, k.fields[0][0])) : 0; };
const hasScore = (d, m) => scoreKind(d).fields.some(([k]) => part(m, 'a', k) !== '' || part(m, 'b', k) !== '');
const isLevel = (d, m) => hasScore(d, m) && mainScore(d, m, 'a') === mainScore(d, m, 'b');
/* The side that is ahead, or '' */
function leader(d, m) {
    if (!hasScore(d, m)) return '';
    const k = scoreKind(d), x = mainScore(d, m, 'a') - mainScore(d, m, 'b') || (k.tie ? num(part(m, 'a', k.tie[0])) - num(part(m, 'b', k.tie[0])) : 0);
    return x > 0 ? 'a' : x < 0 ? 'b' : '';
}
/* What people read: [big, small], such as ['45/3', '4 overs'] or ['2', '11, 8, 11'] */
function scoreText(d, m, s) {
    const k = scoreKind(d);
    if (!k.fields || !k.fields.length || !hasScore(d, m)) return ['', ''];
    const tie = k.tie && part(m, s, k.tie[0]) !== '' && isLevel(d, m) ? part(m, s, k.tie[0]) : '';
    if (k === SCORES.cricket) return [(part(m, s, 'r') || '0') + (part(m, s, 'w') !== '' ? '/' + part(m, s, 'w') : ''), [part(m, s, 'o') && `${part(m, s, 'o')} overs`, tie && `super over ${tie}`].filter(Boolean).join(', ')];
    if (k.sets) return [String(setsWon(m, s)), ['1', '2', '3'].map(x => part(m, s, x)).filter(x => x !== '').join(', ')];
    return [part(m, s, k.fields[0][0]) || '0', tie && (k === SCORES.goals ? `${tie} on penalties` : `${tie} in extra raids`)];
}
/* One short score for a line in a list: penalties, a super over or extra raids go in brackets */
function shortScore(d, m, s) {
    const k = scoreKind(d), big = scoreText(d, m, s)[0];
    return big !== '' && k.tie && isLevel(d, m) && part(m, s, k.tie[0]) !== '' ? `${big} (${part(m, s, k.tie[0])})` : big;
}
/* Everyone in a deadlift or Hyrox event, best first */
const ranking = (d, m) => { const k = scoreKind(d); return (m.e || []).slice().sort((x, y) => !!k.has(y) - !!k.has(x) || (k.has(x) ? k.by(x, y) : 0)); };
const entryText = (d, e) => scoreKind(d) === SCORES.lift ? [glPoints(e) ? `${glPoints(e).toFixed(2)} GL` : '', e.k ? `${e.k} kg` : ''] : [e.m || '', ''];

/* Marks the winner and moves it into the next match; side '' takes the result back.
   Doing it twice changes nothing. Returns a message when it is not possible. */
function setWinner(d, id, side, ms) {
    const m = findMatch(d, id);
    if (!m) return 'This match was removed.';
    if (!m.a || !m.b) return 'Both teams must be known first.';
    if (side ? m.s === 'done' && m.w === side : m.s !== 'done') return '';
    const next = d.matches.find(x => x.fa === id || x.fb === id);
    if (next && next.s && m.s === 'done') return `Match ${next.n} has already started. Take that one back first.`;
    m.w = side; m.s = side ? 'done' : 'live';
    if (!side) delete m.ft; else if (!m.ft) m.ft = ms || Date.now();
    if (next) next[next.fa === id ? 'a' : 'b'] = side ? m[side] : '';
    return '';
}
/* ---------- Medals ----------
   Only Intra events count, and only once they are over. Gold: the winner. Silver: the other finalist. Bronze: the winner of a
   third place match if the draw has one, otherwise both teams that lost a semi-final. Deadlift and Hyrox: the first three. */
const entryDept = e => e.d || deptOf(e.n);
function medalsFrom(draws) {
    const all = Object.fromEntries(DRAW_DEPTS.map(d => [d, { gold: 0, silver: 0, bronze: 0 }])), give = (dept, kind) => { if (all[dept]) all[dept][kind]++; };
    (draws || []).filter(d => d.mode === 'intra' || d.mode === 'all').forEach(d => {
        if (d.solo) { d.matches.filter(m => m.s === 'done').forEach(m => ranking(d, m).filter(scoreKind(d).has).slice(0, 3).forEach((e, i) => give(entryDept(e), ['gold', 'silver', 'bronze'][i]))); return; }
        const last = lastRound(d), final = d.matches.find(m => !m.l && m.r === last), loser = m => m[m.w === 'a' ? 'b' : 'a'];
        const third = d.matches.find(m => m.l && /third|3rd|bronze/i.test(m.l));
        if (third && third.s === 'done') give(deptOf(third[third.w]), 'bronze');
        if (!final || final.s !== 'done') return;
        give(deptOf(final[final.w]), 'gold'); give(deptOf(loser(final)), 'silver');
        if (!third) d.matches.filter(m => !m.l && m.r === last - 1 && m.s === 'done').forEach(m => give(deptOf(loser(m)), 'bronze'));
    });
    return all;
}
/* What is shown: the medals from the matches, plus or minus what the committee corrected by hand under Standings */
const MEDAL_YEAR = FEST_DAYS[0].slice(0, 4);
const medalSum = (auto, fix, kind) => Math.max(0, ((auto || {})[kind] || 0) + (+(fix || {})[kind] || 0));
const allMatches = draws => draws.flatMap(d => d.matches.map(m => ({ d, m })));
/* All matches with their times, in the order they are played */
function timeline(draws, ms) {
    return draws.flatMap(d => { const t = timesOf(d, ms); return d.matches.map(m => ({ d, m, w: t[m.id] })); })
        .sort((x, y) => ((x.w || x.m).day || '').localeCompare((y.w || y.m).day || '') || (x.w ? x.w.min : 0) - (y.w ? y.w.min : 0) || x.m.n - y.m.n);
}
