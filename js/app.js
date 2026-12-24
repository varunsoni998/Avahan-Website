/**
 * AVAHAN Sports Committee - Main Client Logic
 */

let currentNewsCategory = 'ALL';
let currentNewsSearch = '';
let currentGalleryYear = 'ALL';
let currentGalleryType = 'ALL';

// Trivia State
let currentTriviaIndex = 0;
let triviaScore = 0;
let triviaStreak = 0;
let triviaAnswered = false;

document.addEventListener('DOMContentLoaded', () => {
    initializeStore();
    renderTicker();
    renderJerseys();
    renderSportWall();
    renderSportsTape();
    renderLeaderboard();
    renderNews();
    renderTournaments();
    renderTriviaQuestion();
    renderGallery();
    setupEventListeners();
    lucide.createIcons();
});

// Live updates from the committee: redraw what changed without reloading the page
window.addEventListener('avahan:data', () => {
    try {
        renderTicker();
        renderSportsTape();
        renderSportWall();
        renderLeaderboard();
        renderNews();
        renderTournaments();
        renderGallery();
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
        <a class="jersey" href="#registrations" title="${escapeHtml(DEPT_INFO[code] ? DEPT_INFO[code].name : code)}">
            ${jerseyArt(code)}
            <b>${escapeHtml(DEPT_SHORT[code] || code)}</b>
            <span>${escapeHtml(DEPT_INFO[code] ? DEPT_INFO[code].name : '')}</span>
        </a>
    `).join('');
}

function renderSportWall() {
    const el = document.getElementById('sportWall');
    if (!el) return;
    const store = getStore();
    const list = (store.tournaments || []).slice(0, 14);
    el.innerHTML = list.map((t, i) => {
        const open = t.status === 'OPEN';
        return `
        <button class="wall-tile ${i === 0 ? 'featured' : ''}" data-sport="${escapeHtml(t.sport)}" style="--i:${i}"
                onclick="openRegistrationModal('${t.id}')" title="Register for ${escapeHtml(t.name)}">
            <img src="${resolveArt(t.banner, t.sport)}" alt="" loading="${i < 6 ? 'eager' : 'lazy'}">
            <span class="wall-name">${escapeHtml(t.sport)}</span>
            ${i === 0 ? `<span class="wall-cta">Register squad <i data-lucide="arrow-right"></i></span>` : ''}
            ${open ? '' : '<span class="wall-closed">Closed</span>'}
        </button>`;
    }).join('');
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
                    <a href="#registrations" class="btn btn-yellow">Register your squad</a>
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
        const query = currentNewsSearch.toLowerCase();
        newsItems = newsItems.filter(item => 
            item.title.toLowerCase().includes(query) ||
            item.summary.toLowerCase().includes(query) ||
            item.category.toLowerCase().includes(query)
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
        <article class="card news-card ${i === 0 && currentNewsCategory === 'ALL' && !currentNewsSearch.trim() ? 'lead' : ''}" onclick="openArticleModal('${item.id}')">
            <div class="news-media">
                <img src="${newsArt(item.image, item.title)}" alt="" loading="lazy"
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
            <img src="${newsArt(item.image, item.title)}" alt="">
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
                <span id="likeCount-${item.id}" class="num">${item.likes || 0} cheers</span>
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

function likeArticle(newsId) {
    const store = getStore();
    const item = store.news.find(n => n.id === newsId);
    if (!item) return;

    item.likes = (item.likes || 100) + 1;
    saveStore(store);

    const span = document.getElementById(`likeCount-${newsId}`);
    if (span) {
        span.textContent = `${item.likes} cheers`;
    }
}

function shareArticle(title) {
    if (navigator.share) {
        navigator.share({
            title: title,
            text: `Check out this sports update from AVAHAN College Sports Committee: ${title}`,
            url: window.location.href
        }).catch(() => {});
    } else {
        navigator.clipboard.writeText(`${title} - Read more on AVAHAN Sports Portal: ${window.location.href}`);
        alert('Link copied');
    }
}

// =========================================================================
// 3. REGISTRATIONS & TOURNAMENTS
// =========================================================================
// Registration is split into VCET departments (intra) and other colleges (inter)
let regMode = 'intra';
function sportOpenFor(t, mode) { return mode === 'inter' ? t.inter !== false : t.intra !== false; }

function setRegMode(mode) {
    regMode = mode === 'inter' ? 'inter' : 'intra';
    renderTournaments();
    moveRegKnob(true);
}

/* The dark pill slides under the chosen option: it stretches across, then settles */
function moveRegKnob(animate) {
    const sw = document.querySelector('.reg-switch');
    const knob = sw && sw.querySelector('.reg-knob');
    const on = sw && sw.querySelector('button.active');
    if (!knob || !on) return;
    const to = { l: on.offsetLeft, w: on.offsetWidth };
    const from = knob._pos;
    knob._pos = to;
    clearTimeout(knob._t);
    const place = p => { knob.style.transform = `translateX(${p.l}px)`; knob.style.width = p.w + 'px'; };
    if (!animate || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        knob.classList.add('no-anim'); place(to); void knob.offsetWidth; knob.classList.remove('no-anim'); return;
    }
    if (from.l === to.l) { place(to); return; }
    const l = Math.min(from.l, to.l), r = Math.max(from.l + from.w, to.l + to.w);
    knob.classList.add('stretch');
    place({ l, w: r - l });                       // 1) stretch over both options
    knob._t = setTimeout(() => { knob.classList.remove('stretch'); place(to); }, 170);   // 2) settle on the new one
}
window.addEventListener('resize', () => moveRegKnob(false));
document.addEventListener('DOMContentLoaded', () => { moveRegKnob(false); if (document.fonts) document.fonts.ready.then(() => moveRegKnob(false)); });

function renderTournaments() {
    const store = getStore();
    const grid = document.getElementById('tournamentsGrid');
    const select = document.getElementById('regTournamentSelect');
    if (!grid) return;

    const all = store.tournaments || [];
    const tournaments = all.filter(t => sportOpenFor(t, regMode));
    const ti = document.getElementById('regTabIntra'), te = document.getElementById('regTabInter');
    if (ti) { ti.classList.toggle('active', regMode === 'intra'); ti.setAttribute('aria-selected', regMode === 'intra'); }
    if (te) { te.classList.toggle('active', regMode === 'inter'); te.setAttribute('aria-selected', regMode === 'inter'); }
    const note = document.getElementById('regModeNote');
    if (note) note.innerHTML = regMode === 'intra'
        ? `<i data-lucide="info"></i><span>Each department can enter up to <b>${DEPT_TEAM_LIMIT.default} teams</b> per sport (<b>ASH ${DEPT_TEAM_LIMIT.ASH}</b>). When a department is full, it disappears from that sport's form.</span>`
        : `<i data-lucide="info"></i><span>Teams from other colleges: every player needs their college ID card and a government ID on match day. Entry fees are in the rulebook below.</span>`;

    if (!tournaments.length) {
        grid.innerHTML = `<p class="reg-empty">No sports are open to ${regMode === 'inter' ? 'other colleges' : 'VCET departments'} yet.</p>`;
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
                    <li><i data-lucide="users"></i><span>${escapeHtml(tourn.teamSize || 'Open squad')}</span></li>
                    <li><i data-lucide="map-pin"></i><span>${escapeHtml(tourn.venue || 'VCET ground')}</span></li>
${regMode === 'inter' && tourn.interFee ? `                    <li><i data-lucide="indian-rupee"></i><span>Entry ${escapeHtml(tourn.interFee)}</span></li>
` : ''}                </ul>
                ${heads.length ? `<div class="heads"><b>Event heads</b>${heads.map(escapeHtml).join('<br>')}</div>` : ''}
                <span class="tourn-more"><i data-lucide="book-open"></i>Rules, prizes &amp; details</span>
                <button onclick="event.stopPropagation(); openRegistrationModal('${tourn.id}', '${regMode}')" class="btn btn-block" ${open && hasForm ? '' : 'disabled'}>
                    ${!open ? 'Registration closed' : hasForm ? 'Register squad' : 'Form opens soon'}
                </button>
            </div>
        </article>`;
    }).join('');

    // Populate registration form select dropdown
    if (select) {
        select.innerHTML = tournaments.map(t => `
            <option value="${t.id}" data-sport="${t.sport}" data-min="${t.minPlayers || 1}">${t.name}</option>
        `).join('');
    }

    refreshIcons();
}

// Registrations go through the committee's Google Form (links live in js/forms.js)
function formLinkFor(tourn, mode) {
    mode = mode === 'inter' ? 'inter' : 'intra';
    // Each sport has its own form for VCET departments and one for other colleges
    if (tourn && tourn.forms && tourn.forms[mode] && tourn.forms[mode].url) return { url: tourn.forms[mode].url, shared: false };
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
    const link = formLinkFor(tourn, mode);
    if (!link) return;
    const urls = buildFormUrls(link, tourn);

    if (!urls.embed) { window.open(urls.open, '_blank', 'noopener'); return; }

    const modal = document.getElementById('gformModal');
    let frame = document.getElementById('gformFrame');
    if (!modal || !frame) { window.open(urls.open, '_blank', 'noopener'); return; }

    document.getElementById('gformTag').textContent = tourn ? `${tourn.sport} · ${mode === 'inter' ? 'other colleges' : 'VCET departments'}` : 'Squad registration';
    document.getElementById('gformTitle').textContent = tourn ? tourn.name : 'Register your squad';
    document.getElementById('gformOpen').href = urls.open;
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
function eventFeesFor(tourn) {
    const sp = (tourn.sport || '').toLowerCase();
    return (typeof RULEBOOK !== 'undefined' ? RULEBOOK.fees : []).filter(f => {
        const ev = f.event.toLowerCase();
        return ev.startsWith(sp) || sp.startsWith(ev);
    });
}
function niceDate(d) {
    if (!d) return '';
    const x = new Date(d + 'T00:00:00');
    return isNaN(x) ? d : x.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}
function openEventModal(tournamentId) {
    const tourn = (getStore().tournaments || []).find(t => t.id === tournamentId);
    const modal = document.getElementById('eventModal');
    if (!tourn || !modal) return;
    const mode = regMode;
    const open = tourn.status === 'OPEN';
    const hasForm = !!formLinkFor(tourn, mode);
    const fees = eventFeesFor(tourn);
    const sportRules = eventRulesFor(tourn);
    const heads = (tourn.heads || '').split('|').map(h => h.trim()).filter(Boolean);
    const prize = tourn.prize || (fees.length ? fees.map(f => fees.length > 1 ? `${f.event}: ${f.prize}` : f.prize).join(' · ') : '');
    const interFee = tourn.interFee || (fees.length ? fees.map(f => fees.length > 1 ? `${f.event}: ${f.fee}` : f.fee).join(' · ') : '');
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
            <i data-lucide="trophy"></i>
            <div><span>Prize pool</span><b>${escapeHtml(prize || 'To be announced soon')}</b></div>
        </div>

        <div class="ev-facts">
            ${fact('users', 'Team', tourn.teamSize || 'Open squad')}
            ${fact('map-pin', 'Venue', tourn.venue || 'VCET ground')}
            ${fact('calendar', 'Event days', '14–17 January 2027')}
            ${fact('clock', 'Entries close', niceDate(tourn.deadline))}
            ${fact('ticket', 'VCET entry', tourn.fee || 'Free for VCET students')}
            ${tourn.inter !== false ? fact('indian-rupee', 'Other colleges', interFee || 'See rulebook') : ''}
        </div>

        <h4 class="ev-h">Rules for this event</h4>
        ${sportRules.length ? sportRules.map(r => `
            <div class="ev-rules">
                ${sportRules.length > 1 ? `<b class="ev-sub">${escapeHtml(r.sport)}</b>` : ''}
                <div class="rb-tags">${r.tags.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>
                <ol class="rb-list">${r.rules.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ol>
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
            <button class="btn btn-primary grow" ${open && hasForm ? '' : 'disabled'}
                onclick="closeEventModal(); openRegistrationModal('${tourn.id}', '${mode}')">${!open ? 'Registration closed' : hasForm ? 'Register squad' : 'Form opens soon'}</button>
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

// When tournament dropdown changes in registration form
const regTournamentSelect = document.getElementById('regTournamentSelect');
if (regTournamentSelect) {
    regTournamentSelect.addEventListener('change', (e) => {
        const store = getStore();
        const tourn = store.tournaments.find(t => t.id === e.target.value);
        if (tourn) {
            document.getElementById('regModalSportTag').textContent = `${tourn.sport} · squad registration`;
            document.getElementById('regModalTitle').textContent = tourn.name;
            document.getElementById('regSquadLimitHint').textContent = `${tourn.teamSize || 'At least ' + (tourn.minPlayers || 1) + ' players'}`;
        }
    });
}

// Handle Team Registration Submission
const teamRegistrationForm = document.getElementById('teamRegistrationForm');
if (teamRegistrationForm) {
    teamRegistrationForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const store = getStore();
        const tournSelect = document.getElementById('regTournamentSelect');
        const tournId = tournSelect.value;
        const tourn = store.tournaments.find(t => t.id === tournId) || { name: 'Sports Tournament', sport: 'General' };

        const teamName = document.getElementById('regTeamName').value.trim();
        const department = document.getElementById('regDepartment').value;
        const year = document.getElementById('regYear').value;
        const captainName = document.getElementById('regCaptainName').value.trim();
        const captainEmail = document.getElementById('regCaptainEmail').value.trim();
        const captainPhone = document.getElementById('regCaptainPhone').value.trim();
        const playerNamesRaw = document.getElementById('regPlayerNames').value.trim();

        const playersList = playerNamesRaw.split(',').map(p => p.trim()).filter(Boolean);
        const minReq = tourn.minPlayers || 1;

        if (playersList.length < minReq) {
            alert(`${tourn.sport} needs at least ${minReq} players. You entered ${playersList.length}.`);
            return;
        }

        // Generate unique Registration Code
        const randNum = Math.floor(1000 + Math.random() * 9000);
        const sportCode = (tourn.sport || 'SPT').substring(0, 4).toUpperCase();
        const regId = `AVH-2027-${sportCode}-${randNum}`;
        const submittedAt = new Date().toLocaleString();

        const newRegistration = {
            id: regId,
            tournamentId: tournId,
            tournamentName: tourn.name,
            sport: tourn.sport,
            teamName,
            department,
            year,
            captainName,
            captainEmail,
            captainPhone,
            playerCount: playersList.length,
            playerNames: playerNamesRaw,
            submittedAt
        };

        // Save into LocalStorage store
        store.registrations = store.registrations || [];
        store.registrations.unshift(newRegistration);
        saveStore(store);

        // Reset form & close form modal
        teamRegistrationForm.reset();
        closeRegistrationModal();

        // One celebration, for the moment that matters: a squad is in
        if (window.confetti && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            window.confetti({
                particleCount: 70,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#d7263d', '#2346c8', '#ffc82c', '#1f9e5a']
            });
        }

        // Display Official Match Slip Modal
        showRegistrationSlip(newRegistration);
    });
}

function showRegistrationSlip(reg) {
    document.getElementById('slipRegId').textContent = reg.id;
    document.getElementById('slipTournament').textContent = reg.tournamentName;
    document.getElementById('slipTeamName').textContent = reg.teamName;
    document.getElementById('slipDepartment').textContent = `${reg.department} (${reg.year})`;
    document.getElementById('slipCaptain').textContent = `${reg.captainName} (${reg.captainPhone})`;
    document.getElementById('slipPlayerCount').textContent = `${reg.playerCount}`;
    document.getElementById('slipTimestamp').textContent = reg.submittedAt;

    const modal = document.getElementById('slipModal');
    if (modal) modal.classList.remove('hidden');
    refreshIcons();
}

function closeSlipModal() {
    const modal = document.getElementById('slipModal');
    if (modal) modal.classList.add('hidden');
}

function printSlip() {
    window.print();
}

// Check Registration status lookup
function openCheckRegistrationModal() {
    const modal = document.getElementById('checkRegModal');
    const result = document.getElementById('checkRegResult');
    const input = document.getElementById('checkRegInput');
    if (result) result.classList.add('hidden');
    if (input) input.value = '';
    if (modal) modal.classList.remove('hidden');
    refreshIcons();
}

function closeCheckRegistrationModal() {
    const modal = document.getElementById('checkRegModal');
    if (modal) modal.classList.add('hidden');
}

function findRegistration() {
    const query = document.getElementById('checkRegInput').value.trim().toLowerCase();
    const resultDiv = document.getElementById('checkRegResult');
    if (!query) return;

    const store = getStore();
    const match = (store.registrations || []).find(r => 
        r.id.toLowerCase() === query || 
        r.captainName.toLowerCase().includes(query) ||
        r.teamName.toLowerCase().includes(query)
    );

    resultDiv.classList.remove('hidden');
    if (match) {
        resultDiv.innerHTML = `
            <div class="ok" style="display:flex;justify-content:space-between;gap:12px">
                <span>Entry confirmed</span>
                <span class="mono">${escapeHtml(match.id)}</span>
            </div>
            <div style="margin-top:8px">${escapeHtml(match.teamName)} · ${escapeHtml(match.tournamentName)}</div>
            <div class="muted">Captain ${escapeHtml(match.captainName)} · ${escapeHtml(match.department)}</div>
            <button onclick="closeCheckRegistrationModal(); showRegistrationSlip(${JSON.stringify(match).replace(/"/g, '&quot;')})"
                    class="btn btn-secondary btn-block" style="margin-top:12px">
                <i data-lucide="ticket"></i>
                View and print slip
            </button>
        `;
        refreshIcons();
    } else {
        resultDiv.innerHTML = `
            <div class="no">No registration found for "${escapeHtml(query)}"</div>
            <div class="muted" style="margin-top:4px">Check the ID on your slip, or try the captain's name.</div>
        `;
    }
}

// =========================================================================
// 4. SPORTS TRIVIA ZONE
// =========================================================================
function renderTriviaQuestion() {
    const store = getStore();
    const questions = store.trivia || [];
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
    const q = store.trivia[currentTriviaIndex];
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
        currentTriviaIndex = (currentTriviaIndex + 1) % store.trivia.length;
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
    const store = getStore();
    const grid = document.getElementById('galleryGrid');
    if (!grid) return;

    let items = store.gallery || [];

    // Filter by year
    if (currentGalleryYear !== 'ALL') {
        items = items.filter(g => g.year === currentGalleryYear);
    }

    // Filter by type
    if (currentGalleryType !== 'ALL') {
        items = items.filter(g => g.type === currentGalleryType);
    }

    if (items.length === 0) {
        grid.innerHTML = `
            <div class="empty">
                <i data-lucide="image"></i>
                <p>Nothing from this edition yet</p>
            </div>
        `;
        refreshIcons();
        return;
    }

    // On the 4-column desktop grid, stretch the last tile so the final row has no hole
    const smalls = items.length - 1;
    const rem = smalls > 4 ? (smalls - 4) % 4 : 0;
    const lastFill = rem ? `fill-${5 - rem}` : '';

    grid.innerHTML = items.map((item, i) => `
        <button onclick="openMediaModal('${item.id}')" class="tile ${i === 0 ? 'feature' : ''} ${i === items.length - 1 ? lastFill : ''}">
            <img src="${resolveArt(item.thumb || item.url, item.sport)}" alt="" loading="lazy"
                 onerror="this.onerror=null; this.src=artForSport('${escapeHtml(item.sport || '').replace(/'/g, '')}')">
            ${item.type === 'video' ? `<span class="play"><i data-lucide="play"></i></span>` : ''}
            <div class="tile-info">
                <div class="meta-line"><span class="num">${escapeHtml(item.year)}</span><span class="sep"></span><span>${escapeHtml(item.sport || 'Fest')}</span></div>
                <h4>${escapeHtml(item.title)}</h4>
                <p>${escapeHtml(item.caption || '')}</p>
            </div>
        </button>
    `).join('');

    refreshIcons();
}

function getYouTubeEmbedUrl(url) {
    if (!url) return 'https://www.youtube-nocookie.com/embed/H1Qt0MZ2cLQ';
    if (url.includes('embed/')) return url;
    let videoId = '';
    const matchShort = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
    if (matchShort) videoId = matchShort[1];
    const matchWatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/);
    if (matchWatch) videoId = matchWatch[1];
    return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : url;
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
        ${item.videoDirectUrl ? `<a href="${item.videoDirectUrl}" target="_blank" rel="noopener" class="link" style="margin-top:12px">Watch on YouTube <i data-lucide="external-link"></i></a>` : ''}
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
            mobileMenu.classList.toggle('hidden');
        });
        document.querySelectorAll('.mobile-link, .mobile-link-btn').forEach(link => {
            link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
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

    // Gallery year filters
    document.querySelectorAll('#galleryYearFilters .gallery-pill').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#galleryYearFilters .gallery-pill').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentGalleryYear = e.currentTarget.dataset.year;
            renderGallery();
        });
    });

    // Gallery type filters
    document.querySelectorAll('#galleryTypeFilters .type-pill').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#galleryTypeFilters .type-pill').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentGalleryType = e.currentTarget.dataset.type;
            renderGallery();
        });
    });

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
                'Roll number: ' + f.roll.value.trim().toUpperCase(),
                'WhatsApp: +91 ' + phone,
                '',
                f.message.value.trim()
            ].join('\n');
            const url = 'https://wa.me/' + SECRETARY_WA + '?text=' + encodeURIComponent(text);
            const win = window.open(url, '_blank', 'noopener');
            if (!win) location.href = url;   // pop-up blocked: open WhatsApp in this tab
            if (status) { status.textContent = 'WhatsApp is opening with your message. Press send there to deliver it.'; status.className = 'cf-status ok'; }
            contactForm.reset();
        });
    }

    // Check registration Enter key
    const checkRegInput = document.getElementById('checkRegInput');
    if (checkRegInput) {
        checkRegInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                findRegistration();
            }
        });
    }

    // Modal background click close
    // Escape closes any open modal
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        ['registrationModal', 'slipModal', 'checkRegModal', 'articleModal', 'rulebookModal', 'adminModal', 'eventModal'].forEach(id => {
            const m = document.getElementById(id);
            if (m) m.classList.add('hidden');
        });
        closeMediaModal();
        closeRegistrationModal();
    });

    ['gformModal', 'slipModal', 'checkRegModal', 'articleModal', 'mediaModal', 'rulebookModal', 'eventModal'].forEach(modalId => {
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
