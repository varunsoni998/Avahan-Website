/**
 * AVAHAN Live: the participants' app. It only reads: matches, draws, results and medals.
 * The committee changes them in Admin > Schedule & draws.
 */
(function () {
    if (location.pathname === '/app') history.replaceState(null, '', '/app/' + location.search);   // the installed app lives at this address
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('avl_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('avl_' + k, JSON.stringify(v)); } catch (e) {} } };
    const DEPTS = DRAW_DEPTS;
    const BRICKS = ['#d7263d', '#177a45', '#3f63e6', '#d9570b', '#7a45c8', '#0b7f74', '#c42a78', '#a87400', '#0a7ea8', '#8a4b2a'];
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isPhone = isIOS || /Android/i.test(navigator.userAgent);

    let data = store.get('data', null), offline = false, tab = 'matches', day = '', side = store.get('side', ''), sport = '', drawId = '', mine = store.get('mine', []), install = null, last = '', all = {};

    /* ---------- Getting the newest matches ---------- */
    const REST = id => fetch(`https://firestore.googleapis.com/v1/projects/avahan-vcet/databases/(default)/documents/site/${id}`).then(r => r.status === 404 ? {} : r.ok ? r.json().then(j => JSON.parse(j.fields.json.stringValue)) : Promise.reject(new Error(r.status)));
    async function load() {
        try {
            let d;
            try { const r = await fetch('/api/live'); if (!r.ok) throw new Error(r.status); d = await r.json(); }
            catch (e) {
                if (!navigator.onLine) throw e;
                const [m, s] = await Promise.all([REST('main'), REST('schedule')]);   // straight from the database when our own address does not answer
                d = { at: Date.now(), draws: s.draws || [], sports: (m.tournaments || []).map(t => ({ id: t.id, sport: t.sport, who: sportSides(t) })), medals: ((m.leaderboard || {}).points || {})['2027'] || {} };
            }
            data = d; offline = false; store.set('data', d);
        } catch (e) { offline = true; }
        fresh(); draw();
    }
    function fresh() {
        const t = data ? new Date(data.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '';
        $('fresh').className = offline ? 'off' : '';
        $('fresh').textContent = offline ? (t ? `No internet · from ${t}` : 'No internet') : t ? `Updated ${t}` : '';
    }
    let timer;
    const tick = () => { clearInterval(timer); if (!document.hidden) { load(); timer = setInterval(load, 20000); } };
    document.addEventListener('visibilitychange', tick);
    addEventListener('online', load); addEventListener('offline', () => { offline = true; fresh(); });
    $('fresh').onclick = () => { $('fresh').textContent = 'Checking…'; load(); };

    /* ---------- Small pieces ---------- */
    const today = () => indiaNow(Date.now()).day;
    const sportName = id => ((data.sports || []).find(s => s.id === id) || { sport: 'Sport' }).sport;
    const title = d => [sportName(d.sport), d.cat].filter(Boolean).join(' · ');
    const inSide = d => !side || d.mode === side || (d.mode === 'all' && side !== 'faculty');
    const isMine = s => !!s && mine.some(x => x === s || x === deptOf(s));
    const mineIn = ({ d, m }) => isMine(m.a) || isMine(m.b) || (d.solo && (m.e || []).some(e => isMine(e.n) || mine.includes(entryDept(e))));
    /* Departments wear their jersey from the website. Every other team or player gets a toy brick in a colour of its own,
       with the first letters of the name; two that meet never have the same colour (not: the name of the other one) */
    const nm = s => sideHtml(s, esc);   // a player's branch comes small, after the name
    const isDept = n => !!deptOf(n);
    const colour = n => [...n.toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % BRICKS.length;
    function badge(name, big, not) {
        if (name && isDept(name)) return `<img class="jy${big ? ' big' : ''}" src="/app/j/${deptOf(name).toLowerCase()}${big ? '' : '-small'}.webp" alt="" width="${big ? 232 : 112}" height="${big ? 287 : 119}">`;
        if (!name) return '<i class="bk none" aria-hidden="true"></i>';
        const c = colour(name), on = not && !isDept(not) && colour(not) === c ? (c + 1) % BRICKS.length : c;
        return `<i class="bk${big ? ' big' : ''}" style="--c:${BRICKS[on]}" aria-hidden="true"><u>${esc(name.split(/[\s.,]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase())}</u></i>`;
    }
    const sides = () => `<div class="sides" role="group" aria-label="Which matches">${[['', 'All'], ['intra', 'Intra'], ['inter', 'Inter'], ['faculty', 'Faculty']].map(([k, n]) => `<button type="button" data-side="${k}" class="${k === side ? 'on' : ''}" aria-pressed="${k === side}">${n}</button>`).join('')}</div>`;
    const when = w => !w ? '' : w.set ? sayMin(w.min) : `<small>about</small>${sayMin(Math.ceil(w.min / 5) * 5)}`;
    const empty = (t, p) => `<div class="empty"><div>${badge('EXTC', 1)}${badge('COMPS', 1)}${badge('IT', 1)}</div><b>${t}</b><p>${p || 'They show up here by themselves.'}</p></div>`;
    const ranks = (d, m, most) => { const k = scoreKind(d); return ranking(d, m).filter(e => e.n && (most > 50 || k.has(e))).slice(0, most).map((e, i) => { const [big, small] = entryText(d, e), on = k.has(e); return `<li class="${on ? '' : 'wait'}${isMine(e.n) || mine.includes(entryDept(e)) ? ' mine' : ''}"><i>${on ? i + 1 : ''}</i><span>${entryDept(e) ? badge(entryDept(e)) : ''}<span class="nm">${esc(e.n)}${entryDept(e) ? ` <small class="br">${entryDept(e)}</small>` : ''}</span></span>${on ? `<b>${esc(big || small)}</b>${big && small ? `<small>${esc(small)}</small>` : ''}` : ''}</li>`; }).join(''); };

    /* The scoreboard of a match being played */
    function board({ d, m }) {
        const team = s => { const [big, small] = scoreText(d, m, s); return `<div>${badge(m[s], 1, s === 'b' && m.a)}<span>${nm(m[s])}</span>${big !== '' ? `<b>${esc(big)}</b>` : ''}<small>${esc(small)}</small></div>`; };
        return `<button type="button" class="board" data-draw="${d.id}"><span class="pic"><img src="/app/b/${drawArt(d.sport)}.webp" alt="" width="720" height="405"><em>On now</em></span>
            <span class="cap"><b>${esc(title(d))}</b>${d.solo ? '' : esc(roundName(d, m)) + ' · '}${DRAW_MODES[d.mode]}</span>
            ${d.solo ? `<ol class="rank">${ranks(d, m, 3) || '<li class="wait"><i></i><span>It has just started</span></li>'}</ol>` : `<div class="vs">${team('a')}${team('b')}</div>`}<span class="at">${esc(m.v || '')}</span></button>`;
    }
    /* One line in a list */
    function line({ d, m, w }) {
        const over = m.s === 'done', top = d.solo && over ? ranking(d, m)[0] : null;
        const team = s => `<span class="${over ? (m.w === s ? 'won' : 'lost') : ''}${m[s] ? '' : ' wait'}">${badge(m[s], 0, s === 'b' && m.a)}<span class="nm">${nm(sideName(d, m, s))}</span>${over && shortScore(d, m, s) !== '' ? `<b>${esc(shortScore(d, m, s))}</b>` : over && m.w === s ? '<b>Won</b>' : ''}</span>`;
        const wait = !m.s && w && w.day === today() && !w.set ? (w.before ? `${w.before} ${w.before === 1 ? 'match' : 'matches'} before` : 'Next to play') : '';
        return `<button type="button" class="line${mineIn({ d, m }) ? ' mine' : ''}" data-draw="${d.id}"><time>${over ? 'Result' : when(w)}</time><span class="who"><small>${esc(title(d))}${d.solo ? '' : ' · ' + esc(roundName(d, m))}</small>${d.solo ? (top ? `<span class="won">${esc(top.n)}<b>${esc(entryText(d, top)[0])}</b></span>` : `<span>${esc((m.e || []).filter(e => e.n).length || '')} ${scoreKind(d).who === 'team' ? 'teams' : 'lifters'}</span>`) : team('a') + team('b')}${over ? '' : `<small>${esc(m.v || '')}${wait ? ` · ${wait}` : ''}</small>`}</span></button>`;
    }
    const MOST = 6;
    const list = (key, name, items) => !items.length ? '' : `<h2>${name}</h2><div class="lines">${(all[key] ? items : items.slice(0, MOST)).map(line).join('')}</div>${items.length > MOST && !all[key] ? `<button type="button" class="more" data-all="${key}">Show all ${items.length}</button>` : ''}`;

    /* ---------- The screens ---------- */
    const screens = {
        matches() {
            const now = today(), rows = timeline(data.draws.filter(inSide), Date.now()), on = x => x.m.s === 'done' ? x.m.day : (x.w || x.m).day;
            if (!day) day = FEST_DAYS.find(d => d >= now) || FEST_DAYS[3];
            const here = rows.filter(x => on(x) === day || (x.m.s === 'live' && day === now)), live = here.filter(x => x.m.s === 'live'), next = here.filter(x => !x.m.s), over = here.filter(x => x.m.s === 'done').sort((x, y) => (y.m.ft || 0) - (x.m.ft || 0));
            const my = mine.length ? next.filter(mineIn) : [], rest = next.filter(x => !my.includes(x));
            const team = mine.length ? `<button type="button" class="team on" data-follow>${mine.slice(0, 3).map(t => badge(t)).join('')}<span>${esc(mine.slice(0, 2).join(', '))}${mine.length > 2 ? ` and ${mine.length - 2} more` : ''}</span><u>Change</u></button>` : '<button type="button" class="team" data-follow><span>Which team is yours?</span><u>Choose</u></button>';
            return installCard() + `<div class="days">${FEST_DAYS.map((d, i) => `<button type="button" data-day="${d}" class="${d === day ? 'on' : ''}" aria-pressed="${d === day}"><b>${+d.slice(8)}</b>${d === now ? 'Today' : ['Thu', 'Fri', 'Sat', 'Sun'][i]}</button>`).join('')}</div>`
                + sides() + team
                + (live.length ? `<div class="boards${live.length > 1 ? ' many' : ''}">${live.map(board).join('')}</div>` : '')
                + (here.length ? list('my', 'Your next matches', my) + list('next' + day, my.length ? 'All other matches' : 'Coming up', rest) + list('over' + day, 'Results', over)
                    : empty(rows.length ? `Nothing on ${+day.slice(8)} January` : 'The first draws are on their way', rows.length ? 'Try another day above.' : ''));
        },
        sports() {
            const made = data.draws.filter(inSide);
            if (sport) return sportPage(data.draws.filter(d => d.sport === sport));
            // only the sports that the website offers to this group
            const ids = (data.sports || []).filter(s => DRAW_SPORTS[s.id] && (!side || !s.who || s.who.includes(side) || made.some(d => d.sport === s.id))).sort((a, b) => made.some(d => d.sport === b.id) - made.some(d => d.sport === a.id));
            return sides() + `<div class="tiles">${ids.map(s => { const ms = made.filter(d => d.sport === s.id).flatMap(d => d.matches), left = ms.filter(m => m.s !== 'done').length; return `<button type="button" data-sport="${s.id}" ${ms.length ? '' : 'disabled'}><img src="/app/b/${drawArt(s.id)}.webp" alt="" width="360" height="202" loading="lazy">${ms.some(m => m.s === 'live') ? '<em>On now</em>' : ''}<b>${esc(s.sport)}</b><small>${!ms.length ? 'Draw coming soon' : left ? `${left} still to play` : 'Finished'}</small></button>`; }).join('')}</div>`;
        },
        medals() {
            const auto = medalsFrom(data.draws);
            const by = (a, b) => b.g - a.g || b.s - a.s || b.b - a.b;
            const rows = DEPTS.map(d => { const r = (data.medals || {})[d === 'MECH' ? 'MECHANICAL' : d] || {}, a = auto[d]; return { d, g: medalSum(a, r, 'gold'), s: medalSum(a, r, 'silver'), b: medalSum(a, r, 'bronze') }; }).sort(by);
            rows.forEach((r, i) => { r.n = i && !by(rows[i - 1], r) ? rows[i - 1].n : i + 1; });
            const none = rows.every(r => !(r.g + r.s + r.b)), c = (k, v) => `<td><i class="md ${k}${v ? '' : ' zero'}">${v}</i></td>`;
            return `<h1>Medal table</h1>${none ? '<p class="quiet">Everyone starts on zero. The first medals come on 14 January.</p>' : ''}
                <table><thead><tr><th>Department</th><th>Gold</th><th>Silver</th><th>Bronze</th></tr></thead><tbody>${rows.map(r => `<tr class="${isMine(r.d) ? 'mine' : ''}${!none && r.n === 1 ? ' first' : ''}"><td>${none ? '' : `<u>${r.n}</u>`}${badge(r.d)}${r.d}</td>${c('g', r.g)}${c('s', r.s)}${c('b', r.b)}</tr>`).join('')}</tbody></table>`;
        }
    };
    function champion(d) {
        if (d.solo) { const m = d.matches[0]; return m && m.s === 'done' ? (ranking(d, m)[0] || {}).n || '' : ''; }
        const f = d.matches.filter(m => !m.l && m.r === lastRound(d))[0];
        return f && f.s === 'done' ? f[f.w] : '';
    }
    function sportPage(draws) {
        const d = draws.find(x => x.id === drawId) || draws.find(inSide) || draws[0];
        if (!d) return empty('No draw yet');
        const T = timesOf(d, Date.now()), live = d.matches.filter(m => m.s === 'live'), win = champion(d), label = x => [DRAW_MODES[x.mode], x.cat].filter(Boolean).join(' · ');
        return `<div class="cover"><img src="/app/b/${drawArt(sport)}.webp" alt="" width="720" height="405"><button type="button" data-sport="">All sports</button><h1>${esc(sportName(sport))}</h1></div>
            ${draws.length > 1 ? `<div class="chips" role="group" aria-label="Which draw">${draws.map(x => `<button type="button" data-pickdraw="${x.id}" class="${x === d ? 'on' : ''}" aria-pressed="${x === d}">${esc(label(x))}</button>`).join('')}</div>` : `<p class="quiet">${esc(label(d))}</p>`}
            ${win ? `<p class="champ">${badge(d.solo && entryDept(ranking(d, d.matches[0])[0]) || win, 1)}<span>Winner<b>${nm(win)}</b></span></p>` : ''}
            ${d.solo ? d.matches.map(m => `<p class="quiet">${m.s === 'live' ? 'On now' : m.s === 'done' ? 'Finished' : `${sayDay(T[m.id].day)}, ${sayWhen(T[m.id])}`} · ${esc(m.v || '')}</p><ol class="rank long">${ranks(d, m, 999) || '<li class="wait"><i></i><span>The names come soon</span></li>'}</ol>`).join('')
                : (live.length ? `<div class="boards${live.length > 1 ? ' many' : ''} bare">${live.map(m => board({ d, m })).join('')}</div>` : '') + bracket(d, T) + (d.matches.some(m => m.l) ? `<h2>More matches</h2><div class="lines">${d.matches.filter(m => m.l).map(m => line({ d, m, w: T[m.id] })).join('')}</div>` : '')}`;
    }
    /* The bracket is built from the final backwards, so every match sits between the two that feed it */
    function bracket(d, T) {
        const main = d.matches.filter(m => !m.l), cols = [];
        if (!main.length) return '';
        let row = main.filter(m => m.r === lastRound(d));
        while (row.some(Boolean)) { cols.unshift(row); row = row.flatMap(m => m ? [m.fa ? findMatch(d, m.fa) : null, m.fb ? findMatch(d, m.fb) : null] : [null, null]); }
        // only a few matches in round 1: list them from the top instead of leaving them far apart
        const few = cols.length > 1 && cols[0].filter(Boolean).length * 2 <= cols[0].length;
        if (few) cols[0] = cols[0].filter(Boolean);
        const team = (m, s) => `<p class="${m.s === 'done' ? (m.w === s ? 'won' : 'lost') : ''}${m[s] ? '' : ' wait'}${isMine(m[s]) ? ' me' : ''}">${m[s] ? badge(m[s], 0, s === 'b' && m.a) : ''}<span><span class="nm">${nm(sideName(d, m, s))}</span></span>${m.s && shortScore(d, m, s) !== '' ? `<b>${esc(shortScore(d, m, s))}</b>` : ''}</p>`;
        return `<div class="bracket" tabindex="0" aria-label="The draw. Slide sideways for the later rounds">${cols.map((c, i) => `<section${few && !i ? ' class="few"' : ''}><h3>${roundName(d, c.find(Boolean))}</h3><div>${c.map(m => `<div class="slot${m ? '' : ' bye'}${i < cols.length - 1 && !(few && !i) ? ' out' : ''}">${m ? `<div class="bm ${m.s}${(m.fa || m.fb) && !(few && i === 1) ? ' fed' : ''}"><small>${m.s === 'live' ? '<em>On now</em>' : m.s === 'done' ? 'Result' : `${sayDay(T[m.id].day)}, ${sayWhen(T[m.id]).replace('About', 'about')}`}<i>${m.n}</i></small>${team(m, 'a')}${team(m, 'b')}</div>` : ''}</div>`).join('')}</div></section>`).join('')}</div>`;
    }

    /* ---------- Putting it on the phone ---------- */
    const QR = '<svg viewBox="0 0 33 33" class="segno"><path fill="#fff" d="M0 0h33v33h-33z"/><path class="qrline" stroke="#16130e" d="M2 2.5h7m2 0h1m6 0h3m1 0h1m1 0h7m-29 1h1m5 0h1m3 0h2m4 0h3m3 0h1m5 0h1m-29 1h1m1 0h3m1 0h1m2 0h1m1 0h4m2 0h1m1 0h2m1 0h1m1 0h3m1 0h1m-29 1h1m1 0h3m1 0h1m1 0h1m1 0h1m6 0h1m2 0h1m1 0h1m1 0h3m1 0h1m-29 1h1m1 0h3m1 0h1m3 0h1m3 0h1m3 0h1m3 0h1m1 0h3m1 0h1m-29 1h1m5 0h1m1 0h6m1 0h4m1 0h1m1 0h1m5 0h1m-29 1h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7m-21 1h2m2 0h1m1 0h1m3 0h3m-20 1h2m3 0h1m2 0h2m1 0h3m1 0h4m2 0h2m1 0h1m-26 1h1m1 0h1m2 0h1m2 0h1m1 0h2m2 0h1m2 0h1m1 0h2m1 0h2m1 0h4m-29 1h4m2 0h3m3 0h1m1 0h3m2 0h3m1 0h3m2 0h1m-28 1h3m1 0h1m3 0h4m2 0h2m5 0h2m-24 1h2m1 0h1m2 0h1m1 0h2m2 0h2m2 0h1m2 0h1m1 0h2m2 0h1m1 0h1m-28 1h1m2 0h1m1 0h1m1 0h1m2 0h1m2 0h2m1 0h1m2 0h2m1 0h1m2 0h1m2 0h1m-28 1h2m1 0h1m1 0h1m6 0h7m2 0h1m2 0h2m1 0h1m-28 1h2m1 0h1m3 0h3m1 0h1m2 0h2m2 0h3m3 0h1m1 0h1m-26 1h1m1 0h1m1 0h1m1 0h1m2 0h2m1 0h6m1 0h2m4 0h2m-21 1h1m3 0h2m2 0h1m2 0h2m1 0h2m1 0h2m1 0h1m-29 1h3m2 0h2m2 0h1m4 0h1m1 0h4m4 0h2m2 0h1m-27 1h4m1 0h2m2 0h2m2 0h2m1 0h1m2 0h2m1 0h2m-26 1h2m4 0h1m4 0h1m1 0h2m1 0h1m2 0h6m-17 1h1m1 0h1m1 0h9m3 0h2m2 0h1m-29 1h7m2 0h2m1 0h1m1 0h2m4 0h1m1 0h1m1 0h3m1 0h1m-29 1h1m5 0h1m2 0h1m1 0h4m2 0h1m1 0h2m3 0h2m-26 1h1m1 0h3m1 0h1m2 0h2m1 0h1m2 0h1m1 0h1m1 0h6m2 0h1m-28 1h1m1 0h3m1 0h1m3 0h1m1 0h2m5 0h2m2 0h2m2 0h1m-28 1h1m1 0h3m1 0h1m1 0h1m1 0h1m1 0h4m5 0h1m2 0h1m2 0h2m-29 1h1m5 0h1m1 0h1m2 0h1m1 0h1m6 0h3m2 0h1m-26 1h7m2 0h1m2 0h5m3 0h1m2 0h3m2 0h1"/></svg>';
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; draw(true); });
    addEventListener('appinstalled', () => { install = null; store.set('noinstall', true); draw(true); });
    const inOtherApp = isIOS ? !/Safari\//.test(navigator.userAgent) : /; wv\)|FBAN|FBAV|Instagram/.test(navigator.userAgent);
    function installCard() {
        if (standalone || store.get('noinstall', false)) return '';
        const x = '<button type="button" class="x" data-noinstall aria-label="Hide">×</button>';
        if (!isPhone) return `<div class="install qr">${x}${QR}<p><b>Get this app on your phone</b>Point your phone’s camera at the code.</p></div>`;
        return `<div class="install">${x}<img src="/app/icon-192.png" alt="" width="46" height="46"><p><b>Get the app</b>${inOtherApp ? `Open avahan.site/app in ${isIOS ? 'Safari' : 'Chrome'}.` : isIOS ? 'Tap Share, then Add to Home Screen.' : install ? 'It gets its own icon on your phone.' : 'Tap the three dots, then Add to Home screen.'}</p>${install && !isIOS ? '<button type="button" class="go" data-install>Install</button>' : ''}</div>`;
    }

    /* ---------- Your team ---------- */
    function openFollow() {
        const people = [...new Set((data ? allMatches(data.draws) : []).flatMap(({ m }) => [m.a, m.b, ...(m.e || []).map(e => e.n)]).filter(n => n && !DEPTS.includes(teamBase(n))))].sort();
        const pick = n => `<button type="button" class="${mine.includes(n) ? 'on' : ''}" data-pick="${esc(n)}" aria-pressed="${mine.includes(n)}">${badge(n)}${esc(n)}</button>`;
        const found = q => { const l = people.filter(n => n.toLowerCase().includes(q.toLowerCase())); return l.slice(0, 40).map(pick).join('') || '<p class="quiet">No one with that name in a draw yet.</p>'; };
        const s = $('sheet');
        s.innerHTML = `<form method="dialog"><div class="shead"><h2>Which team is yours?</h2><button type="button" data-clear ${mine.length ? '' : 'hidden'}>Clear</button></div><div class="picks">${DEPTS.map(pick).join('')}</div>${people.length ? `<label>Another college or a player<input type="search"></label><div class="picks found">${people.length <= 12 ? found('') : ''}</div>` : ''}<button class="ok">Done</button></form>`;
        const q = s.querySelector('input');
        if (q) q.oninput = () => { s.querySelector('.found').innerHTML = q.value.trim() || people.length <= 12 ? found(q.value.trim()) : ''; };
        s.onclick = e => {
            const b = e.target.closest('[data-pick]');
            const clear = s.querySelector('[data-clear]');
            if (e.target === clear) { mine = []; store.set('mine', mine); s.querySelectorAll('.on').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); clear.hidden = true; return; }
            if (b) { const n = b.dataset.pick; mine = mine.includes(n) ? mine.filter(x => x !== n) : mine.concat(n); store.set('mine', mine); b.classList.toggle('on'); b.setAttribute('aria-pressed', mine.includes(n)); clear.hidden = !mine.length; }
            else if (e.target === s) s.close();
        };
        s.onclose = () => draw(true);
        s.showModal(); if (document.activeElement && s.contains(document.activeElement)) document.activeElement.blur();
    }

    /* ---------- Drawing and taps ---------- */
    function draw(force) {
        document.querySelectorAll('.tabs button').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.toggleAttribute('aria-current', on); });
        if (!data) { $('view').innerHTML = `<div class="empty"><b>${offline ? 'No internet' : 'Loading the matches…'}</b>${offline ? '<p>Connect to the internet once to load the matches.</p>' : ''}</div>`; return; }
        const html = screens[tab]();
        if (!force && html === last) return;   // nothing new, so nothing jumps under the thumb
        const slid = force ? [] : [...document.querySelectorAll('.bracket, .boards')].map(b => b.scrollLeft);
        last = html; $('view').innerHTML = html;
        document.querySelectorAll('.bracket, .boards').forEach((b, i) => { if (slid[i]) b.scrollLeft = slid[i]; });
    }
    /* A brick wall passes by when another screen opens; the header and the tabs stay in place */
    const FX = window.BrickFX && !BrickFX.off ? BrickFX : null;
    let settle;
    function snapIn() { const v = $('view'); v.classList.add('fresh'); clearTimeout(settle); settle = setTimeout(() => v.classList.remove('fresh'), 900); const pic = v.querySelector('.cover img'); if (pic && FX) FX.build(pic, 'app'); }
    function wallTo(to) {
        if (!FX) return go(to, true);
        const a = document.querySelector('.top').getBoundingClientRect().bottom, b = document.querySelector('.tabs').getBoundingClientRect().top;
        FX.change(() => { go(to, true); snapIn(); }, { matches: 'blue', sports: 'red', medals: 'yellow' }[to.tab], { left: 0, top: a, width: document.documentElement.clientWidth, height: b - a }, 230);
    }
    function go(to, push) { tab = to.tab; sport = to.sport || ''; drawId = to.draw || ''; if (push) history.pushState(to, ''); draw(true); scrollTo(0, 0); }
    document.querySelector('.tabs').onclick = e => { const b = e.target.closest('button'); if (b && (b.dataset.tab !== tab || sport)) wallTo({ tab: b.dataset.tab }); };
    addEventListener('popstate', e => go(e.state || { tab: 'matches' }));
    $('view').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const k = b.dataset;
        if (k.draw) { const d = data.draws.find(x => x.id === k.draw); if (d && !(sport === d.sport && drawId === d.id)) wallTo({ tab: 'sports', sport: d.sport, draw: d.id }); }
        else if (k.pickdraw) { drawId = k.pickdraw; history.replaceState({ tab, sport, draw: drawId }, ''); draw(true); }
        else if (k.sport !== undefined) wallTo({ tab: 'sports', sport: k.sport });
        else if (k.side !== undefined) { side = k.side; store.set('side', side); draw(true); }
        else if (k.day) { day = k.day; draw(true); }
        else if (k.all) { all[k.all] = true; draw(true); }
        else if (k.follow !== undefined) openFollow();
        else if (k.noinstall !== undefined) { store.set('noinstall', true); draw(true); }
        else if (k.install !== undefined && install) { const p = install; install = null; p.prompt(); p.userChoice.then(() => draw(true)); }
    });
    if (data) { fresh(); draw(); }
    if (FX) FX.open('blue', 480).then(snapIn);   // the app opens from behind a wall with a brick logo
    tick();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {});
})();
