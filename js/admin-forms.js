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
const GF_MODES = ['intra', 'inter'];
const GF_MODE_LABEL = { intra: 'VCET department', inter: 'Other college' };
const gfModeOpen = (t, mode) => mode === 'inter' ? t.inter !== false : t.intra !== false;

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
    if (!a) return '';
    if (a.textAnswers) return a.textAnswers.answers.map(x => x.value).join(', ');
    // Uploaded files (for example a payment screenshot) are kept in Google Drive
    if (a.fileUploadAnswers) return a.fileUploadAnswers.answers.map(f => 'https://drive.google.com/open?id=' + f.fileId).join(' ');
    return '';
}

/* The form a sport uses: its own, or the shared one filtered by its Sport answer */
function gfSourceFor(t, mode) {
    mode = mode || 'intra';
    if (t && t.forms && t.forms[mode] && t.forms[mode].id) return { id: t.forms[mode].id, own: true };
    if (mode === 'intra' && t && t.form && t.form.id) return { id: t.form.id, own: true };
    if (mode === 'inter') return null;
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
    GF.busy = true; GF.error = ''; GF.cache = {}; renderGformPanel();
    try {
        await cloudGoogleToken(true);
        const list = getStore().tournaments || [];
        for (const t of list) for (const mode of GF_MODES) {
            const src = gfSourceFor(t, mode);
            if (!src || !gfModeOpen(t, mode)) continue;
            try {
                const data = await gfLoadSource(src, false);
                GF.counts[t.id + '|' + mode] = gfRowsFor(t, data, mode).length;
            } catch (e) { GF.counts[t.id + '|' + mode] = null; }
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

/* Download squads: one sport (both forms or one), or every sport when no id is given */
async function gfDownload(tournId, onlyMode) {
    try {
        await cloudGoogleToken(true);
        const all = getStore().tournaments || [];
        const list = tournId ? all.filter(t => t.id === tournId) : all;
        const titles = []; const rows = [];
        for (const t of list) for (const mode of GF_MODES) {
            if (onlyMode && mode !== onlyMode) continue;
            const src = gfSourceFor(t, mode);
            if (!src) continue;
            const data = await gfLoadSource(src, false);
            const qs = gfQuestionsOf(data.form);
            qs.forEach(q => { if (!titles.includes(q.title)) titles.push(q.title); });
            const mine = gfRowsFor(t, data, mode);
            mine.forEach(r => {
                const byTitle = {};
                qs.forEach(q => { byTitle[q.title] = gfAnswer(r, q.id); });
                rows.push({ t, mode, r, byTitle });
            });
            GF.counts[t.id + '|' + mode] = mine.length;
        }
        renderAdminTournaments();
        if (!rows.length) { adminToast(tournId ? 'No squads have registered for this yet.' : 'No squads have registered yet.'); return; }
        const cols = titles.filter(x => !/^sport$/i.test(x));
        rows.sort((a, b) => String(a.r.createTime).localeCompare(String(b.r.createTime)));
        const head = ['Sport', 'Entry', 'Submitted', 'Email', ...cols];
        const body = rows.map(x => [x.t.sport, GF_MODE_LABEL[x.mode], new Date(x.r.lastSubmittedTime || x.r.createTime).toLocaleString('en-IN'), x.r.respondentEmail || '', ...cols.map(c => x.byTitle[c] || '')]);
        const name = (tournId ? list[0].sport : 'All sports') + (onlyMode ? ' (' + GF_MODE_LABEL[onlyMode] + ')' : '') + ' - AVAHAN 2027 squads.csv';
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

async function gfCreateFormFor(tournId, mode, quiet) {
    mode = mode === 'inter' ? 'inter' : 'intra';
    const store = getStore();
    const t = (store.tournaments || []).find(x => x.id === tournId);
    if (!t) return;
    GF.creating = t.id + '|' + mode; renderAdminTournaments();
    try {
        await cloudGoogleToken(true);
        const title = `${t.name} · ${mode === 'inter' ? 'Other colleges' : 'VCET departments'} · AVAHAN 2027`;
        const created = await gfApi(GF_API, { method: 'POST', body: JSON.stringify({ info: { title, documentTitle: title } }) }, false);
        const id = created.formId;
        const lim = (typeof DEPT_TEAM_LIMIT !== 'undefined') ? DEPT_TEAM_LIMIT : { default: 3, ASH: 4 };
        const description = [
            `VCET Sports Committee · AVAHAN 2027 · ${t.sport}${mode === 'inter' ? ' · for teams from other colleges' : ' · for VCET department teams'}.`,
            t.deadline ? `Entries close ${t.deadline}.` : '',
            t.teamSize ? `Squad size: ${t.teamSize}.` : '',
            mode === 'intra' ? `Each department can enter up to ${lim.default} teams in this sport (ASH up to ${lim.ASH}).` : (t.interFee ? `Entry fee: ${t.interFee}.` : ''),
            'One form per squad, filled in by the captain. Every player needs a valid college ID on match day.'
        ].filter(Boolean).join(' ');
        const items = mode === 'intra'
            ? [gfChoice('Department', 'DROP_DOWN', DEPARTMENT_OPTIONS, true)]
            : [gfText('College name', false, true), gfText('College city', false, true)];
        items.push(
            gfText('Team name', false, true),
            gfText("Captain's full name", false, true),
            gfText(mode === 'intra' ? "Captain's roll number" : "Captain's college ID number", false, true),
            gfChoice("Captain's year", 'RADIO', ['FE', 'SE', 'TE', 'BE'], true),
            gfText("Captain's WhatsApp number", false, true),
            gfText('Players: full name and roll number, one player per line', true, true, t.teamSize ? 'Squad size: ' + t.teamSize : ''),
            gfChoice('Confirmation', 'CHECKBOX', ['I confirm every player is a current student of our college with a valid college ID and has read the AVAHAN rulebook'], true)
        );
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
    (getStore().tournaments || []).forEach(t => GF_MODES.forEach(m => { if (gfModeOpen(t, m) && !(t.forms && t.forms[m] && t.forms[m].id)) jobs.push([t, m]); }));
    if (!jobs.length) { adminToast('Every sport already has its forms'); return; }
    if (!confirm(`Make ${jobs.length} Google Form${jobs.length === 1 ? '' : 's'}? They are saved in the signed-in Google account's Drive.`)) return;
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
    const ids = t ? GF_MODES.map(m => t.forms && t.forms[m] && t.forms[m].id).filter(Boolean) : [];
    ids.forEach(fid => gfSetAccepting(fid, t.status === 'OPEN', false).catch(() => {
        adminToast('Also switch "Accepting responses" in that sport\'s Google Forms (press Load squad lists first to do this automatically).', 'err');
    }));
    gfSyncSports(false).catch(() => {});
}

function renderGformPanel() {
    const el = document.getElementById('adminGformPanel');
    if (!el) return;
    const list = getStore().tournaments || [];
    const need = []; list.forEach(t => GF_MODES.forEach(m => { if (gfModeOpen(t, m)) need.push(!!(t.forms && t.forms[m] && t.forms[m].id)); }));
    const own = need.filter(Boolean).length;
    const total = Object.values(GF.counts).reduce((a, b) => a + (b || 0), 0);
    el.innerHTML = `
        <h4><i data-lucide="file-text"></i>Registration forms</h4>
        <p class="muted"><b class="num">${own}</b> of <b class="num">${need.length}</b> forms are ready (one for VCET departments and one for other colleges, per sport).
            ${GF.connected ? ` <b class="num">${total}</b> ${total === 1 ? 'squad has' : 'squads have'} registered so far.` : ''}</p>
        <p class="muted" style="margin-top:6px">VCET department forms allow up to <b>3 teams per department</b> in each sport (<b>ASH 4</b>). A full department disappears from that form automatically.</p>
        ${GF.error ? `<p class="gform-warn">${escapeHtml(GF.error)}</p>` : ''}
        <div class="gform-actions">
            ${own < need.length ? `<button onclick="gfCreateAllMissing()" class="btn btn-primary btn-sm"><i data-lucide="wand-2"></i>Make the missing forms</button>` : ''}
            <button onclick="gfConnect()" class="btn btn-secondary btn-sm" ${GF.busy ? 'disabled' : ''}><i data-lucide="${GF.connected ? 'refresh-cw' : 'plug'}"></i>${GF.busy ? 'Loading…' : GF.connected ? 'Refresh counts' : 'Show squad counts'}</button>
            <button onclick="gfDownload('')" class="btn btn-secondary btn-sm"><i data-lucide="download"></i>Download all sports</button>
            <a href="https://docs.google.com/forms/u/0/" target="_blank" rel="noopener" class="btn btn-ghost btn-sm"><i data-lucide="external-link"></i>All forms in Google</a>
        </div>`;
    refreshIcons();
}


/* ---------- Registrations tab: every form's squads, one form at a time ---------- */
const REGV = { sport: '', mode: 'intra', search: '' };

function renderRegistrationsPanel() {
    const box = document.getElementById('adminRegPanel');
    if (!box) return;
    const list = getStore().tournaments || [];
    let total = 0; Object.values(GF.counts).forEach(v => { total += v || 0; });
    const line = (t, mode, label) => {
        if (!gfModeOpen(t, mode)) return '';
        const n = gfCountFor(t.id, mode);
        const f = t.forms && t.forms[mode];
        const on = REGV.sport === t.id && REGV.mode === mode;
        return `<div class="rf-line ${on ? 'on' : ''}">
            <span>${label} · ${n === null ? '–' : `<b class="num">${n}</b>`}</span>
            <span class="rf-tools">
                <button onclick="gfViewSport('${t.id}', '${mode}')" class="btn btn-secondary btn-sm"><i data-lucide="table"></i>View</button>
                <button onclick="gfDownload('${t.id}', '${mode}')" class="btn btn-ghost btn-sm" title="Download as a spreadsheet"><i data-lucide="download"></i></button>
                ${f && f.edit ? `<a href="${f.edit}#responses" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" title="Open in Google Forms"><i data-lucide="external-link"></i></a>` : ''}
            </span>
        </div>`;
    };
    box.innerHTML = `
        <div class="gform-actions" style="margin-top:0">
            <button onclick="gfConnect().then(renderRegistrationsPanel)" class="btn btn-primary btn-sm" ${GF.busy ? 'disabled' : ''}><i data-lucide="${GF.connected ? 'refresh-cw' : 'plug'}"></i>${GF.busy ? 'Loading…' : GF.connected ? 'Refresh' : 'Load squad lists'}</button>
            <button onclick="gfDownload('')" class="btn btn-secondary btn-sm"><i data-lucide="download"></i>Download all sports</button>
            ${GF.connected ? `<span class="muted" style="font-weight:700"><b class="num">${total}</b> ${total === 1 ? 'squad' : 'squads'} in all</span>` : ''}
        </div>
        ${GF.error ? `<p class="gform-warn">${escapeHtml(GF.error)}</p>` : ''}
        <div class="reg-forms">
            ${list.map(t => `<div class="reg-form">
                <div class="rf-main"><b>${escapeHtml(t.sport)}</b><span class="state ${t.status === 'OPEN' ? 'open' : 'closed'}">${t.status === 'OPEN' ? 'Open' : 'Closed'}</span></div>
                ${line(t, 'intra', 'VCET depts')}
                ${line(t, 'inter', 'Other colleges')}
            </div>`).join('')}
        </div>
        <div id="adminRegViewer"></div>`;
    refreshIcons();
    if (REGV.sport) gfRenderViewer();
}

async function gfViewSport(tournId, mode) {
    REGV.sport = tournId; REGV.mode = mode || 'intra'; REGV.search = '';
    const v = document.getElementById('adminRegViewer');
    if (v) v.innerHTML = '<p class="muted" style="margin-top:16px;font-weight:600">Loading squads…</p>';
    try {
        const t = (getStore().tournaments || []).find(x => x.id === tournId);
        const src = gfSourceFor(t, REGV.mode);
        if (!src) { if (v) v.innerHTML = '<p class="gform-warn">This sport has no form for this group yet. Make it in the Sport forms tab.</p>'; return; }
        const data = await gfLoadSource(src, true);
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
                <h4><i data-lucide="users"></i>${escapeHtml(t.sport)} · ${REGV.mode === 'inter' ? 'Other colleges' : 'VCET departments'} · <span class="num">${rows.length}</span> ${rows.length === 1 ? 'squad' : 'squads'}</h4>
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
