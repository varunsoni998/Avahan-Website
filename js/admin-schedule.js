/**
 * Committee admin · Schedule & draws: make a draw, set the times, enter the results.
 * Saved in the live record site/schedule, which only the participants' app reads.
 */
const Sched = { draws: [], ready: false, view: 'sport', sport: 'tourn-box-cricket', mode: 'intra', cat: '', counts: {}, names: '', opt: null, draft: null, edit: '' };
try { Object.assign(Sched, JSON.parse(sessionStorage.getItem('avahan_sched') || '{}')); } catch (e) {}

/* Listen once a committee member is in */
function schedStart() {
    if (Sched.on || !Cloud._fs) return;
    Sched.on = true;
    Cloud._fs.onSnapshot(Cloud._fs.doc(Cloud._db, 'site', 'schedule'), snap => {
        try { Sched.draws = snap.exists() ? JSON.parse(snap.data().json || '{}').draws || [] : []; Sched.ready = true; Sched.failed = false; } catch (e) { Sched.failed = true; }
        if (!Sched.saving) renderAdminSchedule();
    }, () => { Sched.failed = true; renderAdminSchedule(); });
}

/* change(draws) runs on the newest live copy, so two people can enter results at the same time.
   It returns a message when it cannot be done. */
async function schedSave(change, done) {
    if (!Cloud.isAdmin || !Sched.ready) { adminToast('The schedule has not loaded. Reload the page and try again.', 'err'); return false; }
    const local = JSON.parse(JSON.stringify(Sched.draws)), no = change(local);
    if (no) { adminToast(no, 'err'); renderAdminSchedule(); return false; }
    Sched.draws = local; Sched.queue = (Sched.queue || Promise.resolve()).then(() => schedSend(change, done));
    Sched.saving = (Sched.saving || 0) + 1; renderAdminSchedule(); cloudStatus('saving');
    return Sched.queue;
}
/* One after the other, so a score and its winner are never mixed up */
async function schedSend(change, done) {
    let fail = '';
    try {
        const { runTransaction, doc } = Cloud._fs, ref = doc(Cloud._db, 'site', 'schedule');
        await runTransaction(Cloud._db, async tx => {
            const snap = await tx.get(ref), live = snap.exists() ? JSON.parse(snap.data().json || '{}') : {};
            const draws = live.draws || [];
            fail = change(draws) || '';
            if (fail) return;
            const json = JSON.stringify({ draws });
            if (json.length > 900000) { fail = 'The schedule is full. Delete an old draw first.'; return; }
            tx.set(ref, { json });
            Sched.fresh = draws;
        });
        if (!fail && Sched.saving === 1) Sched.draws = Sched.fresh;
    } catch (e) { console.warn(e); fail = 'Not saved. Check the internet connection and try again.'; }
    Sched.saving--;
    cloudStatus(fail ? 'error' : 'saved', fail ? 'Not saved' : '');
    if (fail) {
        adminToast(fail, 'err');
        try { const s = await Cloud._fs.getDoc(Cloud._fs.doc(Cloud._db, 'site', 'schedule')); Sched.draws = s.exists() ? JSON.parse(s.data().json).draws || [] : []; } catch (e) {}
    } else if (done) adminToast(done);
    renderAdminSchedule();
    return !fail;
}

const schedSports = () => (getStore().tournaments || []).filter(t => DRAW_SPORTS[t.id]);
const schedSport = id => schedSports().find(t => t.id === id) || { sport: 'Sport' };
const schedModes = t => t.forms && t.forms.shared ? ['all'] : ['intra', 'inter', 'faculty'].filter(k => t[k]);
const schedDraw = () => Sched.draws.find(d => d.sport === Sched.sport && d.mode === Sched.mode && d.cat === Sched.cat);
const drawName = d => [schedSport(d.sport).sport, d.cat, DRAW_MODES[d.mode]].filter(Boolean).join(' · ');
function schedPick(change) {
    Object.assign(Sched, change, { draft: null, edit: '', opt: null, counts: {}, names: '' });
    const modes = schedModes(schedSport(Sched.sport)), cats = drawCats(Sched.sport);
    if (!modes.includes(Sched.mode)) Sched.mode = modes[0] || 'intra';
    if (!cats.includes(Sched.cat)) Sched.cat = cats[0];
    const there = change.sport && !schedDraw() && Sched.draws.find(d => d.sport === Sched.sport);   // open the draw that exists
    if (there) { Sched.mode = there.mode; Sched.cat = there.cat; }
    try { sessionStorage.setItem('avahan_sched', JSON.stringify({ view: Sched.view, sport: Sched.sport, mode: Sched.mode, cat: Sched.cat })); } catch (e) {}
    Sched.force = true; renderAdminSchedule();
}

/* ---------- Drawing the section ---------- */
function renderAdminSchedule() {
    const box = document.getElementById('adminSchedule');
    if (!box) return;
    schedStart();
    const wait = (Sched.hold || 0) - Date.now();   // a tap that left a score box must still land on its button
    if (wait > 0 && !Sched.force) { clearTimeout(Sched.holdT); Sched.holdT = setTimeout(renderAdminSchedule, wait + 10); return; }
    const typing = document.activeElement;
    if (typing && box.contains(typing) && /^(INPUT|TEXTAREA)$/.test(typing.tagName) && typing.type !== 'button' && !Sched.force) { Sched.later = true; return; }
    Sched.force = Sched.later = false;
    if (!Sched.ready) { box.innerHTML = `<div class="panel"><p class="muted">${Sched.failed ? 'The schedule could not load. Check the internet connection and reload the page.' : 'Loading the schedule…'}</p></div>`; return; }
    if (!drawCats(Sched.sport).includes(Sched.cat)) Sched.cat = drawCats(Sched.sport)[0];
    box.innerHTML = `<div class="sc-top">
            <div class="segmented"><button type="button" class="${Sched.view === 'sport' ? 'active' : ''}" onclick="schedPick({view:'sport'})">By sport</button><button type="button" class="${Sched.view === 'now' ? 'active' : ''}" onclick="schedPick({view:'now'})">Enter results</button></div>
        </div>${Sched.view === 'now' ? schedNowHtml() : schedSportHtml()}
        <a class="sc-see" href="/app/" target="_blank" rel="noopener"><i data-lucide="external-link"></i>See the participants’ app</a>`;
    refreshIcons();
}
document.addEventListener('focusout', e => { if (Sched.later && e.target.closest && e.target.closest('#adminSchedule')) setTimeout(renderAdminSchedule, 60); });

function schedNowHtml() {
    const open = allMatches(Sched.draws).filter(({ d, m }) => m.s !== 'done' && (d.solo || (m.a && m.b))).sort((x, y) => (y.m.s === 'live') - (x.m.s === 'live') || byWhen(x, y));
    if (!Sched.draws.length) return '<div class="panel"><h4><i data-lucide="calendar-clock"></i>No matches yet</h4><p class="muted">Make a draw under “By sport”. Its matches then wait here for their results, in order of time.</p></div>';
    if (!open.length) return '<div class="panel"><p class="muted">Every match that can be played has a result.</p></div>';
    return `<p class="sc-hint">Next matches of every sport. Tap the trophy beside the winner.</p><div class="sc-list">${open.slice(0, 20).map(x => schedMatchHtml(x.d, x.m, true)).join('')}</div>${open.length > 20 ? `<p class="muted">${open.length - 20} more after these.</p>` : ''}`;
}

function schedSportHtml() {
    const t = schedSport(Sched.sport), modes = schedModes(t), cats = drawCats(Sched.sport), d = schedDraw();
    if (!modes.includes(Sched.mode)) { Sched.mode = modes[0]; return schedSportHtml(); }
    const made = (id, mode, cat) => Sched.draws.some(x => x.sport === id && (!mode || x.mode === mode) && (cat === undefined || x.cat === cat));
    const chips = (list, key, label) => list.length < 2 ? '' : `<div class="sc-chips" role="group" aria-label="${label}">${list.map(k => `<button type="button" class="${Sched[key] === k ? 'on' : ''}" aria-pressed="${Sched[key] === k}" onclick="schedPick({${key}:'${k}'})">${key === 'mode' ? DRAW_MODES[k] : k}${(key === 'mode' ? made(Sched.sport, k) : made(Sched.sport, Sched.mode, k)) ? ' ✓' : ''}</button>`).join('')}</div>`;
    return `<div class="panel sc-pick">
            <select class="input" aria-label="Sport" onchange="schedPick({sport:this.value})">${schedSports().map(x => `<option value="${x.id}" ${x.id === Sched.sport ? 'selected' : ''}>${escapeHtml(x.sport)}${made(x.id) ? ' ✓' : ''}</option>`).join('')}</select>
            ${chips(modes, 'mode', 'For')}${chips(cats, 'cat', 'Category')}
        </div>
        ${Sched.draft ? schedDraftHtml() : d ? schedDrawHtml(d) : schedFormHtml(t)}`;
}

/* Step 1: who plays, and when it starts */
function schedFormHtml(t) {
    const info = DRAW_SPORTS[Sched.sport], solo = drawSolo(Sched.sport), depts = !solo && Sched.mode === 'intra' && DRAW_TEAM_CATS.includes(Sched.cat);
    const o = Sched.opt = Sched.opt || { day: FEST_DAYS[0], t: '09:00', len: info[1] || 20, at: info[2], v: t.venue || '' };
    const f = (label, html) => `<div class="field"><label>${label}${html}</label></div>`;
    const when = f('Day', `<select class="input" onchange="Sched.opt.day=this.value">${FEST_DAYS.map(d => `<option value="${d}" ${d === o.day ? 'selected' : ''}>${sayDay(d)}</option>`).join('')}</select>`)
        + f(solo ? 'Time' : 'First match', `<input class="input" type="time" value="${o.t}" onchange="Sched.opt.t=this.value">`);
    const venue = f('Venue', `<input class="input" maxlength="50" value="${escapeHtml(o.v)}" onchange="Sched.opt.v=this.value">`);
    if (solo) return `<div class="panel"><h4><i data-lucide="calendar-plus"></i>When is it?</h4><div class="sc-when">${when}${venue}</div>
        <button type="button" class="btn btn-primary" onclick="schedAddSolo()">Put it live</button></div>`;
    return `<div class="panel"><h4><i data-lucide="users"></i>Who is playing?</h4>
        ${depts ? `<div class="sc-depts">${AVAHAN_DEPARTMENTS.map(d => `<button type="button" class="${Sched.counts[d] ? 'on' : ''}" onclick="schedDept('${d}')">${DEPT_SHORT[d] || d}${Sched.counts[d] ? `<b>${Sched.counts[d]}</b>` : ''}</button>`).join('')}</div>
        <p class="sc-hint">One tap is one team. Tap again for a second or third team, and once more to clear. <button type="button" class="sc-link" onclick="schedAllDepts()">Add every department</button></p>` : ''}
        ${depts ? '' : `<div class="field"><label>${Sched.mode === 'intra' || Sched.mode === 'faculty' ? 'Names' : 'Teams'}, one on each line<textarea class="input" rows="6" placeholder="${Sched.mode === 'inter' ? 'St. John College&#10;Thakur College' : 'Aditya Raut, COMPS&#10;Sneha Patil, IT'}" oninput="Sched.names=this.value; schedCount()">${escapeHtml(Sched.names)}</textarea></label></div>`}
        <h4 class="sc-h"><i data-lucide="clock"></i>When does it start?</h4>
        <div class="sc-when">${when}
            ${f('Minutes for a match', `<input class="input" type="number" inputmode="numeric" min="1" max="240" value="${o.len}" onchange="Sched.opt.len=this.value">`)}
            ${f('Matches at once', `<input class="input" type="number" inputmode="numeric" min="1" max="30" value="${o.at}" onchange="Sched.opt.at=this.value">`)}
            ${venue}</div>
        <button type="button" class="btn btn-primary" id="schedMake" onclick="schedMakeDraft(true)">Make the draw</button>
        <p class="sc-hint" id="schedCount"></p></div>`;
}
const schedTeams = () => teamNames(Object.fromEntries(AVAHAN_DEPARTMENTS.filter(d => Sched.counts[d]).map(d => [DEPT_SHORT[d] || d, Sched.counts[d]]))).concat(Sched.names.split('\n').map(s => s.trim().slice(0, 60)).filter(Boolean));
function schedCount() { const n = schedTeams().length, el = document.getElementById('schedCount'); if (el) el.textContent = n ? `${n} ${n === 1 ? 'team' : 'teams'} so far` : ''; }
function schedDept(d) {
    const max = DEPT_TEAM_LIMIT[d] || DEPT_TEAM_LIMIT.default;
    Sched.counts[d] = ((Sched.counts[d] || 0) + 1) % (max + 1);
    renderAdminSchedule(); schedCount();
}
function schedAllDepts() { AVAHAN_DEPARTMENTS.forEach(d => { Sched.counts[d] = Sched.counts[d] || 1; }); renderAdminSchedule(); schedCount(); }

/* Step 2: look at it, then put it live */
function schedMakeDraft(mix) {
    const names = schedTeams();
    if (names.length < 2) { adminToast('Add at least two teams.', 'err'); return; }
    const twice = names.find((n, i) => names.findIndex(x => x.toLowerCase() === n.toLowerCase()) !== i);
    if (twice) { adminToast(`“${twice}” is in the list twice.`, 'err'); return; }
    if (!Sched.opt.t) { adminToast('Choose the time of the first match.', 'err'); return; }
    Sched.draft = { id: newId('d'), sport: Sched.sport, mode: Sched.mode, cat: Sched.cat, matches: makeKnockout(names, Object.assign({ mix }, Sched.opt)) };
    Sched.force = true; renderAdminSchedule();
    document.getElementById('adminSchedule').scrollIntoView({ block: 'start' });
}
function schedDraftHtml() {
    const d = Sched.draft, last = d.matches[d.matches.length - 1], sides = d.matches.reduce((n, m) => n + !!m.a + !!m.b, 0);
    return `<div class="panel"><h4><i data-lucide="eye"></i>Check the draw</h4>
        <p class="sc-hint">${sides} teams, ${d.matches.length} ${d.matches.length === 1 ? 'match' : 'matches'}. The final is on ${sayDay(last.day)} at ${sayTime(last.t)}. Nobody else can see this yet.</p>
        <div class="sc-acts"><button type="button" class="btn btn-primary" onclick="schedPublish()">Put it live</button><button type="button" class="btn btn-secondary" onclick="schedMakeDraft(true)"><i data-lucide="shuffle"></i>Mix again</button>
        <button type="button" class="sc-link" onclick="schedMakeDraft(false)">Use the order I typed</button><button type="button" class="sc-link" onclick="Sched.draft=null;renderAdminSchedule();schedCount()">Back</button></div>
        <div class="sc-draft">${schedRounds(d).map(([name, list]) => `<p class="list-title">${name}</p>${list.map(m => `<div><i>${m.n}</i><span>${escapeHtml(sideName(d, m, 'a'))} <em>v</em> ${escapeHtml(sideName(d, m, 'b'))}</span><time>${sayDay(m.day)}, ${sayTime(m.t)}</time></div>`).join('')}`).join('')}</div></div>`;
}
const schedRounds = d => [...d.matches.reduce((map, m) => { const k = roundName(d, m); map.set(k, (map.get(k) || []).concat(m)); return map; }, new Map())];
async function schedPublish() {
    const d = Sched.draft;
    if (!d) return;
    const ok = await schedSave(draws => { if (draws.some(x => x.sport === d.sport && x.mode === d.mode && x.cat === d.cat)) return 'Someone else has just made this draw.'; Sched.draft = null; draws.push(JSON.parse(JSON.stringify(d))); }, 'The draw is live in the participants’ app');
    if (!ok && !schedDraw()) { Sched.draft = d; renderAdminSchedule(); }
}
function schedAddSolo() {
    const o = Sched.opt, d = { id: newId('d'), sport: Sched.sport, mode: Sched.mode, cat: Sched.cat, solo: true, matches: [{ id: newId('m'), n: 1, r: 0, day: o.day, t: o.t, v: o.v, s: '', p: ['', '', ''] }] };
    if (!o.t) { adminToast('Choose a time.', 'err'); return; }
    Sched.force = true;
    schedSave(draws => { if (draws.some(x => x.sport === d.sport && x.mode === d.mode && x.cat === d.cat)) return 'Someone else has just added this.'; draws.push(JSON.parse(JSON.stringify(d))); }, 'It is live in the participants’ app');
}

/* Step 3: the draw, with a place for every result */
function schedDrawHtml(d) {
    const left = d.matches.filter(m => m.s !== 'done').length;
    return `<div class="sc-bar">${d.solo ? '' : `<span>Running late?</span><button type="button" onclick="schedShift('${d.id}',10)">+10 min</button><button type="button" onclick="schedShift('${d.id}',30)">+30 min</button><button type="button" onclick="schedShift('${d.id}',-10)">−10 min</button>`}
            <button type="button" class="sc-link" onclick="schedAddMatch('${d.id}')" ${d.solo ? 'hidden' : ''}>Add a match</button><button type="button" class="sc-link danger" onclick="schedDelete('${d.id}')">Delete${d.solo ? '' : ' this draw'}</button></div>
        ${left ? '' : '<p class="sc-hint">All results are in.</p>'}
        ${schedRounds(d).map(([name, list]) => `${d.solo ? '' : `<p class="list-title">${escapeHtml(name)}</p>`}<div class="sc-list">${list.map(m => schedMatchHtml(d, m)).join('')}</div>`).join('')}`;
}
function schedMatchHtml(d, m, full) {
    const at = `'${d.id}','${m.id}'`, edit = Sched.edit === m.id, ready = d.solo || (m.a && m.b);
    const head = `<div class="sc-head"><div><b>${full ? escapeHtml(drawName(d)) : d.solo ? 'Result' : 'Match ' + m.n}</b>${full && !d.solo ? `<span>${escapeHtml(roundName(d, m))} · match ${m.n}</span>` : ''}</div>
        ${m.s === 'live' ? '<em class="sc-live">On now</em>' : m.s === 'done' ? '<em class="sc-done">Finished</em>' : ''}
        <button type="button" class="sc-time" aria-expanded="${edit}" onclick="schedEdit('${m.id}')">${sayDay(m.day)}, ${sayTime(m.t)}<i data-lucide="pencil"></i></button></div>`;
    const side = s => `<div class="sc-side${m.s === 'done' && m.w === s ? ' won' : ''}"><span class="${m[s] ? '' : 'wait'}">${escapeHtml(sideName(d, m, s))}</span>
        <input class="input" inputmode="text" maxlength="9" aria-label="Score of ${escapeHtml(sideName(d, m, s))}" placeholder="Score" value="${escapeHtml(m['s' + s] || '')}" ${ready ? '' : 'disabled'} onchange="schedScore(${at},'${s}',this.value)">
        <button type="button" ${ready ? '' : 'disabled'} aria-pressed="${m.s === 'done' && m.w === s}" aria-label="${escapeHtml(sideName(d, m, s))} won" title="Winner" onclick="schedWin(${at},'${s}')"><i data-lucide="trophy"></i></button></div>`;
    const body = d.solo ? ['1st', '2nd', '3rd'].map((p, i) => `<label class="sc-place"><span>${p}</span><input class="input" maxlength="60" placeholder="Name" value="${escapeHtml((m.p || [])[i] || '')}" onchange="schedPlace(${at},${i},this.value)"></label>`).join('') : side('a') + side('b');
    const live = m.s !== 'done' && ready ? `<button type="button" class="sc-start" onclick="schedLive(${at})">${m.s === 'live' ? 'Not started yet' : 'Start the ' + (d.solo ? 'event' : 'match')}</button>` : '';
    const fin = d.solo ? `<button type="button" class="sc-start" onclick="schedFinish(${at})">${m.s === 'done' ? 'Not finished yet' : 'Finished'}</button>` : '';
    return `<article class="sc-match ${m.s || 'wait'}">${head}${edit ? `<div class="sc-when sc-edit">
            <div class="field"><label>Day<select class="input" onchange="schedSet(${at},'day',this.value)">${FEST_DAYS.map(x => `<option value="${x}" ${x === m.day ? 'selected' : ''}>${sayDay(x)}</option>`).join('')}</select></label></div>
            <div class="field"><label>Time<input class="input" type="time" value="${m.t}" onchange="schedSet(${at},'t',this.value)"></label></div>
            <div class="field"><label>Venue<input class="input" maxlength="50" value="${escapeHtml(m.v || '')}" onchange="schedSet(${at},'v',this.value)"></label></div>
            ${d.solo ? '' : ['a', 'b'].filter(s => !m['f' + s]).map((s, i) => `<div class="field"><label>Team ${s === 'a' ? 1 : 2}<input class="input" maxlength="60" value="${escapeHtml(m[s])}" ${m.s === 'done' ? 'disabled' : ''} onchange="schedSet(${at},'${s}',this.value)"></label></div>`).join('')}
            ${m.l ? `<div class="field"><label>Name of the match<input class="input" maxlength="30" value="${escapeHtml(m.l)}" onchange="schedSet(${at},'l',this.value)"></label></div><button type="button" class="sc-link danger" onclick="schedRemove(${at})">Remove this match</button>` : ''}
            <button type="button" class="sc-link" onclick="schedEdit('')">Close</button></div>` : ''}${body}${live || fin ? `<div class="sc-foot">${live}${fin}</div>` : ''}</article>`;
}
function schedEdit(id) { Sched.edit = Sched.edit === id ? '' : id; renderAdminSchedule(); }

/* ---------- Changes ---------- */
const schedOn = (did, mid, fn, done) => schedSave(draws => {
    const d = draws.find(x => x.id === did), m = d && (mid ? findMatch(d, mid) : d);
    return m ? fn(m, d, draws) || '' : 'Someone else has removed this.';
}, done);
function schedWin(did, mid, side) { document.activeElement && document.activeElement.blur(); schedOn(did, mid, (m, d) => setWinner(d, mid, side)); }
function schedScore(did, mid, side, v) { Sched.hold = Date.now() + 300; schedOn(did, mid, m => { m['s' + side] = v.trim(); }); }
function schedPlace(did, mid, i, v) { Sched.hold = Date.now() + 300; schedOn(did, mid, m => { m.p = m.p || ['', '', '']; m.p[i] = v.trim(); }); }
function schedLive(did, mid) { schedOn(did, mid, m => { m.s = m.s === 'live' ? '' : 'live'; }); }
function schedFinish(did, mid) { document.activeElement && document.activeElement.blur(); schedOn(did, mid, m => { if (m.s !== 'done' && !(m.p || [])[0]) return 'Write who came 1st.'; m.s = m.s === 'done' ? '' : 'done'; }); }
function schedSet(did, mid, key, v) {
    Sched.hold = Date.now() + 300;
    v = v.trim();
    if (!v && key !== 'v') { adminToast('This cannot be empty.', 'err'); Sched.force = true; renderAdminSchedule(); return; }
    schedOn(did, mid, m => { m[key] = v; });
}
function schedShift(did, min) { schedOn(did, '', d => { shiftDraw(d, min); }, `Every match still to be played is ${Math.abs(min)} min ${min > 0 ? 'later' : 'earlier'}`); }
async function schedAddMatch(did) {
    const name = await adminAsk('Add a match', 'Give it a name. Then tap its time to set the teams.', { ask: 'Third place', yes: 'Add' });
    if (!name) return;
    const id = newId('m');
    Sched.edit = id;
    schedOn(did, '', d => { const last = d.matches.slice().sort(byWhen).pop() || {}; d.matches.push({ id, n: Math.max(0, ...d.matches.map(m => m.n)) + 1, r: 0, l: name, a: 'Team 1', b: 'Team 2', day: last.day || FEST_DAYS[0], t: last.t || '09:00', v: last.v || '', s: '', sa: '', sb: '', w: '' }); });
}
function schedRemove(did, mid) { schedOn(did, '', d => { d.matches = d.matches.filter(m => m.id !== mid); }, 'Match removed'); }
async function schedDelete(did) {
    const d = Sched.draws.find(x => x.id === did);
    if (!d || !await adminAsk(`Delete ${drawName(d)}?`, 'Its matches and results disappear from the participants’ app. This cannot be undone.', { yes: 'Delete' })) return;
    schedSave(draws => { const i = draws.findIndex(x => x.id === did); if (i >= 0) draws.splice(i, 1); }, 'Deleted');
}
