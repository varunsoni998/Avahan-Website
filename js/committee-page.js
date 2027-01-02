/**
 * Committee page · student heads, deputy heads, then the faculty coordinator.
 * Names, posts and photos are edited in Admin > Committee.
 */

function initialsOf(name) {
    const w = String(name || '?').replace(/^(dr|prof|mr|ms|mrs)\.?\s+/i, '').split(/\s+/).filter(Boolean);
    return (w.length > 1 ? [w[0], w[w.length - 1]] : w).map(p => p[0].toUpperCase()).join('');
}
function telHref(phone) { return 'tel:' + String(phone || '').replace(/[^\d+]/g, ''); }

/* Each post gets its own tag colour, so people with the same post match */
const POST_COLORS = ['#d7263d', '#2346c8', '#1f9e5a', '#f26a1b', '#6a3fb5', '#0f9b8e', '#c8462b', '#1a5fb4', '#3d4654', '#b5179e'];
const postColorMap = {};
function postColor(post) {
    const k = String(post || '').toLowerCase();
    if (!(k in postColorMap)) postColorMap[k] = POST_COLORS[Object.keys(postColorMap).length % POST_COLORS.length];
    return postColorMap[k];
}

/* Photo-first card: every head gets the same size */
function headshotCard(m, lvl, inCluster) {
    const color = postColor(m.post || lvl.title);
    return `
    <article class="headshot">
        <div class="hs-photo" style="--tint:${color}">
            <span class="hs-initials">${escapeHtml(initialsOf(m.name))}</span>
            ${photoTag(m.photo, m.name)}
        </div>
        <div class="hs-body">
            <h3>${escapeHtml(m.name)}</h3>
            ${m.dept ? `<span class="hs-dept">${escapeHtml(m.dept)}</span>` : ''}
            ${inCluster ? '' : `<span class="post-tag" style="background:${color}">${escapeHtml(m.post || lvl.title)}</span>`}
            ${m.phone ? `<a class="hs-phone mono" href="${telHref(m.phone)}"><i data-lucide="phone"></i>${escapeHtml(m.phone)}</a>` : ''}
        </div>
    </article>`;
}

/* Group a level's people by post, keeping the order they are listed in */
function postPlural(post, n) {
    if (n === 1) return post;
    if (/secretary and /i.test(post)) return post.split(/ and /i).map(p => postPlural(p, n)).join(' and ');
    if (/secretary$/i.test(post)) return post.replace(/y$/i, 'ies');
    if (/liaison$/i.test(post)) return post + 's';
    if (/head$/i.test(post)) return post + 's';
    if (/treasurer$/i.test(post)) return post + 's';
    return post;
}
function renderClusters(list, lvl) {
    const groups = [];
    list.forEach(m => {
        const post = m.post || lvl.title;
        let g = groups.find(x => x.post === post);
        if (!g) { g = { post, people: [] }; groups.push(g); }
        g.people.push(m);
    });
    return `<div class="post-clusters">${groups.map(g => `
        <div class="cluster" style="--n:${g.people.length};--c:${postColor(g.post)}">
            ${groups.length === 1 && g.post === lvl.title ? '' : `<div class="cluster-label${g.post.length > 22 ? ' long' : ''}"><span>${escapeHtml(postPlural(g.post, g.people.length))}</span></div>`}
            <div class="cluster-cards">${g.people.map(m => headshotCard(m, lvl, true)).join('')}</div>
        </div>`).join('')}</div>`;
}

let committeeDrawn = '';
function renderCommittee() {
    const groupsEl = document.getElementById('teamGroups');
    if (!groupsEl) return;
    const store = getStore(), site = store.site || {};
    const people = store.people || [];
    const key = JSON.stringify([people, site.groupPhoto]);
    if (key === committeeDrawn) return;   // nothing on this page changed
    committeeDrawn = key;

    const countEl = document.getElementById('teamCount');
    if (countEl) countEl.textContent = `${people.length} ${people.length === 1 ? 'member' : 'members'}`;

    const group = document.getElementById('groupPhoto');
    if (group) group.innerHTML = `<div class="gp-frame">
            <span class="gp-empty"><i data-lucide="users"></i><b>Committee group photo</b><span>Coming soon</span></span>
            ${photoTag(site.groupPhoto, 'The AVAHAN 2027 Sports Committee')}
        </div>`;

    // Student heads first, the faculty coordinator last
    const norm = s => String(s || '').trim().toLowerCase().replace(/s$/, '');
    const isFaculty = l => /faculty/i.test(l.level);
    const levels = COMMITTEE_LEVELS.filter(l => !isFaculty(l)).concat(COMMITTEE_LEVELS.filter(isFaculty));
    groupsEl.innerHTML = levels.map(lvl => ({ lvl, list: people.filter(p => norm(p.level) === norm(lvl.level)) }))
        .filter(x => x.list.length)
        .map(({ lvl, list }, i) => `
        <section class="section team-level ${i % 2 ? 'section-paper2' : ''}">
            <div class="wrap">
                <div class="section-head">
                    <div>
                        <p class="eyebrow"><span class="level-dot" style="background:${lvl.color}"></span>AVAHAN 2027 Sports Committee</p>
                        <h2>${escapeHtml(list.length === 1 ? lvl.title : lvl.plural)}</h2>
                    </div>
                </div>
                ${renderClusters(list, lvl)}
            </div>
        </section>`).join('');
    fillPhotos();
    refreshIcons();
}

document.addEventListener('DOMContentLoaded', renderCommittee);
window.addEventListener('avahan:data', () => { try { renderCommittee(); } catch (e) { console.warn(e); } });
