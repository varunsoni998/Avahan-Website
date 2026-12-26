/**
 * Committee admin · Winners tab
 * Add students and teams who won competitions for VCET. Changes go live straight away.
 */

function publishedWinners() {
    return (typeof VCET_WINNERS !== 'undefined' ? VCET_WINNERS : []);
}

/* The first time the admin area opens, winners built into the site are copied
   into the live data so every winner can be edited or removed from here. */
function ensureWinnersImported() {
    const store = getStore();
    if (store.winnersImported) return;
    const key = w => [w.name, w.competition, w.date].join('|').toLowerCase();
    const merged = publishedWinners().slice();
    const seen = new Set(merged.map(key));
    (store.winners || []).forEach(w => { if (!seen.has(key(w))) { merged.push(w); seen.add(key(w)); } });
    store.winners = merged;
    store.winnersImported = true;
    saveStore(store);
}

function renderAdminWinners() {
    const list = document.getElementById('adminWinnersList');
    if (!list) return;
    if (isAdminAuthenticated) ensureWinnersImported();
    const rows = getStore().winners || [];
    if (rows.length === 0) {
        list.innerHTML = '<p class="muted" style="font-size:14px;font-weight:600">No winners yet. Add the first one above.</p>';
        return;
    }
    list.innerHTML = rows.map((w, i) => {
        const info = DEPT_INFO[w.department] || { color: '#2346c8', text: '#fff' };
        return `
        <div class="row">
            <div class="main">
                <span class="dept-chip" style="background:${info.color};color:${info.text}">${escapeHtml(DEPT_SHORT[w.department] || w.department || '')}</span>
                <div style="min-width:0">
                    <b>${escapeHtml(w.name)} · ${escapeHtml(w.position || '')}</b>
                    <span>${escapeHtml(w.sport || '')} · ${escapeHtml(w.competition || '')} · ${escapeHtml(w.level || '')} · <span class="num">${escapeHtml(w.date || '')}</span></span>
                </div>
            </div>
            <div class="tools">
                ${EDIT_BTN(`editWinner(${i})`, 'winner')}
                <button onclick="deleteWinnerDraft(${i})" class="icon-btn danger" title="Remove winner" aria-label="Remove winner"><i data-lucide="trash-2"></i></button>
            </div>
        </div>`;
    }).join('');
    refreshIcons();
}

function editWinner(i) {
    const w = (getStore().winners || [])[i];
    if (!w) return;
    beginEdit('adminWinnerForm', {
        admWinName: w.name, admWinMembers: w.members, admWinDept: w.department, admWinYear: w.studyYear,
        admWinSport: w.sport, admWinComp: w.competition, admWinLevel: w.level, admWinPos: w.position,
        admWinDate: w.date, admWinPhoto: w.photo, admWinNote: w.note
    }, winnerKey(w), w.name);
}
function winnerKey(w) { return [w.name, w.competition, w.date, w.sport].join('|'); }

const adminWinnerForm = document.getElementById('adminWinnerForm');
if (adminWinnerForm) {
    adminWinnerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = id => document.getElementById(id).value.trim();
        const store = getStore();
        store.winners = store.winners || [];
        const entry = ({
            name: val('admWinName'),
            members: val('admWinMembers'),
            department: val('admWinDept'),
            studyYear: val('admWinYear'),
            sport: val('admWinSport'),
            competition: val('admWinComp'),
            level: val('admWinLevel'),
            position: val('admWinPos'),
            date: val('admWinDate'),
            photo: val('admWinPhoto'),
            note: val('admWinNote')
        });
        const editIdx = adminWinnerForm.dataset.editId;
        if (editIdx !== undefined) {
            const at = store.winners.findIndex(w => winnerKey(w) === editIdx);
            if (at < 0) { endEdit('adminWinnerForm'); adminToast('This winner was changed or removed by someone else.', 'err'); return; }
            store.winners[at] = entry;
            saveStore(store);
            endEdit('adminWinnerForm');
            renderAdminWinners(); renderWinners();
            adminToast('Winner updated');
            return;
        }
        store.winners.push(entry);
        saveStore(store);
        adminWinnerForm.reset();
        renderAdminWinners(); renderWinners();
        adminToast('Winner added. It is live on the wall of champions.');
    });
}

async function deleteWinnerDraft(i) {
    const w = (getStore().winners || [])[i];
    if (!w || !await adminAsk('Remove this winner?', `${w.name} · ${w.competition}`, { yes: 'Remove' })) return;
    const k = winnerKey(w);
    stopEditing('adminWinnerForm', k);
    const store = getStore();
    const at = (store.winners || []).findIndex(x => winnerKey(x) === k);
    if (at >= 0) store.winners.splice(at, 1);
    saveStore(store);
    renderAdminWinners(); renderWinners();
    adminToast('Winner removed');
}
