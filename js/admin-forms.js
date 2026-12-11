/**
 * Committee admin · Google Form connection
 * See how many squads registered for each sport, download each sport's
 * squads as a spreadsheet file, and keep the form's Sport list matching
 * the sports that are open on the website.
 */
const GFORM_ID = '17LUEHwQZ3gLYcrCxuArQORjB6eBFt3h6rQaYlj7cPcA';
const GFORM_EDIT = 'https://docs.google.com/forms/d/' + GFORM_ID + '/edit';
const GF = { form: null, responses: null, needsSync: false, busy: false, error: '' };

async function gfFetch(path, opts, interactive, retried) {
    const token = await cloudGoogleToken(interactive);
    if (!token) throw new Error('not-connected');
    const r = await fetch('https://forms.googleapis.com/v1/forms/' + GFORM_ID + path, Object.assign({}, opts || {}, {
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
    }));
    if (r.status === 401 && !retried) {
        cloudForgetGoogleToken();
        return gfFetch(path, opts, interactive, true);
    }
    if (!r.ok) {
        let msg = 'Google Forms said no (' + r.status + ')';
        try { const j = await r.json(); if (j.error && j.error.message) msg = j.error.message; } catch (e) {}
        if (r.status === 403 || r.status === 404) msg = 'This Google account cannot open the registration form. Ask the owner to add you as an editor of the form.';
        throw new Error(msg);
    }
    return r.json();
}

async function gfAllResponses(interactive) {
    let all = [], page = '';
    do {
        const d = await gfFetch('/responses?pageSize=5000' + (page ? '&pageToken=' + encodeURIComponent(page) : ''), null, interactive);
        all = all.concat(d.responses || []);
        page = d.nextPageToken || '';
    } while (page);
    return all;
}

function gfQuestions() {
    return ((GF.form && GF.form.items) || []).filter(i => i.questionItem).map(i => ({ id: i.questionItem.question.questionId, title: i.title }));
}
function gfSportQ() { return gfQuestions().find(q => /^sport$/i.test(String(q.title).trim())); }
function gfAnswer(resp, qid) {
    const a = resp.answers && resp.answers[qid];
    return a && a.textAnswers ? a.textAnswers.answers.map(x => x.value).join(', ') : '';
}
function gfCountFor(sport) {
    if (!GF.responses || !gfSportQ()) return null;
    const q = gfSportQ();
    return GF.responses.filter(r => gfAnswer(r, q.id) === sport).length;
}

async function gfConnect() {
    if (GF.busy) return;
    GF.busy = true; GF.error = ''; renderGformPanel();
    try {
        const [form, responses] = await Promise.all([gfFetch('', null, true), gfAllResponses(true)]);
        GF.form = form; GF.responses = responses;
        if (GF.needsSync) await gfSyncSports(false);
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

async function gfDownload(sport) {
    try {
        if (!GF.responses) await gfConnect();
        if (!GF.responses) return;
        const qs = gfQuestions();
        const sq = gfSportQ();
        const rows = GF.responses
            .filter(r => !sport || (sq && gfAnswer(r, sq.id) === sport))
            .sort((a, b) => String(a.createTime).localeCompare(String(b.createTime)));
        if (!rows.length) { adminToast(sport ? 'No squads have registered for ' + sport + ' yet.' : 'No squads have registered yet.'); return; }
        const head = ['Submitted', 'Email', ...qs.map(q => q.title)];
        const body = rows.map(r => [
            new Date(r.lastSubmittedTime || r.createTime).toLocaleString('en-IN'),
            r.respondentEmail || '',
            ...qs.map(q => gfAnswer(r, q.id))
        ]);
        const csv = '﻿' + [head, ...body].map(line => line.map(gfCsvCell).join(',')).join('\r\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        a.download = (sport ? sport : 'All sports') + ' - AVAHAN 2027 squads.csv';
        document.body.appendChild(a); a.click(); a.remove();
        adminToast(rows.length + (rows.length === 1 ? ' squad' : ' squads') + ' downloaded. Opens in Excel or Google Sheets.');
    } catch (e) {
        adminToast(e.message || 'Download failed', 'err');
    }
}

/* Make the form's Sport dropdown list exactly the sports that are open on the website */
async function gfSyncSports(interactive) {
    const form = await gfFetch('', null, interactive);
    GF.form = form;
    const idx = (form.items || []).findIndex(i => i.questionItem && /^sport$/i.test(String(i.title).trim()));
    if (idx < 0) throw new Error('The form has no question called "Sport".');
    const item = JSON.parse(JSON.stringify(form.items[idx]));
    const open = [...new Set((getStore().tournaments || []).filter(t => t.status === 'OPEN').map(t => String(t.sport).trim()).filter(Boolean))];
    const options = (open.length ? open : ['Registrations are closed']).map(v => ({ value: v }));
    const cq = item.questionItem.question.choiceQuestion;
    const same = JSON.stringify((cq.options || []).map(o => o.value)) === JSON.stringify(options.map(o => o.value));
    if (!same) {
        cq.options = options;
        await gfFetch(':batchUpdate', {
            method: 'POST',
            body: JSON.stringify({ requests: [{ updateItem: { item, location: { index: idx }, updateMask: 'questionItem.question.choiceQuestion.options' } }] })
        }, interactive);
    }
    GF.needsSync = false;
    renderGformPanel();
    return !same;
}

async function gfSyncNow() {
    try {
        const changed = await gfSyncSports(true);
        adminToast(changed ? 'The form\'s Sport list now matches the open sports' : 'The form is already up to date');
    } catch (e) { adminToast(e.message || 'Could not update the form', 'err'); }
}

/* Called after a sport is added, renamed, closed, reopened or deleted */
function gfAfterSportChange() {
    GF.needsSync = true;
    gfSyncSports(false).then(changed => {
        if (changed) adminToast('Google Form Sport list updated too');
    }).catch(() => { renderGformPanel(); });
}

function renderGformPanel() {
    const el = document.getElementById('adminGformPanel');
    if (!el) return;
    const connected = !!GF.responses;
    const total = connected ? GF.responses.length : 0;
    el.innerHTML = `
        <div class="gform-head">
            <div>
                <h4><i data-lucide="file-text"></i>Registration Google Form</h4>
                <p class="muted">${connected
                    ? `<b class="num">${total}</b> ${total === 1 ? 'squad has' : 'squads have'} registered so far. Use <b>Download</b> on any sport below for its squad list.`
                    : 'Connect once to see how many squads registered for each sport and download each sport\'s list.'}</p>
                ${GF.needsSync ? '<p class="gform-warn">The form\'s Sport list may not match the open sports here. Press <b>Update form sports</b>.</p>' : ''}
                ${GF.error ? `<p class="gform-warn">${escapeHtml(GF.error)}</p>` : ''}
            </div>
        </div>
        <div class="gform-actions">
            ${connected
                ? `<button onclick="gfConnect()" class="btn btn-secondary btn-sm" ${GF.busy ? 'disabled' : ''}><i data-lucide="refresh-cw"></i>${GF.busy ? 'Loading…' : 'Refresh'}</button>
                   <button onclick="gfDownload('')" class="btn btn-primary btn-sm"><i data-lucide="download"></i>Download all sports</button>`
                : `<button onclick="gfConnect()" class="btn btn-primary btn-sm" ${GF.busy ? 'disabled' : ''}><i data-lucide="plug"></i>${GF.busy ? 'Connecting…' : 'Connect Google Form'}</button>`}
            <button onclick="gfSyncNow()" class="btn btn-secondary btn-sm"><i data-lucide="list-checks"></i>Update form sports</button>
            <a href="${GFORM_EDIT}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm"><i data-lucide="pencil"></i>Edit form questions</a>
            <a href="${GFORM_EDIT}#responses" target="_blank" rel="noopener" class="btn btn-ghost btn-sm"><i data-lucide="external-link"></i>Responses in Google</a>
        </div>`;
    refreshIcons();
}
