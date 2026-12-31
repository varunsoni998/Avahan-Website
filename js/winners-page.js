/**
 * Winners page · renders the wall of champions from js/winners.js
 * plus any drafts the committee added on this device.
 */

const POSITION_ORDER = { 'Gold': 0, 'Winner': 0, 'Silver': 1, 'Runner-up': 1, 'Bronze': 2, 'Finalist': 3 };
const POSITION_CLASS = { 'Gold': 'gold', 'Winner': 'gold', 'Silver': 'silver', 'Runner-up': 'silver', 'Bronze': 'bronze', 'Finalist': 'finalist' };
const LEVELS = ['International', 'National', 'State', 'Zonal', 'University', 'Inter-college'];

let winLevel = 'ALL';
let winYear = 'ALL';

function allWinners() {
    // Once the committee has opened the admin area, the live list is the full list
    try { const st = getStore(); if (st.winnersImported) return (st.winners || []).map(w => ({ ...w, _draft: false })); } catch (e) {}
    const published = (typeof VCET_WINNERS !== 'undefined' ? VCET_WINNERS : []).map(w => ({ ...w, _draft: false }));
    let drafts = [];
    try { drafts = (getStore().winners || []).map(w => ({ ...w, _draft: false })); } catch (e) { drafts = []; }
    // A draft that has already been published (same name, competition and date) is not shown twice
    const key = w => [w.name, w.competition, w.date].join('|').toLowerCase();
    const seen = new Set(published.map(key));
    return published.concat(drafts.filter(d => !seen.has(key(d))));
}

function winYearOf(w) { return String(w.date || '').slice(0, 4); }

function formatWinDate(d) {
    if (!d) return '';
    const [y, m] = String(d).split('-');
    if (!m) return y;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[(+m || 1) - 1]} ${y}`;
}

function initials(name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');
}

function renderWinnerStats(list) {
    const el = document.getElementById('winStats');
    if (!el) return;
    const count = (pos) => list.filter(w => POSITION_CLASS[w.position] === pos).length;
    const top = list.filter(w => ['National', 'International', 'State'].includes(w.level)).length;
    el.classList.toggle('waiting', !list.length);
    if (!list.length) { el.innerHTML = '<img src="assets/bricks/trophy.webp" alt="" width="534" height="602">'; return; }
    el.innerHTML = `
        <div><b class="num">${list.length}</b><span>Podium finishes</span></div>
        <div><b class="num">${count('gold')}</b><span>Gold or winner</span></div>
        <div><b class="num">${count('silver') + count('bronze')}</b><span>Silver and bronze</span></div>
        <div><b class="num">${top}</b><span>State level and above</span></div>
    `;
}

function renderWinnerFilters(list) {
    const lv = document.getElementById('winLevelFilters');
    const yr = document.getElementById('winYearFilters');
    const levels = LEVELS.filter(l => list.some(w => w.level === l));
    const years = [...new Set(list.map(winYearOf).filter(Boolean))].sort((a, b) => b.localeCompare(a));
    if (lv) lv.innerHTML = ['ALL', ...levels].map(l => `<button class="${l === winLevel ? 'active' : ''}" onclick="winLevel='${l}'; renderWinners()">${l === 'ALL' ? 'All levels' : l}</button>`).join('');
    if (yr) yr.innerHTML = ['ALL', ...years].map(y => `<button class="${y === winYear ? 'active' : ''}" onclick="winYear='${y}'; renderWinners()">${y === 'ALL' ? 'All years' : y}</button>`).join('');
    const bar = document.getElementById('winToolbar');
    if (bar) bar.classList.toggle('hidden', list.length === 0);
}

function renderWinners() {
    const grid = document.getElementById('winnersGrid');
    if (!grid) return;
    const list = allWinners();
    // The home page shows only the latest few, and no section at all while there are no winners
    const latest = +grid.dataset.latest || 0;
    if (latest) {
        const sec = grid.closest('section');
        if (sec) sec.classList.toggle('hidden', !list.length);
        if (!list.length) { grid.innerHTML = ''; return; }
    }
    renderWinnerStats(list);
    renderWinnerFilters(list);

    let items = list.slice();
    if (winLevel !== 'ALL') items = items.filter(w => w.level === winLevel);
    if (winYear !== 'ALL') items = items.filter(w => winYearOf(w) === winYear);
    items.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (POSITION_ORDER[a.position] ?? 9) - (POSITION_ORDER[b.position] ?? 9));
    if (latest) { items = items.slice(0, latest); grid.classList.toggle('few', items.length < 3); }

    if (list.length === 0) {
        // Placeholders until the committee adds the first winner in Admin > Winners
        grid.innerHTML = ['#2346c8', '#d7263d', '#1f9e5a', '#6a3fb5'].map((c, i) => `
        <article class="win-card soon">
            <div class="win-top" style="--dept:${c};--dept-text:#fff"><span class="ph-photo"><i data-lucide="camera"></i>Winner’s photo</span></div>
            <div class="win-body">
                <span class="win-level">Coming soon</span>
                <h3>Champion ${i + 1}</h3>
                <p class="win-dept"><span class="dept-chip" style="background:${c};color:#fff">Department</span></p>
                <p class="win-event"><b>Sport</b> at competition</p>
            </div>
        </article>`).join('');
        refreshIcons();
        return;
    }

    if (items.length === 0) {
        grid.innerHTML = `<div class="empty"><i data-lucide="search"></i><p>No winners match this filter</p><button class="btn btn-secondary btn-sm" onclick="winLevel='ALL'; winYear='ALL'; renderWinners()">Show all winners</button></div>`;
        refreshIcons();
        return;
    }

    grid.innerHTML = items.map(w => {
        const info = DEPT_INFO[w.department] || { color: '#2346c8', text: '#ffffff', name: w.department || '' };
        const pos = POSITION_CLASS[w.position] || 'finalist';
        return `
        <article class="win-card ${pos}">
            <div class="win-top" style="--dept:${info.color};--dept-text:${info.text}">
                ${w.photo
                    ? `<img class="win-photo" src="${escapeHtml(w.photo)}" alt="${escapeHtml(w.name)}" loading="lazy">`
                    : `<span class="win-initials">${escapeHtml(initials(w.name))}</span>`}
                <span class="medal-badge ${pos}">
                    <svg viewBox="0 0 48 60" aria-hidden="true"><path d="M12 0h10l6 18H18zM36 0H26l-6 18h10z" fill="#d7263d" stroke="#16130e" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="38" r="18" stroke="#16130e" stroke-width="3"/></svg>
                    <b>${escapeHtml(w.position || '')}</b>
                </span>
                ${w._draft ? '<span class="draft-tag">Draft on this device</span>' : ''}
            </div>
            <div class="win-body">
                <span class="win-level">${escapeHtml(w.level || '')}${w.date ? ` · ${escapeHtml(formatWinDate(w.date))}` : ''}</span>
                <h3>${escapeHtml(w.name)}</h3>
                <p class="win-dept"><span class="dept-chip" style="background:${info.color};color:${info.text}">${escapeHtml(DEPT_SHORT[w.department] || w.department || '')}</span>${w.studyYear ? `<span>${escapeHtml(w.studyYear)}</span>` : ''}</p>
                ${w.members ? `<p class="win-members">${escapeHtml(w.members)}</p>` : ''}
                <p class="win-event"><b>${escapeHtml(w.sport || '')}</b>${w.competition ? ` at ${escapeHtml(w.competition)}` : ''}</p>
                ${w.note ? `<p class="win-note">${escapeHtml(w.note)}</p>` : ''}
            </div>
        </article>`;
    }).join('');

    refreshIcons();
}

document.addEventListener('DOMContentLoaded', renderWinners);
window.addEventListener('avahan:data', () => { try { renderWinners(); } catch (e) {} });
