/**
 * Committee admin · Schedule & draws
 * ----------------------------------
 * Pick Intra, Inter or Faculty, tap a sport, make its draw, then score it match by match.
 * Everything is saved while it is typed, in the live record site/schedule (only the participants' app reads it), so
 * several people can work on the same sport and see each other's numbers appear.
 */
const Sched = { live: [], draws: [], ready: false, side: 'intra', sport: '', cat: '', teams: {}, names: '', players: [], opt: null, draft: null, swap: '', open: null, edit: '', ops: new Map() };
try { Object.assign(Sched, JSON.parse(localStorage.getItem('avahan_sched') || '{}'), { sport: '' }); } catch (e) {}
const SCHED_SIDES = { intra: 'Intra', inter: 'Inter', faculty: 'Faculty' };

/* ---------- Live copy and saving ----------
   Sched.live is what is saved. Changes wait in Sched.ops, are shown at once, and are sent one batch after the other on top
   of the newest saved copy. So nobody's work is overwritten: only the boxes that were really changed are written. */
function schedStart() {
    if (Sched.on || !Cloud._fs) return;
    Sched.on = true;
    Cloud._fs.onSnapshot(Cloud._fs.doc(Cloud._db, 'site', 'schedule'), snap => {
        try { Sched.live = snap.exists() ? JSON.parse(snap.data().json || '{}').draws || [] : []; Sched.failed = false; } catch (e) { Sched.failed = true; }
        Sched.flash = Sched.ready; Sched.ready = true;
        schedLook();
        if (!(document.activeElement && document.activeElement.closest('#admBoardBody'))) renderAdminStandings();
        renderLeaderboard();
    }, () => { Sched.failed = true; renderAdminSchedule(); });
    setInterval(() => { const tab = document.getElementById('adminTab-schedule'); if (!document.hidden && Sched.ready && tab && tab.offsetParent) renderAdminSchedule(); }, 60000);   // the times move on
}
function schedLook() {
    const draws = JSON.parse(JSON.stringify(Sched.live));
    Sched.ops.forEach(op => op.change(draws));
    Sched.draws = draws;
    renderAdminSchedule();
}
/* change(draws) returns a message when it cannot be done. It may run more than once, so it always says what the result is.
   key: for typing, a newer value replaces the one that is still waiting. */
function schedSave(change, done, key) {
    if (!Cloud.isAdmin || !Sched.ready) { adminToast('The schedule has not loaded. Reload the page and try again.', 'err'); return Promise.resolve(false); }
    const no = change(JSON.parse(JSON.stringify(Sched.draws)));
    if (no) { adminToast(no, 'err'); renderAdminSchedule(); return Promise.resolve(false); }
    return new Promise(ok => {
        const old = key && Sched.ops.get(key);
        if (old && !old.sent) { old.change = change; old.ok(true); old.ok = ok; } else Sched.ops.set(key && !old ? key : newId('o'), { change, done, ok });
        schedLook(); cloudStatus('saving');
        clearTimeout(Sched.timer); Sched.timer = setTimeout(schedSend, key ? 500 : 0);
    });
}
async function schedSend() {
    if (Sched.sending || !Sched.ops.size) return;
    clearTimeout(Sched.timer);
    const batch = [...Sched.ops]; batch.forEach(([, op]) => { op.sent = true; });
    Sched.sending = true;
    let error = null, fresh = null;
    try {
        const { runTransaction, doc } = Cloud._fs, ref = doc(Cloud._db, 'site', 'schedule');
        await runTransaction(Cloud._db, async tx => {
            const snap = await tx.get(ref), draws = (snap.exists() ? JSON.parse(snap.data().json || '{}') : {}).draws || [];
            batch.forEach(([, op]) => { op.no = op.change(draws) || ''; });
            const json = JSON.stringify({ draws });
            if (json.length > 900000) throw Object.assign(new Error('full'), { code: 'full' });
            tx.set(ref, { json }); fresh = draws;
        });
    } catch (e) { console.warn(e); error = e; }
    Sched.sending = false;
    if (error && !/full|permission/.test(error.code || '')) {   // no internet, or two people at the very same moment: keep it and try again
        batch.forEach(([, op]) => { op.sent = false; });
        Sched.tries = (Sched.tries || 0) + 1;
        if (Sched.tries > 2) { cloudStatus('error', 'Not saved yet, trying again'); if (Sched.tries === 3) adminToast('No internet. Your changes are kept here and saved as soon as it is back. Keep this page open.', 'err'); }
        Sched.timer = setTimeout(schedSend, Math.min(8000, 400 * Sched.tries + Math.random() * 400));
        return;
    }
    Sched.tries = 0;
    batch.forEach(([k, op]) => { Sched.ops.delete(k); const no = error ? (error.code === 'full' ? 'The schedule is full. Delete an old draw first.' : 'Not saved: this account is not allowed to make changes.') : op.no; if (no) adminToast(no, 'err'); else if (op.done) adminToast(op.done); op.ok(!no); });
    if (fresh) Sched.live = fresh;
    cloudStatus(error ? 'error' : Sched.ops.size ? 'saving' : 'saved', error ? 'Not saved' : '');
    schedLook();
    if (Sched.ops.size) Sched.timer = setTimeout(schedSend, 300);
}
window.addEventListener('beforeunload', e => { if (Sched.ops.size) { schedSend(); e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('visibilitychange', () => { if (document.hidden && Sched.ops.size) schedSend(); });

/* ---------- What is open ---------- */
const schedTourn = id => (getStore().tournaments || []).find(t => t.id === id) || { sport: 'Sport' };
const schedShared = t => !!(t.forms && t.forms.shared);   // Hyrox has one event for Intra and Inter
const schedSports = () => (getStore().tournaments || []).filter(t => DRAW_SPORTS[t.id] && sportSides(t).includes(Sched.side));
const schedMode = () => schedShared(schedTourn(Sched.sport)) ? 'all' : Sched.side;
const schedMine = d => d.mode === Sched.side || (d.mode === 'all' && Sched.side !== 'faculty');
const schedDraw = () => Sched.draws.find(d => d.sport === Sched.sport && d.mode === schedMode() && d.cat === Sched.cat);
const drawName = d => [schedTourn(d.sport).sport, d.cat].filter(Boolean).join(' · ');
const inAdminApp = () => document.documentElement.classList.contains('admin-app');
function schedPick(change) {
    const into = change.sport && !Sched.sport;
    Object.assign(Sched, change, { draft: null, swap: '', edit: '', open: null, opt: null, teams: {}, names: '', players: [] });
    if (Sched.sport && !schedSports().some(t => t.id === Sched.sport)) Sched.sport = '';
    if (Sched.sport) {
        const cats = drawCats(Sched.sport);
        if (!cats.includes(Sched.cat)) Sched.cat = cats[0];
        const there = !change.cat && !schedDraw() && Sched.draws.find(d => d.sport === Sched.sport && schedMine(d));   // open the draw that exists
        if (there) Sched.cat = there.cat;
        if (into && inAdminApp()) history.pushState({ section: 'schedule', sport: 1 }, '', location.href);
    }
    try { localStorage.setItem('avahan_sched', JSON.stringify({ side: Sched.side })); } catch (e) {}
    if (document.activeElement) document.activeElement.blur();
    renderAdminSchedule();
    if (change.sport !== undefined) { const top = document.getElementById('adminSchedule'); if (inAdminApp()) scrollTo(0, 0); else top.scrollIntoView({ block: 'start' }); }
}
const schedAll = () => inAdminApp() && history.state && history.state.sport ? history.back() : schedPick({ sport: '' });
/* The phone's back button: from a sport to the list. Used by js/admin-app.js */
function schedBack() { if (!Sched.sport) return false; schedPick({ sport: '' }); return true; }

/* ---------- Putting it on the screen ----------
   Only what changed is touched, so a box keeps its cursor while other people's numbers come in. */
function schedMorph(from, to) {
    const A = [...from.childNodes], B = [...to.childNodes];
    for (let i = 0; i < Math.max(A.length, B.length); i++) {
        const a = A[i], b = B[i];
        if (!a) from.append(b);
        else if (!b) a.remove();
        else if (a.nodeType === 1 && b.nodeType === 1 && a.dataset.lucide && a.dataset.lucide === b.dataset.lucide) continue;   // the same icon
        else if (a.nodeName !== b.nodeName || (a.nodeType === 1 && a.dataset.key !== b.dataset.key)) a.replaceWith(b);
        else if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; }
        else if (a.nodeType === 1) {
            const busy = a === document.activeElement;
            [...a.attributes].forEach(x => { if (!b.hasAttribute(x.name) && x.name !== 'open') a.removeAttribute(x.name); });
            [...b.attributes].forEach(x => { if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); });
            if (/^(INPUT|TEXTAREA)$/.test(a.nodeName)) {
                if (!busy && a.value !== b.value) { a.value = b.value; if (Sched.flash) { a.classList.add('sc-new'); } }
            } else { schedMorph(a, b); if (a.nodeName === 'SELECT' && !busy) a.value = b.value; }
        }
    }
}
function renderAdminSchedule() {
    const box = document.getElementById('adminSchedule');
    if (!box) return;
    schedStart();
    const next = document.createElement('div');
    next.innerHTML = !Sched.ready ? `<p class="muted">${Sched.failed ? 'The schedule could not load. Check the internet connection and reload the page.' : 'Loading the schedule…'}</p>`
        : Sched.sport ? schedSportHtml() : schedListHtml();
    schedMorph(box, next); Sched.flash = false;
    const title = document.querySelector('.app-bar b');
    if (title && document.querySelector('.admin-tab.active[data-tab=schedule]')) title.textContent = Sched.sport ? `${schedTourn(Sched.sport).sport}, ${schedMode() === 'all' ? 'Intra and Inter' : SCHED_SIDES[Sched.side]}` : 'Schedule & draws';
    window.dispatchEvent(new Event('avahan:schedule'));
    refreshIcons();
}
const schedTabs = (list, on, call) => `<div class="sc-sides">${list.map(([k, n]) => `<button type="button" class="${k === on ? 'active' : ''}" aria-pressed="${k === on}" onclick="${call}('${k}')">${n}</button>`).join('')}</div>`;
const schedSide = side => schedPick({ side, sport: '' });
/* Every box has its name above it */
const schedBox = (name, html, cls) => `<label class="sc-box ${cls || ''}"><span>${name}</span>${html}</label>`;
const schedDays = (on, change) => `<select class="input" onchange="${change}">${FEST_DAYS.map(d => `<option value="${d}" ${d === on ? 'selected' : ''}>${sayDay(d)}</option>`).join('')}</select>`;

/* Screen 1: the sports. What is being played comes first, then the other draws, then what still needs one */
function schedListHtml() {
    const rows = schedSports().map(t => {
        const ms = Sched.draws.filter(d => d.sport === t.id && schedMine(d)).flatMap(d => d.matches);
        return { t, all: ms.length, over: ms.filter(m => m.s === 'done').length, live: ms.filter(m => m.s === 'live') };
    });
    const pic = (t, w, h) => `<img src="/app/b/${drawArt(t.id)}.webp" alt="" width="${w}" height="${h}">`, go = t => `type="button" data-key="${t.id}" onclick="schedPick({sport:'${t.id}'})"`;
    const made = rows.filter(r => r.all).sort((a, b) => !!b.live.length - !!a.live.length || (a.over === a.all) - (b.over === b.all)), todo = rows.filter(r => !r.all);
    return `${schedTabs(Object.entries(SCHED_SIDES), Sched.side, 'schedSide')}
        ${made.length ? `<div data-key="made"><h4 class="sc-h">Ready to score</h4><div class="sc-made">${made.map(({ t, all, over, live }) => `<button ${go(t)}>${pic(t, 360, 202)}<span><b>${escapeHtml(t.sport)}</b>${live.length ? `<em class="sc-live">On now${live.length > 1 ? `: ${live.length}` : ''}</em>` : ''}<small>${over === all ? 'Finished' : `${over} of ${all} played`}</small><i><u style="width:${Math.round(over / all * 100)}%"></u></i></span></button>`).join('')}</div></div>` : ''}
        ${todo.length ? `<div data-key="todo"><h4 class="sc-h">${made.length ? 'Still needs a draw' : 'Tap a sport to make its draw'}</h4><div class="sc-todo">${todo.map(({ t }) => `<button ${go(t)}>${pic(t, 360, 202)}<b>${escapeHtml(t.sport)}</b></button>`).join('')}</div></div>` : ''}
        <a class="sc-see" href="/app/" target="_blank" rel="noopener">See the participants’ app</a>`;
}

/* Screen 2: one sport */
function schedSportHtml() {
    const d = schedDraw(), cats = drawCats(Sched.sport), t = schedTourn(Sched.sport);
    return `<div class="sc-title"><button type="button" class="icon-btn" aria-label="All sports" onclick="schedAll()"><i data-lucide="arrow-left"></i></button><h4>${escapeHtml(t.sport)}</h4><span>${schedMode() === 'all' ? 'Intra and Inter' : SCHED_SIDES[Sched.side]}</span></div>
        ${cats.length > 1 ? `<div class="sc-chips" role="group" aria-label="Category">${cats.map(k => `<button type="button" class="${Sched.cat === k ? 'on' : ''}" aria-pressed="${Sched.cat === k}" onclick="schedPick({cat:'${k}'})">${k}</button>`).join('')}</div>` : ''}
        <div data-key="${Sched.sport}${Sched.cat}${Sched.draft ? 'draft' : d ? d.id : 'new'}" class="sc-page">${Sched.draft ? schedDraftHtml() : d ? schedDrawHtml(d) : schedFormHtml(t)}</div>`;
}

/* No draw yet: who plays, and when it starts */
function schedFormHtml(t) {
    const solo = drawSolo(Sched.sport), byName = schedByName(), depts = !solo && !byName && Sched.side === 'intra';   // Intra: teams are tapped; single players are written with their branch
    const o = Sched.opt = Sched.opt || { day: FEST_DAYS[0], t: '09:00', at: DRAW_SPORTS[Sched.sport][2], v: t.venue || '' };
    const what = solo ? (Sched.sport === 'tourn-hyrox' ? 'Teams' : 'Lifters') : /oubles/.test(Sched.cat) ? 'Pairs' : /Singles|kg|Open/.test(Sched.cat) ? 'Players' : 'Teams';
    const n = schedTeams().length;
    return `<div class="panel">
        ${byName ? schedPlayersHtml(n) : depts ? `<div class="sc-top"><p class="sc-lead">Tap every team that is playing</p>${n ? '<button type="button" class="sc-clear" onclick="schedClearTeams()">Clear</button>' : ''}</div><div class="sc-teams">${AVAHAN_DEPARTMENTS.map(d => { const s = DEPT_SHORT[d] || d; return `<div><b><img src="/app/j/${s.toLowerCase()}-small.webp" alt="" width="34" height="36">${s}</b>${[...'ABCD'].slice(0, DEPT_TEAM_LIMIT[d] || DEPT_TEAM_LIMIT.default).map(l => `<button type="button" class="${Sched.teams[`${s} ${l}`] ? 'on' : ''}" aria-pressed="${!!Sched.teams[`${s} ${l}`]}" aria-label="${s} ${l}" onclick="schedTeam('${s} ${l}')">${l}</button>`).join('')}</div>`; }).join('')}</div>`
        : (n ? '<div class="sc-top"><span></span><button type="button" class="sc-clear" onclick="schedClearTeams()">Clear</button></div>' : '<div class="sc-top"></div>') + schedBox(`${what}: write one on each line`, `<textarea class="input" rows="6" oninput="Sched.names=this.value;renderAdminSchedule()">${escapeHtml(Sched.names)}</textarea>`)}
        <div class="sc-row">${schedBox('Day', schedDays(o.day, 'Sched.opt.day=this.value'))}${schedBox(solo ? 'Starts at' : 'First match at', `<input class="input" type="time" value="${o.t}" onchange="Sched.opt.t=this.value">`)}</div>
        <details class="sc-more"><summary>Venue${solo ? '' : ' and courts'}</summary><div class="sc-row">${schedBox('Venue', `<input class="input" maxlength="50" value="${escapeHtml(o.v)}" onchange="Sched.opt.v=this.value">`)}${solo ? '' : schedBox('Matches at the same time', `<input class="input" type="number" inputmode="numeric" min="1" max="30" value="${o.at}" onchange="Sched.opt.at=this.value">`)}</div></details>
        <button type="button" class="btn btn-primary btn-block" id="schedMake" onclick="${solo ? 'schedAddSolo()' : 'schedMakeDraft()'}">${solo ? 'Put it live' : n > 1 ? `Make the draw for ${n}` : 'Make the draw'}</button></div>`;
}
const schedNames = () => Sched.names.split('\n').map(s => s.trim().slice(0, 60)).filter(Boolean);
/* Intra events for one player at a time: a name and a branch for each. "Add a player" makes the next line */
const schedByName = () => Sched.side === 'intra' && schedMode() === 'intra' && (drawPlayers(Sched.sport, Sched.cat) || Sched.sport === 'tourn-deadlift');
const schedRow = (n, d) => ({ id: newId('p'), n: n || '', d: d || '' });
const schedBranch = (on, call) => `<select class="input" aria-label="Branch" onchange="${call}"><option value="">Choose</option>${DRAW_DEPTS.map(x => `<option ${x === on ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
function schedPlayersHtml(n) {
    while (Sched.players.length < 2) Sched.players.push(schedRow());
    const who = Sched.sport === 'tourn-deadlift' ? 'lifter' : 'player';
    return `<div class="sc-top"><p class="sc-lead">Write every ${who} and choose the branch</p>${n ? '<button type="button" class="sc-clear" onclick="schedClearTeams()">Clear</button>' : ''}</div>
        <div class="sc-players"><p><span></span><span>Name</span><span>Branch</span></p>${Sched.players.map((p, i) => `<div data-key="${p.id}"><i>${i + 1}</i><input class="input" maxlength="40" autocomplete="off" aria-label="Name of player ${i + 1}" value="${escapeHtml(p.n)}" oninput="schedPlayer('${p.id}','n',this.value)" onkeydown="schedNext(event,this)" onpaste="schedPaste(event,'${p.id}')">${schedBranch(p.d, `schedPlayer('${p.id}','d',this.value)`)}</div>`).join('')}</div>
        <button type="button" class="btn btn-secondary btn-block sc-add" onclick="schedAddPlayer()"><i data-lucide="plus"></i>Add a ${who}</button>
        <p class="sc-hint">You can also paste a whole list, one player on each line, such as: Aditya Raut, COMPS</p>`;
}
function schedPlayer(id, key, v) { const p = Sched.players.find(x => x.id === id); if (!p) return; p[key] = v; renderAdminSchedule(); }
function schedAddPlayer() { Sched.players.push(schedRow()); renderAdminSchedule(); const all = document.querySelectorAll('.sc-players input'); all[all.length - 1].focus(); }
function schedNext(e, el) { if (e.key !== 'Enter') return; e.preventDefault(); const all = [...document.querySelectorAll('.sc-players input')], next = all[all.indexOf(el) + 1]; if (next) next.focus(); }
function schedPaste(e, id) {
    const lines = (e.clipboardData.getData('text') || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (lines.length < 2 && !/[,\t(]/.test(lines[0] || '')) return;
    e.preventDefault();
    const rows = lines.map(l => { const p = l.replace(/^\d+[.)]\s*/, '').split(/[,\t(]/), last = p.length > 1 ? p.pop().replace(/[)\s]+$/, '').trim().toUpperCase() : '', d = deptOf(last) || DEPT_SHORT[last] || ''; return schedRow((d || !last ? p.join(' ') : l).replace(/[,\t()]+/g, ' ').trim().slice(0, 40), DRAW_DEPTS.includes(d) ? d : ''); });
    Sched.players.splice(Sched.players.findIndex(x => x.id === id), 1, ...rows);
    Sched.players = Sched.players.filter(p => p.n);
    document.activeElement.blur(); renderAdminSchedule();
}
const schedWritten = () => Sched.players.map(p => [p.n.replace(/[,()]+/g, ' ').replace(/\s+/g, ' ').trim(), p.d]).filter(([n]) => n);
const schedTeams = () => schedByName() ? schedWritten().map(([n, d]) => d ? `${n}, ${d}` : n) : AVAHAN_DEPARTMENTS.flatMap(d => [...'ABCD'].map(l => `${DEPT_SHORT[d] || d} ${l}`)).filter(n => Sched.teams[n]).concat(schedNames());
function schedTeam(n) { Sched.teams[n] = !Sched.teams[n]; renderAdminSchedule(); }
function schedClearTeams() { Sched.teams = {}; Sched.names = ''; Sched.players = []; if (document.activeElement) document.activeElement.blur(); renderAdminSchedule(); }
function schedReady(names, least) {
    if (schedByName() && Sched.sport !== 'tourn-deadlift') {
        const rows = schedWritten(), none = rows.find(([, d]) => !d), full = DRAW_DEPTS.find(d => rows.filter(r => r[1] === d).length > (d === 'ASH' ? 4 : 3));
        const stop = rows.length < 2 ? 'Write at least two players.' : none ? `Choose the branch of ${none[0]}.` : full ? `${full} has ${rows.filter(r => r[1] === full).length} players. Each branch can enter 3, and ASH 4.` : '';
        if (stop) { adminToast(stop, 'err'); return false; }
    }
    const twice = names.find((n, i) => names.findIndex(x => x.toLowerCase() === n.toLowerCase()) !== i);
    const no = names.length < least ? 'Choose at least two.' : twice ? `“${twice}” is in the list twice.` : !Sched.opt.t ? 'Choose the time it starts.' : '';
    if (no) adminToast(no, 'err');
    return !no;
}

/* The new draw, before anyone sees it */
function schedMakeDraft() {
    const names = schedTeams(), o = Sched.opt;
    if (!schedReady(names, 2)) return;
    Sched.draft = { id: newId('d'), sport: Sched.sport, mode: schedMode(), cat: Sched.cat, t: o.t, at: Math.max(1, Math.min(30, +o.at || 1)), matches: makeKnockout(names, { day: o.day, v: o.v }) };
    Sched.swap = '';
    renderAdminSchedule();
    document.getElementById('adminSchedule').scrollIntoView({ block: 'start' });
}
function schedSwap(mid, s) {
    const at = `${mid}|${s}`, m = findMatch(Sched.draft, mid);
    if (!Sched.swap) Sched.swap = at;
    else { const [id, side] = Sched.swap.split('|'), o = findMatch(Sched.draft, id); [m[s], o[side]] = [o[side], m[s]]; Sched.swap = ''; }
    renderAdminSchedule();
}
const schedRounds = d => [...d.matches.reduce((map, m) => { const k = roundName(d, m); map.set(k, (map.get(k) || []).concat(m)); return map; }, new Map())];
function schedDraftHtml() {
    const d = Sched.draft, side = (m, s) => m[s] ? `<button type="button" class="${Sched.swap === `${m.id}|${s}` ? 'on' : ''}" onclick="schedSwap('${m.id}','${s}')"><span class="nm">${sideHtml(m[s], escapeHtml)}</span></button>` : `<span>${escapeHtml(sideName(d, m, s))}</span>`;
    return `<div class="panel"><p class="sc-lead">Is this right? Only you can see it</p>
        <div class="sc-row"><button type="button" class="btn btn-primary" onclick="schedPublish()">Put it live</button><button type="button" class="btn btn-secondary" onclick="schedMakeDraft()">Mix again</button></div>
        <p class="sc-hint">To swap two ${drawPlayers(d.sport, d.cat) ? 'players' : 'teams'}, tap one and then the other. <button type="button" class="sc-link" onclick="Sched.draft=null;renderAdminSchedule()">Go back</button></p>
        <div class="sc-draft">${schedRounds(d).map(([name, list]) => `<p>${name}</p>${list.map(m => `<div data-key="${m.id}"><i>${m.n}</i>${side(m, 'a')}<em>v</em>${side(m, 'b')}</div>`).join('')}`).join('')}</div></div>`;
}
const schedSame = (draws, d) => draws.some(x => x.sport === d.sport && x.mode === d.mode && x.cat === d.cat && x.id !== d.id);
const schedPush = (draws, d, say) => { if (schedSame(draws, d)) return say; if (!draws.some(x => x.id === d.id)) draws.push(JSON.parse(JSON.stringify(d))); };
function schedPublish() {
    const d = Sched.draft;
    Sched.draft = null; Sched.open = null;
    schedSave(draws => schedPush(draws, d, 'Someone else has just made this draw.'), 'The draw is live');
}
function schedAddSolo() {
    const o = Sched.opt, names = schedByName() ? schedTeams() : schedNames();
    if (!schedReady(names, 0)) return;
    const d = { id: newId('d'), sport: Sched.sport, mode: schedMode(), cat: Sched.cat, solo: true, t: o.t, at: 1, matches: [{ id: newId('m'), n: 1, r: 0, day: o.day, v: o.v, s: '', e: names.map(n => { const dep = deptOf(n); return Object.assign({ id: newId('e'), n: dep ? n.replace(/\s*[,(][^,(]*$/, '').trim() || n : n }, dep ? { d: dep } : {}); }) }] };
    schedSave(draws => schedPush(draws, d, 'Someone else has just added this.'), 'It is live');
}

/* The draw: a line for every match, and the one being played is open */
function schedDrawHtml(d) {
    const t = timesOf(d, Date.now()), queue = d.matches.filter(m => !m.s && m.a && m.b).sort((x, y) => (t[x.id].day + String(1e4 + t[x.id].min)).localeCompare(t[y.id].day + String(1e4 + t[y.id].min)) || x.n - y.n);
    const first = !d.matches.some(m => m.s === 'live') && queue[0], open = m => m.s === 'live' ? Sched.open !== '-' + m.id : Sched.open === m.id || (!Sched.open && first && first.id === m.id);
    const body = d.solo ? d.matches.map(m => schedPeople(d, m)).join('')
        : schedRounds(d).map(([name, list]) => `<div data-key="${name}"><p class="sc-round">${escapeHtml(name)}</p>${list.map(m => schedMatch(d, m, t[m.id], open(m))).join('')}</div>`).join('');
    return `${body}<details class="sc-more"><summary>Change the day, time or venue</summary><div class="sc-row">
            ${schedRounds(d).filter(([, l]) => l.some(m => !m.s && !m.l)).map(([name, l]) => schedBox(d.solo ? 'Day' : `${name}: day`, schedDays(l.find(m => !m.s).day, `schedRound('${d.id}',${l[0].r},this.value)`))).join('')}
            ${schedBox(d.solo ? 'Starts at' : 'First match at', `<input class="input" type="time" value="${d.t}" onchange="schedSet('${d.id}','','t',this.value)">`)}
            ${schedBox('Venue', `<input class="input" maxlength="50" value="${escapeHtml((d.matches.find(m => !m.s) || d.matches[0] || {}).v || '')}" onchange="schedVenue('${d.id}',this.value)">`)}
            ${d.solo ? '' : schedBox('Matches at the same time', `<input class="input" type="number" inputmode="numeric" min="1" max="30" value="${d.at}" onchange="schedSet('${d.id}','','at',Math.max(1,Math.min(30,+this.value||1)))">`)}</div>
            <div class="sc-links">${d.solo ? '' : `<button type="button" class="sc-link" onclick="schedAddMatch('${d.id}')">Add a match, such as third place</button>`}${d.matches.some(m => m.s || m.sc || (m.e || []).some(scoreKind(d).has || (() => false))) ? `<button type="button" class="sc-link danger" onclick="schedClearAll('${d.id}')">Clear all results</button>` : ''}<button type="button" class="sc-link danger" onclick="schedDelete('${d.id}')">Delete this draw</button></div></details>`;
}
function schedMatch(d, m, w, open) {
    const at = `'${d.id}','${m.id}'`, known = m.a && m.b, over = m.s === 'done', nm = s => `<span class="${over && m.w === s ? 'won' : m[s] ? '' : 'wait'}"><span class="nm">${sideHtml(sideName(d, m, s), escapeHtml)}</span>${m.s && shortScore(d, m, s) !== '' ? `<b>${escapeHtml(shortScore(d, m, s))}</b>` : ''}</span>`;
    const state = m.s === 'live' ? '<em class="sc-live">On now</em>' : over ? '<em>Over</em>' : `<em>${w.day === indiaNow(Date.now()).day ? sayWhen(w).replace('About ', 'about<br>') : sayDay(w.day) + '<br>' + sayWhen(w).replace('About', 'about')}</em>`;
    let inside = '';
    if (open) {
        if (Sched.edit === m.id) inside = `<div class="sc-row">${['a', 'b'].filter(s => !m['f' + s] && !over).map(s => d.mode === 'intra' && drawPlayers(d.sport, d.cat) ? schedBox(`Player ${s === 'a' ? 1 : 2}`, `<input class="input" maxlength="40" value="${escapeHtml(personOf(m[s])[0])}" onchange="schedPerson(${at},'${s}',0,this.value)">`) + schedBox('Branch', schedBranch(personOf(m[s])[1], `schedPerson(${at},'${s}',1,this.value)`)) : schedBox(`Team ${s === 'a' ? 1 : 2}`, `<input class="input" maxlength="60" value="${escapeHtml(m[s])}" onchange="schedSet(${at},'${s}',this.value)">`)).join('')}
                ${m.s ? '' : schedBox('Day', schedDays(m.day, `schedSet(${at},'day',this.value)`)) + schedBox('Exact time (if it has one)', `<input class="input" type="time" value="${m.t || ''}" onchange="schedSet(${at},'t',this.value)">`)}
                ${schedBox('Venue', `<input class="input" maxlength="50" value="${escapeHtml(m.v || '')}" onchange="schedSet(${at},'v',this.value)">`)}${m.l ? schedBox('Name of this match', `<input class="input" maxlength="30" value="${escapeHtml(m.l)}" onchange="schedSet(${at},'l',this.value)">`) : ''}</div>
                <div class="sc-links"><button type="button" class="sc-link" onclick="schedEdit('')">Done</button>${m.l ? `<button type="button" class="sc-link danger" onclick="schedRemove(${at})">Remove this match</button>` : ''}</div>`;
        else if (over) inside = `<div class="sc-links"><button type="button" class="sc-link" onclick="schedWin(${at},'')">Wrong result? Open it again</button></div>`;
        else if (!known) inside = '<p class="sc-hint">The teams come from the matches before this one.</p>';
        else if (!m.s) inside = `<button type="button" class="btn btn-primary btn-block" onclick="schedLive(${at},true)">Start the match</button>`;
        else inside = schedScores(d, m, at);
        if (!over && Sched.edit !== m.id) inside += `<div class="sc-links"><button type="button" class="sc-link" onclick="schedEdit('${m.id}')">Edit ${drawPlayers(d.sport, d.cat) ? 'players' : 'teams'}${m.s ? '' : ', time'} or venue</button>${m.s === 'live' ? `<button type="button" class="sc-link" onclick="schedLive(${at},false)">It has not started</button>${hasScore(d, m) ? `<button type="button" class="sc-link danger" onclick="schedClear(${at})">Clear the score</button>` : ''}` : ''}</div>`;
    }
    return `<article data-key="${m.id}" class="sc-match ${m.s || 'wait'}${open ? ' open' : ''}"><button type="button" class="sc-line" aria-expanded="${open}" onclick="schedOpen('${m.id}',${open},${m.s === 'live'})"><i>${m.n}</i><div>${nm('a')}${nm('b')}</div>${state}</button>${inside ? `<div class="sc-in">${inside}</div>` : ''}</article>`;
}
function schedScores(d, m, at) {
    const k = scoreKind(d), lead = leader(d, m), level = k.tie && isLevel(d, m), fields = (k.fields || []).concat(level ? [k.tie] : []);
    const input = (s, [key, name, kind]) => {
        const box = `<input class="input" inputmode="${kind === 't' ? 'decimal' : 'numeric'}" maxlength="5" aria-label="${name}, ${escapeHtml(m[s])}" value="${escapeHtml(part(m, s, key) || (kind === '+' ? '0' : ''))}" oninput="schedScore(${at},'${s}','${key}',this)">`;
        return kind === '+' ? `<div class="sc-box step"><span>${name}</span><div><button type="button" aria-label="One less: ${name}, ${escapeHtml(m[s])}" onclick="schedStep(${at},'${s}','${key}',-1)">−</button>${box}<button type="button" aria-label="One more: ${name}, ${escapeHtml(m[s])}" onclick="schedStep(${at},'${s}','${key}',1)">+</button></div></div>` : schedBox(name, box);
    };
    return `${['a', 'b'].map(s => `<div class="sc-side" data-key="${s}"><b>${sideHtml(m[s], escapeHtml)}</b>${fields.length ? `<div class="sc-nums">${fields.map(f => input(s, f)).join('')}</div>` : ''}</div>`).join('')}
        <p class="sc-lead">${level ? `It is level. Add the ${k.tie[1].toLowerCase()}, or choose the winner` : 'When it is over, tap the winner'}</p>
        <div class="sc-row">${['a', 'b'].map(s => `<button type="button" class="sc-win${lead === s ? ' lead' : ''}" onclick="schedWin(${at},'${s}')">${escapeHtml(personOf(m[s])[0])} won</button>`).join('')}</div>`;
}
/* Deadlift and Hyrox: a card for everyone, and the ranking makes itself */
function schedPeople(d, m) {
    const k = scoreKind(d), at = `'${d.id}','${m.id}'`, place = Object.fromEntries(ranking(d, m).filter(k.has).map((e, i) => [e.id, i + 1]));
    return `<div data-key="${m.id}">${(m.e || []).map(e => `<div class="sc-person" data-key="${e.id}"><i class="${place[e.id] ? 'on' : ''}">${place[e.id] || '–'}</i>${schedBox('Name', `<input class="input" maxlength="60" value="${escapeHtml(e.n || '')}" oninput="schedEntry(${at},'${e.id}','n',this)">`, 'wide')}
            ${d.mode === 'intra' || d.mode === 'all' ? schedBox('Branch', `<select class="input" onchange="schedDept(${at},'${e.id}',this.value)"><option value="">${d.mode === 'all' ? 'Other college' : 'Choose'}</option>${DRAW_DEPTS.map(x => `<option ${x === entryDept(e) ? 'selected' : ''}>${x}</option>`).join('')}</select>`, 'dept') : ''}
            <div class="sc-nums">${k.list.map(([key, name]) => schedBox(name, `<input class="input" inputmode="${key === 'm' ? 'text' : 'decimal'}" maxlength="8" value="${escapeHtml(e[key] || '')}" oninput="schedEntry(${at},'${e.id}','${key}',this)">`)).join('')}</div>
            ${k === SCORES.lift ? `<div class="sc-gl"><div role="group" aria-label="Boy or girl">${[['', 'Boy'], ['f', 'Girl']].map(([v, n]) => `<button type="button" class="${(e.x || '') === v ? 'on' : ''}" aria-pressed="${(e.x || '') === v}" onclick="schedSex(${at},'${e.id}','${v}')">${n}</button>`).join('')}</div><span>GL points<b>${glPoints(e) ? glPoints(e).toFixed(2) : '–'}</b></span></div>` : ''}
            <button type="button" class="icon-btn" aria-label="Remove ${escapeHtml(e.n || 'this one')}" onclick="schedDropEntry(${at},'${e.id}')"><i data-lucide="x"></i></button></div>`).join('')}
        <div class="sc-row"><button type="button" class="btn btn-secondary" onclick="schedAddEntry(${at})">Add a ${k.who}</button>${m.s === 'done' ? `<button type="button" class="btn btn-secondary" onclick="schedFinish(${at},false)">Open it again</button>` : `<button type="button" class="btn btn-primary" onclick="schedFinish(${at},true)">Finish</button>`}</div></div>`;
}

/* ---------- Changes ---------- */
function schedPerson(did, mid, s, i, v) { v = v.replace(/[,()]+/g, ' ').trim(); if (!i && !v) { adminToast('This cannot be empty.', 'err'); renderAdminSchedule(); return; } schedOn(did, mid, m => { const p = personOf(m[s]); p[i] = v; m[s] = p.filter(Boolean).join(', '); }); }
const schedOn = (did, mid, fn, done, key) => schedSave(draws => {
    const d = draws.find(x => x.id === did), m = d && (mid ? findMatch(d, mid) : d);
    return m ? fn(m, d) || '' : 'Someone else has removed this.';
}, done, key);
const schedGo = (m, now) => { if (!m.s) { m.s = 'live'; m.st = now; } };   // the first number means it has started
function schedOpen(id, open, live) { Sched.open = open ? (live ? '-' + id : '-') : id; Sched.edit = ''; renderAdminSchedule(); }
function schedEdit(id) { if (id) Sched.open = id; Sched.edit = id; renderAdminSchedule(); }
function schedPut(m, s, key, v) { m.sc = m.sc || {}; m.sc[s] = m.sc[s] || {}; if (v === '') delete m.sc[s][key]; else m.sc[s][key] = v; }
function schedScore(did, mid, s, key, el) {
    const v = el.value.replace(',', '.').replace(/[^\d.]/g, '');
    if (v !== el.value) el.value = v;
    const now = Date.now();
    schedOn(did, mid, m => { schedPut(m, s, key, v); schedGo(m, now); }, '', [mid, s, key].join());
}
function schedStep(did, mid, s, key, by) {
    const d = Sched.draws.find(x => x.id === did), m = d && findMatch(d, mid);
    if (!m) return;
    const v = String(Math.max(0, num(part(m, s, key)) + by)), now = Date.now();
    schedOn(did, mid, x => { schedPut(x, s, key, v); schedGo(x, now); }, '', [mid, s, key].join());
}
function schedWin(did, mid, side) { const now = Date.now(); Sched.open = side ? null : mid; schedOn(did, mid, (m, d) => setWinner(d, mid, side, now)); }
function schedLive(did, mid, on) { const now = Date.now(); Sched.open = on ? null : mid; schedOn(did, mid, m => { if (on) schedGo(m, now); else if (m.s === 'live') { m.s = ''; delete m.st; } }); }
function schedFinish(did, mid, on) { const now = Date.now(); schedOn(did, mid, (m, d) => { if (on && !(m.e || []).some(scoreKind(d).has)) return 'Enter at least one result first.'; const who = on && d.mode === 'intra' && ranking(d, m).filter(scoreKind(d).has).slice(0, 3).find(e => !entryDept(e)); if (who) return `Choose the branch of ${who.n || 'every winner'} first, for the medals.`; if (on) { m.s = 'done'; m.ft = m.ft || now; } else { m.s = 'live'; delete m.ft; } }); }
function schedEntry(did, mid, eid, key, el) { const v = el.value, now = Date.now(); schedOn(did, mid, m => { const e = (m.e || []).find(x => x.id === eid); if (!e) return 'Someone else has removed this one.'; e[key] = v.trim(); if (/^[km]$/.test(key) && e[key]) schedGo(m, now); }, '', [eid, key].join()); }
function schedSex(did, mid, eid, v) { schedOn(did, mid, m => { const e = (m.e || []).find(x => x.id === eid); if (e) { if (v) e.x = v; else delete e.x; } }); }
function schedDept(did, mid, eid, v) { schedOn(did, mid, m => { const e = (m.e || []).find(x => x.id === eid); if (e) { if (v) e.d = v; else delete e.d; } }); }
function schedAddEntry(did, mid) { const id = newId('e'); schedOn(did, mid, m => { m.e = m.e || []; if (!m.e.some(e => e.id === id)) m.e.push({ id, n: '' }); }); }
async function schedDropEntry(did, mid, eid) {
    const d = Sched.draws.find(x => x.id === did), e = d && (findMatch(d, mid).e || []).find(x => x.id === eid);
    if (e && e.n && !await adminAsk(`Remove ${e.n}?`, 'The result goes too.', { yes: 'Remove' })) return;
    schedOn(did, mid, m => { m.e = (m.e || []).filter(x => x.id !== eid); });
}
function schedSet(did, mid, key, v) {
    v = typeof v === 'string' ? v.trim() : v;
    if (!v && !(mid && /^[vt]$/.test(key))) { adminToast('This cannot be empty.', 'err'); renderAdminSchedule(); return; }
    schedOn(did, mid, m => { if (v) m[key] = v; else delete m[key]; });
}
function schedVenue(did, v) { schedOn(did, '', d => { d.matches.forEach(m => { if (!m.s) m.v = v.trim(); }); }); }
/* Moving a round to another day takes the later rounds along */
function schedRound(did, r, day) { schedOn(did, '', d => { d.matches.forEach(m => { if (!m.s && !m.l && (m.r === r || (m.r > r && m.day < day))) m.day = day; }); }); }
async function schedAddMatch(did) {
    const name = await adminAsk('Add a match', 'What is it called? You can then set its teams.', { ask: 'Third place', yes: 'Add' });
    if (!name) return;
    const id = newId('m');
    Sched.open = Sched.edit = id;
    schedOn(did, '', d => { if (findMatch(d, id)) return; const last = d.matches[d.matches.length - 1] || {}; d.matches.push({ id, n: Math.max(0, ...d.matches.map(m => m.n)) + 1, r: lastRound(d), l: name, a: 'Team 1', b: 'Team 2', day: last.day || FEST_DAYS[0], v: last.v || '', s: '', w: '' }); });
}
function schedRemove(did, mid) { schedOn(did, '', d => { d.matches = d.matches.filter(m => m.id !== mid); }, 'Match removed'); }
async function schedClear(did, mid) {
    const d = Sched.draws.find(x => x.id === did), m = d && findMatch(d, mid);
    if (!m || !await adminAsk('Clear this score?', `${m.a} v ${m.b} goes back to zero for everyone.`, { yes: 'Clear' })) return;
    schedOn(did, mid, x => { if (x.s === 'done') return 'This match is already over.'; delete x.sc; }, 'Score cleared');
}
/* The teams, the order and the times stay. Everything that was played is taken out */
async function schedClearAll(did) {
    const d = Sched.draws.find(x => x.id === did);
    if (!d || !await adminAsk(`Clear all results of ${drawName(d)}?`, 'The draw stays, but every score and winner is removed for everyone. This cannot be undone.', { yes: 'Clear' })) return;
    Sched.open = null; Sched.edit = '';
    schedOn(did, '', x => {
        x.matches.forEach(m => {
            m.s = ''; m.w = ''; ['sc', 'st', 'ft'].forEach(k => delete m[k]);
            if (m.fa) m.a = ''; if (m.fb) m.b = '';
            (m.e || []).forEach(e => (scoreKind(x).list || []).forEach(([k]) => { if (k !== 'b') delete e[k]; }));
        });
    }, 'All results cleared');
}
async function schedDelete(did) {
    const d = Sched.draws.find(x => x.id === did);
    if (!d || !await adminAsk(`Delete ${drawName(d)}?`, 'Its matches and results disappear for everyone. This cannot be undone.', { yes: 'Delete' })) return;
    schedSave(draws => { const i = draws.findIndex(x => x.id === did); if (i >= 0) draws.splice(i, 1); }, 'Deleted');
}
