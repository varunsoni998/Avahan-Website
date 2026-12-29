/**
 * AVAHAN Sports Committee - Main Client Logic
 */

let currentNewsCategory = 'ALL';
let currentNewsSearch = '';

// Trivia State
let currentTriviaIndex = 0;
let triviaScore = 0;
let triviaStreak = 0;
let triviaAnswered = false;

document.addEventListener('DOMContentLoaded', () => {
    initializeStore();
    renderTicker();
    renderJerseys();
    renderSportsTape();
    renderLeaderboard();
    renderNews();
    renderTournaments();
    renderTriviaQuestion();
    renderGallery();
    renderSiteLinks();
    setupEventListeners();
    lucide.createIcons();
});

// Live updates from the committee: redraw what changed without reloading the page
window.addEventListener('avahan:data', () => {
    try {
        renderTicker();
        renderSportsTape();
        renderLeaderboard();
        renderNews();
        renderTournaments();
        renderGallery();
        renderSiteLinks();
        if (typeof refreshIcons === 'function') refreshIcons(); else lucide.createIcons();
    } catch (e) { console.warn(e); }
});

// Strip emoji from stored text so older saved notices render cleanly
function plainText(str) {
    return String(str || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/!+/g, '').replace(/\s{2,}/g, ' ').trim();
}

function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const CATEGORY_CLASS = {
    'Mega Event': 'fest',
    'Tournament Alert': 'tournament',
    'College Victory': 'result',
    'Trial Notice': 'trial'
};

const CATEGORY_LABEL = {
    'Mega Event': 'Fest',
    'Tournament Alert': 'Tournament',
    'College Victory': 'Result',
    'Trial Notice': 'Trial notice'
};

// Refresh Lucide icons whenever DOM elements change
function refreshIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

// =========================================================================
// 1. LIVE TICKER
// =========================================================================
function renderTicker() {
    const store = getStore();
    const track = document.getElementById('tickerTrack');
    if (!track) return;

    if (!store.ticker || store.ticker.length === 0) {
        track.innerHTML = '<span class="tick">Match schedules will be posted here</span>';
        return;
    }

    const items = store.ticker.map(plainText).filter(Boolean);
    let i = 0;
    const show = () => {
        track.innerHTML = `<span class="tick">${escapeHtml(items[i % items.length])}</span>`;
        i += 1;
    };
    show();
    clearInterval(window.__tickerTimer);
    if (items.length > 1) window.__tickerTimer = setInterval(show, 5000);
}

// =========================================================================
// 1b. DEPARTMENT JERSEYS, SPORTS TAPE AND STANDINGS
// =========================================================================
// Brick jerseys (assets/jerseys/). To change one, replace the file and keep the same name.
const JERSEY_FILES = { EXTC: 'extc', VLSI: 'vlsi', CIVIL: 'civil', MECHANICAL: 'mech', IT: 'it', AIDS: 'aids', 'CSE-DS': 'cse-ds', COMPS: 'comps', ASH: 'ash' };
function jerseyArt(code, small) {
    const f = JERSEY_FILES[code];
    if (!f) return jerseySVG(code, small ? 34 : undefined);   // a department without a picture gets the drawn jersey
    return small
        ? `<img src="assets/jerseys/${f}-small.webp" alt="" width="34" height="36">`
        : `<img src="assets/jerseys/${f}.webp" alt="" width="420" height="520">`;
}

function jerseySVG(code, size) {
    const info = DEPT_INFO[code] || { color: '#2346c8', text: '#ffffff' };
    const label = DEPT_SHORT[code] || code;
    const fs = label.length > 5 ? 13 : label.length > 4 ? 15 : 18;
    return `<svg viewBox="0 0 120 128" ${size ? `width="${size}" height="${size}"` : ''} aria-hidden="true">
        <path d="M40 6 L18 14 L3 36 L18 50 L28 43 L28 122 L92 122 L92 43 L102 50 L117 36 L102 14 L80 6 C77 16 70 22 60 22 C50 22 43 16 40 6 Z"
              fill="${info.color}" stroke="#16130e" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M40 6 C43 16 50 22 60 22 C70 22 77 16 80 6" fill="none" stroke="${info.text}" stroke-width="4" stroke-opacity="0.9"/>
        <path d="M7 31 L20 44 M113 31 L100 44" stroke="${info.text}" stroke-width="4" stroke-opacity="0.85"/>
        <text x="60" y="${size ? 62 : 52}" text-anchor="middle" font-family="Barlow, sans-serif" font-weight="700" font-size="${size ? 0 : fs}" fill="${info.text}">${size ? '' : label}</text>
        <text x="60" y="${size ? 92 : 98}" text-anchor="middle" font-family="Graduate, serif" font-size="${size ? 40 : 34}" fill="${info.text}">27</text>
    </svg>`;
}

function renderJerseys() {
    const el = document.getElementById('deptJerseys');
    if (!el) return;
    el.innerHTML = AVAHAN_DEPARTMENTS.map(code => `
        <a class="jersey" href="intra.html" title="${escapeHtml(DEPT_INFO[code] ? DEPT_INFO[code].name : code)}">
            ${jerseyArt(code)}
            <b>${escapeHtml(DEPT_SHORT[code] || code)}</b>
            <span>${escapeHtml(DEPT_INFO[code] ? DEPT_INFO[code].name : '')}</span>
        </a>
    `).join('');
}

function renderSportsTape() {
    const el = document.getElementById('sportsTape');
    if (!el) return;
    const store = getStore();
    const sports = [...new Set((store.tournaments || []).map(t => t.sport))];
    const run = sports.map(s => `<span>${escapeHtml(s)}</span>`).join('');
    el.innerHTML = run + run;
}

let currentBoardYear = null;   // set to the current edition on first render

function boardEditionsWithData(board) {
    return (board.editions || []).filter(y => {
        const rows = board.points[y] || {};
        return Object.values(rows).some(r => (r.points || 0) + (r.gold || 0) + (r.silver || 0) + (r.bronze || 0) > 0);
    });
}

function boardTotals(board, year) {
    const years = year === 'ALL' ? boardEditionsWithData(board) : [year];
    return AVAHAN_DEPARTMENTS.map(code => {
        const t = { code, points: 0, gold: 0, silver: 0, bronze: 0 };
        years.forEach(y => {
            const r = (board.points[y] || {})[code];
            if (!r) return;
            t.points += +r.points || 0; t.gold += +r.gold || 0; t.silver += +r.silver || 0; t.bronze += +r.bronze || 0;
        });
        return t;
    }).sort((a, b) => b.points - a.points || b.gold - a.gold || b.silver - a.silver || a.code.localeCompare(b.code));
}

function renderLeaderboard() {
    const listEl = document.getElementById('leaderboard');
    const sideEl = document.getElementById('boardSide');
    const tabsEl = document.getElementById('boardYearFilters');
    if (!listEl) return;
    const store = getStore();
    const board = store.leaderboard;
    // Two tabs: last year's edition and this year's edition (newest first in the list)
    const editions = (board.editions || []).slice().sort((a, b) => b.localeCompare(a));
    const current = editions[0] || '2027';
    const last = editions[1] || String(+current - 1);
    const tabs = [last, current];
    if (!tabs.includes(currentBoardYear)) currentBoardYear = current;

    if (tabsEl) {
        tabsEl.innerHTML = tabs.map(y => `<button class="${y === currentBoardYear ? 'active' : ''}" onclick="currentBoardYear='${y}'; renderLeaderboard()">${y === current ? y + ' · now' : y}</button>`).join('');
    }

    const rows = boardTotals(board, currentBoardYear);
    const max = Math.max(1, ...rows.map(r => r.points));
    const empty = rows.every(r => r.points === 0 && r.gold === 0);
    let rank = 0, prev = null;

    listEl.innerHTML = `
        <div class="board-row board-head">
            <span>#</span><span>Department</span><span class="medals-h">Medals</span><span class="pts-h">Points</span>
        </div>
        ${rows.map((r, i) => {
            if (prev === null || r.points !== prev) rank = i + 1;
            prev = r.points;
            const info = DEPT_INFO[r.code] || {};
            const top = !empty && rank <= 3;
            return `
            <div class="board-row ${top ? 'top top-' + rank : ''}" style="--dept:${info.color}">
                <span class="rank">${empty ? '–' : rank}</span>
                <span class="dept">
                    <span class="mini-jersey">${jerseyArt(r.code, true)}</span>
                    <span><b>${escapeHtml(DEPT_SHORT[r.code] || r.code)}</b><small>${escapeHtml(info.name || '')}</small></span>
                </span>
                <span class="medals">
                    <i class="medal g" title="Gold">${r.gold}</i><i class="medal s" title="Silver">${r.silver}</i><i class="medal b" title="Bronze">${r.bronze}</i>
                </span>
                <span class="pts">
                    <b class="num">${r.points}</b>
                    <span class="bar"><span style="width:${empty ? 0 : Math.round(r.points / max * 100)}%"></span></span>
                </span>
            </div>`;
        }).join('')}
    `;

    if (sideEl) {
        if (empty) {
            sideEl.innerHTML = `
                <div class="leader-card waiting">
                    <span class="kick">AVAHAN ${currentBoardYear}</span>
                    ${currentBoardYear === current ? '<img class="zero-art" src="assets/everyone-starts-on-zero.webp" alt="Everyone starts on zero" width="1000" height="724">' : '<h3>Results coming soon</h3>'}
                    <p>${currentBoardYear === current
                        ? 'Matches start on 14 January. Every win earns your department points, and this table updates live as results come in.'
                        : 'The committee has not entered the ' + currentBoardYear + ' results yet. Check back soon.'}</p>
                    <a href="intra.html" class="btn btn-yellow">Register your squad</a>
                </div>`;
        } else {
            const lead = rows[0];
            const info = DEPT_INFO[lead.code] || {};
            sideEl.innerHTML = `
                <div class="leader-card" style="--dept:${info.color};--dept-text:${info.text}">
                    <span class="kick">${currentBoardYear === current ? 'Leading AVAHAN ' + currentBoardYear : 'AVAHAN ' + currentBoardYear + ' champions'}</span>
                    <div class="leader-jersey">${jerseyArt(lead.code)}</div>
                    <h3>${escapeHtml(info.name || lead.code)}</h3>
                    <p><b class="num">${lead.points}</b> points · <b class="num">${lead.gold}</b> gold</p>
                    ${rows[1] ? `<p class="gap">${lead.points - rows[1].points} points clear of ${escapeHtml(DEPT_SHORT[rows[1].code] || rows[1].code)}</p>` : ''}
                </div>`;
        }
    }
}

// =========================================================================
// 2. DAILY SPORTS NEWS & COLLEGE UPDATES
// =========================================================================
function renderNews() {
    const store = getStore();
    const container = document.getElementById('newsGrid');
    if (!container) return;

    let newsItems = store.news || [];

    // Filter by category
    if (currentNewsCategory !== 'ALL') {
        newsItems = newsItems.filter(item => item.category === currentNewsCategory);
    }

    // Filter by search query
    if (currentNewsSearch.trim()) {
        const query = currentNewsSearch.trim().toLowerCase();
        newsItems = newsItems.filter(item => 
            [item.title, item.summary, item.content, item.author, CATEGORY_LABEL[item.category] || item.category]
                .some(x => String(x || '').toLowerCase().includes(query))
        );
    }

    if (newsItems.length === 0) {
        container.innerHTML = `
            <div class="empty">
                <i data-lucide="newspaper"></i>
                <p>No bulletins match this filter</p>
                <button onclick="resetNewsFilter()" class="btn btn-secondary btn-sm">Show all bulletins</button>
            </div>
        `;
        refreshIcons();
        return;
    }

    container.innerHTML = newsItems.map((item, i) => `
        <article class="card news-card ${i === 0 && currentNewsCategory === 'ALL' && !currentNewsSearch.trim() ? 'lead' : ''} ${i > 0 && i === newsItems.length - 1 && currentNewsCategory === 'ALL' && !currentNewsSearch.trim() && (newsItems.length + 1) % 3 === 2 ? 'fill' : ''}" onclick="openArticleModal('${item.id}')">
            <div class="news-media">
                <img src="${newsArt(item.image, item.title, item.summary)}" alt="" loading="lazy"
                     onerror="this.onerror=null; this.src=artForSport('${escapeHtml(item.title).replace(/'/g, '')}')">
            </div>
            <div class="news-body">
                <div class="meta-line">
                    <span class="cat ${CATEGORY_CLASS[item.category] || ''}">${CATEGORY_LABEL[item.category] || escapeHtml(item.category)}</span>
                    <span class="sep"></span>
                    <span class="num">${formatDate(item.date)}</span>
                </div>
                <h3>${escapeHtml(plainText(item.title))}</h3>
                <p>${escapeHtml(item.summary)}</p>
                <div class="news-foot">
                    <span>${escapeHtml(item.author || 'Sports committee')}</span>
                    <span class="link">Read <i data-lucide="arrow-right"></i></span>
                </div>
            </div>
        </article>
    `).join('');

    refreshIcons();
}

function resetNewsFilter() {
    currentNewsCategory = 'ALL';
    currentNewsSearch = '';
    const searchInput = document.getElementById('newsSearchInput');
    if (searchInput) searchInput.value = '';
    
    document.querySelectorAll('#newsCategoryFilters .filter-pill').forEach(btn => {
        if (btn.dataset.category === 'ALL') {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    renderNews();
}

function openArticleModal(newsId) {
    const store = getStore();
    const item = store.news.find(n => n.id === newsId);
    if (!item) return;

    const modal = document.getElementById('articleModal');
    const content = document.getElementById('articleModalContent');
    if (!modal || !content) return;

    content.innerHTML = `
        <div class="article-media">
            <img src="${newsArt(item.image, item.title, item.summary)}" alt="">
        </div>
        <div class="meta-line">
            <span class="cat ${CATEGORY_CLASS[item.category] || ''}">${CATEGORY_LABEL[item.category] || escapeHtml(item.category)}</span>
            <span class="sep"></span>
            <span class="num">${formatDate(item.date)}</span>
            <span class="sep"></span>
            <span>${escapeHtml(item.author || 'Sports committee')}</span>
        </div>
        <h2>${escapeHtml(plainText(item.title))}</h2>
        <p class="body">${escapeHtml(item.content || item.summary)}</p>
        <div class="actions">
            <button onclick="likeArticle('${item.id}')" class="btn btn-ghost btn-sm">
                <i data-lucide="heart"></i>
                <span id="likeCount-${item.id}" class="num">${cheersText(item)}</span>
            </button>
            <button onclick="shareArticle(${JSON.stringify(plainText(item.title)).replace(/"/g, '&quot;')})" class="btn btn-ghost btn-sm">
                <i data-lucide="share-2"></i>
                Share
            </button>
        </div>
    `;

    modal.classList.remove('hidden');
    refreshIcons();
}

function closeArticleModal() {
    const modal = document.getElementById('articleModal');
    if (modal) modal.classList.add('hidden');
}

function cheersText(item) {
    let mine = [];
    try { mine = JSON.parse(localStorage.getItem('avahan_cheers') || '[]'); } catch (e) {}
    const n = (+item.likes || 0) + (mine.includes(item.id) ? 1 : 0);
    return n === 0 ? 'Cheer' : `${n} ${n === 1 ? 'cheer' : 'cheers'}`;
}

function likeArticle(newsId) {
    const store = getStore();
    const item = store.news.find(n => n.id === newsId);
    if (!item) return;

    // One cheer per person; pressing again takes it back
    let mine = [];
    try { mine = JSON.parse(localStorage.getItem('avahan_cheers') || '[]'); } catch (e) {}
    const had = mine.includes(newsId);
    try { localStorage.setItem('avahan_cheers', JSON.stringify(had ? mine.filter(x => x !== newsId) : mine.concat(newsId))); } catch (e) {}

    const span = document.getElementById(`likeCount-${newsId}`);
    if (span) {
        span.textContent = cheersText(item);
        span.closest('button').classList.toggle('cheered', !had);
    }
}

/* Small message at the bottom of the screen */
function siteToast(msg) { if (typeof adminToast === 'function') adminToast(msg); }

function shareArticle(title) {
    if (navigator.share) {
        navigator.share({
            title: title,
            text: `${title} · AVAHAN 2027`,
            url: location.origin + location.pathname + '#news'
        }).catch(() => {});
    } else {
        const url = location.origin + location.pathname + '#news';
        const copied = navigator.clipboard ? navigator.clipboard.writeText(`${title} · AVAHAN 2027: ${url}`) : Promise.reject();
        copied.then(() => siteToast('Link copied'), () => siteToast('Copy this link: ' + url));
    }
}

// =========================================================================
// 3. REGISTRATIONS & TOURNAMENTS
// =========================================================================
// Registration is split into VCET departments (intra), other colleges (inter) and faculty
const REG_GROUPS = {
    intra: { name: 'VCET departments', squads: 'VCET squads', site: 'Intra' },
    inter: { name: 'other colleges', squads: 'Visiting squads', site: 'Inter' },
    faculty: { name: 'faculty', squads: 'Faculty', site: 'Faculty' }
};
let regMode = REG_GROUPS[document.body.dataset.regMode] ? document.body.dataset.regMode : 'intra';   // intra.html, inter.html or faculty.html
function sportOpenFor(t, mode) { return mode === 'faculty' ? t.faculty === true : t[mode] !== false; }

function renderTournaments() {
    const store = getStore();
    const grid = document.getElementById('tournamentsGrid');
    if (!grid) return;

    const all = store.tournaments || [];
    const tournaments = all.filter(t => sportOpenFor(t, regMode));
    const note = document.getElementById('regModeNote');
    if (note) note.innerHTML = regMode === 'faculty'
        ? `<i data-lucide="info"></i><span>One form per entry. For doubles and box cricket, one person fills in the form for the whole team.</span>`
        : regMode === 'intra'
        ? `<i data-lucide="info"></i><span>Each department can enter up to <b>${DEPT_TEAM_LIMIT.default} teams</b> per sport (<b>ASH ${DEPT_TEAM_LIMIT.ASH}</b>). When a department is full, it disappears from that sport's form.</span>`
        : `<i data-lucide="info"></i><span>Teams from other colleges: every player needs their college ID card and a government ID on match day. The payment scanner and the WhatsApp group are below the sports.</span>`;

    if (!tournaments.length) {
        grid.innerHTML = `<p class="reg-empty">No sports are open to ${REG_GROUPS[regMode].name} yet.</p>`;
        refreshIcons();
        return;
    }

    grid.innerHTML = tournaments.map(tourn => {
        const open = tourn.status === 'OPEN';
        const hasForm = !!formLinkFor(tourn, regMode);
        const heads = (tourn.heads || '').split('|').map(h => h.trim()).filter(Boolean);
        return `
        <article class="card tourn-card clickable" role="button" tabindex="0" aria-label="${escapeHtml(tourn.name)}: rules, prizes and details"
            onclick="openEventModal('${tourn.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openEventModal('${tourn.id}')}">
            <div class="tourn-art">
                <img src="${resolveArt(tourn.banner, tourn.sport)}" alt="" loading="lazy">
                <span class="status ${open ? '' : 'closed'}">${open ? 'Open' : 'Closed'}</span>
            </div>
            <div class="tourn-body">
                <div>
                    <span class="sport">${escapeHtml(tourn.sport)}</span>
                    <h3>${escapeHtml(tourn.name)}</h3>
                </div>
                <ul class="facts">
                    <li><i data-lucide="users"></i><span>${escapeHtml(sizeText(tourn, regMode))}</span></li>
                    <li><i data-lucide="map-pin"></i><span>${escapeHtml(tourn.venue || 'VCET ground')}</span></li>
                    <li><i data-lucide="indian-rupee"></i><span>${escapeHtml(cap(feeText(tourn, regMode)) || 'Entry fee to be announced')}</span></li>
                </ul>
                ${heads.length ? `<div class="heads"><b>Event heads</b>${heads.map(escapeHtml).join('<br>')}</div>` : ''}
                <span class="tourn-more"><i data-lucide="book-open"></i>${regMode === 'inter' ? 'Rules, prizes' : 'Rules'} &amp; details</span>
                <button onclick="event.stopPropagation(); openRegistrationModal('${tourn.id}', '${regMode}')" class="btn btn-block" ${open && hasForm ? '' : 'disabled'}>
                    ${!open ? 'Registration closed' : hasForm ? (regMode === 'faculty' ? 'Register' : 'Register squad') : 'Form opens soon'}
                </button>
            </div>
        </article>`;
    }).join('');

    refreshIcons();
}

/* A sport's own form for a group. HYROX has one form for VCET and other colleges together. */
function sportForm(t, mode) { return (t && t.forms && (t.forms[mode] || (mode !== 'faculty' && t.forms.shared))) || null; }

// Registrations go through the committee's Google Form (links live in js/forms.js)
function formLinkFor(tourn, mode) {
    mode = REG_GROUPS[mode] ? mode : 'intra';
    // Each sport has its own form for each group
    const form = sportForm(tourn, mode);
    if (form && form.url) return { url: form.url, shared: false };
    if (mode === 'faculty') return null;   // never send faculty to a student form
    // Older single form per sport
    if (tourn && tourn.form && tourn.form.url) return { url: tourn.form.url, shared: false };
    const cfg = (typeof REGISTRATION_FORMS !== 'undefined') ? REGISTRATION_FORMS : {};
    const own = cfg.sports && tourn ? (cfg.sports[tourn.id] || '').trim() : '';
    if (own) return { url: own, shared: false };
    const all = (cfg.all || '').trim();
    return all ? { url: all, shared: true } : null;
}

function buildFormUrls(link, tourn) {
    let open = link.url;
    const cfg = (typeof REGISTRATION_FORMS !== 'undefined') ? REGISTRATION_FORMS : {};
    // Pre-select the sport on the shared form, when the committee has set that up
    if (link.shared && cfg.sportQuestionId && tourn) {
        open += (open.includes('?') ? '&' : '?') + 'usp=pp_url&' + encodeURIComponent(cfg.sportQuestionId.trim()) + '=' + encodeURIComponent(tourn.sport);
    }
    // Full docs.google.com links can be shown inside the site; short forms.gle links can't
    const canEmbed = /docs\.google\.com\/forms\//.test(open) && /\/viewform/.test(open);
    const embed = canEmbed ? open + (open.includes('?') ? '&' : '?') + 'embedded=true' : null;
    return { open, embed };
}

function openRegistrationModal(tournamentId, mode) {
    mode = mode || regMode;
    const store = getStore();
    const tourn = (store.tournaments || []).find(t => t.id === tournamentId);
    if (tourn && tourn.status !== 'OPEN') { openEventModal(tournamentId); return; }
    const link = formLinkFor(tourn, mode);
    if (!link) { if (tourn) openEventModal(tournamentId); return; }
    const urls = buildFormUrls(link, tourn);

    if (!urls.embed) { window.open(urls.open, '_blank', 'noopener'); return; }

    const modal = document.getElementById('gformModal');
    let frame = document.getElementById('gformFrame');
    if (!modal || !frame) { window.open(urls.open, '_blank', 'noopener'); return; }

    document.getElementById('gformTag').textContent = tourn ? `${tourn.sport} · ${tourn.forms && tourn.forms.shared && mode !== 'faculty' ? 'VCET and other colleges' : REG_GROUPS[mode].name}` : 'Squad registration';
    document.getElementById('gformTitle').textContent = tourn ? tourn.name : 'Register your squad';
    document.getElementById('gformOpen').href = urls.open;
    const wa = document.getElementById('gformWa'), group = groupLinkFor(tourn, mode);
    if (wa) { wa.classList.toggle('hidden', !group); if (group) wa.href = group; }
    modal.classList.remove('loaded');
    frame.onload = () => modal.classList.add('loaded');
    if (frame.getAttribute('src') !== urls.embed) {
        // a fresh frame for each form, so the phone's Back button closes the form instead of stepping through old ones
        const fresh = frame.cloneNode(false);
        fresh.onload = frame.onload; fresh.setAttribute('src', urls.embed);
        frame.replaceWith(fresh); frame = fresh;
    }
    else modal.classList.add('loaded');

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    refreshIcons();
}

// Event details: rules, prizes and info for one sport (opens when a registration card is clicked)
function eventRulesFor(tourn) {
    const sp = (tourn.sport || '').toLowerCase();
    return (typeof RULEBOOK !== 'undefined' ? RULEBOOK.sports : []).filter(r => new RegExp('\\b' + r.match.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(sp));
}
/* Entry fees for one sport. VCET departments and faculty share one list; other colleges have their own. */
function eventFeesFor(tourn, mode) {
    if (typeof RULEBOOK === 'undefined') return [];
    const sp = (tourn.sport || '').toLowerCase();
    return (mode === 'inter' ? RULEBOOK.fees : RULEBOOK.intraFees).filter(f => sp.startsWith(f.sport) && !(mode === 'faculty' && /departmental|team of/i.test(f.event)));
}
/* Department teams are for students, so faculty chess is singles only */
function sizeText(t, mode) { return mode === 'faculty' && /chess/i.test(t.sport) ? 'Singles' : t.teamSize || 'Open squad'; }
const cap = x => String(x || '').charAt(0).toUpperCase() + String(x || '').slice(1);
function feeText(tourn, mode) {
    if (mode === 'inter' && tourn.interFee) return tourn.interFee;
    const fees = eventFeesFor(tourn, mode), one = [...new Set(fees.map(f => f.fee))];
    if (one.length <= 1) return one[0] || '';
    // "Carrom singles" is just "singles" on the carrom card
    return fees.map(f => (f.event.toLowerCase().replace(f.sport, '').trim() || 'singles') + ' ' + f.fee).join(', ');
}

function openEventModal(tournamentId) {
    const tourn = (getStore().tournaments || []).find(t => t.id === tournamentId);
    const modal = document.getElementById('eventModal');
    if (!tourn || !modal) return;
    const mode = regMode;
    const open = tourn.status === 'OPEN';
    const hasForm = !!formLinkFor(tourn, mode);
    const fees = eventFeesFor(tourn, 'inter').filter(f => f.prize);
    const sportRules = eventRulesFor(tourn);
    const heads = (tourn.heads || '').split('|').map(h => h.trim()).filter(Boolean);
    const prize = tourn.prize || (fees.length ? [...new Set(fees.map(f => f.prize))].length === 1 ? fees[0].prize + (fees.length > 1 ? ' in each category' : '') : fees.map(f => `${f.event}: ${f.prize}`).join(' · ') : '');
    const fact = (icon, label, value) => value ? `<div class="ev-fact"><i data-lucide="${icon}"></i><div><span>${label}</span><b>${escapeHtml(value)}</b></div></div>` : '';
    const telOf = h => { const m = h.match(/\+?[\d\s]{10,}/); return m ? m[0].replace(/\s/g, '') : ''; };

    document.getElementById('eventModalBody').innerHTML = `
        <div class="ev-hero">
            <img src="${resolveArt(tourn.banner, tourn.sport)}" alt="">
            <span class="ev-status ${open ? '' : 'closed'}">${open ? 'Entries open' : 'Entries closed'}</span>
        </div>
        <span class="kicker">${escapeHtml(tourn.sport)}${tourn.tag ? ' · ' + escapeHtml(tourn.tag) : ''}</span>
        <h3 class="title" id="eventModalTitle">${escapeHtml(tourn.name)}</h3>
        ${sportRules[0] ? `<p class="lede">${escapeHtml(sportRules[0].tagline)}</p>` : ''}

        <div class="ev-prize">
            <i data-lucide="${mode === 'inter' ? 'trophy' : 'medal'}"></i>
            <div><span>${mode === 'inter' ? 'Prize pool' : 'Prize'}</span><b>${escapeHtml(mode === 'inter' ? prize || 'To be announced soon' : 'Medals')}</b></div>
        </div>

        <div class="ev-facts">
            ${fact('users', 'Team', sizeText(tourn, mode))}
            ${fact('map-pin', 'Venue', tourn.venue || 'VCET ground')}
            ${fact('calendar', 'Event days', '14–17 January 2027')}
            ${fact('indian-rupee', 'Entry fee', feeText(tourn, mode) || 'To be announced')}
        </div>

        <h4 class="ev-h">Rules for this event</h4>
        ${sportRules.length ? sportRules.map(r => `
            <div class="ev-rules">
                ${sportRules.length > 1 ? `<b class="ev-sub">${escapeHtml(r.sport)}</b>` : ''}
                <div class="rb-tags">${r.tags.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>
                <ol class="rb-list">${[...(mode === 'inter' && r.interRules || []), ...r.rules].map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ol>
            </div>`).join('') : ''}
        ${tourn.rules ? `<p class="ev-note"><i data-lucide="info"></i><span>${escapeHtml(tourn.rules)}</span></p>` : ''}
        ${!sportRules.length && !tourn.rules ? `<p class="ev-note"><i data-lucide="info"></i><span>Detailed rules for this event are in the full rulebook PDF.</span></p>` : ''}

        <details class="ev-common">
            <summary>Common rules for every sport (${(typeof RULEBOOK !== 'undefined' ? RULEBOOK.common.length : 0)})</summary>
            <ol class="rb-list">${(typeof RULEBOOK !== 'undefined' ? RULEBOOK.common : []).map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ol>
        </details>

        ${heads.length ? `<h4 class="ev-h">Event heads</h4>
        <div class="ev-heads">${heads.map(h => { const tel = telOf(h); const name = h.replace(/\(.*?\)/, '').trim();
            return tel ? `<a href="tel:${tel}"><i data-lucide="phone"></i><span><b>${escapeHtml(name)}</b>${escapeHtml(h.slice(name.length).replace(/[()]/g, '').trim())}</span></a>`
                       : `<span><i data-lucide="user"></i><b>${escapeHtml(h)}</b></span>`; }).join('')}</div>` : ''}

        <div class="modal-actions" style="margin-top:24px">
            <a href="assets/AVAHAN_2027_Rulebook.pdf" download class="btn btn-secondary grow"><i data-lucide="download"></i>Full rulebook</a>
            ${groupLinkFor(tourn, mode) ? `<a href="${escapeHtml(groupLinkFor(tourn, mode))}" target="_blank" rel="noopener" class="btn btn-secondary grow"><i data-lucide="message-circle"></i>WhatsApp group</a>` : ''}
            <button class="btn btn-primary grow" ${open && hasForm ? '' : 'disabled'}
                onclick="closeEventModal(); openRegistrationModal('${tourn.id}', '${mode}')">${!open ? 'Registration closed' : hasForm ? (mode === 'faculty' ? 'Register' : 'Register squad') : 'Form opens soon'}</button>
        </div>`;
    modal.classList.remove('hidden');
    modal.scrollTop = 0; modal.querySelector('.modal-panel').scrollTop = 0;
    document.body.style.overflow = 'hidden';
    refreshIcons();
}
function closeEventModal() {
    const modal = document.getElementById('eventModal');
    if (modal) modal.classList.add('hidden');
    document.body.style.overflow = '';
}

function closeRegistrationModal() {
    const modal = document.getElementById('gformModal');
    if (modal) modal.classList.add('hidden');
    document.body.style.overflow = '';
}

// =========================================================================
// 4. SPORTS TRIVIA ZONE
// =========================================================================
function renderTriviaQuestion() {
    const store = getStore();
    const questions = store.trivia || [];
    const card = document.querySelector('.trivia');
    if (card) card.closest('section').classList.toggle('hidden', questions.length === 0);
    if (questions.length === 0) return;

    if (currentTriviaIndex >= questions.length) {
        currentTriviaIndex = 0; // Loop or shuffle
    }

    const q = questions[currentTriviaIndex];
    triviaAnswered = false;

    // Badges & Counters
    const sportBadge = document.getElementById('triviaSportBadge');
    const counter = document.getElementById('triviaCounter');
    const questionText = document.getElementById('triviaQuestionText');
    const optionsGrid = document.getElementById('triviaOptionsGrid');
    const explanationBox = document.getElementById('triviaExplanationBox');

    if (sportBadge) sportBadge.textContent = q.sport || 'Sports Trivia';
    if (counter) counter.textContent = `Question ${currentTriviaIndex + 1} of ${questions.length}`;
    if (questionText) questionText.textContent = q.question;
    if (explanationBox) explanationBox.classList.add('hidden');

    // Render Options
    if (optionsGrid) {
        optionsGrid.innerHTML = q.options.map((opt, idx) => `
            <button onclick="handleTriviaAnswer(${idx})" id="triviaOpt-${idx}" class="trivia-opt-btn">
                <span class="key">${String.fromCharCode(65 + idx)}</span>
                <span>${escapeHtml(opt)}</span>
                <span class="mark"></span>
            </button>
        `).join('');
    }

    refreshIcons();
}

function handleTriviaAnswer(selectedIdx) {
    if (triviaAnswered) return;
    triviaAnswered = true;

    const store = getStore();
    const q = (store.trivia || [])[currentTriviaIndex];
    if (!q) { renderTriviaQuestion(); return; }
    const isCorrect = (selectedIdx === q.answer);

    const explanationBox = document.getElementById('triviaExplanationBox');
    const resultTitle = document.getElementById('triviaResultTitle');
    const explanationText = document.getElementById('triviaExplanationText');
    const streakEl = document.getElementById('streakCount');
    const scoreEl = document.getElementById('scoreCount');

    // Highlight options
    q.options.forEach((_, idx) => {
        const btn = document.getElementById(`triviaOpt-${idx}`);
        if (!btn) return;
        btn.disabled = true;

        const mark = btn.querySelector('.mark');
        if (idx === q.answer) {
            btn.classList.add('correct');
            if (mark) mark.innerHTML = '<i data-lucide="check"></i>';
        } else if (idx === selectedIdx && !isCorrect) {
            btn.classList.add('wrong');
            if (mark) mark.innerHTML = '<i data-lucide="x"></i>';
        }
    });

    if (isCorrect) {
        triviaStreak += 1;
        triviaScore += 10;

        if (resultTitle) {
            resultTitle.className = 'result ok';
            resultTitle.textContent = 'Correct, +10 points';
        }
    } else {
        triviaStreak = 0;
        if (resultTitle) {
            resultTitle.className = 'result no';
            resultTitle.textContent = `Not quite. The answer is ${q.options[q.answer]}`;
        }
    }

    if (streakEl) streakEl.textContent = triviaStreak;
    if (scoreEl) scoreEl.textContent = triviaScore;
    if (explanationText) explanationText.textContent = q.explanation || '';
    if (explanationBox) explanationBox.classList.remove('hidden');

    refreshIcons();
}

// Next question button
const triviaNextBtn = document.getElementById('triviaNextBtn');
if (triviaNextBtn) {
    triviaNextBtn.addEventListener('click', () => {
        const store = getStore();
        currentTriviaIndex = (currentTriviaIndex + 1) % Math.max(1, (store.trivia || []).length);
        renderTriviaQuestion();
    });
}

// Reset quiz button
const triviaResetBtn = document.getElementById('triviaResetBtn');
if (triviaResetBtn) {
    triviaResetBtn.addEventListener('click', () => {
        currentTriviaIndex = 0;
        triviaScore = 0;
        triviaStreak = 0;
        const streakEl = document.getElementById('streakCount');
        const scoreEl = document.getElementById('scoreCount');
        if (streakEl) streakEl.textContent = '0';
        if (scoreEl) scoreEl.textContent = '0';
        renderTriviaQuestion();
    });
}

// =========================================================================
// 5. GLIMPSES OF PAST YEARS (GALLERY)
// =========================================================================
function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    if (!grid) return;
    const list = (getStore().gallery || []).filter(g => g.type === 'video').sort((a, b) => String(b.year).localeCompare(String(a.year)));
    // The newest video that can be played gets the big tile
    const lead = list.find(hasVideo);
    const items = lead ? [lead, ...list.filter(g => g !== lead)] : list;
    grid.closest('section').classList.toggle('hidden', items.length === 0);

    // On the 4-column desktop grid, stretch the last tile so the final row has no hole
    const smalls = items.length - 1;
    const rem = smalls > 4 ? (smalls - 4) % 4 : 0;
    const lastFill = rem ? `fill-${5 - rem}` : '';

    grid.innerHTML = items.map((item, i) => {
        const cls = `tile ${i === 0 ? 'feature' : ''} ${i && i === items.length - 1 ? lastFill : ''}`;
        const info = `<div class="tile-info">
                <div class="meta-line"><span class="num">${escapeHtml(item.year)}</span></div>
                <h4>${escapeHtml(item.title)}</h4>
                <p>${escapeHtml(item.caption || '')}</p>
            </div>`;
        return hasVideo(item)
            ? `<button onclick="openMediaModal('${item.id}')" class="${cls}" aria-label="Watch ${escapeHtml(item.title)}">
                <img src="${escapeHtml(item.thumb || 'assets/sports/stadium.webp')}" alt="" loading="lazy" onerror="this.onerror=null; this.src='assets/sports/stadium.webp'">
                <span class="play"><i data-lucide="play"></i></span>${info}
            </button>`
            : `<div class="${cls} soon"><img src="assets/sports/stadium.webp" alt="" loading="lazy"><span class="soon-tag">Video coming soon</span>${info}</div>`;
    }).join('');
    refreshIcons();
}

function hasVideo(g) { return !!youTubeId(g.videoDirectUrl || g.videoEmbedUrl); }

// =========================================================================
// 5b. PAYMENT SCANNER, WHATSAPP GROUPS AND PHOTOS (Admin > Payment & links)
// =========================================================================
function safeLink(url) { return /^https:\/\/[^\s"'<>]+$/i.test(String(url || '').trim()) ? String(url).trim() : ''; }

/* A sport's own group if it has one, otherwise the group for that side */
function groupLinkFor(tourn, mode) {
    const site = getStore().site || {};
    if (mode === 'faculty') return safeLink(site.waFaculty);   // a sport's own group is for students
    return safeLink(tourn && tourn.wa) || safeLink(mode === 'inter' ? site.waInter : site.waIntra);
}

/* Pictures saved as "cloud:…" are filled in a moment after the page is drawn */
function photoTag(ref, alt, cls) {
    if (!ref) return '';
    return `<img ${String(ref).startsWith('cloud:') ? `data-photo="${escapeHtml(ref)}" hidden` : `src="${escapeHtml(ref)}" onerror="this.remove()"`} alt="${escapeHtml(alt || '')}" class="${cls || ''}">`;
}
function fillPhotos(root) {
    (root || document).querySelectorAll('img[data-photo]').forEach(img => {
        const ref = img.dataset.photo; img.removeAttribute('data-photo');
        cloudPhoto(ref).then(src => { if (src) { img.src = src; img.hidden = false; } else img.remove(); });
    });
}

function renderSiteLinks() {
    const store = getStore(), site = store.site || {};
    const community = safeLink(site.waCommunity);
    document.querySelectorAll('[data-wa-community]').forEach(a => {
        (a.closest('.contact-list li') || a).classList.toggle('hidden', !community);
        if (community) a.href = community;
    });

    const box = document.getElementById('afterCards');
    if (!box) return;
    const inter = regMode === 'inter';
    const faculty = regMode === 'faculty', k = REG_GROUPS[regMode].site;
    const group = safeLink(site['wa' + k]), qr = site['qr' + k], note = site['pay' + k];
    const own = faculty ? [] : (store.tournaments || []).filter(t => sportOpenFor(t, regMode) && safeLink(t.wa));
    const key = JSON.stringify([group, qr, note, community, (store.tournaments || []).map(t => sportOpenFor(t, regMode)), own.map(t => [t.sport, t.wa])]);
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    const open = (store.tournaments || []).filter(t => sportOpenFor(t, regMode));
    const fees = [...new Set(open.flatMap(t => eventFeesFor(t, regMode)))];
    const pay = `
        <article class="after-card">
            <h3>Pay the entry fee</h3>
            <div class="qr-frame ${qr ? '' : 'empty'}">${qr ? photoTag(qr, 'Payment scanner') : '<i data-lucide="qr-code"></i><b>Payment scanner</b><span>Coming soon</span>'}</div>
            <p>${note ? escapeHtml(note) : qr ? 'Scan with any UPI app. Keep a screenshot of the payment.' : 'The committee will add the scanner here before entries are confirmed.'}</p>
        </article>`;
    box.innerHTML = pay + `
        <article class="after-card">
            <h3>WhatsApp group</h3>
            <div class="qr-frame wa ${group ? '' : 'empty'}"><i data-lucide="message-circle"></i><b>${REG_GROUPS[regMode].squads}</b><span>${group ? 'Fixtures, timings and changes' : 'Group link coming soon'}</span></div>
            ${group ? `<a href="${escapeHtml(group)}" target="_blank" rel="noopener" class="btn btn-primary btn-block">Join the group</a>` : community ? `<a href="${escapeHtml(community)}" target="_blank" rel="noopener" class="btn btn-secondary btn-block">Join the community for now</a>` : ''}
            ${own.length ? `<div class="sport-groups">${own.map(t => `<a href="${escapeHtml(safeLink(t.wa))}" target="_blank" rel="noopener">${escapeHtml(t.sport)}</a>`).join('')}</div>` : ''}
        </article>` + (faculty ? `
        <article class="after-card">
            <h3>Questions?</h3>
            <div class="qr-frame ask"><i data-lucide="phone"></i><b>Milind Sonkar</b><span>Sports Secretary</span></div>
            <a href="tel:+919923016679" class="btn btn-secondary btn-block">+91 99230 16679</a>
        </article>` : '');
    box.classList.toggle('three', faculty);
    const list = document.getElementById('feeList');
    if (list) list.innerHTML = fees.map(f => `<li><span>${escapeHtml(f.event)}</span><b>${escapeHtml(f.fee)}</b></li>`).join('');
    fillPhotos(box);
    refreshIcons();
}

/* Works with watch, youtu.be, shorts, live and embed links */
function youTubeId(url) {
    const m = String(url || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:shorts\/|live\/|embed\/|v\/|watch\?(?:[^#]*&)?v=))([A-Za-z0-9_-]{11})/);
    return m ? m[1] : '';
}

function getYouTubeEmbedUrl(url) {
    const id = youTubeId(url);
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : (url || '');
}

function openRulebookModal() {
    const modal = document.getElementById('rulebookModal');
    if (modal) modal.classList.remove('hidden');
    refreshIcons();
}

function closeRulebookModal() {
    const modal = document.getElementById('rulebookModal');
    if (modal) modal.classList.add('hidden');
}

function openMediaModal(itemId) {
    const store = getStore();
    const item = store.gallery.find(g => g.id === itemId);
    if (!item) return;

    const modal = document.getElementById('mediaModal');
    const container = document.getElementById('mediaContainer');
    const info = document.getElementById('mediaInfo');
    if (!modal || !container || !info) return;

    if (item.type === 'video') {
        const embedUrl = getYouTubeEmbedUrl(item.videoEmbedUrl || item.videoDirectUrl);
        container.innerHTML = `
            <div class="player">
                <iframe src="${embedUrl}" title="${escapeHtml(item.title)}"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowfullscreen></iframe>
            </div>
        `;
    } else {
        container.innerHTML = `<img src="${resolveArt(item.url || item.thumb, item.sport)}" class="photo" alt="${escapeHtml(item.title)}">`;
    }

    info.innerHTML = `
        <div class="meta-line"><span class="num">AVAHAN ${escapeHtml(item.year)}</span><span class="sep"></span><span>${escapeHtml(item.sport || 'Fest')}</span></div>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.caption || '')}</p>
        ${item.type === 'video' && /^https?:/.test(item.videoDirectUrl || '') ? `<a href="${escapeHtml(item.videoDirectUrl)}" target="_blank" rel="noopener" class="link" style="margin-top:12px">Watch on YouTube <i data-lucide="external-link"></i></a>` : ''}
    `;

    modal.classList.remove('hidden');
    refreshIcons();
}

function closeMediaModal() {
    const modal = document.getElementById('mediaModal');
    const container = document.getElementById('mediaContainer');
    if (container) container.innerHTML = '';
    if (modal) modal.classList.add('hidden');
}

// =========================================================================
// 6. EVENT LISTENERS & NAVIGATION
// =========================================================================
function setupEventListeners() {
    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            const open = !mobileMenu.classList.toggle('hidden');
            mobileMenuBtn.setAttribute('aria-expanded', open);
            mobileMenuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        });
        document.querySelectorAll('.mobile-link, .mobile-link-btn').forEach(link => {
            link.addEventListener('click', () => { mobileMenu.classList.add('hidden'); mobileMenuBtn.setAttribute('aria-expanded', false); });
        });
    }

    // News category filters
    document.querySelectorAll('#newsCategoryFilters .filter-pill').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#newsCategoryFilters .filter-pill').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentNewsCategory = e.currentTarget.dataset.category;
            renderNews();
        });
    });

    // News search input
    const newsSearchInput = document.getElementById('newsSearchInput');
    if (newsSearchInput) {
        newsSearchInput.addEventListener('input', (e) => {
            currentNewsSearch = e.target.value;
            renderNews();
        });
    }

    // Contact form submit
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        // Messages go to the Sports Secretary on WhatsApp, already typed out
        const SECRETARY_WA = '919923016679';
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const f = contactForm.elements, status = document.getElementById('cfStatus');
            const phone = (f.phone.value || '').replace(/\D/g, '').slice(-10);
            if (phone.length !== 10) {
                if (status) { status.textContent = 'Please enter your 10-digit WhatsApp number.'; status.className = 'cf-status err'; }
                f.phone.focus();
                return;
            }
            const text = [
                'Hi, message from the AVAHAN 2027 website:',
                '',
                'Name: ' + f.name.value.trim(),
                'Department: ' + f.department.value,
                ...(f.roll.value.trim() ? ['Roll number: ' + f.roll.value.trim().toUpperCase()] : []),
                'WhatsApp: +91 ' + phone,
                '',
                f.message.value.trim()
            ].join('\n');
            const url = 'https://wa.me/' + SECRETARY_WA + '?text=' + encodeURIComponent(text);
            const a = document.createElement('a');
            a.href = url; a.target = '_blank'; a.rel = 'noopener';
            document.body.appendChild(a); a.click(); a.remove();
            if (status) { status.textContent = 'WhatsApp is opening with your message. Press send there to deliver it.'; status.className = 'cf-status ok'; }
            contactForm.reset(); rollRule();
        });
        // Visitors from other colleges have no VCET roll number
        const rollRule = () => {
            const other = contactForm.elements.department.value === 'Other college', roll = contactForm.elements.roll;
            roll.required = !other; roll.placeholder = other ? 'Not needed' : '23AIDS102';
        };
        contactForm.elements.department.addEventListener('change', rollRule);
    }

    // Modal background click close
    // Escape closes any open modal
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        ['articleModal', 'rulebookModal', 'adminModal', 'eventModal'].forEach(id => {
            const m = document.getElementById(id);
            if (m) m.classList.add('hidden');
        });
        closeMediaModal();
        closeRegistrationModal();
    });

    ['gformModal', 'articleModal', 'mediaModal', 'rulebookModal', 'eventModal'].forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                    if (modalId === 'gformModal') document.body.style.overflow = '';
                    if (modalId === 'mediaModal') {
                        document.getElementById('mediaContainer').innerHTML = '';
                    }
                }
            });
        }
    });
}

// Utility: Format Date nicely
function formatDate(dateStr) {
    if (!dateStr) return '';
    try {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
        return dateStr;
    }
}

/* Phones: the Back button closes an open pop-up instead of leaving the site,
   and the page behind a pop-up (or the open menu) does not scroll. */
(function () {
    const small = () => matchMedia('(max-width: 1023px), (pointer: coarse)').matches;
    const modals = [...document.querySelectorAll('.modal')];
    if (!modals.length) return;
    const openOnes = () => modals.filter(m => !m.classList.contains('hidden'));
    let pushed = false, was = false;
    // a form filled in inside the pop-up can add steps of its own, so go back until ours is gone
    const unwind = n => {
        if (pushed || !n || !(history.state && history.state.avahanPopup)) { if (!pushed) history.scrollRestoration = 'auto'; return; }
        history.back(); setTimeout(() => unwind(n - 1), 250);
    };
    const check = () => {
        const open = openOnes().length > 0;
        if (open === was) return;
        was = open;
        document.documentElement.classList.toggle('modal-open', open);
        if (open && small() && !pushed) {
            history.scrollRestoration = 'manual';
            history.pushState({ avahanPopup: true }, '');
            pushed = true;
        } else if (!open && pushed) {
            pushed = false;
            // closed with its own button: remove the extra step again (unless a link already moved on)
            unwind(6);
        }
    };
    const mo = new MutationObserver(check);
    modals.forEach(m => mo.observe(m, { attributes: true, attributeFilter: ['class'] }));
    addEventListener('popstate', () => {
        if (pushed) {
            pushed = false;
            openOnes().forEach(m => { const x = m.querySelector('.modal-close, .media-close'); if (x) x.click(); m.classList.add('hidden'); });
        }
        setTimeout(() => { if (!pushed) history.scrollRestoration = 'auto'; }, 100);
    });
})();
