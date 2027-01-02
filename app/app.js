/**
 * AVAHAN Live: the participants' app. It only reads: matches, draws, results and medals.
 * The committee changes them in Admin > Schedule & draws.
 */
(function () {
    if (location.pathname === '/app') history.replaceState(null, '', '/app/' + location.search);   // the installed app lives at this address
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('avl_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('avl_' + k, JSON.stringify(v)); } catch (e) {} } };
    const DEPTS = { EXTC: '#d7263d', VLSI: '#6a3fb5', CIVIL: '#f26a1b', MECHANICAL: '#3d4654', IT: '#2346c8', AIDS: '#0f9b8e', 'CSE-DS': '#1f9e5a', COMPS: '#ffc82c', ASH: '#d6336c' };
    const short = d => d === 'MECHANICAL' ? 'MECH' : d;
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isPhone = isIOS || /Android/i.test(navigator.userAgent);

    let data = store.get('data', null), offline = false, tab = 'now', day = '', sport = '', drawId = '', mine = store.get('mine', []), install = null, lastKey = '';

    /* ---------- Getting the newest matches ---------- */
    const REST = id => fetch(`https://firestore.googleapis.com/v1/projects/avahan-vcet/databases/(default)/documents/site/${id}`).then(r => r.status === 404 ? {} : r.ok ? r.json().then(j => JSON.parse(j.fields.json.stringValue)) : Promise.reject(new Error(r.status)));
    async function load() {
        try {
            let d;
            try { const r = await fetch('/api/live'); if (!r.ok) throw new Error(r.status); d = await r.json(); }
            catch (e) {
                if (!navigator.onLine) throw e;
                const [m, s] = await Promise.all([REST('main'), REST('schedule')]);   // straight from the database when our own address does not answer
                d = { at: Date.now(), draws: s.draws || [], sports: (m.tournaments || []).map(t => ({ id: t.id, sport: t.sport })), medals: ((m.leaderboard || {}).points || {})['2027'] || {} };
            }
            data = d; offline = false; store.set('data', d);
        } catch (e) { offline = true; }
        fresh(); draw();
    }
    function fresh() {
        const t = data ? new Date(data.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '';
        $('fresh').className = offline ? 'off' : '';
        $('fresh').textContent = offline ? (t ? `No internet · from ${t}` : 'No internet') : `Updated ${t}`;
    }
    let timer;
    const tick = () => { clearInterval(timer); if (!document.hidden) { load(); timer = setInterval(load, 20000); } };
    document.addEventListener('visibilitychange', tick);
    addEventListener('online', load); addEventListener('offline', () => { offline = true; fresh(); });
    $('fresh').onclick = () => { $('fresh').textContent = 'Checking…'; load(); };

    /* ---------- Small pieces ---------- */
    const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const sportName = id => ((data.sports || []).find(s => s.id === id) || { sport: 'Sport' }).sport;
    const title = d => [sportName(d.sport), d.cat].filter(Boolean).join(' · ');
    const isMine = s => !!s && mine.some(x => x === s || x === teamBase(s));
    const mineIn = ({ d, m }) => isMine(m.a) || isMine(m.b) || (d.solo && (m.p || []).some(isMine));
    const due = m => m.day && m.t && !m.s && `${m.day} ${m.t}` < new Date(Date.now() - 6e5).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).slice(0, 16);
    const dayName = d => d === today() ? 'Today' : ['Thursday', 'Friday', 'Saturday', 'Sunday'][FEST_DAYS.indexOf(d)] || '';
    function card(x, o = {}) {
        const { d, m } = x, when = m.s === 'live' ? '<em class="live">On now</em>' : m.s === 'done' ? '<em class="done">Result</em>' : `<time>${o.time ? '' : sayDay(m.day) + ', '}${sayTime(m.t)}</time>`;
        const side = s => `<div class="side${m.s === 'done' ? (m.w === s ? ' won' : ' lost') : ''}${m[s] ? '' : ' wait'}"><span>${isMine(m[s]) ? '<i class="star" aria-label="Your team">★</i>' : ''}${esc(sideName(d, m, s))}</span>${m.s && m['s' + s] ? `<b>${esc(m['s' + s])}</b>` : m.s === 'done' && m.w === s ? '<b class="w">Won</b>' : ''}</div>`;
        const body = d.solo ? (m.s && (m.p || []).some(Boolean) ? (m.p || []).map((n, i) => n ? `<div class="side${i ? '' : ' won'}"><span>${isMine(n) ? '<i class="star">★</i>' : ''}${esc(n)}</span><b class="w">${['1st', '2nd', '3rd'][i]}</b></div>` : '').join('') : '<div class="side wait"><span>All competitors</span></div>') : side('a') + side('b');
        return `<article class="card ${m.s || ''}${mineIn(x) ? ' mine' : ''}"><button type="button" data-draw="${d.id}" aria-label="Open the draw of ${esc(title(d))}"><img src="/app/s/${drawArt(d.sport)}.webp" alt="" width="64" height="36" loading="lazy"><span><b>${esc(title(d))}</b><small>${esc(d.solo ? DRAW_MODES[d.mode] : roundName(d, m) + ' · ' + DRAW_MODES[d.mode])}</small></span>${when}</button>${body}
            ${m.s !== 'done' ? `<p class="where">${esc(m.v || 'Venue soon')}${due(m) ? ' · running late' : ''}</p>` : ''}</article>`;
    }
    const block = (name, list, o) => list.length ? `<h2>${name}</h2><div class="cards">${list.map(x => card(x, o)).join('')}</div>` : '';
    const nothing = t => `<div class="empty"><b>${t}</b><p>The committee adds them soon. They show up here by themselves.</p></div>`;

    /* ---------- The four screens ---------- */
    const screens = {
        now() {
            const all = allMatches(data.draws).sort(byWhen), live = all.filter(x => x.m.s === 'live'), todo = all.filter(x => !x.m.s), done = all.filter(x => x.m.s === 'done').reverse();
            const my = mine.length ? todo.filter(mineIn) : [], known = todo.filter(x => x.d.solo || (x.m.a && x.m.b));
            const chips = `<div class="follow"><span>${mine.length ? 'Your teams' : 'Follow your team'}</span>${mine.map(t => `<button type="button" data-unfollow="${esc(t)}" aria-label="Stop following ${esc(t)}">${esc(t)} ×</button>`).join('')}<button type="button" class="add" data-follow>${mine.length ? 'Add' : 'Choose'}</button></div>`;
            return installCard() + chips + (all.length ? block('On now', live) + (mine.length ? (my.length ? block('Your next matches', my.slice(0, 4)) : '<h2>Your next matches</h2><p class="quiet">Nothing to play right now.</p>') : '')
                + block('Up next', known.filter(x => !my.slice(0, 4).includes(x)).slice(0, 6)) + block('Latest results', done.slice(0, 6)) : nothing('The first draws are on their way'));
        },
        times() {
            const all = allMatches(data.draws).sort(byWhen);
            if (!all.length) return nothing('No match times yet');
            const days = FEST_DAYS.filter(d => all.some(x => x.m.day === d));
            if (!days.includes(day)) day = days.find(d => d >= today()) || days[days.length - 1];
            const sports = [...new Set(data.draws.map(d => d.sport))];
            if (!sports.includes(sport)) sport = '';
            const list = all.filter(x => x.m.day === day && (!sport || x.d.sport === sport)), times = [...new Set(list.map(x => x.m.t))];
            return `<div class="days">${days.map(d => `<button type="button" data-day="${d}" class="${d === day ? 'on' : ''}" aria-pressed="${d === day}"><b>${+d.slice(8)}</b>${d === today() ? 'Today' : ['Thu', 'Fri', 'Sat', 'Sun'][FEST_DAYS.indexOf(d)]}</button>`).join('')}</div>
                <select id="pickSport" aria-label="Sport"><option value="">Every sport</option>${sports.map(s => `<option value="${s}" ${s === sport ? 'selected' : ''}>${esc(sportName(s))}</option>`).join('')}</select>
                ${times.map(t => `<h2 class="hour">${sayTime(t)}</h2><div class="cards">${list.filter(x => x.m.t === t).map(x => card(x, { time: true })).join('')}</div>`).join('') || `<p class="quiet">No matches of this sport on ${dayName(day)}.</p>`}`;
        },
        draws() {
            if (!data.draws.length) return nothing('No draws yet');
            const d = data.draws.find(x => x.id === drawId);
            if (!d) {
                const list = data.draws.slice().sort((a, b) => title(a).localeCompare(title(b)));
                return `<h2>Choose a draw</h2><div class="list">${list.map(x => { const left = x.matches.filter(m => m.s !== 'done').length, win = champion(x); return `<button type="button" data-draw="${x.id}"><img src="/app/s/${drawArt(x.sport)}.webp" alt="" width="96" height="54" loading="lazy"><span><b>${esc(title(x))}</b><small>${DRAW_MODES[x.mode]}</small></span><em>${win ? 'Won by ' + esc(win) : x.solo ? sayDay(x.matches[0].day) : left + (left === 1 ? ' match' : ' matches') + ' left'}</em></button>`; }).join('')}</div>`;
            }
            const win = champion(d), head = `<button type="button" class="back" data-draw="">All draws</button><div class="dhead"><img src="/app/s/${drawArt(d.sport)}.webp" alt="" width="112" height="63"><div><h2>${esc(title(d))}</h2><p>${DRAW_MODES[d.mode]}</p></div></div>${win ? `<p class="champ">Won by <b>${esc(win)}</b></p>` : ''}`;
            if (d.solo) return head + `<div class="cards">${d.matches.map(m => card({ d, m })).join('')}</div>`;
            const extra = d.matches.filter(m => m.l);
            return head + bracket(d) + (extra.length ? `<h2>More matches</h2><div class="cards">${extra.map(m => card({ d, m })).join('')}</div>` : '');
        },
        medals() {
            const by = (a, b) => b.g - a.g || b.s - a.s || b.b - a.b;
            const rows = Object.keys(DEPTS).map(d => { const r = (data.medals || {})[d] || {}; return { d, g: +r.gold || 0, s: +r.silver || 0, b: +r.bronze || 0 }; }).sort(by);
            rows.forEach((r, i) => { r.n = i && !by(rows[i - 1], r) ? rows[i - 1].n : i + 1; });
            const none = rows.every(r => !(r.g + r.s + r.b));
            return `<h2>Department medals</h2>${none ? '<p class="quiet">Everyone starts on zero. The first medals come on 14 January.</p>' : ''}
                <table><thead><tr><th></th><th>Department</th><th class="g">Gold</th><th class="s">Silver</th><th class="b">Bronze</th></tr></thead><tbody>${rows.map(r => `<tr class="${isMine(short(r.d)) ? 'mine' : ''}"><td>${none ? '' : r.n}</td><td><i style="background:${DEPTS[r.d]}"></i>${short(r.d)}</td><td>${r.g}</td><td>${r.s}</td><td>${r.b}</td></tr>`).join('')}</tbody></table>`;
        }
    };
    function champion(d) {
        if (d.solo) { const m = d.matches[0]; return m && m.s === 'done' ? (m.p || [])[0] : ''; }
        const f = d.matches.filter(m => !m.l && m.r === lastRound(d))[0];
        return f && f.s === 'done' ? f[f.w] : '';
    }
    /* The bracket is built from the final backwards, so every match sits between the two that feed it */
    function bracket(d) {
        const main = d.matches.filter(m => !m.l), cols = [];
        if (!main.length) return '';
        let row = main.filter(m => m.r === lastRound(d));
        while (row.some(Boolean)) { cols.unshift(row); row = row.flatMap(m => m ? [m.fa ? findMatch(d, m.fa) : null, m.fb ? findMatch(d, m.fb) : null] : [null, null]); }
        const side = (m, s) => `<p class="${m.s === 'done' ? (m.w === s ? 'won' : 'lost') : ''}${m[s] ? '' : ' wait'}">${isMine(m[s]) ? '<i class="star">★</i>' : ''}<span>${esc(sideName(d, m, s))}</span>${m.s && m['s' + s] ? `<b>${esc(m['s' + s])}</b>` : ''}</p>`;
        return `<p class="quiet">${cols.length > 1 ? 'Slide sideways to see the later rounds.' : ''}</p><div class="bracket" tabindex="0" aria-label="Draw">${cols.map((c, i) => `<section><h3>${roundName(d, c.find(Boolean))}</h3><div>${c.map(m => `<div class="slot${m ? '' : ' bye'}${i ? ' in' : ''}${i < cols.length - 1 ? ' out' : ''}">${m ? `<div class="bm ${m.s}${m.fa || m.fb ? " fed" : ""}${mineIn({ d, m }) ? ' mine' : ''}"><small>Match ${m.n}<time>${m.s === 'live' ? 'On now' : m.s === 'done' ? 'Finished' : sayDay(m.day) + ', ' + sayTime(m.t)}</time></small>${side(m, 'a')}${side(m, 'b')}</div>` : ''}</div>`).join('')}</div></section>`).join('')}</div>`;
    }

    /* ---------- Putting it on the phone ---------- */
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; draw(true); });
    addEventListener('appinstalled', () => { install = null; store.set('noinstall', true); draw(true); });
    const inOtherApp = isIOS ? !/Safari\//.test(navigator.userAgent) : /; wv\)|FBAN|FBAV|Instagram/.test(navigator.userAgent);
    function installCard() {
        if (standalone || !isPhone || store.get('noinstall', false)) return '';
        const how = inOtherApp ? `<p>Open <b>avahan.site/app</b> in ${isIOS ? 'Safari' : 'Chrome'} to put it on your phone.</p>`
            : isIOS ? '<p>Tap <b>Share</b>, then <b>Add to Home Screen</b>. If you do not see Share, tap the three dots first.</p>'
            : install ? '<button type="button" data-install>Install</button>' : '<p>Tap Chrome’s <b>three dots</b>, then <b>Add to Home screen</b>.</p>';
        return `<div class="install"><b>Put this app on your phone</b><button type="button" class="x" data-noinstall aria-label="Hide">×</button>${how}</div>`;
    }

    /* ---------- Following teams ---------- */
    function openFollow() {
        const names = [...new Set(Object.keys(DEPTS).map(short).concat([...new Set(allMatches(data.draws).flatMap(({ m }) => [m.a, m.b, ...(m.p || [])]).filter(Boolean))].sort()))];
        const list = q => names.filter(n => n.toLowerCase().includes(q.toLowerCase())).slice(0, 60).map(n => `<button type="button" class="${mine.includes(n) ? 'on' : ''}" data-pick="${esc(n)}" aria-pressed="${mine.includes(n)}">${esc(n)}</button>`).join('') || '<p class="quiet">No team with that name yet.</p>';
        const s = $('sheet');
        s.innerHTML = `<form method="dialog"><h2>Which teams do you follow?</h2><input type="search" placeholder="Search a team or a name" aria-label="Search"><div class="picks">${list('')}</div><button class="ok">Done</button></form>`;
        s.querySelector('input').oninput = e => { s.querySelector('.picks').innerHTML = list(e.target.value.trim()); };
        s.onclick = e => {
            const b = e.target.closest('[data-pick]');
            if (b) { const n = b.dataset.pick; mine = mine.includes(n) ? mine.filter(x => x !== n) : mine.concat(n); store.set('mine', mine); b.classList.toggle('on'); b.setAttribute('aria-pressed', mine.includes(n)); }
            else if (e.target === s) s.close();
        };
        s.onclose = () => draw(true);
        s.showModal();
    }

    /* ---------- Drawing and taps ---------- */
    function draw(force) {
        document.querySelectorAll('.tabs button').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.toggleAttribute('aria-current', on); });
        if (!data) { $('view').innerHTML = `<div class="empty"><b>${offline ? 'No internet' : 'Loading the matches…'}</b>${offline ? '<p>Connect to the internet once to load the matches.</p>' : ''}</div>`; return; }
        const html = screens[tab]();
        if (!force && html === lastKey) return;   // nothing new, so nothing jumps under the thumb
        const b = document.querySelector('.bracket'), x = b && !force ? b.scrollLeft : 0;
        lastKey = html; $('view').innerHTML = html;
        if (x) document.querySelector('.bracket') && (document.querySelector('.bracket').scrollLeft = x);
    }
    function go(next, push) { Object.assign({}, next); tab = next.tab; drawId = next.draw || ''; if (push) history.pushState(next, ''); draw(true); scrollTo(0, 0); }
    document.querySelector('.tabs').onclick = e => { const b = e.target.closest('button'); if (b && (b.dataset.tab !== tab || drawId)) go({ tab: b.dataset.tab }, true); };
    addEventListener('popstate', e => go(e.state || { tab: 'now' }));
    $('view').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const k = b.dataset;
        if (k.draw !== undefined) go({ tab: 'draws', draw: k.draw }, true);
        else if (k.day) { day = k.day; draw(true); }
        else if (k.follow !== undefined) openFollow();
        else if (k.unfollow) { mine = mine.filter(x => x !== k.unfollow); store.set('mine', mine); draw(true); }
        else if (k.noinstall !== undefined) { store.set('noinstall', true); draw(true); }
        else if (k.install !== undefined && install) { const p = install; install = null; p.prompt(); p.userChoice.then(() => draw(true)); }
    });
    $('view').addEventListener('change', e => { if (e.target.id === 'pickSport') { sport = e.target.value; draw(true); } });
    if (data) { fresh(); draw(); }
    tick();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).catch(() => {});
})();
