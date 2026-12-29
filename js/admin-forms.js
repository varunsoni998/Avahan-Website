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

const DEPARTMENT_OPTIONS = (typeof AVAHAN_DEPARTMENTS !== 'undefined') ? AVAHAN_DEPARTMENTS.slice() : ['EXTC', 'VLSI', 'CIVIL', 'MECHANICAL', 'IT', 'AIDS', 'CSE-DS', 'COMPS', 'ASH'];
const GF_MODES = ['intra', 'inter', 'faculty'];
const GF_MODE_LABEL = { intra: 'VCET department', inter: 'Other college', faculty: 'Faculty' };
const GF_FORMS = [...GF_MODES, 'shared'];   // every kind of form a sport can have
const GF_MODE_TITLE = { intra: 'VCET departments', inter: 'Other colleges', faculty: 'Faculty' };
const gfModeOpen = (t, mode) => sportOpenFor(t, mode);

async function gfApi(url, opts, interactive, retried) {
    const token = await cloudGoogleToken(interactive);
    if (!token) throw new Error('not-connected');
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    let r;
    try {
        r = await fetch(url, Object.assign({}, opts || {}, {
            headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
            signal: ctl.signal
        }));
    } catch (e) {
        throw new Error(e && e.name === 'AbortError' ? 'Google Forms took too long to answer. Try again.' : 'Could not reach Google Forms. Check the internet connection.');
    } finally { clearTimeout(timer); }
    if (r.status === 401 && !retried) {   // the key ran out: ask Google for a new one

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
    if (!a) return '';
    if (a.textAnswers) return a.textAnswers.answers.map(x => x.value).join(', ');
    // Uploaded files (for example a payment screenshot) are kept in Google Drive
    if (a.fileUploadAnswers) return a.fileUploadAnswers.answers.map(f => 'https://drive.google.com/open?id=' + f.fileId).join(' ');
    return '';
}

/* The form a sport uses: its own, or the shared one filtered by its Sport answer */
function gfSourceFor(t, mode) {
    mode = mode || 'intra';
    const f = sportForm(t, mode);
    if (f && f.id) return { id: f.id, own: true };
    if (mode === 'intra' && t && t.form && t.form.id) return { id: t.form.id, own: true };
    if (mode !== 'intra') return null;
    return { id: GFORM_ID, own: false, sport: t ? t.sport : '' };
}

/* Load a form and its answers, remembered for this visit */
async function gfLoadSource(src, interactive) {
    if (GF.cache[src.id]) return GF.cache[src.id];
    const [form, responses] = await Promise.all([gfForm(src.id, interactive), gfResponses(src.id, interactive)]);
    GF.cache[src.id] = { form, responses };
    return GF.cache[src.id];
}

function gfRowsFor(t, data, mode) {
    const src = gfSourceFor(t, mode);
    if (!src) return [];
    if (src.own) return data.responses;
    const sq = gfQuestionsOf(data.form).find(q => /^sport$/i.test(String(q.title).trim()));
    return sq ? data.responses.filter(r => gfAnswer(r, sq.id) === t.sport) : [];
}

function gfCountFor(tid, mode) {
    const k = tid + '|' + (mode || 'intra');
    return Object.prototype.hasOwnProperty.call(GF.counts, k) ? GF.counts[k] : null;
}

async function gfConnect() {
    if (GF.busy) return;
    const mode = REGV.mode || 'intra';
    const jobs = (getStore().tournaments || []).filter(t => gfModeOpen(t, mode) && gfSourceFor(t, mode));
    GF.busy = true; GF.error = ''; GF.progress = '0/' + jobs.length;
    jobs.forEach(t => { const src = gfSourceFor(t, mode); delete GF.cache[src.id]; });
    renderGformPanel();
    let failed = 0;
    try {
        await cloudGoogleToken(true);
        let next = 0, done = 0;
        const worker = async () => {
            while (next < jobs.length) {
                const t = jobs[next++];
                try {
                    const data = await gfLoadSource(gfSourceFor(t, mode), false);
                    GF.counts[t.id + '|' + mode] = gfRowsFor(t, data, mode).length;
                } catch (e) { failed++; GF.counts[t.id + '|' + mode] = null; }
                done++; GF.progress = done + '/' + jobs.length;
                const btn = document.getElementById('gfCountBtnText'); if (btn) btn.textContent = 'Loading ' + GF.progress + '…';
            }
        };
        await Promise.all(Array.from({ length: Math.min(6, jobs.length) }, worker));   // 6 forms at a time
        GF.connected = true;
        gfRefreshText(false).then(n => { if (n) adminToast(n + (n === 1 ? ' form was' : ' forms were') + ' updated to match the website'); });
        if (failed) GF.error = failed + (failed === 1 ? ' form' : ' forms') + ' could not be loaded. Press Refresh counts to try again.';
    } catch (e) {
        if (!(e && e.code === 'auth/popup-closed-by-user')) GF.error = e.message || 'Could not connect to Google';
    } finally {
        GF.busy = false;
        renderGformPanel();
        renderAdminTournaments();
    }
}

function gfCsvCell(v) {
    let s = String(v == null ? '' : v);
    if (/^[=@\t\r]/.test(s) || /^[+-](?![\d\s().-]+$)/.test(s)) s = "'" + s;   // never let a typed answer run as an Excel formula
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function gfSaveCsv(name, head, body) {
    const csv = '\uFEFF' + [head, ...body].map(line => line.map(gfCsvCell).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
}

/* Download squads: one sport (both forms or one), or every sport when no id is given */
async function gfDownload(tournId, onlyMode) {
    try {
        await cloudGoogleToken(true);
        const all = getStore().tournaments || [];
        const list = tournId ? all.filter(t => t.id === tournId) : all;
        const titles = []; const rows = []; const fresh = new Set();
        adminToast('Getting the latest squads…');
        for (const t of list) for (const mode of GF_MODES) {
            if (onlyMode && mode !== onlyMode) continue;
            const src = gfSourceFor(t, mode);
            if (!src || !gfModeOpen(t, mode)) continue;
            const both = !!(t.forms && t.forms.shared && t.forms.shared.id === src.id);
            if (both && rows.some(x => x.t === t)) continue;   // one form for both groups: list its squads once
            if (!fresh.has(src.id)) { delete GF.cache[src.id]; fresh.add(src.id); }   // always the newest entries
            const data = await gfLoadSource(src, false);
            const qs = gfQuestionsOf(data.form);
            qs.forEach(q => { if (!titles.includes(q.title)) titles.push(q.title); });
            const mine = gfRowsFor(t, data, mode);
            mine.forEach(r => {
                const byTitle = {};
                qs.forEach(q => { byTitle[q.title] = gfAnswer(r, q.id); });
                rows.push({ t, mode, r, byTitle, both });
            });
            GF.counts[t.id + '|' + mode] = mine.length;
        }
        renderAdminTournaments();
        if (!rows.length) { adminToast(tournId ? 'No squads have registered for this yet.' : 'No squads have registered yet.'); return; }
        const cols = titles.filter(x => !/^sport$/i.test(x));
        rows.sort((a, b) => String(a.r.createTime).localeCompare(String(b.r.createTime)));
        const head = ['Sport', 'Entry', 'Submitted', 'Email', ...cols];
        const body = rows.map(x => [x.t.sport, x.both ? 'VCET and other colleges' : GF_MODE_LABEL[x.mode], new Date(x.r.lastSubmittedTime || x.r.createTime).toLocaleString('en-IN'), x.r.respondentEmail || '', ...cols.map(c => x.byTitle[c] || '')]);
        const name = (tournId ? list[0].sport : 'All sports') + (onlyMode ? ' (' + GF_MODE_LABEL[onlyMode] + ')' : '') + ' - AVAHAN 2027 squads.csv';
        gfSaveCsv(name, head, body);
        adminToast(rows.length + (rows.length === 1 ? ' squad' : ' squads') + ' downloaded. Opens in Excel or Google Sheets.');
    } catch (e) {
        if (!(e && e.code === 'auth/popup-closed-by-user')) adminToast(e.message || 'Download failed', 'err');
    }
}

/* The text at the top of a sport's form */
function gfDescription(t, mode) {
    if (mode === 'shared') return `VCET Sports Committee · AVAHAN 2027 · ${t.sport} · for VCET departments and other colleges. ${t.teamSize ? t.teamSize.replace(/^Team of/, 'Teams of') + '. ' : ''}${feeText(t, 'intra') ? `Entry fee: ${feeText(t, 'intra')}. ` : ''}One form per team. Every player needs a valid college ID on match day.`;
    if (mode === 'faculty') return `VCET Sports Committee · AVAHAN 2027 · ${t.sport} · for VCET faculty. One form per entry. For a team, one person fills in the form for everyone.`;
    const lim = (typeof DEPT_TEAM_LIMIT !== 'undefined') ? DEPT_TEAM_LIMIT : { default: 3, ASH: 4 };
    return [
        `VCET Sports Committee · AVAHAN 2027 · ${t.sport}${mode === 'inter' ? ' · for teams from other colleges' : ' · for VCET department teams'}.`,
        t.teamSize ? `Squad size: ${t.teamSize}.` : '',
        mode === 'intra' ? `Each department can enter up to ${lim.default} teams in this sport (ASH up to ${lim.ASH}).` : '',
        feeText(t, mode) ? `Entry fee: ${feeText(t, mode)}.` : '',
        'One form per squad, filled in by the captain. Every player needs a valid college ID on match day.'
    ].filter(Boolean).join(' ');
}
const gfFormTitle = (t, mode) => mode === 'shared' ? `${t.sport.toUpperCase()} · AVAHAN 2027` : `${mode === 'faculty' ? t.sport : t.name} · ${GF_MODE_TITLE[mode]} · AVAHAN 2027`;

/* Forms keep the text they were made with. This brings the name, squad size and fee on every
   form in line with what the website says now. Questions, answers and text the committee wrote
   by hand are not touched. */
async function gfRefreshText(interactive, onlyId) {
    if (GF.fixing) return 0;
    GF.fixing = true;
    const jobs = [];
    (getStore().tournaments || []).filter(t => !onlyId || t.id === onlyId).forEach(t => GF_FORMS.forEach(m => { if (t.forms && t.forms[m] && t.forms[m].id) jobs.push([t, m]); }));
    let changed = 0, failed = 0;
    try {
        if (interactive) await cloudGoogleToken(true);
        let next = 0;
        const worker = async () => {
            while (next < jobs.length) {
                const [t, m] = jobs[next++], id = t.forms[m].id;
                try {
                    const form = await gfForm(id, false);
                    const info = form.info || {}, was = String(info.description || '');
                    // Text the committee wrote by hand stays; only an old closing date is taken out of it
                    const ours = !was || /^VCET Sports Committee · AVAHAN 2027 · [^\n]*valid college ID on match day\.$|^VCET Sports Committee · AVAHAN 2027 · [^\n]*fills in the form for everyone\.$/.test(was);
                    const description = ours ? gfDescription(t, m) : was.replace(/\s*Entries close \d{4}-\d\d-\d\d\./, '');
                    const title = !info.title || / · AVAHAN 2027$/.test(info.title) ? gfFormTitle(t, m) : info.title;
                    if (info.title === title && was === description) continue;
                    await gfBatch(id, [{ updateFormInfo: { info: { title, description }, updateMask: 'title,description' } }], false);
                    changed++;
                } catch (e) { failed++; }
            }
        };
        await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));
        if (interactive) adminToast(failed ? `${changed} forms updated, ${failed} could not be opened by this Google account.` : changed ? `${changed} ${changed === 1 ? 'form' : 'forms'} updated` : 'Every form already matches the website', failed ? 'err' : 'ok');
    } catch (e) {
        if (interactive && !(e && e.code === 'auth/popup-closed-by-user')) adminToast(e.message || 'Could not connect to Google', 'err');
    } finally { GF.fixing = false; }
    return changed;
}

/* A deleted sport's forms stop taking entries */
function gfCloseForms(t) {
    GF_FORMS.map(m => t.forms && t.forms[m] && t.forms[m].id).filter(Boolean)
        .forEach(id => gfSetAccepting(id, false, false).catch(() => adminToast('Also turn off "Accepting responses" in ' + t.sport + "'s Google Forms.", 'err')));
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

/* Faculty forms ask for less: no roll number or year. Table tennis and carrom ask singles or doubles. */
function gfFacultyItems(t) {
    const team = /cricket/i.test(t.sport), pair = /carrom|table tennis/i.test(t.sport);
    return [
        gfText('Full name', false, true),
        gfChoice('Department', 'DROP_DOWN', DEPARTMENT_OPTIONS.concat('Office / other'), true),
        gfText('WhatsApp number', false, true),
        ...(team ? [gfText('Team name', false, true), gfText('Players: full name and department, one player per line', true, true, t.teamSize ? 'Squad size: ' + t.teamSize : '')] : []),
        ...(pair ? [gfChoice('Playing', 'RADIO', ['Singles', 'Doubles'], true), gfText("Partner's full name and department", false, false, 'Only for doubles')] : []),
        gfChoice('Confirmation', 'CHECKBOX', [team ? 'I confirm every player is on the staff of VCET' : 'I confirm I am on the staff of VCET'], true)
    ];
}

async function gfCreateFormFor(tournId, mode, quiet) {
    mode = GF_MODES.includes(mode) ? mode : 'intra';
    const store = getStore();
    const t = (store.tournaments || []).find(x => x.id === tournId);
    if (!t) return;
    GF.creating = t.id + '|' + mode; renderAdminTournaments();
    try {
        await cloudGoogleToken(true);
        const title = gfFormTitle(t, mode);
        const created = await gfApi(GF_API, { method: 'POST', body: JSON.stringify({ info: { title, documentTitle: title } }) }, false);
        const id = created.formId;
        const description = gfDescription(t, mode);
        const items = mode === 'faculty' ? gfFacultyItems(t) : mode === 'intra'
            ? [gfChoice('Department', 'DROP_DOWN', DEPARTMENT_OPTIONS, true)]
            : [gfText('College name', false, true), gfText('College city', false, true)];
        if (mode !== 'faculty') items.push(
            gfText('Team name', false, true),
            gfText("Captain's full name", false, true),
            gfText(mode === 'intra' ? "Captain's roll number" : "Captain's college ID number", false, true),
            gfChoice("Captain's year", 'RADIO', ['FE', 'SE', 'TE', 'BE'], true),
            gfText("Captain's WhatsApp number", false, true),
            gfText('Players: full name and roll number, one player per line', true, true, t.teamSize ? 'Squad size: ' + t.teamSize : ''),
            gfChoice('Confirmation', 'CHECKBOX', ['I confirm every player is a current student of our college with a valid college ID and has read the AVAHAN rulebook'], true)
        );
        if (mode !== 'faculty' && /arm wrestling/i.test(t.sport)) items.splice(mode === 'intra' ? 1 : 2, 0, gfChoice('Weight category', 'RADIO', ['Under 65 kg', 'Under 75 kg', 'Under 85 kg', 'Open'], true));
        await gfBatch(id, [
            { updateFormInfo: { info: { description }, updateMask: 'description' } },
            ...items.map((item, i) => ({ createItem: { item, location: { index: i } } }))
        ], false);
        try { await gfBatch(id, [{ updateSettings: { settings: { emailCollectionType: 'RESPONDER_INPUT' }, updateMask: 'emailCollectionType' } }], false); } catch (e) {}
        await gfSetAccepting(id, t.status === 'OPEN', true);
        const form = await gfForm(id, false);

        const fresh = getStore();
        const ft = (fresh.tournaments || []).find(x => x.id === t.id);
        if (ft) {
            ft.forms = ft.forms || {};
            ft.forms[mode] = { id, url: form.responderUri || created.responderUri, edit: 'https://docs.google.com/forms/d/' + id + '/edit' };
            saveStore(fresh);
        }
        GF.counts[t.id + '|' + mode] = 0;
        if (!quiet) adminToast(`${t.sport} (${GF_MODE_LABEL[mode]}) form is ready and live on the website.`);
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
    const jobs = [];
    (getStore().tournaments || []).forEach(t => GF_MODES.forEach(m => { if (gfModeOpen(t, m) && !sportForm(t, m)) jobs.push([t, m]); }));
    if (!jobs.length) { adminToast('Every sport already has its forms'); return; }
    if (!await adminAsk(`Make ${jobs.length} Google Form${jobs.length === 1 ? '' : 's'}?`, "They are saved in the signed-in Google account's Drive.", { yes: 'Make them' })) return;
    try { await cloudGoogleToken(true); } catch (e) { return; }
    let ok = 0;
    for (const [t, m] of jobs) { if (await gfCreateFormFor(t.id, m, true)) ok++; }
    adminToast(`${ok} of ${jobs.length} forms made.`, ok === jobs.length ? 'ok' : 'err');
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
    const own = t ? GF_FORMS.filter(m => t.forms && t.forms[m] && t.forms[m].id) : [];
    own.forEach(m => gfSetAccepting(t.forms[m].id, t.status === 'OPEN' && (m === 'shared' || gfModeOpen(t, m)), false).catch(() => {
        adminToast('Also switch "Accepting responses" in that sport\'s Google Forms (press Show squad counts first to do this automatically).', 'err');
    }));
    gfSyncSports(false).catch(() => {});
    if (t && own.length) gfRefreshText(false, t.id).catch(() => {});
}

function renderGformPanel() {
    const el = document.getElementById('adminGformPanel');
    if (!el) return;
    const mode = REGV.mode || 'intra';
    const list = (getStore().tournaments || []).filter(t => gfModeOpen(t, mode));
    const own = list.filter(t => sportForm(t, mode)).length;
    let total = 0, known = false;
    list.forEach(t => { const n = gfCountFor(t.id, mode); if (n !== null) { known = true; total += n; } });
    const who = REG_GROUPS[mode].name;
    el.innerHTML = `
        <h4><i data-lucide="${{ intra: 'building-2', inter: 'globe', faculty: 'graduation-cap' }[mode]}"></i>${GF_MODE_TITLE[mode]}</h4>
        <p class="muted"><b class="num">${list.length}</b> ${list.length === 1 ? 'sport is' : 'sports are'} open to ${who}. <b class="num">${own}</b> of them ${own === 1 ? 'has' : 'have'} a form.
            ${known ? ` <b class="num">${total}</b> ${total === 1 ? 'squad has' : 'squads have'} registered so far.` : ''}</p>
        ${mode === 'intra' ? `<p class="muted" style="margin-top:6px">Up to <b>3 teams per department</b> in each sport (<b>ASH 4</b>). A full department disappears from that form automatically.</p>` : mode === 'faculty' ? `<p class="muted" style="margin-top:6px">To add or remove a sport here, press Edit on it and tick “Also open to faculty”.</p>` : `<p class="muted" style="margin-top:6px">Entry fees come from the rulebook. To change one for other colleges, press Edit on the sport.</p>`}
        ${GF.error ? `<p class="gform-warn">${escapeHtml(GF.error)}</p>` : ''}
        <div class="gform-actions">
            <button onclick="gfConnect()" class="btn btn-primary btn-sm" ${GF.busy ? 'disabled' : ''}><i data-lucide="${known ? 'refresh-cw' : 'users'}"></i><span id="gfCountBtnText">${GF.busy ? 'Loading ' + (GF.progress || '') + '…' : known ? 'Refresh counts' : 'Show squad counts'}</span></button>
            <button onclick="gfDownload('', '${mode}')" class="btn btn-secondary btn-sm"><i data-lucide="download"></i>Download all (${{ intra: 'VCET', inter: 'other colleges', faculty: 'faculty' }[mode]})</button>
            ${own < list.length ? `<button onclick="gfCreateAllMissing()" class="btn btn-secondary btn-sm"><i data-lucide="wand-2"></i>Make the missing forms</button>` : ''}
            ${own ? `<button onclick="gfRefreshText(true)" class="btn btn-ghost btn-sm" title="Bring the text on every form in line with the website"><i data-lucide="wand-sparkles"></i>Update form text</button>` : ''}
            <a href="https://docs.google.com/forms/u/0/" target="_blank" rel="noopener" class="btn btn-ghost btn-sm"><i data-lucide="external-link"></i>All forms in Google</a>
        </div>`;
    refreshIcons();
}


/* ---------- Registrations tab: every form's squads, one form at a time ---------- */
const REGV = { sport: '', mode: 'intra', search: '' };

function renderRegistrationsPanel() {
    if (typeof renderAdminTournaments === 'function') renderAdminTournaments();
    if (REGV.sport) gfRenderViewer();
}

async function gfViewSport(tournId, mode) {
    REGV.sport = tournId; REGV.mode = mode || 'intra'; REGV.search = '';
    const v = document.getElementById('adminRegViewer');
    if (v) v.innerHTML = '<p class="muted" style="margin-top:16px;font-weight:600">Loading squads…</p>';
    try {
        const t = (getStore().tournaments || []).find(x => x.id === tournId);
        const src = gfSourceFor(t, REGV.mode);
        if (!src) { if (v) v.innerHTML = '<p class="gform-warn">This sport has no form for this group yet. Press Make form on it above.</p>'; return; }
        delete GF.cache[src.id];   // always the newest entries
        const data = await gfLoadSource(src, true);
        if (REGV.sport !== tournId) return;   // another sport was opened meanwhile
        GF.counts[t.id + '|' + REGV.mode] = gfRowsFor(t, data, REGV.mode).length;
        GF.connected = true;
        renderRegistrationsPanel();
        document.getElementById('adminRegViewer').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
        if (v) v.innerHTML = `<p class="gform-warn">${escapeHtml(e.message || 'Could not load this form')}</p>`;
    }
}

function gfCellHtml(text) {
    const s = String(text || '');
    if (/^https:\/\/drive\.google\.com\/open\?id=/.test(s)) {
        return s.split(' ').map((u, i) => `<a href="${escapeHtml(u)}" target="_blank" rel="noopener">View file${s.includes(' ') ? ' ' + (i + 1) : ''}</a>`).join(' ');
    }
    return escapeHtml(s).replace(/\n/g, '<br>');
}

function gfRenderViewer() {
    const v = document.getElementById('adminRegViewer');
    const t = (getStore().tournaments || []).find(x => x.id === REGV.sport);
    if (!v || !t) return;
    const src = gfSourceFor(t, REGV.mode);
    const data = src && GF.cache[src.id];
    if (!data) return;
    const qs = gfQuestionsOf(data.form).filter(q => !/^sport$/i.test(q.title));
    const all = gfRowsFor(t, data, REGV.mode);
    let rows = all.slice().sort((a, b) => String(b.createTime).localeCompare(String(a.createTime)));
    const q = REGV.search.trim().toLowerCase();
    if (q) rows = rows.filter(r => qs.some(x => gfAnswer(r, x.id).toLowerCase().includes(q)) || String(r.respondentEmail || '').toLowerCase().includes(q));
    // Department places left (VCET forms)
    let places = '';
    const dq = gfQuestionsOf(data.form).find(x => x.title === 'Department');
    if (REGV.mode === 'intra' && dq) {
        const lim = (typeof DEPT_TEAM_LIMIT !== 'undefined') ? DEPT_TEAM_LIMIT : { default: 3, ASH: 4 };
        const cnt = {}; all.forEach(r => { const d = gfAnswer(r, dq.id); cnt[d] = (cnt[d] || 0) + 1; });
        places = `<div class="dept-places">${DEPARTMENT_OPTIONS.map(d => {
            const max = lim[d] || lim.default, n = cnt[d] || 0;
            return `<span class="${n >= max ? 'full' : ''}">${escapeHtml(DEPT_SHORT && DEPT_SHORT[d] || d)} <b class="num">${n}/${max}</b></span>`;
        }).join('')}</div>`;
    }
    v.innerHTML = `
        <div class="panel reg-viewer">
            <div class="rv-head">
                <h4><i data-lucide="users"></i>${escapeHtml(t.sport)} · ${GF_MODE_TITLE[REGV.mode]} · <span class="num">${rows.length}</span> ${rows.length === 1 ? 'squad' : 'squads'}</h4>
                <button onclick="REGV.sport=''; document.getElementById('adminRegViewer').innerHTML=''; renderAdminTournaments()" class="icon-btn" title="Close" aria-label="Close squad list"><i data-lucide="x"></i></button>
                <input type="search" class="input" placeholder="Search team, captain, college…" value="${escapeHtml(REGV.search)}" oninput="REGV.search=this.value; gfRenderViewer(); const i=document.querySelector('.reg-viewer input'); i.focus(); i.setSelectionRange(i.value.length,i.value.length)">
            </div>
            ${places}
            ${rows.length ? `<div class="table-wrap"><table class="data reg-table">
                <thead><tr><th>#</th><th>Submitted</th>${qs.map(x => `<th>${escapeHtml(x.title)}</th>`).join('')}<th>Email</th></tr></thead>
                <tbody>${rows.map((r, i) => `<tr>
                    <td class="num">${rows.length - i}</td>
                    <td class="num">${escapeHtml(new Date(r.lastSubmittedTime || r.createTime).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</td>
                    ${qs.map(x => `<td>${gfCellHtml(gfAnswer(r, x.id))}</td>`).join('')}
                    <td>${escapeHtml(r.respondentEmail || '')}</td>
                </tr>`).join('')}</tbody>
            </table></div>` : `<p class="muted" style="font-weight:600">${q ? 'No squads match this search.' : 'No squads have registered here yet.'}</p>`}
        </div>`;
    refreshIcons();
}
