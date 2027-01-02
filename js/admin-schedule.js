/**
 * Committee admin · Schedule & draws: make a draw, then enter the results.
 * Each person picks what they are handling (Intra, Inter or Faculty) and that phone remembers it. Several people can
 * work at the same time. Saved in the live record site/schedule, which only the participants' app reads.
 */
const Sched = { draws: [], ready: false, view: 'sport', side: 'intra', sport: 'tourn-box-cricket', cat: '', counts: {}, names: '', opt: null, draft: null, edit: '' };
try { Object.assign(Sched, JSON.parse(localStorage.getItem('avahan_sched') || '{}')); } catch (e) {}
const SCHED_SIDES = { intra: 'Intra', inter: 'Inter', faculty: 'Faculty' };

/* Listen once a committee member is in */
function schedStart() {
    if (Sched.on || !Cloud._fs) return;
    Sched.on = true;
    Cloud._fs.onSnapshot(Cloud._fs.doc(Cloud._db, 'site', 'schedule'), snap => {
        try { Sched.live = snap.exists() ? JSON.parse(snap.data().json || '{}').draws || [] : []; Sched.ready = true; Sched.failed = false; } catch (e) { Sched.failed = true; }
        if (!Sched.saving) { Sched.draws = Sched.live; renderAdminSchedule(); }
    }, () => { Sched.failed = true; renderAdminSchedule(); });
    setInterval(() => { if (!document.hidden && Sched.ready && document.getElementById('adminTab-schedule').offsetParent) renderAdminSchedule(); }, 60000);   // the times move on
}

/* change(draws) runs on the newest live copy, so nobody's work is overwritten. It returns a message when it cannot be done. */
async function schedSave(change, done) {
    if (!Cloud.isAdmin || !Sched.ready) { adminToast('The schedule has not loaded. Reload the page and try again.', 'err'); return false; }
    const local = JSON.parse(JSON.stringify(Sched.draws)), no = change(local);
    if (no) { adminToast(no, 'err'); Sched.force = true; renderAdminSchedule(); return false; }
    Sched.draws = local; Sched.saving = (Sched.saving || 0) + 1;
    Sched.queue = (Sched.queue || Promise.resolve()).then(() => schedSend(change, done));
    renderAdminSchedule(); cloudStatus('saving');
    return Sched.queue;
}
/* One after the other, so a score and its winner are never mixed up */
async function schedSend(change, done) {
    let fail = '', fresh = null;
    try {
        const { runTransaction, doc } = Cloud._fs, ref = doc(Cloud._db, 'site', 'schedule');
        await runTransaction(Cloud._db, async tx => {
            const snap = await tx.get(ref), draws = (snap.exists() ? JSON.parse(snap.data().json || '{}') : {}).draws || [];
            fail = change(draws) || '';
            if (fail) return;
            const json = JSON.stringify({ draws });
            if (json.length > 900000) { fail = 'The schedule is full. Delete an old draw first.'; return; }
            tx.set(ref, { json });
            fresh = draws;
        });
    } catch (e) { console.warn(e); fail = 'Not saved. Check the internet connection and try again.'; }
    Sched.saving--;
    if (!Sched.saving) Sched.draws = fresh || Sched.live || Sched.draws;
    cloudStatus(fail ? 'error' : 'saved', fail ? 'Not saved' : '');
    if (fail) adminToast(fail, 'err'); else if (done) adminToast(done);
    renderAdminSchedule();
    return !fail;
}

const schedSports = () => (getStore().tournaments || []).filter(t => DRAW_SPORTS[t.id] && (t[Sched.side] || (t.forms && t.forms.shared && Sched.side !== 'faculty')));
const schedSport = id => (getStore().tournaments || []).find(t => t.id === id) || { sport: 'Sport' };
const schedMode = () => { const t = schedSport(Sched.sport); return t.forms && t.forms.shared ? 'all' : Sched.side; };   // Hyrox has one event for both
const schedMine = d => d.mode === Sched.side || (d.mode === 'all' && Sched.side !== 'faculty');
const schedDraw = () => Sched.draws.find(d => d.sport === Sched.sport && d.mode === schedMode() && d.cat === Sched.cat);
const drawName = d => [schedSport(d.sport).sport, d.cat].filter(Boolean).join(' · ');
function schedPick(change) {
    Object.assign(Sched, change, { draft: null, edit: '', opt: null, counts: {}, names: '' });
    if (!schedSports().some(t => t.id === Sched.sport)) Sched.sport = (schedSports()[0] || {}).id;
    const cats = drawCats(Sched.sport);
    if (!cats.includes(Sched.cat)) Sched.cat = cats[0];
    const there = !change.cat && !schedDraw() && Sched.draws.find(d => d.sport === Sched.sport && schedMine(d));   // open the draw that exists
    if (there) Sched.cat = there.cat;
    try { localStorage.setItem('avahan_sched', JSON.stringify({ view: Sched.view, side: Sched.side, sport: Sched.sport, cat: Sched.cat })); } catch (e) {}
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
    if (typing && box.contains(typing) && /^(INPUT|TEXTAREA)$/.test(typing.tagName) && !Sched.force) { Sched.later = true; return; }
    Sched.force = Sched.later = false;
    if (!Sched.ready) { box.innerHTML = `<div class="panel"><p class="muted">${Sched.failed ? 'The schedule could not load. Check the internet connection and reload the page.' : 'Loading the schedule…'}</p></div>`; return; }
    if (!schedSports().some(t => t.id === Sched.sport)) Sched.sport = (schedSports()[0] || {}).id;
    if (!drawCats(Sched.sport).includes(Sched.cat)) Sched.cat = drawCats(Sched.sport)[0];
    const two = (list, key) => list.map(([k, n]) => `<button type="button" class="${Sched[key] === k ? 'active' : ''}" aria-pressed="${Sched[key] === k}" onclick="schedPick({${key}:'${k}'})">${n}</button>`).join('');
    box.innerHTML = `<div class="sc-who"><b>I am handling</b><div class="sc-sides">${two(Object.entries(SCHED_SIDES), 'side')}</div></div>
        <div class="segmented sc-view">${two([['sport', 'Draws'], ['now', 'Enter results']], 'view')}</div>
        ${Sched.view === 'now' ? schedNowHtml() : schedSportHtml()}
        <a class="sc-see" href="/app/" target="_blank" rel="noopener"><i data-lucide="external-link"></i>See the participants’ app</a>`;
    refreshIcons();
}
document.addEventListener('focusout', e => { if (Sched.later && e.target.closest && e.target.closest('#adminSchedule')) setTimeout(renderAdminSchedule, 60); });

function schedNowHtml() {
    const mine = Sched.draws.filter(schedMine), name = SCHED_SIDES[Sched.side];
    if (!mine.length) return `<div class="panel"><h4><i data-lucide="calendar-clock"></i>No ${name} draws yet</h4><p class="muted">Make one under “Draws”. Its matches then wait here for their results, in the order they are played.</p></div>`;
    const open = timeline(mine, Date.now()).filter(({ d, m }) => m.s !== 'done' && (d.solo || (m.a && m.b)));
    open.sort((x, y) => (y.m.s === 'live') - (x.m.s === 'live'));
    if (!open.length) return '<div class="panel"><p class="muted">Every match that can be played has a result.</p></div>';
    return `<div class="sc-list">${open.slice(0, 20).map(x => schedMatchHtml(x.d, x.m, x.w, true)).join('')}</div>${open.length > 20 ? `<p class="muted">${open.length - 20} more after these.</p>` : ''}`;
}

function schedSportHtml() {
    const d = schedDraw(), cats = drawCats(Sched.sport);
    const made = (id, cat) => Sched.draws.some(x => x.sport === id && schedMine(x) && (cat === undefined || x.cat === cat));
    return `<div class="panel sc-pick">
            <select class="input" aria-label="Sport" onchange="schedPick({sport:this.value})">${schedSports().map(x => `<option value="${x.id}" ${x.id === Sched.sport ? 'selected' : ''}>${escapeHtml(x.sport)}${made(x.id) ? ' ✓' : ''}</option>`).join('')}</select>
            ${cats.length < 2 ? '' : `<div class="sc-chips" role="group" aria-label="Category">${cats.map(k => `<button type="button" class="${Sched.cat === k ? 'on' : ''}" aria-pressed="${Sched.cat === k}" onclick="schedPick({cat:'${k}'})">${k}${made(Sched.sport, k) ? ' ✓' : ''}</button>`).join('')}</div>`}
        </div>
        ${Sched.draft ? schedDraftHtml() : d ? schedDrawHtml(d) : schedFormHtml()}`;
}
const schedField = (label, html) => `<div class="field"><label>${label}${html}</label></div>`;
const schedDays = (on, change) => `<select class="input" onchange="${change}">${FEST_DAYS.map(d => `<option value="${d}" ${d === on ? 'selected' : ''}>${sayDay(d)}</option>`).join('')}</select>`;

/* Step 1: who plays, and when the first match starts */
function schedFormHtml() {
    const t = schedSport(Sched.sport), solo = drawSolo(Sched.sport), depts = !solo && Sched.side === 'intra' && DRAW_TEAM_CATS.includes(Sched.cat);
    const o = Sched.opt = Sched.opt || { day: FEST_DAYS[0], t: '09:00', at: DRAW_SPORTS[Sched.sport][2], v: t.venue || '' };
    const what = solo ? (Sched.sport === 'tourn-hyrox' ? 'Teams' : 'Lifters') : /oubles/.test(Sched.cat) ? 'Pairs' : /Singles|kg|Open/.test(Sched.cat) ? 'Players' : 'Teams';
    return `<div class="panel"><h4><i data-lucide="users"></i>Who is playing?</h4>
        ${depts ? `<div class="sc-depts">${AVAHAN_DEPARTMENTS.map(d => `<button type="button" class="${Sched.counts[d] ? 'on' : ''}" onclick="schedDept('${d}')">${DEPT_SHORT[d] || d}${Sched.counts[d] ? `<b>${Sched.counts[d]}</b>` : ''}</button>`).join('')}</div>
        <p class="sc-hint">One tap is one team. Tap again for a second or third team, and once more to clear. <button type="button" class="sc-link" onclick="schedAllDepts()">Add every department</button></p>`
        : schedField(`${what}, one on each line${solo ? '. You can also add them later' : ''}`, `<textarea class="input" rows="5" placeholder="${what === 'Teams' ? (Sched.side === 'inter' ? 'St. John College&#10;Thakur College' : 'Team Thunder&#10;Team Bolt') : what === 'Pairs' ? 'Aditya and Sneha&#10;Rohan and Meera' : 'Aditya Raut&#10;Sneha Patil'}" oninput="Sched.names=this.value; schedCount()">${escapeHtml(Sched.names)}</textarea>`)}
        <div class="sc-when">${schedField('Day', schedDays(o.day, 'Sched.opt.day=this.value'))}${schedField(solo ? 'Starts at' : 'First match at', `<input class="input" type="time" value="${o.t}" onchange="Sched.opt.t=this.value">`)}
            ${solo ? '' : schedField('Matches at once', `<input class="input" type="number" inputmode="numeric" min="1" max="30" value="${o.at}" onchange="Sched.opt.at=this.value">`)}
            ${schedField('Venue', `<input class="input" maxlength="50" value="${escapeHtml(o.v)}" onchange="Sched.opt.v=this.value">`)}</div>
        <button type="button" class="btn btn-primary" id="schedMake" onclick="${solo ? 'schedAddSolo()' : 'schedMakeDraft(true)'}">${solo ? 'Put it live' : 'Make the draw'}</button>
        <p class="sc-hint" id="schedCount"></p></div>`;
}
const schedNames = () => Sched.names.split('\n').map(s => s.trim().slice(0, 60)).filter(Boolean);
const schedTeams = () => teamNames(Object.fromEntries(AVAHAN_DEPARTMENTS.filter(d => Sched.counts[d]).map(d => [DEPT_SHORT[d] || d, Sched.counts[d]]))).concat(schedNames());
function schedCount() { const n = schedTeams().length, el = document.getElementById('schedCount'); if (el) el.textContent = n ? `${n} so far` : ''; }
function schedDept(d) {
    const max = DEPT_TEAM_LIMIT[d] || DEPT_TEAM_LIMIT.default;
    Sched.counts[d] = ((Sched.counts[d] || 0) + 1) % (max + 1);
    renderAdminSchedule(); schedCount();
}
function schedAllDepts() { AVAHAN_DEPARTMENTS.forEach(d => { Sched.counts[d] = Sched.counts[d] || 1; }); renderAdminSchedule(); schedCount(); }
function schedReady(names, least) {
    const twice = names.find((n, i) => names.findIndex(x => x.toLowerCase() === n.toLowerCase()) !== i);
    const no = names.length < least ? 'Add at least two.' : twice ? `“${twice}” is in the list twice.` : !Sched.opt.t ? 'Choose the time it starts.' : '';
    if (no) adminToast(no, 'err');
    return !no;
}

/* Step 2: look at it, then put it live */
function schedMakeDraft(mix) {
    const names = schedTeams(), o = Sched.opt, days = Sched.draft ? Object.fromEntries(Sched.draft.matches.map(m => [m.r, m.day])) : {};
    if (!schedReady(names, 2)) return;
    Sched.draft = { id: newId('d'), sport: Sched.sport, mode: schedMode(), cat: Sched.cat, t: o.t, at: Math.max(1, Math.min(30, +o.at || 1)), matches: makeKnockout(names, { mix, day: o.day, v: o.v }) };
    Sched.draft.matches.forEach(m => { m.day = days[m.r] || m.day; });
    Sched.force = true; renderAdminSchedule();
    document.getElementById('adminSchedule').scrollIntoView({ block: 'start' });
}
/* Moving a round to another day takes the later rounds along */
function schedRoundDay(d, r, day) { d.matches.forEach(m => { if (!m.s && !m.l && (m.r === r || (m.r > r && m.day < day))) m.day = day; }); }
const schedRounds = d => [...d.matches.reduce((map, m) => { const k = roundName(d, m); map.set(k, (map.get(k) || []).concat(m)); return map; }, new Map())];
function schedDraftHtml() {
    const d = Sched.draft, t = timesOf(d, Date.now()), sides = d.matches.filter(m => m.a).length + d.matches.filter(m => m.b).length;
    return `<div class="panel"><h4><i data-lucide="eye"></i>Check the draw</h4>
        <p class="sc-hint">${sides} teams, ${d.matches.length} ${d.matches.length === 1 ? 'match' : 'matches'}. Nobody else can see this yet.</p>
        <div class="sc-acts"><button type="button" class="btn btn-primary" onclick="schedPublish()">Put it live</button><button type="button" class="btn btn-secondary" onclick="schedMakeDraft(true)"><i data-lucide="shuffle"></i>Mix again</button>
        <button type="button" class="sc-link" onclick="schedMakeDraft(false)">Use the order I typed</button><button type="button" class="sc-link" onclick="Sched.draft=null;renderAdminSchedule();schedCount()">Back</button></div>
        <div class="sc-draft">${schedRounds(d).map(([name, list]) => `<div class="sc-rhead"><b>${name}</b>${schedDays(list[0].day, `schedRoundDay(Sched.draft,${list[0].r},this.value);Sched.force=true;renderAdminSchedule()`).replace('<select', `<select aria-label="Day of the ${name}"`)}</div>${list.map(m => `<div class="sc-line"><i>${m.n}</i><span>${escapeHtml(sideName(d, m, 'a'))} <em>v</em> ${escapeHtml(sideName(d, m, 'b'))}</span><time>${sayWhen(t[m.id])}</time></div>`).join('')}`).join('')}</div>
        <p class="sc-hint">Only the first time is fixed. The others move by themselves when matches run long or short.</p></div>`;
}
const schedSame = (draws, d) => draws.some(x => x.sport === d.sport && x.mode === d.mode && x.cat === d.cat);
async function schedPublish() {
    const d = Sched.draft;
    if (!d) return;
    Sched.draft = null;
    const ok = await schedSave(draws => { if (schedSame(draws, d)) return 'Someone else has just made this draw.'; draws.push(JSON.parse(JSON.stringify(d))); }, 'The draw is live in the participants’ app');
    if (!ok && !schedDraw()) { Sched.draft = d; renderAdminSchedule(); }
}
function schedAddSolo() {
    const o = Sched.opt, names = schedNames();
    if (!schedReady(names, 0)) return;
    const d = { id: newId('d'), sport: Sched.sport, mode: schedMode(), cat: Sched.cat, solo: true, t: o.t, at: 1, matches: [{ id: newId('m'), n: 1, r: 0, day: o.day, v: o.v, s: '', e: names.map(n => ({ id: newId('e'), n })) }] };
    Sched.force = true;
    schedSave(draws => { if (schedSame(draws, d)) return 'Someone else has just added this.'; draws.push(JSON.parse(JSON.stringify(d))); }, 'It is live in the participants’ app');
}

/* Step 3: the draw, with a place for every result */
function schedDrawHtml(d) {
    const t = timesOf(d, Date.now()), set = Sched.edit === d.id, todo = schedRounds(d).filter(([, l]) => l.some(m => !m.s && !m.l));
    return `<div class="sc-bar"><button type="button" class="sc-link" aria-expanded="${set}" onclick="schedEdit('${d.id}')">Day and venue</button>${d.solo ? '' : `<button type="button" class="sc-link" onclick="schedAddMatch('${d.id}')">Add a match</button>`}<button type="button" class="sc-link danger" onclick="schedDelete('${d.id}')">Delete</button></div>
        ${set ? `<div class="panel"><div class="sc-when">${todo.map(([name, l]) => schedField(d.solo ? 'Day' : name, schedDays(l.find(m => !m.s).day, `schedOn('${d.id}','',d=>schedRoundDay(d,${l[0].r},'DAY'))`).replace("'DAY'", 'day').replace('onchange="', 'onchange="const day=this.value;'))).join('')}
            ${schedField('First match at', `<input class="input" type="time" value="${d.t}" onchange="schedDrawSet('${d.id}','t',this.value)">`)}
            ${d.solo ? '' : schedField('Matches at once', `<input class="input" type="number" inputmode="numeric" min="1" max="30" value="${d.at}" onchange="schedDrawSet('${d.id}','at',Math.max(1,Math.min(30,+this.value||1)))">`)}
            ${schedField('Venue', `<input class="input" maxlength="50" value="${escapeHtml((d.matches.find(m => !m.s) || d.matches[0] || {}).v || '')}" onchange="schedDrawSet('${d.id}','v',this.value)">`)}</div><button type="button" class="sc-link" onclick="schedEdit('')">Close</button></div>` : ''}
        ${schedRounds(d).map(([name, list]) => `${d.solo ? '' : `<p class="list-title">${escapeHtml(name)}</p>`}<div class="sc-list">${list.map(m => schedMatchHtml(d, m, t[m.id])).join('')}</div>`).join('')}`;
}
/* The boxes for a score: f is a list of fields, first adds the trophies */
function schedGrid(d, m, f, first) {
    const at = `'${d.id}','${m.id}'`, won = s => m.s === 'done' && m.w === s;
    const val = (s, key) => escapeHtml(part(m, s, key));
    const input = (s, [key, label, kind]) => kind === '+'
        ? `<span class="sc-step"><button type="button" aria-label="One less: ${label}, ${escapeHtml(m[s])}" onclick="schedStep(${at},'${s}','${key}',-1)">−</button><input class="input" inputmode="numeric" maxlength="3" aria-label="${label}: ${escapeHtml(m[s])}" data-k="${s}${key}" value="${val(s, key)}" placeholder="0" oninput="schedPeek(${at},'${s}','${key}',this)" onchange="schedScore(${at},'${s}','${key}',this.value)"><button type="button" aria-label="One more: ${label}, ${escapeHtml(m[s])}" onclick="schedStep(${at},'${s}','${key}',1)">+</button></span>`
        : `<input class="input" inputmode="${kind === 't' ? 'decimal' : 'numeric'}" maxlength="5" aria-label="${label}: ${escapeHtml(m[s])}" data-k="${s}${key}" value="${val(s, key)}" oninput="schedPeek(${at},'${s}','${key}',this)" onchange="schedScore(${at},'${s}','${key}',this.value)">`;
    return `<div class="sc-score${f.some(x => x[2] === '+') ? ' step' : ''}" style="--n:${Math.max(1, f.length)}"><span></span>${f.map(x => `<small>${x[1]}</small>`).join('')}${first ? '<small>Won</small>' : '<small></small>'}
        ${['a', 'b'].map(s => `<span class="nm${won(s) ? ' won' : ''}">${escapeHtml(sideName(d, m, s))}</span>${f.map(x => input(s, x)).join('')}${first ? `<button type="button" class="sc-cup${won(s) ? ' on' : ''}" aria-pressed="${won(s)}" aria-label="${escapeHtml(sideName(d, m, s))} won" onclick="schedWin(${at},'${s}')"><i data-lucide="trophy"></i></button>` : '<span></span>'}`).join('')}</div>`;
}
const schedTie = (d, m) => { const k = scoreKind(d); return k.tie && isLevel(d, m) ? `<p class="sc-hint">It is level. Enter the ${k.tie[1].toLowerCase()}, or tap the trophy of the winner.</p>${schedGrid(d, m, [k.tie])}` : ''; };
function schedFoot(d, m) {
    const at = `'${d.id}','${m.id}'`, k = scoreKind(d);
    if (!d.solo && !(m.a && m.b)) return '';
    if (m.s === 'done') return d.solo ? `<button type="button" class="sc-start" onclick="schedFinish(${at})">Open it again</button>` : '';
    const lead = d.solo ? '' : leader(d, m);
    return (m.s === 'live' ? '' : `<button type="button" class="sc-start" onclick="schedLive(${at})">Start</button>`)
        + (lead ? `<button type="button" class="sc-start go" onclick="schedWin(${at},'${lead}')">Finish: ${escapeHtml(m[lead])} won</button>` : d.solo && (m.e || []).some(k.has) ? `<button type="button" class="sc-start go" onclick="schedFinish(${at})">Finish</button>` : '');
}
/* While a score is being typed, the Finish button already follows along */
function schedPeek(did, mid, s, key, el) {
    const d = Sched.draws.find(x => x.id === did), box = el.closest('.sc-match');
    if (!d || !box) return;
    const m = JSON.parse(JSON.stringify(findMatch(d, mid) || {}));
    schedPut(m, s, key, el.value.trim());
    box.querySelectorAll('input[data-k]').forEach(x => schedPut(m, x.dataset.k[0], x.dataset.k.slice(1), x.value.trim()));
    box.querySelector('.sc-foot').innerHTML = schedFoot(d, m);
    const tie = box.querySelector('.sc-tie');
    if (tie && !tie.contains(el)) { tie.innerHTML = schedTie(d, m); }
}
function schedMatchHtml(d, m, w, full) {
    const at = `'${d.id}','${m.id}'`, edit = Sched.edit === m.id, ready = d.solo || (m.a && m.b), k = scoreKind(d);
    const when = m.s === 'live' ? '<em class="sc-live">On now</em>' : m.s === 'done' ? '<em class="sc-done">Finished</em>' : `${sayDay((w || m).day)}, ${sayWhen(w).replace('About', 'about')}`;
    const head = `<div class="sc-head"><div><b>${full ? escapeHtml(drawName(d)) : d.solo ? 'Results' : 'Match ' + m.n}</b>${full && !d.solo ? `<span>${escapeHtml(roundName(d, m))} · match ${m.n}</span>` : ''}</div>
        <button type="button" class="sc-time" aria-label="Change this ${d.solo ? 'event' : 'match'}" aria-expanded="${edit}" onclick="schedEdit('${m.id}')">${when}${d.solo ? '' : '<i data-lucide="pencil"></i>'}</button></div>`;
    const body = d.solo ? schedListHtml(d, m, at) : !ready ? `<p class="sc-wait">${escapeHtml(sideName(d, m, 'a'))} <em>v</em> ${escapeHtml(sideName(d, m, 'b'))}</p>`
        : schedGrid(d, m, k.fields, true) + `<div class="sc-tie">${schedTie(d, m)}</div>`;
    return `<article class="sc-match ${m.s || 'wait'}${d.solo ? ' solo' : ''}">${head}${edit && !d.solo ? `<div class="sc-when sc-edit">
            ${m.s ? '' : schedField('Day', schedDays(m.day, `schedSet(${at},'day',this.value)`)) + schedField('Fixed time, if it has one', `<input class="input" type="time" value="${m.t || ''}" onchange="schedSet(${at},'t',this.value)">`)}
            ${schedField('Venue', `<input class="input" maxlength="50" value="${escapeHtml(m.v || '')}" onchange="schedSet(${at},'v',this.value)">`)}
            ${m.s === 'done' ? '' : ['a', 'b'].filter(s => !m['f' + s]).map(s => schedField(`Team ${s === 'a' ? 1 : 2}`, `<input class="input" maxlength="60" value="${escapeHtml(m[s])}" onchange="schedSet(${at},'${s}',this.value)">`)).join('')}
            ${m.l ? schedField('Name of the match', `<input class="input" maxlength="30" value="${escapeHtml(m.l)}" onchange="schedSet(${at},'l',this.value)">`) + `<button type="button" class="sc-link danger" onclick="schedRemove(${at})">Remove this match</button>` : ''}
            ${m.s === 'live' ? `<button type="button" class="sc-link" onclick="schedLive(${at})">It has not started</button>` : ''}<button type="button" class="sc-link" onclick="schedEdit('')">Close</button></div>` : ''}${body}<div class="sc-foot">${schedFoot(d, m)}</div></article>`;
}
/* Deadlift and Hyrox: a row for everyone, the ranking makes itself */
function schedListHtml(d, m, at) {
    const k = scoreKind(d), place = Object.fromEntries(ranking(d, m).filter(k.has).map((e, i) => [e.id, i + 1]));
    return `<div class="sc-ent" style="--n:${k.list.length}"><div class="sc-erow head"><span></span><small>${k.who === 'team' ? 'Team' : 'Lifter'}</small>${k.list.map(x => `<small>${x[1]}</small>`).join('')}<span></span></div>
        ${(m.e || []).map(e => `<div class="sc-erow"><b>${place[e.id] || ''}</b><input class="input" maxlength="60" aria-label="Name" placeholder="Name" value="${escapeHtml(e.n || '')}" onchange="schedEntry(${at},'${e.id}','n',this.value)">${k.list.map(([key, label]) => `<input class="input" inputmode="${key === 'm' ? 'text' : 'decimal'}" maxlength="8" placeholder="${key === 'm' ? 'Time, like 12:40' : label}" aria-label="${label}: ${escapeHtml(e.n || '')}" value="${escapeHtml(e[key] || '')}" onchange="schedEntry(${at},'${e.id}','${key}',this.value)">`).join('')}<button type="button" class="icon-btn" aria-label="Remove ${escapeHtml(e.n || 'this row')}" onclick="schedDropEntry(${at},'${e.id}')"><i data-lucide="x"></i></button></div>`).join('')}</div>
        <button type="button" class="sc-link" onclick="schedAddEntry(${at})">Add a ${k.who}</button>`;
}
function schedEdit(id) { Sched.edit = Sched.edit === id ? '' : id; Sched.force = true; renderAdminSchedule(); }

/* ---------- Changes ---------- */
const schedOn = (did, mid, fn, done) => schedSave(draws => {
    const d = draws.find(x => x.id === did), m = d && (mid ? findMatch(d, mid) : d);
    return m ? fn(m, d, draws) || '' : 'Someone else has removed this.';
}, done);
const schedBlur = () => { if (document.activeElement) document.activeElement.blur(); Sched.hold = 0; };
const schedGo = m => { if (!m.s) { m.s = 'live'; m.st = m.st || Date.now(); } };   // the first score means it has started
function schedWin(did, mid, side) { schedBlur(); const now = Date.now(); schedOn(did, mid, (m, d) => setWinner(d, mid, side, now)); }
function schedPut(m, s, key, v) { m.sc = m.sc || {}; m.sc[s] = m.sc[s] || {}; if (v === '') delete m.sc[s][key]; else m.sc[s][key] = v; }
function schedScore(did, mid, s, key, v) {
    Sched.hold = Date.now() + 300; v = v.trim().replace(',', '.');
    if (v && !/^\d+(\.\d+)?$/.test(v)) { adminToast('Only numbers here.', 'err'); Sched.hold = 0; Sched.force = true; renderAdminSchedule(); return; }
    schedOn(did, mid, m => { schedPut(m, s, key, v); if (v) schedGo(m); });
}
function schedStep(did, mid, s, key, by) { schedBlur(); schedOn(did, mid, m => { schedPut(m, s, key, String(Math.max(0, num(part(m, s, key)) + by))); schedGo(m); }); }
function schedLive(did, mid) { schedBlur(); const now = Date.now(); schedOn(did, mid, m => { if (m.s === 'live') { m.s = ''; delete m.st; } else { m.s = 'live'; m.st = now; } }); }
function schedFinish(did, mid) { schedBlur(); const now = Date.now(); schedOn(did, mid, m => { if (m.s === 'done') { m.s = 'live'; delete m.ft; } else { m.s = 'done'; m.ft = now; } }); }
function schedEntry(did, mid, eid, key, v) { Sched.hold = Date.now() + 300; schedOn(did, mid, m => { const e = (m.e || []).find(x => x.id === eid); if (!e) return 'Someone else has removed this row.'; e[key] = v.trim(); if (key !== 'n' && e[key]) schedGo(m); }); }
function schedAddEntry(did, mid) { const id = newId('e'); schedOn(did, mid, m => { (m.e = m.e || []).push({ id, n: '' }); }); }
async function schedDropEntry(did, mid, eid) {
    const d = Sched.draws.find(x => x.id === did), e = d && (findMatch(d, mid).e || []).find(x => x.id === eid);
    if (e && e.n && !await adminAsk(`Remove ${e.n}?`, 'The result of this row goes too.', { yes: 'Remove' })) return;
    schedOn(did, mid, m => { m.e = (m.e || []).filter(x => x.id !== eid); });
}
function schedSet(did, mid, key, v) {
    Sched.hold = Date.now() + 300; v = v.trim();
    if (!v && !/^[vt]$/.test(key)) { adminToast('This cannot be empty.', 'err'); Sched.force = true; renderAdminSchedule(); return; }
    schedOn(did, mid, m => { if (v) m[key] = v; else delete m[key]; });
}
function schedDrawSet(did, key, v) {
    if (key === 't' && !v) return;
    Sched.hold = Date.now() + 300;
    schedOn(did, '', d => { if (key === 'v') d.matches.forEach(m => { if (!m.s) m.v = v.trim(); }); else d[key] = v; });
}
async function schedAddMatch(did) {
    const name = await adminAsk('Add a match', 'Give it a name. Then type the two teams.', { ask: 'Third place', yes: 'Add' });
    if (!name) return;
    const id = newId('m');
    Sched.edit = id;
    schedOn(did, '', d => { const last = d.matches[d.matches.length - 1] || {}; d.matches.push({ id, n: Math.max(0, ...d.matches.map(m => m.n)) + 1, r: lastRound(d), l: name, a: 'Team 1', b: 'Team 2', day: last.day || FEST_DAYS[0], v: last.v || '', s: '', w: '' }); });
}
function schedRemove(did, mid) { schedOn(did, '', d => { d.matches = d.matches.filter(m => m.id !== mid); }, 'Match removed'); }
async function schedDelete(did) {
    const d = Sched.draws.find(x => x.id === did);
    if (!d || !await adminAsk(`Delete ${drawName(d)} (${DRAW_MODES[d.mode]})?`, 'Its matches and results disappear from the participants’ app. This cannot be undone.', { yes: 'Delete' })) return;
    schedSave(draws => { const i = draws.findIndex(x => x.id === did); if (i >= 0) draws.splice(i, 1); }, 'Deleted');
}
