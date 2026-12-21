/**
 * Committee admin · Google Forms
 * ------------------------------
 * Every sport gets its own Google Form (made from here with one click).
 * Each form asks whether the squad is intra-college (a VCET department)
 * or inter-college (another college) and shows the right questions.
 *
 * From the Sport forms tab the committee can: create forms, see how many
 * squads registered, download each sport's squads, and close or reopen a
 * sport (which also stops or restarts that form taking responses).
 *
 * Sports without their own form fall back to the shared form below.
 */
const GFORM_ID = '17LUEHwQZ3gLYcrCxuArQORjB6eBFt3h6rQaYlj7cPcA';   // the shared form (fallback)
const GFORM_EDIT = 'https://docs.google.com/forms/d/' + GFORM_ID + '/edit';
const GF_API = 'https://forms.googleapis.com/v1/forms';
const GF = { connected: false, counts: {}, cache: {}, busy: false, error: '', creating: '' };

const DEPARTMENT_OPTIONS = ['EXTC', 'VLSI', 'CIVIL', 'MECHANICAL', 'IT', 'AIDS', 'CSE-DS', 'COMPS'];

async function gfApi(url, opts, interactive, retried) {
    const token = await cloudGoogleToken(interactive);
    if (!token) throw new Error('not-connected');
    const r = await fetch(url, Object.assign({}, opts || {}, {
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
    }));
    if (r.status === 401 && !retried) {
        cloudForgetGoogleToken();
        return gfApi(url, opts, interactive, true);
    }
    if (!r.ok) {
        let msg = 'Google Forms said no (' + r.status + ')';
        try { const j = await r.json(); if (j.error && j.error.message) msg = j.error.message; } catch (e) {}
        if (r.status === 403) msg = 'This Google account is not allowed to open that form. Ask the owner to add you as an editor of the form.';
        const err = new Error(msg); err.status = r.status; throw err;
    }
    return r.status === 204 ? {} : r.json();
}
const gfForm = (id, interactive) => gfApi(GF_API + '/' + id, null, interactive);
const gfBatch = (id, requests, interactive) => gfApi(GF_API + '/' + id + ':batchUpdate', { method: 'POST', body: JSON.stringify({ requests }) }, interactive);

async function gfResponses(id, interactive) {
    let all = [], page = '';
    do {
        const d = await gfApi(GF_API + '/' + id + '/responses?pageSize=5000' + (page ? '&pageToken=' + encodeURIComponent(page) : ''), null, interactive);
        all = all.concat(d.responses || []);
        page = d.nextPageToken || '';
    } while (page);
    return all;
}

function gfQuestionsOf(form) {
    return ((form && form.items) || []).filter(i => i.questionItem).map(i => ({ id: i.questionItem.question.questionId, title: i.title }));
}
function gfAnswer(resp, qid) {
    const a = resp.answers && resp.answers[qid];
    return a && a.textAnswers ? a.textAnswers.answers.map(x => x.value).join(', ') : '';
}

/* The form a sport uses: its own, or the shared one filtered by its Sport answer */
function gfSourceFor(t) {
    if (t && t.form && t.form.id) return { id: t.form.id, own: true };
    return { id: GFORM_ID, own: false, sport: t ? t.sport : '' };
}

/* Load a form and its answers, remembered for this visit */
async function gfLoadSource(src, interactive) {
    if (GF.cache[src.id]) return GF.cache[src.id];
    const [form, responses] = await Promise.all([gfForm(src.id, interactive), gfResponses(src.id, interactive)]);
    GF.cache[src.id] = { form, responses };
    return GF.cache[src.id];
}

function gfRowsFor(t, data) {
    const src = gfSourceFor(t);
    if (src.own) return data.responses;
    const sq = gfQuestionsOf(data.form).find(q => /^sport$/i.test(String(q.title).trim()));
    return sq ? data.responses.filter(r => gfAnswer(r, sq.id) === t.sport) : [];
}

function gfCountFor(sport) {
    return Object.prototype.hasOwnProperty.call(GF.counts, sport) ? GF.counts[sport] : null;
}

async function gfConnect() {
    if (GF.busy) return;
    GF.busy = true; GF.error = ''; GF.cache = {}; renderGformPanel();
    try {
        await cloudGoogleToken(true);
        const list = getStore().tournaments || [];
        for (const t of list) {
            try {
                const data = await gfLoadSource(gfSourceFor(t), false);
                GF.counts[t.sport] = gfRowsFor(t, data).length;
            } catch (e) { GF.counts[t.sport] = null; }
        }
        GF.connected = true;
    } catch (e) {
        if (!(e && e.code === 'auth/popup-closed-by-user')) GF.error = e.message || 'Could not connect';
    } finally {
        GF.busy = false;
        renderGformPanel();
        renderAdminTournaments();
    }
}

function gfCsvCell(v) {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function gfSaveCsv(name, head, body) {
    const csv = '\uFEFF' + [head, ...body].map(line => line.map(gfCsvCell).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
}

/* Download one sport's squads, or every sport when no id is given */
async function gfDownload(tournId) {
    try {
        await cloudGoogleToken(true);
        const all = getStore().tournaments || [];
        const list = tournId ? all.filter(t => t.id === tournId) : all;
        const titles = []; const rows = [];
        for (const t of list) {
            const data = await gfLoadSource(gfSourceFor(t), false);
            const qs = gfQuestionsOf(data.form);
            qs.forEach(q => { if (!titles.includes(q.title)) titles.push(q.title); });
            gfRowsFor(t, data).forEach(r => {
                const byTitle = {};
                qs.forEach(q => { byTitle[q.title] = gfAnswer(r, q.id); });
                rows.push({ t, r, byTitle });
            });
            GF.counts[t.sport] = gfRowsFor(t, data).length;
        }
        renderAdminTournaments();
        if (!rows.length) { adminToast(tournId ? 'No squads have registered for this sport yet.' : 'No squads have registered yet.'); return; }
        const cols = titles.filter(x => !/^sport$/i.test(x));
        rows.sort((a, b) => String(a.r.createTime).localeCompare(String(b.r.createTime)));
        const head = ['Sport', 'Submitted', 'Email', ...cols];
        const body = rows.map(x => [x.t.sport, new Date(x.r.lastSubmittedTime || x.r.createTime).toLocaleString('en-IN'), x.r.respondentEmail || '', ...cols.map(c => x.byTitle[c] || '')]);
        const name = (tournId ? list[0].sport : 'All sports') + ' - AVAHAN 2027 squads.csv';
        gfSaveCsv(name, head, body);
        adminToast(rows.length + (rows.length === 1 ? ' squad' : ' squads') + ' downloaded. Opens in Excel or Google Sheets.');
    } catch (e) {
        if (!(e && e.code === 'auth/popup-closed-by-user')) adminToast(e.message || 'Download failed', 'err');
    }
}

/* ---------- Making a form for a sport ---------- */
function gfChoice(title, type, options, required) {
    return { title, questionItem: { question: { required: !!required, choiceQuestion: { type, options: options.map(v => ({ value: v })) } } } };
}
function gfText(title, paragraph, required, description) {
    const item = { title, questionItem: { question: { required: !!required, textQuestion: { paragraph: !!paragraph } } } };
    if (description) item.description = description;
    return item;
}

async function gfCreateFormFor(tournId, quiet) {
    const store = getStore();
    const t = (store.tournaments || []).find(x => x.id === tournId);
    if (!t) return;
    GF.creating = t.id; renderAdminTournaments();
    try {
        await cloudGoogleToken(true);
        const title = `${t.name} · AVAHAN 2027`;
        const created = await gfApi(GF_API, { method: 'POST', body: JSON.stringify({ info: { title, documentTitle: title } }) }, false);
        const id = created.formId;

        const description = [
            `VCET Sports Committee · AVAHAN 2027 · ${t.sport}`,
            t.eventDates ? `Event: ${t.eventDates}${t.venue ? ' at ' + t.venue : ''}.` : '',
            t.deadline ? `Entries close ${t.deadline}.` : '',
            t.teamSize ? `Squad size: ${t.teamSize}.` : '',
            'One form per squad, filled in by the captain. Every player needs a valid college ID on match day.'
        ].filter(Boolean).join(' ');

        const items = [
            gfChoice('Is your squad from VCET or from another college?', 'RADIO', ['Intra-college: a VCET department team', 'Inter-college: a team from another college'], true),
            { title: 'VCET department team', pageBreakItem: {} },
            gfChoice('Department', 'DROP_DOWN', DEPARTMENT_OPTIONS, true),
            { title: 'Team from another college', pageBreakItem: {} },
            gfText('College name and city', false, true),
            { title: 'Team and captain', pageBreakItem: {} },
            gfText('Team name', false, true),
            gfText("Captain's full name", false, true),
            gfText("Captain's roll number or college ID", false, true),
            gfChoice("Captain's year", 'RADIO', ['FE', 'SE', 'TE', 'BE'], true),
            gfText("Captain's WhatsApp number", false, true),
            gfText('Players: full name and roll number, one player per line', true, true, t.teamSize ? 'Squad size: ' + t.teamSize : ''),
            gfChoice('Confirmation', 'CHECKBOX', ['I confirm every player is a current student of our college with a valid college ID and has read the AVAHAN rulebook'], true)
        ];
        await gfBatch(id, [
            { updateFormInfo: { info: { description }, updateMask: 'description' } },
            ...items.map((item, i) => ({ createItem: { item, location: { index: i } } }))
        ], false);

        // Branching: intra → department section, inter → college section; department → team section
        const form = await gfForm(id, false);
        const its = form.items || [];
        const secId = name => (its.find(i => i.pageBreakItem && i.title === name) || {}).itemId;
        const sVcet = secId('VCET department team'), sOther = secId('Team from another college'), sTeam = secId('Team and captain');
        const typeIdx = its.findIndex(i => i.questionItem && /VCET or from another college/.test(i.title));
        const deptIdx = its.findIndex(i => i.questionItem && i.title === 'Department');
        const nav = [];
        if (typeIdx >= 0 && sVcet && sOther) {
            const it = JSON.parse(JSON.stringify(its[typeIdx]));
            it.questionItem.question.choiceQuestion.options = [
                { value: 'Intra-college: a VCET department team', goToSectionId: sVcet },
                { value: 'Inter-college: a team from another college', goToSectionId: sOther }
            ];
            nav.push({ updateItem: { item: it, location: { index: typeIdx }, updateMask: 'questionItem.question.choiceQuestion.options' } });
        }
        if (deptIdx >= 0 && sTeam) {
            const it = JSON.parse(JSON.stringify(its[deptIdx]));
            it.questionItem.question.choiceQuestion.options = DEPARTMENT_OPTIONS.map(v => ({ value: v, goToSectionId: sTeam }));
            nav.push({ updateItem: { item: it, location: { index: deptIdx }, updateMask: 'questionItem.question.choiceQuestion.options' } });
        }
        if (nav.length) await gfBatch(id, nav, false);

        // Collect emails, then publish and open for responses (older Google accounts publish by default)
        try { await gfBatch(id, [{ updateSettings: { settings: { emailCollectionType: 'RESPONDER_INPUT' }, updateMask: 'emailCollectionType' } }], false); } catch (e) {}
        await gfSetAccepting(id, t.status === 'OPEN', true);

        const fresh = getStore();
        const ft = (fresh.tournaments || []).find(x => x.id === t.id);
        if (ft) {
            ft.form = { id, url: form.responderUri || created.responderUri, edit: 'https://docs.google.com/forms/d/' + id + '/edit' };
            saveStore(fresh);
        }
        GF.counts[t.sport] = 0;
        if (!quiet) adminToast(`${t.sport} now has its own form. The website uses it straight away.`);
        return true;
    } catch (e) {
        if (!(e && e.code === 'auth/popup-closed-by-user')) adminToast(`${t.sport}: ${e.message || 'form could not be made'}`, 'err');
        return false;
    } finally {
        GF.creating = '';
        renderAdminTournaments(); renderTournaments();
    }
}

async function gfCreateAllMissing() {
    const missing = (getStore().tournaments || []).filter(t => !(t.form && t.form.id));
    if (!missing.length) { adminToast('Every sport already has its own form'); return; }
    if (!confirm(`Make a separate Google Form for ${missing.length} sport${missing.length === 1 ? '' : 's'}? They are saved in your Google Drive.`)) return;
    try { await cloudGoogleToken(true); } catch (e) { return; }
    let ok = 0;
    for (const t of missing) { if (await gfCreateFormFor(t.id, true)) ok++; }
    adminToast(`${ok} of ${missing.length} forms made. Students now see the right form for each sport.`, ok === missing.length ? 'ok' : 'err');
}

/* Stop or restart a form taking responses */
async function gfSetAccepting(formId, accepting, interactive) {
    try {
        await gfApi(GF_API + '/' + formId + ':setPublishSettings', {
            method: 'POST',
            body: JSON.stringify({ publishSettings: { publishState: { isPublished: true, isAcceptingResponses: !!accepting } }, updateMask: 'publishState' })
        }, interactive);
    } catch (e) {
        if (e.status !== 404 && e.status !== 400) throw e;   // forms from older accounts have no publish setting
    }
}

/* ---------- Shared form: keep its Sport list matching open sports ---------- */
async function gfSyncSports(interactive) {
    const form = await gfForm(GFORM_ID, interactive);
    const idx = (form.items || []).findIndex(i => i.questionItem && /^sport$/i.test(String(i.title).trim()));
    if (idx < 0) return false;
    const item = JSON.parse(JSON.stringify(form.items[idx]));
    const open = [...new Set((getStore().tournaments || []).filter(t => t.status === 'OPEN').map(t => String(t.sport).trim()).filter(Boolean))];
    const options = (open.length ? open : ['Registrations are closed']).map(v => ({ value: v }));
    const cq = item.questionItem.question.choiceQuestion;
    const same = JSON.stringify((cq.options || []).map(o => o.value)) === JSON.stringify(options.map(o => o.value));
    if (!same) {
        cq.options = options;
        await gfBatch(GFORM_ID, [{ updateItem: { item, location: { index: idx }, updateMask: 'questionItem.question.choiceQuestion.options' } }], interactive);
    }
    return !same;
}

/* Called after a sport is added, edited, closed, reopened or deleted */
function gfAfterSportChange(tournId) {
    const t = tournId ? (getStore().tournaments || []).find(x => x.id === tournId) : null;
    if (t && t.form && t.form.id) {
        gfSetAccepting(t.form.id, t.status === 'OPEN', false).catch(() => {
            adminToast('Also switch "Accepting responses" in that sport\'s Google Form (press Connect first to do this automatically).', 'err');
        });
    }
    gfSyncSports(false).catch(() => {});
}

function renderGformPanel() {
    const el = document.getElementById('adminGformPanel');
    if (!el) return;
    const list = getStore().tournaments || [];
    const own = list.filter(t => t.form && t.form.id).length;
    const total = Object.values(GF.counts).reduce((a, b) => a + (b || 0), 0);
    el.innerHTML = `
        <h4><i data-lucide="file-text"></i>Registration forms</h4>
        <p class="muted"><b class="num">${own}</b> of <b class="num">${list.length}</b> sports have their own Google Form.
            ${own < list.length ? 'The rest use the shared form for now.' : ''}
            ${GF.connected ? ` <b class="num">${total}</b> ${total === 1 ? 'squad has' : 'squads have'} registered so far.` : ''}</p>
        <p class="muted" style="margin-top:6px">Each form asks if the squad is <b>intra-college</b> (a VCET department) or <b>inter-college</b> (another college) and then shows the right questions.</p>
        ${GF.error ? `<p class="gform-warn">${escapeHtml(GF.error)}</p>` : ''}
        <div class="gform-actions">
            ${own < list.length ? `<button onclick="gfCreateAllMissing()" class="btn btn-primary btn-sm"><i data-lucide="wand-2"></i>Make a form for every sport</button>` : ''}
            <button onclick="gfConnect()" class="btn btn-secondary btn-sm" ${GF.busy ? 'disabled' : ''}><i data-lucide="${GF.connected ? 'refresh-cw' : 'plug'}"></i>${GF.busy ? 'Loading…' : GF.connected ? 'Refresh counts' : 'Show squad counts'}</button>
            <button onclick="gfDownload('')" class="btn btn-secondary btn-sm"><i data-lucide="download"></i>Download all sports</button>
            <a href="https://docs.google.com/forms/u/0/" target="_blank" rel="noopener" class="btn btn-ghost btn-sm"><i data-lucide="external-link"></i>All forms in Google</a>
        </div>`;
    refreshIcons();
}
