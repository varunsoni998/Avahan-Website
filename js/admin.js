/**
 * AVAHAN Sports Committee - Admin Portal & Management System
 * Allows authorized sports committee members to add news, create tournament forms,
 * export registered teams to Excel/CSV, add gallery photos/videos, and update trivia.
 */

let isAdminAuthenticated = false;

/* Small message at the bottom of the screen instead of browser pop-ups */
function adminToast(msg, kind) {
    let el = document.getElementById('adminToast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'adminToast';
        el.className = 'admin-toast';
        el.setAttribute('role', 'status');
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'admin-toast show ' + (kind || 'ok');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3200);
}

/* A question in the site's own style. Resolves to true / false, or to the typed text when ask is set. */
function adminAsk(title, text, opts) {
    opts = opts || {};
    return new Promise(resolve => {
        const last = document.activeElement;
        const box = document.createElement('div');
        box.className = 'modal center admin-ask';
        box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
        box.innerHTML = `<form class="modal-panel sm">
            <h3 class="title">${escapeHtml(title)}</h3>
            <p class="lede">${escapeHtml(text || '')}</p>
            ${opts.ask ? `<input class="input" inputmode="${opts.mode || 'text'}" placeholder="${escapeHtml(opts.ask)}" maxlength="60">` : ''}
            <div class="modal-actions">
                <button type="button" class="btn btn-secondary grow" data-no>Cancel</button>
                <button type="submit" class="btn btn-primary grow">${escapeHtml(opts.yes || 'Yes')}</button>
            </div></form>`;
        const done = v => { document.removeEventListener('keydown', key, true); box.remove(); if (last && last.focus) last.focus(); resolve(v); };
        const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(opts.ask ? '' : false); } };
        document.addEventListener('keydown', key, true);
        box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-no]')) done(opts.ask ? '' : false); });
        box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); done(opts.ask ? box.querySelector('input').value.trim() : true); });
        document.body.appendChild(box);
        (box.querySelector('input') || box.querySelector('[type=submit]')).focus();
    });
}

/* Today's date in India, not in London */
function todayISO() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/* If the item open in the form above was just deleted, clear the form */
function stopEditing(formId, id) {
    const form = document.getElementById(formId);
    if (form && form.dataset.editId !== undefined && (id === undefined || form.dataset.editId === String(id))) endEdit(formId);
}

/* Old facts still saved in the live data, corrected once when a committee member signs in */
function tidyLiveData() {
    const store = getStore();
    const before = localStorage.getItem('avahan_data_2027');
    (store.tournaments || []).forEach(t => { delete t.deadline; });
    (store.news || []).forEach(n => {
        if (n.id !== 'news-1') return;
        n.content = String(n.content || '').replace('15 intense sports disciplines across 3 days', '17 sports across 4 days');
    });
    if (JSON.stringify(store) !== before) saveStore(store);
}

// Open the committee area
async function openAdminModal() {
    const modal = document.getElementById('adminModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    showAuthScreen('checking');
    refreshIcons();
    try {
        await cloudLoadAuth();
        await refreshAdminAccess();
    } catch (e) {
        console.warn(e);
        showAuthScreen('offline');
    }
}

async function refreshAdminAccess() {
    if (Cloud.user && Cloud.isAdmin) {
        showAuthScreen('loading');
        await cloudWhenSynced();
        if (Cloud.failed) { showAuthScreen('offline'); return; }
        // The very first time, publish what the site shows now so there is something to edit
        if (!Cloud.exists) await cloudPushNow();
        isAdminAuthenticated = true;
        document.documentElement.classList.add('is-admin');
        tidyLiveData();
        showAdminPanel();
    } else if (Cloud.user) {
        isAdminAuthenticated = false;
        showAuthScreen('denied');
    } else {
        isAdminAuthenticated = false;
        showAuthScreen('signin');
    }
}

function closeAdminModal() {
    const modal = document.getElementById('adminModal');
    if (modal) modal.classList.add('hidden');
}

// Shortcut triggers for buttons in other sections
async function openNewsAdminModal() { await openAdminModal(); if (isAdminAuthenticated) switchAdminTab('news'); }
async function openTournamentAdminModal() { await openAdminModal(); if (isAdminAuthenticated) switchAdminTab('tournaments'); }
async function openGalleryAdminModal() { await openAdminModal(); if (isAdminAuthenticated) switchAdminTab('gallery'); }

async function adminSignIn() {
    const btn = document.getElementById('adminGoogleBtn');
    if (btn) btn.disabled = true;
    try {
        await cloudSignIn();
        await refreshAdminAccess();
    } catch (e) {
        console.warn(e);
        adminToast('Sign-in did not finish. Please try again.', 'err');
    } finally {
        if (btn) btn.disabled = false;
    }
}

async function adminLogout() {
    if (Cloud._pushTimer || Cloud._pushing) await cloudPushNow();
    isAdminAuthenticated = false;
    document.documentElement.classList.remove('is-admin');
    try { await cloudSignOut(); } catch (e) {}
    showAuthScreen('signin');
}

function showAuthScreen(state) {
    document.getElementById('adminAuthScreen').classList.remove('hidden');
    document.getElementById('adminDashboardPanel').classList.add('hidden');
    const msg = document.getElementById('adminAuthMsg');
    const btn = document.getElementById('adminGoogleBtn');
    const email = Cloud.user ? Cloud.user.email : '';
    const text = {
        checking: 'Checking who is signed in…',
        loading: 'Loading the latest data…',
        signin: 'Sign in with the Google account the committee added. Changes you make go live for everyone straight away.',
        denied: `${email} is not on the committee list. Ask the sports secretary to add this email, or sign in with another account.`,
        offline: 'The committee area could not load. Check the internet connection and reload the page.'
    }[state || 'signin'];
    if (msg) { msg.textContent = text; msg.classList.toggle('err', state === 'denied' || state === 'offline'); }
    if (btn) btn.classList.toggle('hidden', state === 'checking' || state === 'loading');
    const out = document.getElementById('adminSwitchBtn');
    if (out) out.classList.toggle('hidden', state !== 'denied');
}

function showAdminPanel() {
    document.getElementById('adminAuthScreen').classList.add('hidden');
    document.getElementById('adminDashboardPanel').classList.remove('hidden');
    const who = document.getElementById('adminWho');
    if (who && Cloud.user) who.textContent = Cloud.user.email;
    renderAllAdmin();
    if (!Cloud._pushTimer && !Cloud._pushing) cloudStatus('saved');
}

function renderAllAdmin() {
    updateAdminCounters();
    renderAdminNews();
    renderAdminRegistrations();
    renderAdminTournaments();
    renderAdminGallery();
    renderAdminTrivia();
    renderAdminStandings();
    renderAdminAccess();
    renderAdminCommittee(); renderAdminLinks(); renderAdminRulebooks();
    if (typeof renderAdminWinners === 'function') renderAdminWinners();
    if (typeof renderAdminSchedule === 'function') renderAdminSchedule();
    refreshIcons();
}

// When another committee member changes something, refresh the open admin lists
window.addEventListener('avahan:data', () => {
    if (!isAdminAuthenticated) return;
    const active = document.activeElement;
    // Don't redraw the standings table while someone is typing in it
    const typingInBoard = active && active.closest && active.closest('#admBoardBody');
    updateAdminCounters();
    renderAdminNews(); renderAdminTournaments(); renderAdminGallery(); renderAdminTrivia();
    if (!typingInBoard) renderAdminStandings();
    renderAdminCommittee(); renderAdminLinks(); renderAdminRulebooks();
    if (typeof renderAdminWinners === 'function') renderAdminWinners();
});

/* ---------- Editing existing items ----------
   Pressing the pencil on a row loads it into the form above; the button
   changes to "Save changes" and a Cancel button appears. */
function beginEdit(formId, values, editKey, label) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.reset();
    Object.entries(values).forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = v == null ? '' : v; });
    form.dataset.editId = String(editKey);
    form.classList.add('editing');
    const btn = form.querySelector('button[type="submit"]');
    if (btn) { if (!btn.dataset.addLabel) btn.dataset.addLabel = btn.innerHTML; btn.innerHTML = '<i data-lucide="check"></i>Save changes'; }
    if (!form.querySelector('.cancel-edit') && btn) {
        const c = document.createElement('button');
        c.type = 'button'; c.className = 'btn btn-secondary cancel-edit'; c.textContent = 'Cancel';
        c.onclick = () => endEdit(formId);
        btn.after(c);
    }
    const panel = form.closest('.panel');
    if (panel && panel.tagName === 'DETAILS') panel.open = true;
    const h = panel && panel.querySelector('h4');
    if (h) { if (!h.dataset.addLabel) h.dataset.addLabel = h.innerHTML; h.innerHTML = '<i data-lucide="pencil"></i>Editing: ' + escapeHtml(label || ''); }
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    refreshIcons();
}

function endEdit(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    delete form.dataset.editId;
    form.classList.remove('editing');
    form.reset();
    const btn = form.querySelector('button[type="submit"]');
    if (btn && btn.dataset.addLabel) btn.innerHTML = btn.dataset.addLabel;
    const c = form.querySelector('.cancel-edit'); if (c) c.remove();
    const panel = form.closest('.panel');
    const h = panel && panel.querySelector('h4');
    if (h && h.dataset.addLabel) h.innerHTML = h.dataset.addLabel;
    refreshIcons();
}

const EDIT_BTN = (fn, what) => `<button onclick="${fn}" class="icon-btn" title="Edit ${what}" aria-label="Edit ${what}"><i data-lucide="pencil"></i></button>`;

// Tab Switching inside Admin Portal
function switchAdminTab(tabName) {
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.tab === tabName);
        tab.toggleAttribute('aria-current', tab.dataset.tab === tabName);
    });

    document.querySelectorAll('.admin-tab-content').forEach(content => {
        content.classList.add('hidden');
    });

    const activeContent = document.getElementById(`adminTab-${tabName}`);
    if (activeContent) {
        activeContent.classList.remove('hidden');
    }

    refreshIcons();
}

// Update badges on tabs
function updateAdminCounters() {
    const store = getStore();
    document.getElementById('adminNewsCount').textContent = (store.news || []).length;
    document.getElementById('adminTournCount').textContent = (store.tournaments || []).length;
    document.getElementById('adminGalCount').textContent = (store.gallery || []).length;
    document.getElementById('adminPeopleCount').textContent = (store.people || []).length;
    document.getElementById('adminTrivCount').textContent = (store.trivia || []).length;
}

// =========================================================================
// 1. ADMIN NEWS MANAGER
// =========================================================================
function renderAdminNews() {
    const store = getStore();
    const list = document.getElementById('adminNewsList');
    if (!list) return;

    list.innerHTML = (store.news || []).map(item => `
        <div class="row">
            <div class="main">
                <img src="${newsArt(item.image, item.title, item.summary)}" class="thumb" alt="">
                <div style="min-width:0">
                    <b>${escapeHtml(plainText(item.title))}</b>
                    <span>${CATEGORY_LABEL[item.category] || escapeHtml(item.category)} · <span class="num">${escapeHtml(item.date)}</span></span>
                </div>
            </div>
            <div class="tools">
                ${EDIT_BTN(`editNews('${item.id}')`, 'bulletin')}
                <button onclick="deleteNews('${item.id}')" class="icon-btn danger" title="Delete bulletin" aria-label="Delete bulletin">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        </div>
    `).join('');

    refreshIcons();
}

// Handle Add News Form Submit
const adminNewsForm = document.getElementById('adminNewsForm');
if (adminNewsForm) {
    adminNewsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const store = getStore();

        const title = document.getElementById('admNewsTitle').value.trim();
        const category = document.getElementById('admNewsCategory').value;
        const badge = document.getElementById('admNewsBadge').value.trim();
        let image = document.getElementById('admNewsImage').value.trim();
        const author = document.getElementById('admNewsAuthor').value.trim() || 'Sports Committee';
        const summary = document.getElementById('admNewsSummary').value.trim();
        const content = document.getElementById('admNewsContent').value.trim();

        if (!image) {
            image = '';
        }

        const editId = adminNewsForm.dataset.editId;
        if (editId) {
            const item = (store.news || []).find(n => n.id === editId);
            if (!item) { endEdit('adminNewsForm'); adminToast('This bulletin was deleted by someone else.', 'err'); return; }
            store.ticker = (store.ticker || []).map(x => x === item.title ? title : x);   // keep the ticker line in step
            Object.assign(item, { title, category, badge, summary, content, image, author });
            saveStore(store);
            endEdit('adminNewsForm');
            renderAdminNews(); renderNews(); renderTicker();
            adminToast('Bulletin updated');
            return;
        }

        const newId = `news-${Date.now()}`;
        const today = todayISO();

        const newArticle = {
            id: newId,
            title,
            category,
            badge,
            date: today,
            summary,
            content,
            image,
            author,
            likes: 0
        };

        store.news = store.news || [];
        store.news.unshift(newArticle);

        // Also add to ticker
        store.ticker = store.ticker || [];
        store.ticker.unshift(title);

        saveStore(store);

        // Re-render UI
        adminNewsForm.reset();
        renderAdminNews();
        updateAdminCounters();
        renderNews();
        renderTicker();

        adminToast('Bulletin published. It is live now.');
    });
}

function editNews(id) {
    const n = (getStore().news || []).find(x => x.id === id);
    if (!n) return;
    beginEdit('adminNewsForm', {
        admNewsTitle: n.title, admNewsCategory: n.category, admNewsBadge: n.badge,
        admNewsImage: String(n.image || '').startsWith('data:image/svg') ? '' : n.image,
        admNewsAuthor: n.author, admNewsSummary: n.summary, admNewsContent: n.content
    }, id, plainText(n.title));
}

async function deleteNews(id) {
    if (!await adminAsk('Delete this bulletin?', 'It disappears from the website for everyone.', { yes: 'Delete' })) return;
    stopEditing('adminNewsForm', id);
    const store = getStore();
    const gone = (store.news || []).find(n => n.id === id);
    if (gone) store.ticker = (store.ticker || []).filter(x => x !== gone.title);
    store.news = (store.news || []).filter(n => n.id !== id);
    saveStore(store);
    renderAdminNews();
    updateAdminCounters();
    renderNews(); renderTicker();
    adminToast('Bulletin deleted');
}

// =========================================================================
// 2. ADMIN REGISTRATIONS MANAGER
// =========================================================================
const FORM_EDIT_URL = 'https://docs.google.com/forms/d/17LUEHwQZ3gLYcrCxuArQORjB6eBFt3h6rQaYlj7cPcA/edit';

function renderAdminRegistrations() {
    // Squads now live in the Sports & squads tab (js/admin-forms.js)
    if (typeof renderRegistrationsPanel === 'function') return renderRegistrationsPanel();
}

function setAdmMode(mode) {
    if (typeof REGV === 'undefined') return;
    REGV.mode = mode; REGV.sport = ''; REGV.search = '';
    const v = document.getElementById('adminRegViewer'); if (v) v.innerHTML = '';
    renderAdminTournaments();
}

// =========================================================================
// 3. ADMIN TOURNAMENTS MANAGER
// =========================================================================
function renderAdminTournaments() {
    const store = getStore();
    const list = document.getElementById('adminTournamentsList');
    if (!list) return;
    if (typeof renderGformPanel === 'function') renderGformPanel();

    const mode = (typeof REGV !== 'undefined' && REGV.mode) || 'intra';
    const offered = sportOpenFor;
    const all = store.tournaments || [];
    const nI = document.getElementById('admModeIntraN'), nE = document.getElementById('admModeInterN');
    if (nI) nI.textContent = all.filter(t => offered(t, 'intra')).length;
    if (nE) nE.textContent = all.filter(t => offered(t, 'inter')).length;
    const nF = document.getElementById('admModeFacultyN'); if (nF) nF.textContent = all.filter(t => offered(t, 'faculty')).length;
    document.getElementById('admModeFaculty')?.classList.toggle('active', mode === 'faculty');
    document.getElementById('admModeIntra')?.classList.toggle('active', mode === 'intra');
    document.getElementById('admModeInter')?.classList.toggle('active', mode === 'inter');

    const formBtns = (t) => {
        const f = sportForm(t, mode);
        const n = typeof gfCountFor === 'function' ? gfCountFor(t.id, mode) : null;
        const busy = GF.creating === t.id + '|' + mode;
        const viewing = typeof REGV !== 'undefined' && REGV.sport === t.id;
        return `<div class="sf-mode">
            ${f && f.id
                ? `<button onclick="gfViewSport('${t.id}', '${mode}')" class="btn ${viewing ? 'btn-primary' : 'btn-secondary'} btn-sm"><i data-lucide="table"></i>View squads${n !== null ? ` <span class="sf-count num">${n}</span>` : ''}</button>
                   <button onclick="gfDownload('${t.id}', '${mode}')" class="btn btn-ghost btn-sm" title="Download squads as Excel"><i data-lucide="download"></i>Download</button>
                   <a href="${f.url}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" title="See the form"><i data-lucide="eye"></i>See form</a>
                   <a href="${f.edit}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" title="Change the questions"><i data-lucide="file-pen-line"></i>Edit form</a>`
                : `<button onclick="gfCreateFormFor('${t.id}', '${mode}')" class="btn btn-ghost btn-sm" ${busy ? 'disabled' : ''}><i data-lucide="file-plus"></i>${busy ? 'Making…' : 'Make form'}</button>`}
        </div>`;
    };
    const shown = all.filter(t => offered(t, mode));
    if (!shown.length) { list.innerHTML = `<p class="muted" style="font-weight:600">No sports are open to ${REG_GROUPS[mode].name} yet. Add one below, or edit a sport and change "Who can register".</p>`; refreshIcons(); return; }
    list.innerHTML = shown.map(t => `
        <div class="row sport-row">
            <div class="main">
                <img src="${resolveArt(t.banner, t.sport)}" class="thumb" alt="">
                <div style="min-width:0">
                    <b>${escapeHtml(t.name)}</b>
                    <span>${escapeHtml(t.teamSize || '')}</span>
                </div>
            </div>
            <div class="sf-forms">
                ${formBtns(t)}
            </div>
            <div class="tools">
                <label class="brick-toggle-wrap" title="${t.status === 'OPEN' ? 'Entries open — click to close' : 'Entries closed — click to reopen'}"><button type="button" onclick="toggleTournamentStatus('${t.id}')" class="brick-toggle green" aria-pressed="${t.status === 'OPEN'}" aria-label="Entries open for ${escapeHtml(t.name)}"></button><span>${t.status === 'OPEN' ? 'Open' : 'Closed'}</span></label>
                ${EDIT_BTN(`editTournament('${t.id}')`, 'sport')}
                <button onclick="deleteTournament('${t.id}')" class="icon-btn danger" title="Delete sport" aria-label="Delete sport"><i data-lucide="trash-2"></i></button>
            </div>
        </div>`).join('');

    refreshIcons();
}

function editTournament(id) {
    const t = (getStore().tournaments || []).find(x => x.id === id);
    if (!t) return;
    beginEdit('adminTournForm', {
        admTournName: t.name, admTournSport: t.sport,
        admTournWho: t.intra === false ? 'inter' : t.inter === false ? 'intra' : 'both', admTournFee: t.interFee || '', admTournPrize: t.prize || '',
        admTournVenue: t.venue, admTournSize: t.teamSize,
        admTournMin: t.minPlayers, admTournHeads: t.heads
    }, id, t.name);
    document.getElementById('admTournFaculty').checked = t.faculty === true;
}

const adminTournForm = document.getElementById('adminTournForm');
if (adminTournForm) {
    adminTournForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const store = getStore();

        const name = document.getElementById('admTournName').value.trim();
        const sport = document.getElementById('admTournSport').value.trim();
        const eventDates = 'Jan 14 - Jan 17, 2027';
        const who = document.getElementById('admTournWho').value;
        const intra = who !== 'inter', inter = who !== 'intra', faculty = document.getElementById('admTournFaculty').checked;
        const interFee = document.getElementById('admTournFee').value.trim();
        const prize = document.getElementById('admTournPrize') ? document.getElementById('admTournPrize').value.trim() : '';
        const venue = document.getElementById('admTournVenue').value.trim() || 'College Grounds';
        const teamSize = document.getElementById('admTournSize').value.trim() || 'Open Squad';
        const minPlayers = parseInt(document.getElementById('admTournMin').value) || 1;
        const heads = document.getElementById('admTournHeads') ? document.getElementById('admTournHeads').value.trim() : '';
        let banner = document.getElementById('admTournBanner') ? document.getElementById('admTournBanner').value.trim() : '';

        if (!banner) {
            banner = '';
        }

        const editId = adminTournForm.dataset.editId;
        if (editId) {
            const t = (store.tournaments || []).find(x => x.id === editId);
            if (!t) { endEdit('adminTournForm'); adminToast('This sport was deleted by someone else.', 'err'); return; }
            Object.assign(t, { name, sport, venue, teamSize, minPlayers, heads, intra, inter, faculty, interFee, prize }, banner ? { banner } : {});
            saveStore(store);
            endEdit('adminTournForm');
            renderAdminTournaments(); renderTournaments(); renderSportsTape();
            gfAfterSportChange(editId);
            adminToast(name + ' updated');
            return;
        }

        const newId = `tourn-${sport.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;

        const newTourn = {
            id: newId,
            name,
            sport,
            tag: "VCET Event",
            eventDates,
            venue,
            teamSize,
            minPlayers,
            heads,
            intra,
            inter,
            faculty,
            interFee, prize,
            status: "OPEN",
            banner
        };

        store.tournaments = store.tournaments || [];
        store.tournaments.push(newTourn);
        saveStore(store);

        adminTournForm.reset();
        renderAdminTournaments();
        updateAdminCounters();
        renderTournaments();

        renderSportsTape();
        gfAfterSportChange();
        adminToast(`${name} added and open for registration`);
    });
}

function toggleTournamentStatus(id) {
    const store = getStore();
    const tourn = (store.tournaments || []).find(t => t.id === id);
    if (!tourn) return;
    tourn.status = (tourn.status === 'OPEN' ? 'CLOSED' : 'OPEN');
    saveStore(store);
    renderAdminTournaments();
    renderTournaments();
    gfAfterSportChange(id);
    adminToast(tourn.status === 'OPEN' ? tourn.sport + ' is open again' : tourn.sport + ' entries closed');
}

async function deleteTournament(id) {
    const t = (getStore().tournaments || []).find(x => x.id === id);
    if (!t) return;
    if (!await adminAsk('Delete ' + t.sport + '?', 'It is removed from the website. Its Google Forms stop taking entries, but stay in your Google Drive with every squad already registered.', { yes: 'Delete sport' })) return;
    stopEditing('adminTournForm', id);
    if (typeof REGV !== 'undefined' && REGV.sport === id) { REGV.sport = ''; const v = document.getElementById('adminRegViewer'); if (v) v.innerHTML = ''; }
    gfCloseForms(t);
    const store = getStore();
    store.tournaments = (store.tournaments || []).filter(t => t.id !== id);
    saveStore(store);
    renderAdminTournaments();
    updateAdminCounters();
    renderTournaments(); renderSportsTape();
    gfAfterSportChange();
    adminToast(t.sport + ' deleted');
}

// =========================================================================
// 4. ADMIN GALLERY MANAGER
// =========================================================================
function renderAdminGallery() {
    const list = document.getElementById('adminGalleryList');
    if (!list) return;
    if (list.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;   // someone is pasting a link
    const items = (getStore().gallery || []).slice().sort((a, b) => String(b.year).localeCompare(String(a.year)));
    list.innerHTML = items.map(item => `
        <div class="row link-row">
            <div class="main">
                <img src="${escapeHtml(hasVideo(item) && item.thumb ? item.thumb : 'assets/sports/stadium.webp')}" class="thumb" alt="">
                <div style="min-width:0">
                    <b>${escapeHtml(item.title)}</b>
                    <span><span class="num">${escapeHtml(item.year)}</span> · ${hasVideo(item) ? 'On the website' : 'Placeholder, needs a YouTube link'}</span>
                </div>
            </div>
            <input type="text" class="input" value="${escapeHtml(item.videoDirectUrl || '')}" placeholder="Paste the YouTube link here" aria-label="YouTube link for ${escapeHtml(item.title)}"
                onchange="setVideoLink('${item.id}', this)" onkeydown="if(event.key==='Enter')this.blur()">
            <div class="tools">
                ${EDIT_BTN(`editGalleryItem('${item.id}')`, 'video')}
                <button onclick="deleteGalleryItem('${item.id}')" class="icon-btn danger" title="Delete" aria-label="Delete">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        </div>
    `).join('');
    refreshIcons();
}

function videoFields(link) {
    const id = youTubeId(link);
    return { videoDirectUrl: id ? link : '', videoEmbedUrl: id ? `https://www.youtube-nocookie.com/embed/${id}` : '', thumb: id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '' };
}

/* Pasting a link straight into a row */
function setVideoLink(id, input) {
    const link = input.value.trim(), store = getStore();
    const item = (store.gallery || []).find(g => g.id === id);
    if (!item) return;
    if (link && !youTubeId(link)) { adminToast('That is not a YouTube link. Copy it from the Share button on YouTube.', 'err'); return; }
    Object.assign(item, videoFields(link));
    saveStore(store);
    input.blur();
    renderAdminGallery(); renderGallery();
    adminToast(link ? 'Video added. It is live now.' : 'Link removed. The website shows “Video coming soon”.');
}

const adminGalleryForm = document.getElementById('adminGalleryForm');
if (adminGalleryForm) {
    adminGalleryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = id => document.getElementById(id).value.trim();
        const link = val('admGalUrl');
        if (link && !youTubeId(link)) { adminToast('That is not a YouTube link. Copy it from the Share button on YouTube.', 'err'); document.getElementById('admGalUrl').focus(); return; }
        const store = getStore();
        store.gallery = store.gallery || [];
        const editId = adminGalleryForm.dataset.editId;
        const fields = Object.assign({ title: val('admGalTitle'), year: val('admGalYear'), caption: val('admGalCaption'), type: 'video' }, videoFields(link));
        if (editId) {
            const item = store.gallery.find(g => g.id === editId);
            if (!item) { endEdit('adminGalleryForm'); adminToast('This video was deleted by someone else.', 'err'); return; }
            Object.assign(item, fields);
            saveStore(store);
            endEdit('adminGalleryForm');
        } else {
            store.gallery.unshift(Object.assign({ id: `gal-${Date.now()}`, sport: 'Fest Aftermovie' }, fields));
            saveStore(store);
            adminGalleryForm.reset();
        }
        renderAdminGallery(); renderGallery(); updateAdminCounters();
        adminToast(editId ? 'Video updated' : 'Added to past editions');
    });
}

function editGalleryItem(id) {
    const g = (getStore().gallery || []).find(x => x.id === id);
    if (!g) return;
    beginEdit('adminGalleryForm', { admGalTitle: g.title, admGalYear: g.year, admGalUrl: g.videoDirectUrl || g.videoEmbedUrl, admGalCaption: g.caption }, id, g.title);
}

async function deleteGalleryItem(id) {
    if (!await adminAsk('Delete this video?', 'It disappears from Past editions for everyone.', { yes: 'Delete' })) return;
    stopEditing('adminGalleryForm', id);
    const store = getStore();
    store.gallery = (store.gallery || []).filter(g => g.id !== id);
    saveStore(store);
    renderAdminGallery();
    updateAdminCounters();
    renderGallery();
    adminToast('Deleted');
}

// =========================================================================
// 5. ADMIN TRIVIA MANAGER
// =========================================================================
function renderAdminTrivia() {
    const store = getStore();
    const list = document.getElementById('adminTriviaList');
    if (!list) return;

    list.innerHTML = (store.trivia || []).map((t, idx) => `
        <div class="row">
            <div class="main">
                <div style="min-width:0">
                    <b>${escapeHtml(t.question)}</b>
                    <span>${escapeHtml(t.sport)} · answer: ${escapeHtml(t.options[t.answer])}</span>
                </div>
            </div>
            <div class="tools">
                ${EDIT_BTN(`editTrivia(${idx})`, 'question')}
                <button onclick="deleteTrivia(${idx})" class="icon-btn danger" title="Delete" aria-label="Delete">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        </div>
    `).join('');

    refreshIcons();
}

const adminTriviaForm = document.getElementById('adminTriviaForm');
if (adminTriviaForm) {
    adminTriviaForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const store = getStore();

        const sport = document.getElementById('admTrivSport').value.trim();
        const answer = parseInt(document.getElementById('admTrivCorrect').value);
        const question = document.getElementById('admTrivQuestion').value.trim();
        const opt1 = document.getElementById('admTrivOpt1').value.trim();
        const opt2 = document.getElementById('admTrivOpt2').value.trim();
        const opt3 = document.getElementById('admTrivOpt3').value.trim();
        const opt4 = document.getElementById('admTrivOpt4').value.trim();
        const explanation = document.getElementById('admTrivExp').value.trim();

        const newTrivia = {
            id: Date.now(),
            sport,
            question,
            options: [opt1, opt2, opt3, opt4],
            answer,
            explanation
        };

        store.trivia = store.trivia || [];
        const editIdx = adminTriviaForm.dataset.editId;
        if (editIdx !== undefined) {
            const at = store.trivia.findIndex(q => String(q.id) === editIdx);
            if (at < 0) { endEdit('adminTriviaForm'); adminToast('This question was deleted by someone else.', 'err'); return; }
            newTrivia.id = store.trivia[at].id;
            store.trivia[at] = newTrivia;
            saveStore(store);
            endEdit('adminTriviaForm');
            renderAdminTrivia(); renderTriviaQuestion();
            adminToast('Question updated');
            return;
        }
        store.trivia.push(newTrivia);
        saveStore(store);

        adminTriviaForm.reset();
        renderAdminTrivia();
        updateAdminCounters();
        renderTriviaQuestion();

        adminToast('Question added');
    });
}

function editTrivia(idx) {
    const t = (getStore().trivia || [])[idx];
    if (!t) return;
    beginEdit('adminTriviaForm', {
        admTrivSport: t.sport, admTrivCorrect: t.answer, admTrivQuestion: t.question,
        admTrivOpt1: t.options[0], admTrivOpt2: t.options[1], admTrivOpt3: t.options[2], admTrivOpt4: t.options[3],
        admTrivExp: t.explanation
    }, t.id, t.question);
}

async function deleteTrivia(idx) {
    const q = (getStore().trivia || [])[idx];
    if (!q || !await adminAsk('Delete this question?', q.question, { yes: 'Delete' })) return;
    stopEditing('adminTriviaForm', q.id);
    const store = getStore();
    store.trivia = (store.trivia || []).filter(x => x.id !== q.id);
    saveStore(store);
    renderAdminTrivia();
    updateAdminCounters();
    renderTriviaQuestion();
    adminToast('Question deleted');
}

// =========================================================================
// 5b. ADMIN STANDINGS (department medals per edition)
// =========================================================================
function renderAdminStandings() {
    const store = getStore();
    const board = store.leaderboard;
    const yearSel = document.getElementById('admBoardYear');
    const body = document.getElementById('admBoardBody');
    if (!yearSel || !body) return;

    const editions = board.editions.slice().sort((a, b) => b.localeCompare(a));
    const chosen = yearSel.value && editions.includes(yearSel.value) ? yearSel.value : editions[0];
    yearSel.innerHTML = editions.map((y, i) => `<option value="${y}" ${y === chosen ? 'selected' : ''}>${y}${i === 0 ? ' (this year)' : i === 1 ? ' (last year)' : ''}</option>`).join('');

    const rows = board.points[chosen] || {}, auto = liveMedals(chosen), live = Object.keys(auto).length > 0;
    const note = document.getElementById('admBoardNote');
    if (note) note.textContent = live ? 'These fill in by themselves when a final is finished in Schedule & draws. Use + or − only to correct something.' : 'Tap + or − and it saves by itself. The website updates within seconds.';
    body.innerHTML = AVAHAN_DEPARTMENTS.map(code => {
        const r = rows[code] || { points: 0, gold: 0, silver: 0, bronze: 0 };
        const info = DEPT_INFO[code] || {};
        const LBL = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
        const cell = (k, step) => `<td data-label="${LBL[k]}"><div class="stepper">
            <button type="button" onclick="bumpStanding('${code}','${k}',-${step})" aria-label="Less: ${LBL[k]}, ${DEPT_SHORT[code] || code}">−</button>
            <input type="number" min="0" inputmode="numeric" class="board-input" aria-label="${LBL[k]}, ${DEPT_SHORT[code] || code}" data-dept="${code}" data-k="${k}" value="${live ? medalSum(auto[DEPT_SHORT[code] || code], r, k) : +r[k] || 0}" onchange="setStanding('${code}','${k}',this.value)">
            <button type="button" onclick="bumpStanding('${code}','${k}',${step})" aria-label="More: ${LBL[k]}, ${DEPT_SHORT[code] || code}">+</button>
        </div></td>`;
        return `<tr>
            <td class="strong dept-cell"><span class="dept-chip" style="background:${info.color};color:${info.text}">${escapeHtml(DEPT_SHORT[code] || code)}</span></td>
            ${cell('gold', 1)}${cell('silver', 1)}${cell('bronze', 1)}
        </tr>`;
    }).join('');
}

function setStanding(code, key, value) {
    const year = document.getElementById('admBoardYear').value;
    const store = getStore();
    const pts = store.leaderboard.points;
    pts[year] = pts[year] || {};
    pts[year][code] = pts[year][code] || { points: 0, gold: 0, silver: 0, bronze: 0 };
    const want = Math.max(0, parseInt(value, 10) || 0), auto = liveMedals(year)[DEPT_SHORT[code] || code];
    pts[year][code][key] = auto ? want - auto[key] : want;   // this year only the difference with the matches is kept
    saveStore(store);
    const input = document.querySelector(`#admBoardBody .board-input[data-dept="${code}"][data-k="${key}"]`);
    if (input) input.value = want;
    renderLeaderboard();
}

function bumpStanding(code, key, delta) {
    const input = document.querySelector(`#admBoardBody .board-input[data-dept="${code}"][data-k="${key}"]`);
    setStanding(code, key, (parseInt(input && input.value, 10) || 0) + delta);
}

// Kept for older buttons: everything already saves by itself
function saveAdminStandings() { cloudQueuePush(); }

async function addBoardEdition() {
    const year = await adminAsk('Add an edition', 'Which year were the results from?', { ask: '2021', mode: 'numeric', yes: 'Add' });
    if (!year) return;
    const top = new Date().getFullYear() + 2;
    if (!/^\d{4}$/.test(year) || +year < 1994 || +year > top) { adminToast('Type a year, like 2021', 'err'); return; }
    const store = getStore();
    const board = store.leaderboard;
    if (!board.editions.includes(year)) {
        board.editions.push(year);
        board.editions.sort((a, b) => b.localeCompare(a));
        board.points[year] = {};
        AVAHAN_DEPARTMENTS.forEach(d => { board.points[year][d] = { points: 0, gold: 0, silver: 0, bronze: 0 }; });
        saveStore(store);
    }
    document.getElementById('admBoardYear').value = year;
    renderAdminStandings();
    document.getElementById('admBoardYear').value = year;
    renderAdminStandings();
}

// =========================================================================
// 5c. COMMITTEE ACCESS (which Google accounts can use the admin area)
// =========================================================================
function renderAdminAccess() {
    const list = document.getElementById('adminAccessList');
    if (!list) return;
    const emails = [OWNER_EMAIL, ...(Cloud.admins || []).filter(e => e !== OWNER_EMAIL)];
    list.innerHTML = emails.map(e => `
        <div class="row">
            <div class="main"><i data-lucide="user-round"></i><div style="min-width:0"><b>${escapeHtml(e)}</b><span>${e === OWNER_EMAIL ? 'Owner · always has access' : 'Committee member'}</span></div></div>
            <div class="tools">${e === OWNER_EMAIL ? '' : `<button onclick="removeAdminEmail('${escapeHtml(e)}')" class="icon-btn danger" title="Remove access" aria-label="Remove access"><i data-lucide="trash-2"></i></button>`}</div>
        </div>`).join('');
    refreshIcons();
}

async function addAdminEmail() {
    const input = document.getElementById('admAccessEmail');
    const email = (input.value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { adminToast('Type a full email address, like name@gmail.com', 'err'); return; }
    try {
        if (email === OWNER_EMAIL || (Cloud.admins || []).includes(email)) { adminToast(email + ' already has access'); return; }
        await cloudSaveAdmins(list => [...list, email]);
        input.value = '';
        renderAdminAccess();
        adminToast(email + ' can now sign in here. Entries, Excel and screenshots open for them in about 2 minutes.');
    } catch (e) { adminToast('Could not save. Only committee members can change this.', 'err'); }
}

async function removeAdminEmail(email) {
    const self = Cloud.user && String(Cloud.user.email).toLowerCase() === email;
    if (!await adminAsk('Remove access?', self ? 'This is your own account. You will not be able to open the admin area again unless someone adds you back.' : email + ' will no longer be able to change the website or open the entries.', { yes: 'Remove' })) return;
    try {
        await cloudSaveAdmins(list => list.filter(e => String(e).toLowerCase() !== email));
        renderAdminAccess();
        adminToast('Access removed for ' + email);
    } catch (e) { adminToast('Could not save. Try again.', 'err'); }
}

// =========================================================================
// 6. CLOUD / JSON DATA BACKUP & RESTORE
// =========================================================================
function exportDataJSON() {
    const blob = new Blob([JSON.stringify(cloudPublicCopy(getStore()), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `avahan_data_backup_${todayISO()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    adminToast('Backup downloaded');
}

function importDataJSON(event) {
    const input = event.target, file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async e => {
        input.value = '';   // so the same file can be picked again
        let data;
        try { data = JSON.parse(e.target.result); } catch (err) { adminToast('This file could not be read.', 'err'); return; }
        if (!data || !Array.isArray(data.news) || !Array.isArray(data.tournaments)) { adminToast('This file is not an AVAHAN backup.', 'err'); return; }
        if (!await adminAsk('Restore this backup?', `It replaces everything on the live website: ${data.tournaments.length} sports, ${data.news.length} bulletins, standings, winners and media.`, { yes: 'Restore' })) return;
        const before = localStorage.getItem('avahan_data_2027');
        localStorage.setItem('avahan_data_2027', JSON.stringify(Object.assign({}, AVAHAN_DEFAULT_DATA, data, { registrations: [] })));
        cloudStatus('saving');
        if (await cloudPushNow(true)) adminToast('Backup restored and live');
        else localStorage.setItem('avahan_data_2027', before);
        renderAllAdmin();
        window.dispatchEvent(new CustomEvent('avahan:data'));
    };
    reader.readAsText(file);
}

// Photos from a phone can be several MB. Resize them and save as a JPEG.
function shrinkImage(file, side, limit) {
    side = side || 900; limit = limit || 90000;
    return new Promise((resolve) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
            const scale = Math.min(1, side / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
            const x = c.getContext('2d');
            x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
            x.drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            let q = 0.72, out = c.toDataURL('image/jpeg', q);
            while (out.length > limit && q > 0.35) { q -= 0.08; out = c.toDataURL('image/jpeg', q); }   // about 65 KB each
            resolve(out);
        };
        img.onerror = () => { URL.revokeObjectURL(url); resolve(''); };
        img.src = url;
    });
}

async function attachPhoto(file, inputId, picker) {
    const url = await shrinkImage(file);
    if (picker) picker.value = '';
    if (!url) { adminToast('This photo type is not supported. Use a JPG or PNG.', 'err'); return; }
    document.getElementById(inputId).value = url;
    adminToast('Photo attached. Press the red button to publish it.');
}

// Set up Admin Button triggers
document.addEventListener('DOMContentLoaded', () => {
    const openAdminBtn = document.getElementById('openAdminBtn');
    if (openAdminBtn) openAdminBtn.addEventListener('click', openAdminModal);

    const mobileAdminTrigger = document.getElementById('mobileAdminTrigger');
    if (mobileAdminTrigger) mobileAdminTrigger.addEventListener('click', openAdminModal);

    const openAdminMobileBtn = document.getElementById('openAdminMobileBtn');
    if (openAdminMobileBtn) openAdminMobileBtn.addEventListener('click', openAdminModal);

    // File input handlers for local image uploads
    const newsFileInput = document.getElementById('admNewsFileInput');
    if (newsFileInput) {
        newsFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                attachPhoto(file, 'admNewsImage', e.target);
            }
        });
    }

    const winFileInput = document.getElementById('admWinFileInput');
    if (winFileInput) winFileInput.addEventListener('change', e => { if (e.target.files[0]) attachPhoto(e.target.files[0], 'admWinPhoto', e.target); });

    // Links from other pages (e.g. winners.html) open the committee login
    if (location.hash === '#committee-login') openAdminModal();

});

/* Get the admin app: shows the steps for the phone in the person's hand, with a way to see the other ones */
const ON_IPHONE = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// The small browser inside WhatsApp, Instagram and so on can neither install an app nor sign in with Google
const IN_OTHER_APP = ON_IPHONE ? !/Safari\//.test(navigator.userAgent) : /; wv\)|FBAN|FBAV|Instagram/.test(navigator.userAgent);
document.addEventListener('DOMContentLoaded', () => {
    const box = document.getElementById('getApp');
    if (!box) return;
    let phone = ON_IPHONE ? 'iphone' : 'android';
    const name = p => p === 'iphone' ? 'iPhone' : 'Android';
    const draw = () => {
        box.querySelectorAll('[data-phone]').forEach(el => { el.hidden = el.dataset.phone !== phone; });
        document.getElementById('getAppFor').textContent = `Steps for ${name(phone)}`;
        document.getElementById('getAppSwap').textContent = `Show the steps for ${name(phone === 'iphone' ? 'android' : 'iphone')}`;
    };
    document.getElementById('getAppSwap').onclick = () => { phone = phone === 'iphone' ? 'android' : 'iphone'; draw(); };
    const warn = document.getElementById('getAppWarn');
    warn.hidden = !IN_OTHER_APP;
    warn.textContent = `You are inside another app. Open www.avahan.site in ${ON_IPHONE ? 'Safari' : 'Chrome'} first.`;
    draw();
});
